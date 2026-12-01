#!/usr/bin/env python3
"""Validate storyboard.json (schema, assets, timeline, anti-AI typography lints) and sync storyboard-inline.js."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

VALID_THEMES = {
    "taisho-sakura",
    "pure-moe-2010s",
    "urban-cyber-2010s",
    "suspense-2000s",
    "melancholy-2000s",
    "painterly-art",
    "cinematic-2020s",
    "sweet-pastel-pop",
    "gothic-crimson",
    "summer-azure",
    "retro-y2k-2000s",
    "wafu-crimson",
    "winter-snowfall",
    "autumn-maple",
    "starlight-nocturne",
    "mecha-scifi",
    "fairy-tale-storybook",
    "neon-shibuya",
    "vintage-sepia-film",
    "academy-prestige",
    "deep-sea-abyss",
    "sakura-pastel-spring",
    "monochrome-ink",
    "sunset-rooftop",
    # Backward-compatible aliases
    "moe-2010s",
    "editorial-2020s",
}
VALID_LAYOUTS = {
    "full-cg",
    "title-card",
    "cinematic-strip",
    "split-diptych",
    "split-triptych",
    "character-card",
    "polaroid-scatter",
    "lyric-interlude",
    "montage-flash",
    "ed-credits",
    "slit-open",
    "filmstrip-scroll",
    "collage-stage",
    "beat-quad",
    "parallax-stage",
    "sd-parade",
    "magazine-cover",
    "clockwork-reveal",
    "ribbon-cross",
    "film-contact-wall",
    "duotone-pop",
    "petal-window",
    "lyric-kinetic",
    "gallery-carousel",
    "stained-glass",
    "shoji-reveal",
    "letter-envelope",
    "kaleidoscope-prism",
    "manga-panels",
    "ink-brush-reveal",
    "viewfinder-memory",
    "character-versus",
    "vinyl-record",
    "stage-curtain",
    "split-mosaic",
    "floating-cards-3d",
}
VALID_TRANSITIONS = {
    "cut",
    "fade",
    "dip-black",
    "white-flash",
    "bloom-white",
    "wipe-left",
    "wipe-right",
    "wipe-up",
    "diagonal-wipe",
    "curtain-split",
    "blinds",
    "chromatic-flash",
    "zoom-punch",
    "color-sweep",
    "iris-open",
    "diamond-open",
    "slide-left",
    "slide-up",
    "shutter-bars",
    "star-wipe",
    "heart-open",
    "double-door",
    "diagonal-curtain",
    "glitch-slice",
    "ink-spread",
    "shoji-slide",
    "radial-clock",
    "pixel-blocks",
    "prism-split",
    "slide-right",
    "slide-down",
    "zoom-out-fade",
    "venetian-v",
    "circle-wipe-corner",
    "film-burn",
    "cross-zoom",
}
VALID_FILTERS = {
    "none",
    "taisho-glow",
    "retro-warm",
    "retro-cool",
    "suspense-noir",
    "crimson-tint",
    "moe-vivid",
    "summer-air",
    "nostalgic-fade",
    "duotone-blue",
    "duotone-red",
    "duotone-pink",
    "mono-high-contrast",
    "dreamy-bloom",
    "sunset-amber",
    "moonlight-blue",
    "vintage-kodak",
    "cyber-neon",
    "watercolor-soft",
    "sepia-memory",
}

AI_SLOP_RE = re.compile(r"(//|\bSCENE\s*\d+\b|\bFILE\s*\d+\b|\bCH\.\d+\b|\bREC\b|\bMAIN HEROINE\b|\bVISUAL NOVEL OP\b)", re.IGNORECASE)
PLACEHOLDER_RE = re.compile(r"(LOVE\s+TREND|主役登場|SPECIAL\s+ISSUE|Story of the Season|Memories of a Crimson Spring)", re.IGNORECASE)

PHOTO_CARD_LAYOUTS = {
    "collage-stage",
    "polaroid-scatter",
    "ribbon-cross",
    "film-contact-wall",
    "gallery-carousel",
    "floating-cards-3d",
    "magazine-cover",
    "duotone-pop",
    "filmstrip-scroll",
    "letter-envelope",
}
CHARACTER_SHOWCASE_LAYOUTS = {"character-card", "magazine-cover", "character-versus"}


def check_asset(project_dir: Path, rel: str | None, ctx: str, errors: list[str]) -> None:
    if not rel or rel.startswith(("http://", "https://", "data:")):
        return
    if not (project_dir / rel).exists():
        errors.append(f"[{ctx}] Missing asset file: {rel}")


def check_focal(focal, ctx: str, errors: list[str]) -> None:
    if focal is None:
        return
    if not (isinstance(focal, list) and len(focal) == 2 and all(isinstance(v, (int, float)) and 0 <= v <= 1 for v in focal)):
        errors.append(f"[{ctx}] Invalid focal coordinate (expected [0..1, 0..1]): {focal}")


def lint_anti_ai_text(val: str | None, ctx: str, warnings: list[str], check_all_caps: bool = False) -> None:
    if not val:
        return
    if AI_SLOP_RE.search(val):
        warnings.append(f"[{ctx}] AI-style UI copy detected ('{val}'). See references/anti-ai-typography.md.")
    if PLACEHOLDER_RE.search(val):
        warnings.append(f"[{ctx}] Verbatim template/example placeholder detected ('{val}'). Replace with work-specific copy.")
    if check_all_caps and len(val) >= 5 and re.fullmatch(r"[A-Z0-9\s\-'\.]+", val):
        warnings.append(f"[{ctx}] ALL-CAPS Latin text ('{val}') looks stiff; prefer Title Case (e.g. 'Sakurai Kokoro').")


def main() -> None:
    parser = argparse.ArgumentParser(description="Validate a Galgame PV project's storyboard.json.")
    parser.add_argument("project_dir", help="PV project directory containing storyboard.json")
    args = parser.parse_args()

    project_dir = Path(args.project_dir).resolve()
    sb_path = project_dir / "storyboard.json"
    if not sb_path.exists():
        raise SystemExit(f"ERROR: storyboard.json not found in {project_dir}")

    data = json.loads(sb_path.read_text(encoding="utf-8"))
    errors: list[str] = []
    warnings: list[str] = []

    meta = data.get("meta", {})
    if meta.get("theme") not in VALID_THEMES:
        errors.append(f"[meta] Invalid theme: {meta.get('theme')} (valid: {sorted(VALID_THEMES)})")

    shots = data.get("shots", [])
    if not shots:
        errors.append("[shots] Storyboard has zero shots.")

    seen_ids = set()
    prev_end = 0
    consecutive_full = 0
    pure_visual_shots = 0
    lyrics = data.get("lyrics", [])

    # Check custom font files if meta.fonts is set
    for role, fspec in (meta.get("fonts") or {}).items():
        if isinstance(fspec, dict) and fspec.get("src"):
            check_asset(project_dir, fspec["src"], f"meta.fonts.{role}", errors)

    for i, s in enumerate(shots):
        sid = s.get("id") or f"shot_{i+1}"
        if sid in seen_ids:
            errors.append(f"[{sid}] Duplicate shot id.")
        seen_ids.add(sid)

        start, end = s.get("startMs"), s.get("endMs")
        if not isinstance(start, (int, float)) or not isinstance(end, (int, float)) or end <= start:
            errors.append(f"[{sid}] Invalid timing: startMs={start}, endMs={end}")
        else:
            if i == 0 and start != 0:
                warnings.append(f"[{sid}] First shot starts at {start}ms instead of 0ms.")
            if i > 0 and abs(start - prev_end) > 1:
                warnings.append(f"[{sid}] Timeline gap/overlap: prev endMs={prev_end}, startMs={start}")
            prev_end = end

        layout = s.get("layout", "full-cg")
        if layout not in VALID_LAYOUTS:
            errors.append(f"[{sid}] Invalid layout: {layout}")

        if layout == "full-cg":
            consecutive_full += 1
            if consecutive_full > 2 and meta.get("mode") != "ED":
                warnings.append(f"[{sid}] {consecutive_full} consecutive 'full-cg' shots; consider breaking rhythm.")
        else:
            consecutive_full = 0

        if s.get("filter", "none") not in VALID_FILTERS:
            errors.append(f"[{sid}] Invalid filter: {s.get('filter')}")

        for tkey in ("transitionIn", "transitionOut"):
            t = s.get(tkey)
            if t and t.get("type") not in VALID_TRANSITIONS:
                errors.append(f"[{sid}] Invalid {tkey}.type: {t.get('type')}")

        check_asset(project_dir, s.get("asset"), sid, errors)
        check_asset(project_dir, s.get("bgAsset"), sid, errors)
        check_focal(s.get("focal"), sid, errors)
        for side_key in ("left", "right"):
            side = s.get(side_key)
            if isinstance(side, dict):
                check_asset(project_dir, side.get("asset"), f"{sid}.{side_key}", errors)
                check_focal(side.get("focal"), f"{sid}.{side_key}", errors)

        # Anti-AI copy & text-density lints
        tc = s.get("titleCard") or {}
        lint_anti_ai_text(tc.get("eyebrow"), f"{sid}.titleCard.eyebrow", warnings, check_all_caps=True)
        lint_anti_ai_text(tc.get("subtitle"), f"{sid}.titleCard.subtitle", warnings, check_all_caps=True)
        lint_anti_ai_text(tc.get("footer"), f"{sid}.titleCard.footer", warnings)
        if layout == "title-card":
            tc_count = sum(1 for k in ("eyebrow", "title", "subtitle", "footer") if tc.get(k))
            if tc_count > 2:
                warnings.append(f"[{sid}] High text density on title-card ({tc_count} text elements); keep to 1-2 (Title + optional Subtitle).")

        card = s.get("card") or {}
        lint_anti_ai_text(card.get("epigraph") or card.get("role"), f"{sid}.card.epigraph", warnings, check_all_caps=True)
        lint_anti_ai_text(card.get("romaji"), f"{sid}.card.romaji", warnings, check_all_caps=True)
        if layout == "character-card":
            cc_count = sum(1 for k in ("epigraph", "role", "ruby", "name", "romaji", "cv", "quote") if card.get(k))
            if cc_count > 3:
                warnings.append(f"[{sid}] High text density on character-card ({cc_count} fields); authentic OPs use 2-3 (e.g., Name + CV or Name + Romaji).")

        st = s.get("strip") or {}
        lint_anti_ai_text(st.get("ghostText"), f"{sid}.strip.ghostText", warnings)
        lint_anti_ai_text(st.get("subCaption"), f"{sid}.strip.subCaption", warnings, check_all_caps=True)

        mag = s.get("magazine") or {}
        lint_anti_ai_text(mag.get("masthead"), f"{sid}.magazine.masthead", warnings)
        lint_anti_ai_text(mag.get("tagline"), f"{sid}.magazine.tagline", warnings)

        has_tl = bool(s.get("textLayers"))
        has_staff = bool(s.get("staff") and s["staff"].get("name"))
        has_lyric_overlap = isinstance(start, (int, float)) and isinstance(end, (int, float)) and any(
            not (l.get("endMs", 0) <= start or l.get("startMs", 0) >= end) for l in lyrics
        )
        if layout in ("full-cg", "split-diptych", "split-triptych", "montage-flash"):
            if not has_tl and not has_staff:
                pure_visual_shots += 1
            if sum([has_tl, has_staff, has_lyric_overlap]) >= 3:
                warnings.append(f"[{sid}] Too many simultaneous text layers (textLayers + staff + lyrics); keep <= 1 per shot.")

        for idx, tl in enumerate(s.get("textLayers", [])):
            lint_anti_ai_text(tl.get("sub"), f"{sid}.textLayers[{idx}].sub", warnings, check_all_caps=True)

        for idx, p in enumerate(s.get("panels", [])):
            check_asset(project_dir, p.get("asset"), f"{sid}.panels[{idx}]", errors)
            check_focal(p.get("focal"), f"{sid}.panels[{idx}]", errors)
            lint_anti_ai_text(p.get("label"), f"{sid}.panels[{idx}].label", warnings)
        for idx, ins in enumerate(s.get("insets", [])):
            check_asset(project_dir, ins.get("asset"), f"{sid}.insets[{idx}]", errors)
            check_focal(ins.get("focal"), f"{sid}.insets[{idx}]", errors)
        for idx, c in enumerate(s.get("cards", [])):
            check_asset(project_dir, c.get("asset"), f"{sid}.cards[{idx}]", errors)
            check_focal(c.get("focal"), f"{sid}.cards[{idx}]", errors)
        for idx, a in enumerate(s.get("actors", [])):
            check_asset(project_dir, a.get("asset"), f"{sid}.actors[{idx}]", errors)
        for idx, ch in enumerate(s.get("chibis", [])):
            check_asset(project_dir, ch.get("asset"), f"{sid}.chibis[{idx}]", errors)
        for idx, ph in enumerate(s.get("photos", [])):
            check_asset(project_dir, ph.get("asset"), f"{sid}.photos[{idx}]", errors)
            check_focal(ph.get("focal"), f"{sid}.photos[{idx}]", errors)
        for idx, fr in enumerate(s.get("frames", [])):
            check_asset(project_dir, fr.get("asset"), f"{sid}.frames[{idx}]", errors)
            check_focal(fr.get("focal"), f"{sid}.frames[{idx}]", errors)
            lint_anti_ai_text(fr.get("caption"), f"{sid}.frames[{idx}].caption", warnings)
        for idx, sl in enumerate(s.get("credits", {}).get("slides", [])):
            check_asset(project_dir, sl.get("asset"), f"{sid}.credits.slides[{idx}]", errors)
            check_focal(sl.get("focal"), f"{sid}.credits.slides[{idx}]", errors)

    # Objective craft & anti-slideshow diagnostics (non-formulaic: respects restrained lyrical PVs too!)
    if len(shots) >= 8 and meta.get("mode") != "ED":
        layouts_used = {s.get("layout", "full-cg") for s in shots}
        full_cg_count = sum(1 for s in shots if s.get("layout", "full-cg") == "full-cg")
        if len(layouts_used) <= 2 and full_cg_count / len(shots) > 0.8:
            warnings.append(
                f"[craft] {full_cg_count}/{len(shots)} shots are plain 'full-cg' using only {sorted(layouts_used)}. "
                "Unless intentionally ultra-minimal, consider adding 1-2 purposeful visual layouts from references/preset-catalog.md."
            )
        trans_types = [s.get("transitionIn", {}).get("type", "cut") for s in shots if s.get("transitionIn")]
        if len(trans_types) >= 6:
            wf_ratio = sum(1 for t in trans_types if t in ("white-flash", "bloom-white")) / len(trans_types)
            if wf_ratio > 0.5:
                warnings.append(
                    f"[craft] {wf_ratio * 100:.0f}% of transitions are white flashes; vary transitions to match the song's dynamics."
                )

        # Anti-photo-album check: avoid turning the PV into endless white-bordered floating photo cards on wallpaper!
        def is_photo_card(sh: dict) -> bool:
            lay = sh.get("layout", "full-cg")
            if lay in PHOTO_CARD_LAYOUTS:
                return True
            if lay == "character-card" and (sh.get("card") or {}).get("style") == "graphic-frame":
                return True
            return False

        photo_count = sum(1 for s in shots if is_photo_card(s))
        photo_ratio = photo_count / len(shots)
        if photo_ratio > 0.38:
            warnings.append(
                f"[visual-balance] {photo_count}/{len(shots)} shots ({photo_ratio * 100:.0f}%) use framed/photo-card layouts over patterned wallpaper. "
                "Keep framed/photo-card shots <= ~35% and anchor most of the PV in full-bleed layouts "
                "(full-cg, split-diptych, split-mosaic, manga-panels, character-versus, character-card with feather, parallax-stage, viewfinder-memory, shoji-reveal)."
            )
        consec_photo = 0
        for s in shots:
            if is_photo_card(s):
                consec_photo += 1
                if consec_photo == 3:
                    warnings.append(
                        f"[visual-balance] 3+ consecutive framed/photo-card shots ending at '{s.get('id')}'; "
                        "interleave full-bleed CG/split/parallax shots so the video doesn't look like a photo album."
                    )
            else:
                consec_photo = 0

        # Check redundant back-to-back title shots (e.g., title-card immediately followed by lyric-kinetic repeating the same title)
        for prev_s, curr_s in zip(shots, shots[1:]):
            if prev_s.get("layout") == "title-card" and curr_s.get("layout") in ("title-card", "lyric-kinetic", "lyric-interlude"):
                t_prev = ((prev_s.get("titleCard") or {}).get("title") or meta.get("title") or "").strip()
                curr_texts = [
                    (curr_s.get("titleCard") or {}).get("title") or "",
                    (curr_s.get("interlude") or {}).get("text") or "",
                    " ".join(ln.get("text", "") if isinstance(ln, dict) else str(ln) for ln in (curr_s.get("lines") or [])),
                ]
                if t_prev and any(t_prev in ct for ct in curr_texts):
                    warnings.append(
                        f"[pacing] Shot '{curr_s.get('id')}' repeats the title '{t_prev}' right after title-card '{prev_s.get('id')}'; avoid double title cards."
                    )

    # Vocal-entry alignment check (prevent dropping Heroine #1 before the first sung lyric!)
    first_vocal_ms: int | None = None
    if lyrics:
        first_vocal_ms = min((int(l.get("startMs", 0)) for l in lyrics if l.get("text")), default=None)
    audio_map_path = project_dir / "work" / "audio-map.json"
    if first_vocal_ms is None and audio_map_path.exists():
        try:
            amap_tmp = json.loads(audio_map_path.read_text(encoding="utf-8"))
            vs_tmp = amap_tmp.get("vocalStructure") or {}
            if isinstance(vs_tmp.get("firstLyricMs"), (int, float)):
                first_vocal_ms = int(vs_tmp["firstLyricMs"])
        except Exception:
            pass
    if first_vocal_ms is not None and first_vocal_ms >= 3500:
        for s in shots:
            if s.get("layout") in CHARACTER_SHOWCASE_LAYOUTS and s.get("startMs", 0) < first_vocal_ms - 350:
                warnings.append(
                    f"[vocal-sync] Character showcase '{s.get('id')}' ({s.get('layout')}) starts at {s.get('startMs')}ms, "
                    f"which is BEFORE the first sung lyric at {first_vocal_ms}ms! Reserve the instrumental intro for atmosphere, world BG, or title reveal, "
                    "and begin main character introductions on or after the first vocal phrase."
                )

        # Check overuse of continuous beat-pumping zoom wobble
        pump_count = sum(
            1
            for s in shots
            if (s.get("camera") or {}).get("preset") == "beat-pump" or s.get("beatPulse") is True
        )
        if len(shots) >= 8 and pump_count / len(shots) > 0.2:
            warnings.append(
                f"[motion-craft] {pump_count}/{len(shots)} shots use continuous beat-pump/beatPulse zoom pulsing. "
                "Reserve zoom pulsing for rare accents (<= 20% of shots) so the video doesn't constantly throb in and out."
            )

    # Music Beat-Sync Diagnostics (strictly full beats & strong/downbeats — never reward weird off-beats!)
    beat_summary = ""
    if audio_map_path.exists() and len(shots) >= 4:
        try:
            amap = json.loads(audio_map_path.read_text(encoding="utf-8"))
            beats = amap.get("beatsMs") or []
            strong_beats = amap.get("strongBeatsMs") or (beats[::2] if beats else [])
            if beats:
                on_beat = 0
                on_strong = 0
                off_examples = []
                for s in shots[1:]:
                    st_ms = s.get("startMs", 0)
                    nearest_b = min(beats, key=lambda g: abs(g - st_ms))
                    if abs(nearest_b - st_ms) <= 90:
                        on_beat += 1
                    else:
                        off_examples.append(f"{s.get('id')}@{st_ms}ms(beat:{nearest_b}ms)")
                    if strong_beats:
                        nearest_s = min(strong_beats, key=lambda g: abs(g - st_ms))
                        if abs(nearest_s - st_ms) <= 90:
                            on_strong += 1
                total_cuts = max(1, len(shots) - 1)
                pct = int(round(on_beat / total_cuts * 100))
                spct = int(round(on_strong / total_cuts * 100))
                beat_summary = f" | Beat-sync: {pct}% ({on_beat}/{total_cuts} full beats, {spct}% on strong/downbeats)"
                if pct < 60:
                    warnings.append(
                        f"[music-sync] Only {pct}% of cuts align with full beats (e.g. {', '.join(off_examples[:4])}). "
                        "Snap chorus/sabi transitions to Beat 1 (barsMs) or Beat 3 (strongBeatsMs) to avoid weird off-beat cuts."
                    )

            quiet_secs = [sec for sec in (amap.get("sections") or []) if sec.get("tier") == "drop-pause"]
            hyper_layouts = {"sd-parade", "beat-quad", "montage-flash"}
            for s in shots:
                mid = (s.get("startMs", 0) + s.get("endMs", 0)) / 2
                if s.get("layout") in hyper_layouts:
                    for qs in quiet_secs:
                        if qs["startMs"] <= mid <= qs["endMs"]:
                            warnings.append(
                                f"[music-sync] Shot '{s.get('id')}' uses high-energy '{s.get('layout')}' during a quiet pause ({qs['startMs']}..{qs['endMs']}ms)."
                            )
        except Exception as exc:
            warnings.append(f"[music-sync] Could not parse work/audio-map.json: {exc}")

    inline_path = project_dir / "storyboard-inline.js"
    inline_path.write_text(
        f"window.__INLINE_STORYBOARD__ = {json.dumps(data, ensure_ascii=False, indent=2)};\n",
        encoding="utf-8",
    )

    print(f"Validated {len(shots)} shots | Total duration: {prev_end}ms ({prev_end / 1000:.2f}s) | Theme: {meta.get('theme')}{beat_summary}")
    for w in warnings:
        print(f"  WARN: {w}")
    if errors:
        for e in errors:
            print(f"  ERROR: {e}")
        raise SystemExit(1)
    print("OK: storyboard.json is valid and storyboard-inline.js is synced.")


if __name__ == "__main__":
    main()
