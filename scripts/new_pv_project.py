#!/usr/bin/env python3
"""Scaffold a new Galgame PV project from the bundled deterministic pure-CG template."""

from __future__ import annotations

import argparse
import json
import shutil
from pathlib import Path

THEME_PRESETS = {
    "taisho-sakura": {
        "palette": {"bg": "#faf3e8", "ink": "#2c1a22", "accent": "#a6263d", "secondary": "#c59b52"},
        "globalOverlays": ["taisho-frame", "light-leak"],
    },
    "pure-moe-2010s": {
        "palette": {"bg": "#fffcf8", "ink": "#3c2f3b", "accent": "#eb6d93", "secondary": "#68b8e8"},
        "globalOverlays": ["sakura-corners", "light-leak"],
    },
    "urban-cyber-2010s": {
        "palette": {"bg": "#0e1320", "ink": "#f4f6fb", "accent": "#3d9df6", "secondary": "#e85874"},
        "globalOverlays": ["editorial-hairlines", "letterbox-wide"],
    },
    "suspense-2000s": {
        "palette": {"bg": "#08080b", "ink": "#efe9df", "accent": "#b82535", "secondary": "#9c8f7d"},
        "globalOverlays": ["letterbox-235", "film-grain", "vignette"],
    },
    "melancholy-2000s": {
        "palette": {"bg": "#101722", "ink": "#f6f8fc", "accent": "#82b5e6", "secondary": "#e8c78d"},
        "globalOverlays": ["vignette", "light-leak"],
    },
    "painterly-art": {
        "palette": {"bg": "#f4eee4", "ink": "#222938", "accent": "#b0463b", "secondary": "#8c7a5b"},
        "globalOverlays": ["bookplate-frame", "film-grain"],
    },
    "cinematic-2020s": {
        "palette": {"bg": "#f4f3ef", "ink": "#1d222c", "accent": "#3b86d6", "secondary": "#8b94a3"},
        "globalOverlays": ["gallery-mat", "editorial-hairlines", "film-grain"],
    },
    "sweet-pastel-pop": {
        "palette": {"bg": "#fff6fa", "ink": "#47283b", "accent": "#ff5c93", "secondary": "#4ecdc4"},
        "globalOverlays": ["sakura-corners", "light-leak"],
    },
    "gothic-crimson": {
        "palette": {"bg": "#09070d", "ink": "#f5efe6", "accent": "#c91f37", "secondary": "#d4af37"},
        "globalOverlays": ["taisho-frame", "vignette", "film-grain"],
    },
    "summer-azure": {
        "palette": {"bg": "#eef7ff", "ink": "#19314d", "accent": "#1d8cf8", "secondary": "#ffb703"},
        "globalOverlays": ["editorial-hairlines", "light-leak"],
    },
    "retro-y2k-2000s": {
        "palette": {"bg": "#eef2f7", "ink": "#182235", "accent": "#2563eb", "secondary": "#06b6d4"},
        "globalOverlays": ["scanlines", "editorial-hairlines"],
    },
    "wafu-crimson": {
        "palette": {"bg": "#120d10", "ink": "#f7efe5", "accent": "#d63230", "secondary": "#dfb862"},
        "globalOverlays": ["wafu-kumiko-corners", "vignette"],
    },
    "winter-snowfall": {
        "palette": {"bg": "#eff5fb", "ink": "#1b293b", "accent": "#58a6db", "secondary": "#d1495b"},
        "globalOverlays": ["editorial-hairlines", "light-leak"],
    },
    "autumn-maple": {
        "palette": {"bg": "#fbf1e4", "ink": "#332018", "accent": "#c84b28", "secondary": "#dfa028"},
        "globalOverlays": ["bookplate-frame", "warm-vignette"],
    },
    "starlight-nocturne": {
        "palette": {"bg": "#080d1d", "ink": "#eef3ff", "accent": "#f2c66d", "secondary": "#56cfe1"},
        "globalOverlays": ["aurora-glow", "vignette"],
    },
    "mecha-scifi": {
        "palette": {"bg": "#0a0f16", "ink": "#e6f4ff", "accent": "#00d2ff", "secondary": "#ff5924"},
        "globalOverlays": ["cyber-hud-corners", "scanlines"],
    },
    "fairy-tale-storybook": {
        "palette": {"bg": "#fdf8ef", "ink": "#3b2b27", "accent": "#d96b83", "secondary": "#6aa887"},
        "globalOverlays": ["bookplate-frame", "paper-texture"],
    },
    "neon-shibuya": {
        "palette": {"bg": "#0d091a", "ink": "#faf7ff", "accent": "#ff2e93", "secondary": "#2ef2d6"},
        "globalOverlays": ["cyber-hud-corners", "aurora-glow"],
    },
    "vintage-sepia-film": {
        "palette": {"bg": "#ebe0cd", "ink": "#2b211a", "accent": "#9a4c2e", "secondary": "#b89352"},
        "globalOverlays": ["film-grain", "warm-vignette", "paper-texture"],
    },
    "academy-prestige": {
        "palette": {"bg": "#f7f3eb", "ink": "#1a233a", "accent": "#8f1d38", "secondary": "#c9a24b"},
        "globalOverlays": ["taisho-frame", "light-leak"],
    },
    "deep-sea-abyss": {
        "palette": {"bg": "#061a24", "ink": "#e5f7fa", "accent": "#29d3c8", "secondary": "#ff7e67"},
        "globalOverlays": ["aurora-glow", "vignette"],
    },
    "sakura-pastel-spring": {
        "palette": {"bg": "#fff5f7", "ink": "#4a2c38", "accent": "#f288a8", "secondary": "#7cc98b"},
        "globalOverlays": ["sakura-corners", "light-leak"],
    },
    "monochrome-ink": {
        "palette": {"bg": "#f5f4f0", "ink": "#111113", "accent": "#c62828", "secondary": "#75757a"},
        "globalOverlays": ["paper-texture", "cinema-bars-subtle"],
    },
    "sunset-rooftop": {
        "palette": {"bg": "#231424", "ink": "#fff3e6", "accent": "#ff7b47", "secondary": "#9b6bff"},
        "globalOverlays": ["light-leak", "cinema-bars-subtle"],
    },
}


