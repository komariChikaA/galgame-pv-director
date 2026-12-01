#!/usr/bin/env python3
"""
Download curated, commercial-safe (SIL OFL) Japanese Galgame display fonts from Google Fonts
directly into a PV project's assets/fonts/ and bind them into storyboard.json -> meta.fonts.
Ideal for cloud agents (Muse, etc.) running in Linux sandboxes without local Eagle fonts.

Usage:
  python scripts/fetch_web_fonts.py <project-dir> --theme taisho-sakura
  python scripts/fetch_web_fonts.py <project-dir> --theme pure-moe-2010s
  python scripts/fetch_web_fonts.py --list
"""

from __future__ import annotations

import argparse
import json
import re
import urllib.parse
import urllib.request
from pathlib import Path

# Curated Google Fonts JP + Latin display font definitions: (Google Font Family, Weight)
THEME_WEB_FONTS = {
    "taisho-sakura": {
        "title": ("Kaisei Decol", 700),
        "name": ("Kaisei Decol", 700),
        "lyric": ("Shippori Mincho B1", 600),
        "latin": ("Cormorant Garamond", 600),
    },
    "pure-moe-2010s": {
        "title": ("Mochiy Pop One", 400),
        "name": ("M PLUS Rounded 1c", 800),
        "lyric": ("Kiwi Maru", 500),
        "latin": ("Great Vibes", 400),
    },
    "urban-cyber-2010s": {
        "title": ("Dela Gothic One", 400),
        "name": ("RocknRoll One", 400),
        "lyric": ("Noto Sans JP", 700),
        "latin": ("Cormorant Garamond", 700),
    },
    "suspense-2000s": {
        "title": ("Yuji Syuku", 400),
        "name": ("Zen Antique", 400),
        "lyric": ("Shippori Mincho B1", 600),
        "latin": ("Cormorant Garamond", 600),
    },
    "melancholy-2000s": {
        "title": ("Klee One", 600),
        "name": ("Zen Old Mincho", 700),
        "lyric": ("Klee One", 600),
        "latin": ("Cormorant Garamond", 500),
    },
    "painterly-art": {
        "title": ("Shippori Antique B1", 400),
        "name": ("Kaisei Opti", 700),
        "lyric": ("Shippori Mincho B1", 500),
        "latin": ("Great Vibes", 400),
    },
    "cinematic-2020s": {
        "title": ("Zen Old Mincho", 700),
        "name": ("Shippori Antique B1", 400),
        "lyric": ("Klee One", 600),
        "latin": ("Cormorant Garamond", 500),
    },
    "sweet-pastel-pop": {
        "title": ("Potta One", 400),
        "name": ("Mochiy Pop One", 400),
        "lyric": ("M PLUS Rounded 1c", 700),
        "latin": ("Great Vibes", 400),
    },
    "gothic-crimson": {
        "title": ("Kaisei Decol", 700),
        "name": ("Zen Antique", 400),
        "lyric": ("Shippori Mincho B1", 600),
        "latin": ("Cormorant Garamond", 700),
    },
    "summer-azure": {
        "title": ("Kiwi Maru", 500),
        "name": ("M PLUS Rounded 1c", 800),
        "lyric": ("Klee One", 600),
        "latin": ("Cormorant Garamond", 600),
    },
    "retro-y2k-2000s": {
        "title": ("RocknRoll One", 400),
        "name": ("Dela Gothic One", 400),
        "lyric": ("Noto Sans JP", 700),
        "latin": ("Cormorant Garamond", 700),
    },
    "wafu-crimson": {
        "title": ("Yuji Syuku", 400),
        "name": ("Kaisei Decol", 700),
        "lyric": ("Shippori Mincho B1", 600),
        "latin": ("Cormorant Garamond", 600),
    },
    "winter-snowfall": {
        "title": ("Shippori Mincho B1", 700),
        "name": ("Zen Old Mincho", 700),
        "lyric": ("Klee One", 600),
        "latin": ("Cormorant Garamond", 600),
    },
    "autumn-maple": {
        "title": ("Kaisei Opti", 700),
        "name": ("Shippori Mincho B1", 700),
        "lyric": ("Klee One", 600),
        "latin": ("Cormorant Garamond", 600),
    },
    "starlight-nocturne": {
        "title": ("Zen Old Mincho", 700),
        "name": ("Shippori Mincho B1", 600),
        "lyric": ("Klee One", 600),
        "latin": ("Cormorant Garamond", 600),
    },
    "mecha-scifi": {
        "title": ("Dela Gothic One", 400),
        "name": ("RocknRoll One", 400),
        "lyric": ("Noto Sans JP", 700),
        "latin": ("Cormorant Garamond", 700),
    },
    "fairy-tale-storybook": {
        "title": ("Kaisei Decol", 700),
        "name": ("Kiwi Maru", 500),
        "lyric": ("Klee One", 600),
        "latin": ("Great Vibes", 400),
    },
    "neon-shibuya": {
        "title": ("Dela Gothic One", 400),
        "name": ("Potta One", 400),
        "lyric": ("Noto Sans JP", 700),
        "latin": ("Cormorant Garamond", 700),
    },
    "vintage-sepia-film": {
        "title": ("Zen Antique", 400),
        "name": ("Shippori Antique B1", 400),
        "lyric": ("Shippori Mincho B1", 500),
        "latin": ("Cormorant Garamond", 600),
    },
    "academy-prestige": {
        "title": ("Kaisei Decol", 700),
        "name": ("Shippori Mincho B1", 700),
        "lyric": ("Shippori Mincho B1", 600),
        "latin": ("Great Vibes", 400),
    },
    "deep-sea-abyss": {
        "title": ("Zen Old Mincho", 700),
        "name": ("Shippori Mincho B1", 600),
        "lyric": ("Klee One", 600),
        "latin": ("Cormorant Garamond", 500),
    },
    "sakura-pastel-spring": {
        "title": ("Kiwi Maru", 500),
        "name": ("M PLUS Rounded 1c", 800),
        "lyric": ("Kiwi Maru", 500),
        "latin": ("Great Vibes", 400),
    },
    "monochrome-ink": {
        "title": ("Yuji Syuku", 400),
        "name": ("Zen Antique", 400),
        "lyric": ("Shippori Mincho B1", 600),
        "latin": ("Cormorant Garamond", 600),
    },
    "sunset-rooftop": {
        "title": ("Kaisei Opti", 700),
        "name": ("Kiwi Maru", 500),
        "lyric": ("Klee One", 600),
        "latin": ("Cormorant Garamond", 600),
    },
}


