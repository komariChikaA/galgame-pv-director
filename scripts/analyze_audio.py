#!/usr/bin/env python3
"""
Analyze audio BPM, beat/half-beat grid, musical sections (intro/verse/pre-chorus/chorus/bridge/outro),
major drop/hit timestamps (hitPointsMs), and optional LRC lyrics using FFmpeg + NumPy.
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
    for line in path.read_text(encoding="utf-8", errors="ignore").splitlines():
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
        r["endMs"] = rows[i + 1]["startMs"] - 120 if i + 1 < len(rows) else r["startMs"] + 3800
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
    if tier == "drop-pause":
        return {
            "shotLenRangeMs": [2400, 4200],
            "pacing": "dramatic slow hold / quiet breath before drop",
            "layouts": ["full-cg", "petal-window", "lyric-kinetic", "clockwork-reveal", "slit-open"],
        }
    if tier == "calm":
        return {
            "shotLenRangeMs": [2800, 4400],
            "pacing": "unhurried storytelling & world establishment",
            "layouts": ["cinematic-strip", "parallax-stage", "polaroid-scatter", "petal-window", "character-card"],
        }
    if tier == "build":
        return {
            "shotLenRangeMs": [1400, 2600],
            "pacing": "accelerating tension leading into chorus hit",
            "layouts": ["slit-open", "split-diptych", "split-triptych", "lyric-kinetic", "duotone-pop"],
        }
    if tier == "climax":
        return {
            "shotLenRangeMs": [1400, 2800],
            "pacing": "high-energy beat cuts, graphic sweeps & emotional payoff",
            "layouts": ["montage-flash", "beat-quad", "collage-stage", "ribbon-cross", "film-contact-wall", "gallery-carousel", "duotone-pop", "full-cg"],
        }
    return {
        "shotLenRangeMs": [2200, 3600],
        "pacing": "rhythmic verse / heroine showcase / playful motion",
        "layouts": ["character-card", "magazine-cover", "parallax-stage", "filmstrip-scroll", "sd-parade", "gallery-carousel"],
    }


def analyze_waveform(samples: np.ndarray, sr: int = 22050) -> dict:
    duration_ms = int(round(len(samples) / sr * 1000))
    hop = 512
    frame_len = 1024
    num_frames = max(1, (len(samples) - frame_len) // hop)

    rms = np.zeros(num_frames, dtype=np.float32)
    low_rms = np.zeros(num_frames, dtype=np.float32)
    flux = np.zeros(num_frames, dtype=np.float32)
    win = np.hanning(frame_len).astype(np.float32)
    prev_mag = None
    low_bin_max = max(4, int(220.0 * frame_len / sr))

    for i in range(num_frames):
        seg = samples[i * hop : i * hop + frame_len]
        rms[i] = float(np.sqrt(np.mean(seg * seg) + 1e-12))
        mag = np.abs(np.fft.rfft(seg * win))
        low_rms[i] = float(np.sqrt(np.mean(mag[:low_bin_max] ** 2) + 1e-12))
        if prev_mag is not None:
            diff = mag - prev_mag
            flux[i] = float(np.sum(np.maximum(diff, 0.0)))
        prev_mag = mag

    fps_env = sr / hop
    flux_norm = flux - np.mean(flux)
    min_lag = int(round(fps_env * 60.0 / 185.0))
    max_lag = int(round(fps_env * 60.0 / 85.0))
    ac = np.correlate(flux_norm, flux_norm, mode="full")[len(flux_norm) - 1 :]
    best_lag = min_lag + int(np.argmax(ac[min_lag : min(max_lag, len(ac))]))
    bpm = round(float(60.0 * fps_env / max(1, best_lag)), 2)

    beat_ms = 60000.0 / bpm
    best_phase = 0.0
    best_score = -1.0
    for step in range(40):
        offset_ms = (step / 40.0) * beat_ms
        idxs = np.arange(offset_ms / 1000.0 * fps_env, num_frames, beat_ms / 1000.0 * fps_env).astype(int)
        idxs = idxs[idxs < num_frames]
        score = float(np.mean(flux[idxs])) if len(idxs) else 0.0
        if score > best_score:
            best_score = score
            best_phase = offset_ms

    beats_ms = []
    t = best_phase
    while t <= duration_ms:
        beats_ms.append(int(round(t)))
        t += beat_ms
    bars_ms = [beats_ms[i] for i in range(0, len(beats_ms), 4)]

    # Per-bar normalized RMS & bass energy
    rms_p95 = float(np.percentile(rms, 95)) + 1e-8
    low_p95 = float(np.percentile(low_rms, 95)) + 1e-8
    bar_energy = []
    for i, b_start in enumerate(bars_ms):
        b_end = bars_ms[i + 1] if i + 1 < len(bars_ms) else duration_ms
        f0 = int(b_start / 1000.0 * fps_env)
        f1 = max(f0 + 1, int(b_end / 1000.0 * fps_env))
        e_rms = float(np.clip(np.mean(rms[f0:f1]) / rms_p95, 0.0, 1.2))
        e_low = float(np.clip(np.mean(low_rms[f0:f1]) / low_p95, 0.0, 1.2))
        combined = round(0.65 * e_rms + 0.35 * e_low, 3)
        bar_energy.append({"bar": i + 1, "startMs": b_start, "endMs": b_end, "energy": combined, "bass": round(e_low, 3)})

    # Classify each bar into energy tiers & detect major musical hit/drop points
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

        # Sharp positive energy jump at bar boundary = major musical drop / hit!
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

    # Merge contiguous bars of the same tier into director-friendly musical sections[]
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
        "barsMs": bars_ms,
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
    return {
        "durationMs": duration_ms,
        "bpm": bpm,
        "beatIntervalMs": round(beat_ms, 2),
        "barIntervalMs": round(beat_ms * 4, 2),
        "beatsMs": beats_ms,
        "barsMs": bars_ms,
        "hitPoints": [],
        "sections": [],
        "barEnergy": [],
        "synthetic": True,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Analyze audio rhythm, drops/hits, and musical sections.")
    parser.add_argument("audio_file", nargs="?", default=None, help="Path to mp3/wav/ogg audio file")
    parser.add_argument("--out", required=True, help="Output audio-map.json path")
    parser.add_argument("--lrc", default=None, help="Optional .lrc lyrics file")
    parser.add_argument("--bpm", type=float, default=None, help="Fallback BPM when no audio file is supplied")
    parser.add_argument("--duration", type=float, default=30.0, help="Fallback duration in seconds")
    args = parser.parse_args()

    if args.audio_file:
        audio_path = Path(args.audio_file).resolve()
        samples = decode_audio_mono(audio_path)
        result = analyze_waveform(samples)
        result["sourceAudio"] = str(audio_path)
    elif args.bpm:
        result = synthetic_grid(args.bpm, args.duration)
    else:
        raise SystemExit("Provide either an audio_file or --bpm <BPM> --duration <SEC>.")

    if args.lrc:
        result["lyrics"] = parse_lrc(Path(args.lrc).resolve())

    out_path = Path(args.out).resolve()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")

    print(
        f"Audio map saved -> {out_path} | BPM: {result['bpm']} | Duration: {result['durationMs']}ms | "
        f"Bars: {len(result['barsMs'])} | Sections: {len(result.get('sections', []))} | HitPoints: {len(result.get('hitPoints', []))}"
    )
    if result.get("sections"):
        print("\n=== MUSICAL SECTIONS (Use to align your 5-Act Story Arc!) ===")
        for s in result["sections"]:
            print(
                f"  S{s['index']:02d} [{s['startMs']/1000:6.2f}s - {s['endMs']/1000:6.2f}s] "
                f"tier={s['tier']:10s} energy={s['avgEnergy']:.2f} bars={s['bars']:2d} | {s['pacingNote']}"
            )
    if result.get("hitPoints"):
        print("\n=== MAJOR MUSICAL HIT / DROP CUES (Land cuts/flashes/slit-snaps here!) ===")
        for h in result["hitPoints"][:16]:
            print(f"  bar {h['bar']:3d} @ {h['ms']/1000:6.2f}s ({h['ms']}ms) -> {h['cue']} (jump={h['jump']:+.2f})")


if __name__ == "__main__":
    main()
