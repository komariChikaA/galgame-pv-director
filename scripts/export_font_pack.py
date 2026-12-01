#!/usr/bin/env python3
"""
Export a compact, multi-era Galgame font pack (plus lightweight full Eagle catalog JSON)
into a cloud-synced folder (such as your Muse `exchange/fonts/` directory).

Usage:
  # Export a curated ~18-font multi-era starter pack + full Eagle catalog index:
  python scripts/export_font_pack.py --out "E:/path/to/exchange/fonts" --curated --catalog

  # Export specific requested fonts on demand from Eagle into your exchange pack:
  python scripts/export_font_pack.py --out "E:/path/to/exchange/fonts" --names "FOT-MatissePro-EB" "FOT-YurukaStd-UB"
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from find_fonts import collect_from_eagle, detect_eagle_font_libraries, glyph_coverage_score, render_specimen_sheet

# Curated multi-era targets (prioritizing full JP + CN CJK coverage)
CURATED_SLOTS = [
    ("taisho", r"KaiseiDecol-Bold|A-OTF-A1MingChaoStd-Bold|FOT-TsukuCOldMinPr6|SoukouMincho", "桜色の雲、星彩メモリーズ", 4),
    ("moe", r"FOT-YurukaStd-UB|FOT-HummingProN-E|FOT-SeuratProN-B|FOT-RaglanStd-UB|AkazukiPOP|851MkPOP", "桜色の雲、星彩メモリーズ", 5),
    ("urban", r"DelaGothicOne|HGSoeiKakugothicUB|FOT-Rodin|NotoSansJP-Black|RocknRollOne", "桜色の雲、星彩メモリーズ", 3),
    ("suspense", r"FOT-MatissePro-EB|FOT-MatissePro-B|FOT-MatissePro-DB|装甲明朝", "桜色の雲、星彩メモリーズ", 3),
    ("literary", r"KaiseiDecol-Medium|KaiseiDecol-Regular|方正标雅宋_GBK|FOT-Tsuku", "桜色の雲、星彩メモリーズ", 3),
]


def safe_filename(name: str) -> str:
    return re.sub(r"[^\w\.\-\u4e00-\u9fff\u3040-\u30ff]+", "_", name)


def main() -> None:
    parser = argparse.ArgumentParser(description="Export Eagle fonts & catalog into a cloud-synced exchange folder.")
    parser.add_argument("--out", required=True, help="Target exchange fonts directory (e.g., <exchange>/fonts)")
    parser.add_argument("--eagle", default=None, help="Explicit Eagle .library path (auto-detected if omitted)")
    parser.add_argument("--curated", action="store_true", help="Export curated multi-era Galgame starter pack")
    parser.add_argument("--catalog", action="store_true", help="Export lightweight eagle-catalog.json (names/folders/tags only)")
    parser.add_argument("--names", nargs="*", default=[], help="Specific font names/regexes to export on demand")
    args = parser.parse_args()

    if not (args.curated or args.catalog or args.names):
        parser.error("Specify at least one of --curated, --catalog, or --names.")

    libs = [Path(args.eagle)] if args.eagle else detect_eagle_font_libraries()
    if not libs:
        raise SystemExit("No Eagle font library found. Pass --eagle <path/to/字体.library>.")

    entries: list[dict] = []
    for lib in libs:
        print(f"Scanning Eagle library: {lib}")
        entries.extend(collect_from_eagle(lib))

    out_root = Path(args.out).resolve()
    pack_dir = out_root / "pack"
    out_root.mkdir(parents=True, exist_ok=True)

    exported: list[dict] = []
    seen_files = set()

    def copy_entry(entry: dict, subdir: str) -> None:
        src = Path(entry["file"])
        if str(src) in seen_files or not src.exists():
            return
        seen_files.add(str(src))
        dest_dir = pack_dir / subdir
        dest_dir.mkdir(parents=True, exist_ok=True)
        dest = dest_dir / safe_filename(src.name)
        shutil.copy2(src, dest)
        exported.append(
            {
                "name": entry["name"],
                "category": subdir,
                "file": str(dest),
                "relPath": f"pack/{subdir}/{dest.name}",
                "folders": [subdir],
                "sizeKB": round(dest.stat().st_size / 1024, 1),
            }
        )

    if args.curated:
        for cat, pat, sample, limit in CURATED_SLOTS:
            rx = re.compile(pat, re.IGNORECASE)
            picked = 0
            seen_names = set()
            for e in entries:
                if e["ext"] not in (".ttf", ".otf", ".ttc"):
                    continue
                hay = " ".join([e["name"], *e["folders"], *e["tags"]])
                if not rx.search(hay):
                    continue
                key = e["name"].lower()
                if key in seen_names:
                    continue
                if glyph_coverage_score(e["file"], sample) < 0.65:
                    continue
                seen_names.add(key)
                copy_entry(e, cat)
                picked += 1
                if picked >= limit:
                    break
            print(f"  Category '{cat}': exported {picked} fonts")

    if args.names:
        for q in args.names:
            rx = re.compile(q, re.IGNORECASE)
            matches = [e for e in entries if rx.search(e["name"]) and e["ext"] in (".ttf", ".otf", ".ttc")]
            if not matches:
                print(f"  WARN: No Eagle font matched '{q}'")
                continue
            copy_entry(matches[0], "requested")
            print(f"  Exported requested font: {matches[0]['name']}")

    if exported:
        total_mb = sum(x["sizeKB"] for x in exported) / 1024
        manifest_path = out_root / "pack-manifest.json"
        manifest_path.write_text(
            json.dumps({"totalFonts": len(exported), "totalMB": round(total_mb, 2), "fonts": exported}, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        render_specimen_sheet(
            exported,
            "桜色の雲、星彩メモリーズ",
            "Sakura no Kumo  CV. 花宮 凛",
            out_root / "pack-specimen.png",
        )
        print(f"Exported {len(exported)} fonts ({total_mb:.1f} MB) -> {pack_dir}")

    if args.catalog:
        light = [
            {
                "name": e["name"],
                "ext": e["ext"],
                "folders": e["folders"],
                "tags": e["tags"],
            }
            for e in entries
        ]
        cat_path = out_root / "eagle-catalog.json"
        cat_path.write_text(json.dumps({"total": len(light), "fonts": light}, ensure_ascii=False), encoding="utf-8")
        print(f"Exported lightweight Eagle catalog ({len(light)} fonts, {cat_path.stat().st_size / 1024:.0f} KB) -> {cat_path}")


if __name__ == "__main__":
    main()