def collect_storyboard_chars(data: dict) -> str:
    """Collect every unique character referenced in storyboard.json so Google Fonts subsets 100% of needed CJK+Latin glyphs."""
    chunks: list[str] = [
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,!?:-—―「」『』、。・CV.0123456789/ "
    ]

    def walk(obj) -> None:
        if isinstance(obj, str):
            chunks.append(obj)
        elif isinstance(obj, list):
            for x in obj:
                walk(x)
        elif isinstance(obj, dict):
            for k, v in obj.items():
                if k in ("asset", "bgAsset", "src", "id", "layout", "theme", "filter", "type", "position", "variant"):
                    continue
                walk(v)

    walk(data)
    unique = sorted(set("".join(chunks)))
    return "".join(unique)


def download_google_font_ttf(family: str, weight: int, out_dir: Path, text_chars: str) -> Path:
    """Fetch a fast TTF from Google Fonts containing 100% of the storyboard's CJK + Latin glyphs via &text=."""
    params = {"family": f"{family}:{weight}"}
    if text_chars:
        params["text"] = text_chars
    url = f"https://fonts.googleapis.com/css?{urllib.parse.urlencode(params)}"
    req = urllib.request.Request(url, headers={"User-Agent": "Python-urllib/3.12"})
    with urllib.request.urlopen(req, timeout=25) as resp:
        css = resp.read().decode("utf-8", errors="ignore")

    m = re.search(r"url\((https://fonts\.gstatic\.com/[^)'\"]+)\)", css)
    if not m:
        raise RuntimeError(f"Could not locate font file URL in Google Fonts CSS for '{family}:{weight}'")
    font_url = m.group(1)
    parsed_ext = Path(urllib.parse.urlparse(font_url).path).suffix
    ext = parsed_ext if parsed_ext in (".ttf", ".otf", ".woff2", ".woff") else ".ttf"
    safe = re.sub(r"[^A-Za-z0-9]+", "_", family).strip("_")
    out_path = out_dir / f"{safe}_{weight}{ext}"
    req_f = urllib.request.Request(font_url, headers={"User-Agent": "Python-urllib/3.12"})
    with urllib.request.urlopen(req_f, timeout=45) as fresp:
        out_path.write_bytes(fresp.read())
    return out_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Fetch curated SIL OFL Japanese Galgame fonts from Google Fonts.")
    parser.add_argument("project_dir", nargs="?", default=None, help="Target PV project directory")
    parser.add_argument("--theme", choices=list(THEME_WEB_FONTS.keys()), default=None, help="Theme preset")
    parser.add_argument("--list", action="store_true", help="List built-in cloud font mappings")
    args = parser.parse_args()

    if args.list:
        for theme, mapping in THEME_WEB_FONTS.items():
            summary = ", ".join(f"{r}={fam}:{w}" for r, (fam, w) in mapping.items())
            print(f"{theme:18s} -> {summary}")
        return

    if not args.project_dir:
        parser.error("Provide <project_dir> or use --list.")

    proj = Path(args.project_dir).resolve()
    sb_path = proj / "storyboard.json"
    data = json.loads(sb_path.read_text(encoding="utf-8")) if sb_path.exists() else {}
    theme = args.theme or data.get("meta", {}).get("theme") or "taisho-sakura"
    if theme == "moe-2010s":
        theme = "pure-moe-2010s"
    elif theme == "editorial-2020s":
        theme = "cinematic-2020s"
    if theme not in THEME_WEB_FONTS:
        raise SystemExit(f"Unsupported theme: {theme}")

    fonts_dir = proj / "assets" / "fonts"
    fonts_dir.mkdir(parents=True, exist_ok=True)
    mapping = THEME_WEB_FONTS[theme]
    fonts_cfg = data.setdefault("meta", {}).setdefault("fonts", {}) if sb_path.exists() else {}

    text_chars = collect_storyboard_chars(data) if data else ""
    downloaded_cache: dict[tuple[str, int], Path] = {}
    for role, (fam, weight) in mapping.items():
        key = (fam, weight)
        if key not in downloaded_cache:
            print(f"Downloading {fam} (weight {weight})...")
            downloaded_cache[key] = download_google_font_ttf(fam, weight, fonts_dir, text_chars)
        fpath = downloaded_cache[key]
        rel = f"assets/fonts/{fpath.name}"
        css_family = f"WebFont_{role}_{fpath.stem}"
        fonts_cfg[role] = {"family": css_family, "src": rel}
        print(f"  Bound role '{role}' -> {fam} ({rel}, {fpath.stat().st_size / 1024:.0f} KB)")

    if sb_path.exists():
        sb_text = json.dumps(data, ensure_ascii=False, indent=2)
        sb_path.write_text(sb_text, encoding="utf-8")
        (proj / "storyboard-inline.js").write_text(f"window.__INLINE_STORYBOARD__ = {sb_text};\n", encoding="utf-8")
        print(f"Updated storyboard.json & storyboard-inline.js for theme '{theme}'.")


if __name__ == "__main__":
    main()
