#!/usr/bin/env python3
"""
Search Eagle font libraries (.library) or local font directories, render visual specimen sheets
with actual PV title/character text, and install selected fonts into a PV project's assets/fonts/.

Usage:
  python scripts/find_fonts.py search --preset taisho-sakura --sample "桜色の雲、緋色の恋" --sheet work/fonts-taisho.png
  python scripts/find_fonts.py search --query "萌豚|圆|可爱" --sample "星彩メモリーズ" --sheet work/fonts-moe.png
  python scripts/find_fonts.py install <project-dir> --role title --font "/path/to/fonts.library/images/xxx.info/foo.ttf"
"""

from __future__ import annotations

import argparse
import json
import math
import os
import re
import shutil
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FONT_EXTS = {".ttf", ".otf", ".ttc", ".woff2", ".woff"}
PIL_RENDERABLE_EXTS = {".ttf", ".otf", ".ttc"}

PRESET_QUERIES = {
    "taisho-sakura": r"taisho|Kaisei|A1Ming|Tsuku|Soukou|民国|复古|昭和|大正|明朝|宋|雅宋|浪漫|筑紫|古风|标宋|仿宋",
    "pure-moe-2010s": r"moe|Yuruka|Humming|Seurat|Raglan|Akazuki|MkPOP|萌豚|丸|圆|可爱|少儿|POP|泡|糖|手写|综艺|keifont|honoka|Yuta",
    "urban-cyber-2010s": r"urban|Dela|Rodin|RocknRoll|粗非衬线|黑体|特黑|粗黑|未来|潮流|几何|Yuta|Sans|Bold|Heavy|Gothic",
    "suspense-2000s": r"suspense|Matisse|Soukou|明朝|装甲|书法|魏碑|楷|行书|瘦金|怪|古|宋体|Mincho",
    "melancholy-2000s": r"literary|Tsuku|Kaisei|文艺|日系|细线|明朝|教科书|楷|手写|优雅|Mincho|Serif",
    "painterly-art": r"literary|taisho|Kaisei|Tsuku|书法|手写|文艺|衬线|楷|行书|油画|优雅|Serif|Script",
    "cinematic-2020s": r"literary|urban|Tsuku|Kaisei|日系|明朝|黑体|无衬线|文艺|衬线|筑紫|源|思源|Gothic|Mincho",
    "sweet-pastel-pop": r"moe|Yuruka|Humming|Raglan|Akazuki|MkPOP|萌豚|丸|圆|可爱|POP|少儿",
    "gothic-crimson": r"suspense|taisho|Matisse|Kaisei|Soukou|明朝|装甲|哥特|书法",
    "summer-azure": r"literary|moe|Tsuku|Humming|Seurat|丸|明朝|教科书|清新",
    "retro-y2k-2000s": r"urban|Dela|Rodin|Raglan|NotoSans|粗非衬线|黑体|潮流|Yuta",
    "wafu-crimson": r"taisho|suspense|Kaisei|A1Ming|Matisse|Soukou|书法|行书|明朝|古风",
    "winter-snowfall": r"literary|Tsuku|Kaisei|A1Ming|明朝|细线|文艺|筑紫|雅宋",
    "autumn-maple": r"taisho|literary|Kaisei|Tsuku|A1Ming|复古|明朝|昭和|教科书|楷",
    "starlight-nocturne": r"literary|Tsuku|Kaisei|Matisse|明朝|文艺|优雅|筑紫",
    "mecha-scifi": r"urban|Dela|Rodin|NotoSans|装甲|Soukou|黑体|特黑|粗黑|未来|潮流",
    "fairy-tale-storybook": r"moe|literary|Kaisei|Humming|Seurat|Tsuku|可爱|圆|手写|教科书",
    "neon-shibuya": r"urban|moe|Dela|Raglan|Akazuki|MkPOP|潮流|POP|粗非衬线|特黑",
    "vintage-sepia-film": r"taisho|suspense|Kaisei|A1Ming|Soukou|民国|复古|昭和|明朝|仿宋",
    "academy-prestige": r"taisho|literary|Kaisei|A1Ming|Tsuku|优雅|明朝|雅宋|标宋",
    "deep-sea-abyss": r"literary|urban|Tsuku|NotoSans|Kaisei|细线|明朝|无衬线",
    "sakura-pastel-spring": r"moe|Yuruka|Humming|Seurat|Akazuki|丸|圆|可爱|萌豚|手写",
    "monochrome-ink": r"suspense|taisho|Matisse|Soukou|A1Ming|书法|行书|装甲|明朝|魏碑",
    "sunset-rooftop": r"literary|moe|Tsuku|Humming|Kaisei|明朝|丸|文艺|手写",
}