def main() -> None:
    parser = argparse.ArgumentParser(description="Create a new pure-CG Galgame PV project.")
    parser.add_argument("output_dir", help="Target project directory")
    parser.add_argument(
        "--theme",
        choices=list(THEME_PRESETS.keys()),
        default="taisho-sakura",
        help="Pure-CG era preset",
    )
    parser.add_argument("--mode", choices=["OP", "ED", "PV"], default="OP", help="Video mode")
    parser.add_argument("--title", default="桜色の記憶", help="Work title")
    parser.add_argument("--subtitle", default="Memories of a Crimson Spring", help="Title Case subtitle")
    parser.add_argument("--fps", type=int, default=30, help="Target frame rate (24, 30, or 60)")
    args = parser.parse_args()

    skill_root = Path(__file__).resolve().parent.parent
    template_dir = skill_root / "assets" / "pv-template"
    out_dir = Path(args.output_dir).resolve()

    out_dir.mkdir(parents=True, exist_ok=True)
    for sub in ("assets", "work", "output"):
        (out_dir / sub).mkdir(exist_ok=True)

    for item in template_dir.iterdir():
        dest = out_dir / item.name
        if item.is_file():
            shutil.copy2(item, dest)

    preset = THEME_PRESETS[args.theme]
    starter = {
        "meta": {
            "title": args.title,
            "subtitle": args.subtitle,
            "credit": "Atelier",
            "mode": args.mode,
            "theme": args.theme,
            "lyricPosition": "bottom-center",
            "width": 1920,
            "height": 1080,
            "fps": args.fps,
            "palette": preset["palette"],
            "globalOverlays": preset["globalOverlays"],
        },
        "lyrics": [],
        "shots": [
            {
                "id": "s01_title",
                "startMs": 0,
                "endMs": 4000,
                "layout": "title-card",
                "titleCard": {
                    "eyebrow": "Story of the Season",
                    "title": args.title,
                    "subtitle": args.subtitle,
                    "footer": "Presented by Atelier",
                    "variant": "editorial-left" if args.theme == "cinematic-2020s" else "center",
                },
                "transitionIn": {"type": "bloom-white", "durationMs": 700},
                "transitionOut": {"type": "dip-black", "durationMs": 500},
            }
        ],
    }

    sb_path = out_dir / "storyboard.json"
    sb_text = json.dumps(starter, ensure_ascii=False, indent=2)
    sb_path.write_text(sb_text, encoding="utf-8")
    (out_dir / "storyboard-inline.js").write_text(
        f"window.__INLINE_STORYBOARD__ = {sb_text};\n", encoding="utf-8"
    )

    print(f"Created Galgame PV project at: {out_dir}")
    print(f"Theme: {args.theme} | Mode: {args.mode} | FPS: {args.fps}")


if __name__ == "__main__":
    main()
