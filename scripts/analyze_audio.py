#!/usr/bin/env python3
"""
Analyze audio BPM, beat/bar/4-bar phrase grid, musical sections, vocal/lyric structure
(instrumental intro vs vocal blocks vs instrumental interludes), major drop/hit cues,
and optional LRC lyrics using FFmpeg + NumPy.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
from pathlib import Path

import numpy as np


def parse_lrc(path: Path) -> list[dict]:
    pattern = re.compile(r"\[(\d+):(\d+(?:\.\d+)?)\](.*)")
    rows = []
    for line in path.read_text(encoding="utf-8-sig", errors="ignore").splitlines():
        m = pattern.match(line.strip())
        if not m:
            continue
        mins = int(m.group(1))
        secs = float(m.group(2))
        text = m.group(3).strip()
        if text:
            rows.append({"startMs": int(round((mins * 60 + secs) * 1000)), "text": text})
    rows.sort(key=lambda r: r["startMs"])
    for i, r in enumerate(rows):
        next_start = rows[i + 1]["startMs"] if i + 1 < len(rows) else r["startMs"] + 4000
        # Cap individual line duration at 6s so instrumental gaps remain visible
        r["endMs"] = min(next_start - 120, r["startMs"] + 6000) if i + 1 < len(rows) else r["startMs"] + 3800
        if r["endMs"] <= r["startMs"]:
            r["endMs"] = r["startMs"] + 1200
    return rows


def decode_audio_mono(audio_path: Path, sr: int = 22050) -> np.ndarray:
    cmd = [
        "ffmpeg",
        "-v",
        "error",
        "-i",
        str(audio_path),
        "-ac",
        "1",
        "-ar",
        str(sr),
        "-f",
        "f32le",
        "-",
    ]
    proc = subprocess.run(cmd, capture_output=True, check=True)
    return np.frombuffer(proc.stdout, dtype=np.float32)


def classify_section_recommendations(tier: str) -> dict:
    """Balanced layout suggestions anchored in full-bleed cinema (not photo-card spam)."""
    if tier == "drop-pause":
        return {
            "shotLenRangeMs": [2400, 4600],
            "pacing": "quiet breath / tension hold before drop",
            "layouts": ["full-cg", "slit-open", "viewfinder-memory", "petal-window", "lyric-interlude"],
        }
    if tier == "calm":
        return {
            "shotLenRangeMs": [2800, 5000],
            "pacing": "unhurried storytelling, atmosphere & breathing room",
            "layouts": ["full-cg", "cinematic-strip", "parallax-stage", "shoji-reveal", "viewfinder-memory", "letter-envelope"],
        }
    if tier == "build":
        return {
            "shotLenRangeMs": [1400, 2600],
            "pacing": "rising momentum leading into phrase/chorus hit",
            "layouts": ["slit-open", "split-diptych", "split-mosaic", "manga-panels", "lyric-kinetic", "character-versus"],
        }
    if tier == "climax":
        return {
            "shotLenRangeMs": [1400, 2800],
            "pacing": "high-energy beat cuts, full-bleed impact & emotional payoff",
            "layouts": ["full-cg", "montage-flash", "beat-quad", "manga-panels", "split-mosaic", "character-versus", "kaleidoscope-prism"],
        }
    return {
        "shotLenRangeMs": [2200, 3800],
        "pacing": "rhythmic main body / character or story flow (check vocal entry before character cards!)",
        "layouts": ["character-card", "parallax-stage", "split-diptych", "split-mosaic", "stained-glass", "sd-parade", "full-cg"],
    }


def build_vocal_structure(lyrics: list[dict], bars_ms: list[int], duration_ms: int) -> dict:
    """Derive instrumental intro, contiguous vocal blocks, instrumental interludes, and outro from LRC."""
    if not lyrics:
        return {}
    first_ms = lyrics[0]["startMs"]
    last_end_ms = lyrics[-1]["endMs"]
    nearest_bar = min(bars_ms, key=lambda b: abs(b - first_ms)) if bars_ms else first_ms

    blocks: list[dict] = []
    cur_start = lyrics[0]["startMs"]
    cur_end = lyrics[0]["endMs"]
    cur_first_text = lyrics[0]["text"]
    cur_last_text = lyrics[0]["text"]
    cur_count = 1

    for row in lyrics[1:]:
        gap = row["startMs"] - cur_end
        if gap >= 3800:
            blocks.append(
                {
                    "index": len(blocks) + 1,
                    "startMs": cur_start,
                    "endMs": cur_end,
                    "lineCount": cur_count,
                    "firstLine": cur_first_text,
                    "lastLine": cur_last_text,
                }
            )
            cur_start = row["startMs"]
            cur_end = row["endMs"]
            cur_first_text = row["text"]
            cur_last_text = row["text"]
            cur_count = 1
        else:
            cur_end = max(cur_end, row["endMs"])
            cur_last_text = row["text"]
            cur_count += 1

    blocks.append(
        {
            "index": len(blocks) + 1,
            "startMs": cur_start,
            "endMs": cur_end,
            "lineCount": cur_count,
            "firstLine": cur_first_text,
            "lastLine": cur_last_text,
        }
    )

    breaks: list[dict] = []
    for i in range(len(blocks) - 1):
        b_start = blocks[i]["endMs"]
        b_end = blocks[i + 1]["startMs"]
        if b_end - b_start >= 3800:
            breaks.append(
                {
                    "index": len(breaks) + 1,
                    "startMs": b_start,
                    "endMs": b_end,
                    "durationMs": b_end - b_start,
                    "note": "Instrumental interlude / bridge — ideal for scenic transition, title echo, SD interlude, or montage",
                }
            )

    return {
        "source": "lrc",
        "firstLyricMs": first_ms,
        "firstLyricNearestBarMs": nearest_bar,
        "introInstrumental": {
            "startMs": 0,
            "endMs": first_ms,
            "note": "INSTRUMENTAL INTRO — Atmosphere, hook, world BG & title card ONLY. Start Verse 1 / main heroine cards at or after firstLyricMs!",
        },
        "vocalBlocks": blocks,
        "instrumentalBreaks": breaks,
        "outroInstrumental": {
            "startMs": last_end_ms,
            "endMs": duration_ms,
            "note": "OUTRO — Emotional release, title callback, or quiet ending hold",
        },
    }


def analyze_waveform(samples: np.ndarray, sr: int = 22050) -> dict:
    duration_ms = int(round(len(samples) / sr * 1000))
    hop = 512
    frame_len = 1024
    num_frames = max(1, (len(samples) - frame_len) // hop)

    rms = np.zeros(num_frames, dtype=np.float32)
    low_rms = np.zeros(num_frames, dtype=np.float32)
    vocal_rms = np.zeros(num_frames, dtype=np.float32)
    flux = np.zeros(num_frames, dtype=np.float32)
    low_flux = np.zeros(num_frames, dtype=np.float32)
    win = np.hanning(frame_len).astype(np.float32)
    prev_mag = None
    low_bin_max = max(4, int(220.0 * frame_len / sr))
    voc_bin_min = max(low_bin_max, int(350.0 * frame_len / sr))
    voc_bin_max = min(frame_len // 2, int(3200.0 * frame_len / sr))

    for i in range(num_frames):
        seg = samples[i * hop : i * hop + frame_len]
        rms[i] = float(np.sqrt(np.mean(seg * seg) + 1e-12))
        mag = np.abs(np.fft.rfft(seg * win))
        low_rms[i] = float(np.sqrt(np.mean(mag[:low_bin_max] ** 2) + 1e-12))
        vocal_rms[i] = float(np.sqrt(np.mean(mag[voc_bin_min:voc_bin_max] ** 2) + 1e-12))
        if prev_mag is not None:
            diff = mag - prev_mag
            flux[i] = float(np.sum(np.maximum(diff, 0.0)))
            low_flux[i] = float(np.sum(np.maximum(diff[:low_bin_max], 0.0)))
        prev_mag = mag

    fps_env = sr / hop
    # Combine kick/bass flux (65%) + full-band flux (35%) so beat grid locks onto kicks/downbeats, not off-beat hi-hats!
    flux_s = flux / (float(np.percentile(flux, 95)) + 1e-8)
    low_flux_s = low_flux / (float(np.percentile(low_flux, 95)) + 1e-8)
    onset_env = 0.65 * low_flux_s + 0.35 * flux_s

    onset_norm = onset_env - np.mean(onset_env)
    min_lag = int(round(fps_env * 60.0 / 185.0))
    max_lag = int(round(fps_env * 60.0 / 85.0))
    ac = np.correlate(onset_norm, onset_norm, mode="full")[len(onset_norm) - 1 :]
    best_lag = min_lag + int(np.argmax(ac[min_lag : min(max_lag, len(ac))]))
    bpm = round(float(60.0 * fps_env / max(1, best_lag)), 2)

    beat_ms = 60000.0 / bpm
    best_phase = 0.0
    best_score = -1.0
    for step in range(48):
        offset_ms = (step / 48.0) * beat_ms
        idxs = np.arange(offset_ms / 1000.0 * fps_env, num_frames, beat_ms / 1000.0 * fps_env).astype(int)
        idxs = idxs[idxs < num_frames]
        # Score a ±1 frame window around each beat for robust kick alignment
        score = float(np.mean(onset_env[idxs])) if len(idxs) else 0.0
        if score > best_score:
            best_score = score
            best_phase = offset_ms

    raw_beats_ms = []
    t = best_phase
    while t <= duration_ms:
        raw_beats_ms.append(int(round(t)))
        t += beat_ms

    # Detect true Beat-1 downbeat phase (0, 1, 2, or 3) so bars NEVER shift onto off-beats/upbeats!
    downbeat_phase = 0
    best_db_score = -1e9
    for ph in range(4):
        cand = raw_beats_ms[ph::4]
        if len(cand) < 4:
            continue
        f_idxs = np.clip((np.array(cand) / 1000.0 * fps_env).astype(int), 1, num_frames - 2)
        kick_strength = float(np.mean(low_flux_s[f_idxs]))
        # Bar downbeats also carry stronger forward RMS increase than beats 2/3/4
        step_w = max(2, int(beat_ms / 1000.0 * fps_env * 0.5))
        before = np.clip(f_idxs - step_w, 0, num_frames - 1)
        after = np.clip(f_idxs + step_w, 0, num_frames - 1)
        lift = float(np.mean(np.maximum(rms[after] - rms[before], 0.0))) / (float(np.percentile(rms, 95)) + 1e-8)
        db_score = kick_strength + 1.8 * lift
        if db_score > best_db_score:
            best_db_score = db_score
            downbeat_phase = ph

    beats_ms = raw_beats_ms[downbeat_phase:] if downbeat_phase < len(raw_beats_ms) else raw_beats_ms
    bars_ms = [beats_ms[i] for i in range(0, len(beats_ms), 4)]
    strong_beats_ms = [beats_ms[i] for i in range(0, len(beats_ms), 2)]
    phrase_boundaries_ms = [bars_ms[i] for i in range(0, len(bars_ms), 4)]

    # Per-bar normalized RMS, bass, and vocal-band energy
    rms_p95 = float(np.percentile(rms, 95)) + 1e-8
    low_p95 = float(np.percentile(low_rms, 95)) + 1e-8
    voc_p95 = float(np.percentile(vocal_rms, 95)) + 1e-8
    bar_energy = []
    for i, b_start in enumerate(bars_ms):
        b_end = bars_ms[i + 1] if i + 1 < len(bars_ms) else duration_ms
        f0 = int(b_start / 1000.0 * fps_env)
        f1 = max(f0 + 1, int(b_end / 1000.0 * fps_env))
        e_rms = float(np.clip(np.mean(rms[f0:f1]) / rms_p95, 0.0, 1.2))
        e_low = float(np.clip(np.mean(low_rms[f0:f1]) / low_p95, 0.0, 1.2))
        e_voc = float(np.clip(np.mean(vocal_rms[f0:f1]) / voc_p95, 0.0, 1.2))
        combined = round(0.65 * e_rms + 0.35 * e_low, 3)
        bar_energy.append(
            {
                "bar": i + 1,
                "startMs": b_start,
                "endMs": b_end,
                "energy": combined,
                "bass": round(e_low, 3),
                "vocalBand": round(e_voc, 3),
            }
        )

    energies = [b["energy"] for b in bar_energy]
    median_e = float(np.median(energies)) if energies else 0.5
    high_thr = max(0.62, median_e * 1.16)
    low_thr = min(0.38, median_e * 0.72)

    hit_points: list[dict] = []
    for i, b in enumerate(bar_energy):
        e = b["energy"]
        prev_e = bar_energy[i - 1]["energy"] if i > 0 else 0.0
        next_e = bar_energy[i + 1]["energy"] if i + 1 < len(bar_energy) else e
        if i == 0:
            tier = "calm" if e < high_thr else "groove"
        elif i >= len(bar_energy) - 2 and e < high_thr:
            tier = "calm"
        elif e >= high_thr:
            tier = "climax"
        elif e <= low_thr and prev_e >= low_thr * 1.2:
            tier = "drop-pause"
        elif e < high_thr and next_e >= high_thr and e >= prev_e:
            tier = "build"
        elif e <= low_thr:
            tier = "calm"
        else:
            tier = "groove"
        b["tier"] = tier

        jump = e - prev_e
        if i > 0 and (jump >= 0.22 or (tier == "climax" and bar_energy[i - 1]["tier"] != "climax")):
            hit_points.append(
                {
                    "ms": b["startMs"],
                    "bar": b["bar"],
                    "jump": round(jump, 3),
                    "energy": e,
                    "cue": "CHORUS_DROP" if tier == "climax" else "SECTION_HIT",
                }
            )
        elif i > 0 and tier == "drop-pause" and bar_energy[i - 1]["tier"] != "drop-pause":
            hit_points.append(
                {
                    "ms": b["startMs"],
                    "bar": b["bar"],
                    "jump": round(jump, 3),
                    "energy": e,
                    "cue": "QUIET_BREAK",
                }
            )

    sections: list[dict] = []
    for b in bar_energy:
        if sections and sections[-1]["tier"] == b["tier"]:
            sec = sections[-1]
            sec["endMs"] = b["endMs"]
            sec["bars"] += 1
            sec["avgEnergy"] = round((sec["avgEnergy"] * (sec["bars"] - 1) + b["energy"]) / sec["bars"], 3)
        else:
            rec = classify_section_recommendations(b["tier"])
            sections.append(
                {
                    "index": len(sections) + 1,
                    "startMs": b["startMs"],
                    "endMs": b["endMs"],
                    "bars": 1,
                    "tier": b["tier"],
                    "avgEnergy": b["energy"],
                    "recommendedShotMs": rec["shotLenRangeMs"],
                    "pacingNote": rec["pacing"],
                    "suggestedLayouts": rec["layouts"],
                }
            )

    return {
        "durationMs": duration_ms,
        "bpm": bpm,
        "beatIntervalMs": round(beat_ms, 2),
        "barIntervalMs": round(beat_ms * 4, 2),
        "beatsMs": beats_ms,
        "strongBeatsMs": strong_beats_ms,
        "barsMs": bars_ms,
        "downbeatOffsetBeats": downbeat_phase,
        "phraseBoundariesMs": phrase_boundaries_ms,
        "hitPoints": hit_points,
        "sections": sections,
        "barEnergy": bar_energy,
    }


def synthetic_grid(bpm: float, duration_sec: float) -> dict:
    duration_ms = int(round(duration_sec * 1000))
    beat_ms = 60000.0 / bpm
    beats_ms = []
    t = 0.0
    while t <= duration_ms:
        beats_ms.append(int(round(t)))
        t += beat_ms
    bars_ms = [beats_ms[i] for i in range(0, len(beats_ms), 4)]
    strong_beats_ms = [beats_ms[i] for i in range(0, len(beats_ms), 2)]
    phrase_boundaries_ms = [bars_ms[i] for i in range(0, len(bars_ms), 4)]
    return {
        "durationMs": duration_ms,
        "bpm": bpm,
        "beatIntervalMs": round(beat_ms, 2),
        "barIntervalMs": round(beat_ms * 4, 2),
        "beatsMs": beats_ms,
        "strongBeatsMs": strong_beats_ms,
        "barsMs": bars_ms,
        "downbeatOffsetBeats": 0,
        "phraseBoundariesMs": phrase_boundaries_ms,
        "hitPoints": [],
        "sections": [],
        "barEnergy": [],
        "synthetic": True,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Analyze audio rhythm, phrases, vocal structure, and drops.")
    parser.add_argument("audio_file", nargs="?", default=None, help="Path to mp3/wav/ogg audio file")
    parser.add_argument("--out", required=True, help="Output audio-map.json path")
    parser.add_argument("--lrc", default=None, help="Optional .lrc lyrics file (auto-detected if sibling exists)")
    parser.add_argument("--bpm", type=float, default=None, help="Fallback BPM when no audio file is supplied")
    parser.add_argument("--duration", type=float, default=30.0, help="Fallback duration in seconds")
    args = parser.parse_args()

    audio_path: Path | None = None
    if args.audio_file:
        audio_path = Path(args.audio_file).resolve()
        samples = decode_audio_mono(audio_path)
        result = analyze_waveform(samples)
        result["sourceAudio"] = str(audio_path)
    elif args.bpm:
        result = synthetic_grid(args.bpm, args.duration)
    else:
        raise SystemExit("Provide either an audio_file or --bpm <BPM> --duration <SEC>.")

    lrc_path: Path | None = None
    if args.lrc:
        lrc_path = Path(args.lrc).resolve()
    elif audio_path is not None:
        sibling = audio_path.with_suffix(".lrc")
        if sibling.exists():
            lrc_path = sibling

    if lrc_path and lrc_path.exists():
        lyrics = parse_lrc(lrc_path)
        result["lyrics"] = lyrics
        result["vocalStructure"] = build_vocal_structure(lyrics, result["barsMs"], result["durationMs"])

    out_path = Path(args.out).resolve()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")

    print(
        f"Audio map saved -> {out_path} | BPM: {result['bpm']} | Duration: {result['durationMs']}ms | "
        f"Bars: {len(result['barsMs'])} | Phrases(4-bar): {len(result.get('phraseBoundariesMs', []))} | "
        f"Sections: {len(result.get('sections', []))} | HitPoints: {len(result.get('hitPoints', []))}"
    )

    vs = result.get("vocalStructure")
    if vs:
        intro = vs["introInstrumental"]
        print("\n=== VOCAL & LYRIC STRUCTURE (Anchor Intro / Verse / Interlude / Outro here!) ===")
        print(
            f"  INTRO (Instrumental) : 0.00s - {intro['endMs']/1000:.2f}s ({intro['endMs']}ms, nearest bar {vs['firstLyricNearestBarMs']}ms)"
        )
        print("    -> Atmosphere, hook, world BG, and Title Card ONLY. Begin Verse 1 / main character showcase ON or AFTER first lyric!")
        for vb in vs.get("vocalBlocks", []):
            print(
                f"  VOCAL BLOCK {vb['index']:02d}       : {vb['startMs']/1000:6.2f}s - {vb['endMs']/1000:6.2f}s "
                f"({vb['lineCount']} lines) | \"{vb['firstLine']}\""
            )
        for ib in vs.get("instrumentalBreaks", []):
            print(
                f"  INTERLUDE {ib['index']:02d}         : {ib['startMs']/1000:6.2f}s - {ib['endMs']/1000:6.2f}s "
                f"({ib['durationMs']/1000:.1f}s instrumental break)"
            )
        outro = vs["outroInstrumental"]
        if outro["endMs"] - outro["startMs"] > 1500:
            print(f"  OUTRO (Instrumental) : {outro['startMs']/1000:6.2f}s - {outro['endMs']/1000:6.2f}s")
    else:
        print(
            "\nNOTE: No .lrc lyrics provided. Before placing heroine/character cards, verify the exact timestamp of "
            "the first sung lyric (or pass --lrc <file.lrc>) so character intros do NOT appear during the instrumental intro!"
        )

    if result.get("sections"):
        print("\n=== MUSICAL ENERGY SECTIONS (Guide pacing & visual intensity) ===")
        for s in result["sections"]:
            print(
                f"  S{s['index']:02d} [{s['startMs']/1000:6.2f}s - {s['endMs']/1000:6.2f}s] "
                f"tier={s['tier']:10s} energy={s['avgEnergy']:.2f} bars={s['bars']:2d} | {s['pacingNote']}"
            )
    if result.get("hitPoints"):
        print("\n=== MAJOR MUSICAL HIT / DROP CUES (Land decisive cuts/reveals here!) ===")
        for h in result["hitPoints"][:16]:
            print(f"  bar {h['bar']:3d} @ {h['ms']/1000:6.2f}s ({h['ms']}ms) -> {h['cue']} (jump={h['jump']:+.2f})")


if __name__ == "__main__":
    main()