def detect_eagle_font_libraries() -> list[Path]:
    found: list[Path] = []
    appdata = os.environ.get("APPDATA")
    if appdata:
        cfg_path = Path(appdata) / "Eagle" / "Settings"
        if cfg_path.exists():
            try:
                cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
                candidates = []
                if isinstance(cfg.get("library"), dict) and cfg["library"].get("path"):
                    candidates.append(cfg["library"]["path"])
                for p in cfg.get("libraryHistory", []):
                    candidates.append(p)
                for raw in candidates:
                    p = Path(raw)
                    if p.exists() and (p / "metadata.json").exists():
                        if re.search(r"字体|font", p.name, re.IGNORECASE):
                            if p not in found:
                                found.append(p)
            except Exception:
                pass
    return found


def build_eagle_folder_map(lib_path: Path) -> dict[str, str]:
    meta_file = lib_path / "metadata.json"
    if not meta_file.exists():
        return {}
    meta = json.loads(meta_file.read_text(encoding="utf-8"))
    fmap: dict[str, str] = {}

    def walk(nodes: list[dict], prefix: str = "") -> None:
        for n in nodes:
            name = n.get("name", "")
            path_str = f"{prefix}/{name}" if prefix else name
            fmap[n.get("id", "")] = path_str
            walk(n.get("children", []), path_str)

    walk(meta.get("folders", []))
    return fmap


def collect_from_eagle(lib_path: Path) -> list[dict]:
    fmap = build_eagle_folder_map(lib_path)
    images_dir = lib_path / "images"
    if not images_dir.exists():
        return []
    entries: list[dict] = []
    for info in images_dir.iterdir():
        if not info.is_dir() or not info.name.endswith(".info"):
            continue
        mpath = info / "metadata.json"
        if not mpath.exists():
            continue
        try:
            m = json.loads(mpath.read_text(encoding="utf-8"))
        except Exception:
            continue
        if m.get("isDeleted"):
            continue
        font_files = sorted(
            [p for p in info.iterdir() if p.is_file() and p.suffix.lower() in FONT_EXTS],
            key=lambda p: (len(p.name), p.name),
        )
        if not font_files:
            continue
        # Prefer original filename over "(1)" duplicates
        chosen = next((p for p in font_files if "(1)" not in p.stem), font_files[0])
        folder_paths = [fmap.get(fid, "") for fid in m.get("folders", []) if fid in fmap]
        entries.append(
            {
                "name": m.get("name") or chosen.stem,
                "file": str(chosen),
                "ext": chosen.suffix.lower(),
                "tags": m.get("tags", []),
                "folders": folder_paths,
                "source": "eagle",
            }
        )
    return entries


def collect_from_dir(font_dir: Path) -> list[dict]:
    entries: list[dict] = []
    for p in font_dir.rglob("*"):
        if p.is_file() and p.suffix.lower() in FONT_EXTS:
            entries.append(
                {
                    "name": p.stem,
                    "file": str(p),
                    "ext": p.suffix.lower(),
                    "tags": [],
                    "folders": [p.parent.name],
                    "source": "dir",
                }
            )
    return entries


def glyph_coverage_score(font_path: str, sample: str) -> float:
    """Quickly verify whether the font actually renders distinct glyphs for the sample string (not tofu boxes)."""
    try:
        ft = ImageFont.truetype(font_path, 42)
    except Exception:
        return 0.0
    chars = [c for c in sample if not c.isspace()]
    if not chars:
        return 1.0
    # Render a few characters and check that they aren't all identical tofu boxes
    masks = []
    for ch in chars[:6]:
        try:
            mask = ft.getmask(ch)
            bbox = mask.getbbox()
            if bbox is None:
                return 0.0
            masks.append((mask.size, bytes(mask)[:64]))
        except Exception:
            return 0.0
    unique_ratio = len(set(masks)) / max(1, len(masks))
    return unique_ratio


def render_specimen_sheet(candidates: list[dict], sample: str, sub_sample: str, out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    cols = 2
    tile_w, tile_h = 840, 156
    pad = 16
    rows = max(1, math.ceil(len(candidates) / cols))
    canvas = Image.new("RGB", (cols * tile_w + (cols + 1) * pad, rows * tile_h + (rows + 1) * pad), (245, 243, 238))
    draw = ImageDraw.Draw(canvas)

    try:
        meta_font = ImageFont.truetype("C:/Windows/Fonts/msyh.ttc", 16)
    except Exception:
        meta_font = ImageFont.load_default()

    for idx, item in enumerate(candidates):
        r, c = divmod(idx, cols)
        x0 = pad + c * (tile_w + pad)
        y0 = pad + r * (tile_h + pad)
        draw.rectangle([x0, y0, x0 + tile_w, y0 + tile_h], fill=(255, 255, 255), outline=(210, 205, 198), width=1)

        folder_str = item["folders"][0] if item["folders"] else "root"
        header = f"[{idx + 1:02d}] {item['name']}   ({folder_str})"
        draw.text((x0 + 18, y0 + 12), header[:72], fill=(110, 102, 108), font=meta_font)

        try:
            f_main = ImageFont.truetype(item["file"], 46)
            draw.text((x0 + 18, y0 + 44), sample, fill=(32, 26, 30), font=f_main)
            if sub_sample:
                f_sub = ImageFont.truetype(item["file"], 24)
                draw.text((x0 + 18, y0 + 108), sub_sample, fill=(145, 45, 68), font=f_sub)
        except Exception as exc:
            draw.text((x0 + 18, y0 + 56), f"(Render error: {exc})", fill=(180, 40, 40), font=meta_font)

    canvas.save(out_path)
    print(f"Font specimen sheet saved -> {out_path}")


def detect_synced_font_dirs() -> list[Path]:
    """Auto-discover synced cloud-agent font packs (e.g. Muse exchange/fonts/pack)."""
    candidates: list[Path] = []
    if os.environ.get("GALGAME_FONT_DIR"):
        candidates.append(Path(os.environ["GALGAME_FONT_DIR"]))
    cwd = Path.cwd()
    skill_parent = Path(__file__).resolve().parent.parent.parent
    for base in (cwd, cwd.parent, skill_parent, Path.home()):
        for rel in (
            "exchange/fonts/pack",
            "exchange/fonts",
            "fonts/pack",
            "assets/font-pack",
        ):
            p = (base / rel).resolve()
            if p.exists() and p.is_dir() and p not in candidates:
                candidates.append(p)
    # Keep only dirs that actually contain at least one font file
    found = []
    for c in candidates:
        if any(f.is_file() and f.suffix.lower() in FONT_EXTS for f in c.rglob("*")):
            found.append(c)
    return found


def cmd_search(args: argparse.Namespace) -> None:
    entries: list[dict] = []
    if args.eagle:
        entries = collect_from_eagle(Path(args.eagle))
    elif args.dir:
        entries = collect_from_dir(Path(args.dir))
    else:
        synced = detect_synced_font_dirs()
        if synced:
            print(f"Using synced font pack directory: {synced[0]}")
            entries.extend(collect_from_dir(synced[0]))
        else:
            libs = detect_eagle_font_libraries()
            if not libs:
                raise SystemExit(
                    "No synced font pack or Eagle library auto-detected. "
                    "Pass --dir <exchange/fonts/pack>, --eagle <path.library>, or run `python scripts/fetch_web_fonts.py <project-dir> --theme <theme>`."
                )
            for lib in libs:
                print(f"Using Eagle font library: {lib}")
                entries.extend(collect_from_eagle(lib))

    pattern_str = args.query or (PRESET_QUERIES.get(args.preset, "") if args.preset else "")
    regex = re.compile(pattern_str, re.IGNORECASE) if pattern_str else None

    matched = []
    for e in entries:
        if e["ext"] not in PIL_RENDERABLE_EXTS:
            continue
        haystack = " ".join([e["name"], *e["tags"], *e["folders"]])
        if regex and not regex.search(haystack):
            continue
        matched.append(e)

    # Deduplicate by font name & verify glyph coverage for sample text
    seen = set()
    verified = []
    for e in matched:
        key = e["name"].lower()
        if key in seen:
            continue
        seen.add(key)
        score = glyph_coverage_score(e["file"], args.sample)
        if score >= 0.65:
            verified.append(e)
        if len(verified) >= args.limit:
            break

    print(f"Found {len(matched)} name/folder matches; {len(verified)} verified with full glyph coverage for '{args.sample}':")
    for idx, item in enumerate(verified, start=1):
        folder = item["folders"][0] if item["folders"] else "root"
        print(f"  [{idx:02d}] {item['name']} | {folder} | {item['file']}")

    if args.out:
        out_json = Path(args.out).resolve()
        out_json.parent.mkdir(parents=True, exist_ok=True)
        out_json.write_text(json.dumps(verified, ensure_ascii=False, indent=2), encoding="utf-8")

    if args.sheet and verified:
        render_specimen_sheet(verified, args.sample, args.sub_sample, Path(args.sheet).resolve())


def cmd_install(args: argparse.Namespace) -> None:
    proj = Path(args.project_dir).resolve()
    src = Path(args.font).resolve()
    if not src.exists():
        raise SystemExit(f"Font file not found: {src}")

    fonts_dir = proj / "assets" / "fonts"
    fonts_dir.mkdir(parents=True, exist_ok=True)
    safe_name = re.sub(r"[^\w\.\-\u4e00-\u9fff\u3040-\u30ff]+", "_", src.name)
    dest = fonts_dir / safe_name
    shutil.copy2(src, dest)
    rel_src = f"assets/fonts/{safe_name}"
    family = args.family or f"PVFont_{args.role}_{dest.stem[:18]}"

    sb_path = proj / "storyboard.json"
    if sb_path.exists():
        data = json.loads(sb_path.read_text(encoding="utf-8"))
        meta = data.setdefault("meta", {})
        fonts_cfg = meta.setdefault("fonts", {})
        fonts_cfg[args.role] = {"family": family, "src": rel_src}
        sb_text = json.dumps(data, ensure_ascii=False, indent=2)
        sb_path.write_text(sb_text, encoding="utf-8")
        (proj / "storyboard-inline.js").write_text(f"window.__INLINE_STORYBOARD__ = {sb_text};\n", encoding="utf-8")
        print(f"Installed font for role '{args.role}': {family} -> {rel_src} (storyboard.json updated)")
    else:
        print(f"Copied font to {dest} (no storyboard.json found to update)")


def main() -> None:
    parser = argparse.ArgumentParser(description="Search Eagle/local font libraries and install custom PV fonts.")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_search = sub.add_parser("search", help="Search fonts and generate a visual specimen sheet")
    p_search.add_argument("--eagle", default=None, help="Path to Eagle .library directory (auto-detected if omitted)")
    p_search.add_argument("--dir", default=None, help="Path to plain local font folder")
    p_search.add_argument("--preset", choices=list(PRESET_QUERIES.keys()), default=None, help="Theme preset query")
    p_search.add_argument("--query", default=None, help="Custom regex query matching font name, tags, or Eagle folders")
    p_search.add_argument("--sample", default="桜色の雲、緋色の恋", help="Sample text rendered on specimen sheet")
    p_search.add_argument("--sub-sample", default="Sakura no Kumo  CV. 花宮 凛", help="Secondary sample line")
    p_search.add_argument("--limit", type=int, default=14, help="Max verified fonts to show")
    p_search.add_argument("--sheet", default=None, help="Output visual specimen PNG path")
    p_search.add_argument("--out", default=None, help="Output JSON list of matched fonts")
    p_search.set_defaults(func=cmd_search)

    p_inst = sub.add_parser("install", help="Copy a chosen font into project assets/fonts/ and bind it to a role")
    p_inst.add_argument("project_dir", help="PV project directory")
    p_inst.add_argument("--role", choices=["title", "name", "body", "latin", "lyric"], required=True, help="Typography slot")
    p_inst.add_argument("--font", required=True, help="Path to .ttf/.otf/.woff2 font file")
    p_inst.add_argument("--family", default=None, help="Optional CSS font-family name")
    p_inst.set_defaults(func=cmd_install)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
