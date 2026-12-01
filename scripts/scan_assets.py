#!/usr/bin/env python3
"""Scan CG/sprite directories, extract metadata, and generate gridded contact sheets for visual inspection."""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".bmp"}


def dominant_color_hex(img: Image.Image) -> tuple[str, float]:
    small = img.convert("RGB").resize((64, 36))
    arr = np.asarray(small, dtype=np.float32)
    mean_rgb = arr.mean(axis=(0, 1))
    luma = float(0.299 * mean_rgb[0] + 0.587 * mean_rgb[1] + 0.114 * mean_rgb[2]) / 255.0
    hex_color = "#{:02x}{:02x}{:02x}".format(
        int(np.clip(mean_rgb[0], 0, 255)),
        int(np.clip(mean_rgb[1], 0, 255)),
        int(np.clip(mean_rgb[2], 0, 255)),
    )
    return hex_color, round(luma, 3)


def make_contact_sheets(items: list[dict], sheet_base: Path, cols: int = 3, per_sheet: int = 9) -> list[str]:
    sheet_base.parent.mkdir(parents=True, exist_ok=True)
    tile_w, tile_h = 480, 270
    label_h = 44
    pad = 18
    saved = []

    try:
        font = ImageFont.truetype("C:/Windows/Fonts/consola.ttf", 18)
        small_font = ImageFont.truetype("C:/Windows/Fonts/consola.ttf", 14)
    except Exception:
        font = ImageFont.load_default()
        small_font = font

    total_sheets = max(1, math.ceil(len(items) / per_sheet))
    for s_idx in range(total_sheets):
        chunk = items[s_idx * per_sheet : (s_idx + 1) * per_sheet]
        rows = max(1, math.ceil(len(chunk) / cols))
        sheet_w = cols * tile_w + (cols + 1) * pad
        sheet_h = rows * (tile_h + label_h) + (rows + 1) * pad
        canvas = Image.new("RGB", (sheet_w, sheet_h), (18, 20, 26))
        draw = ImageDraw.Draw(canvas, "RGBA")

        for idx, item in enumerate(chunk):
            r = idx // cols
            c = idx % cols
            x0 = pad + c * (tile_w + pad)
            y0 = pad + r * (tile_h + label_h + pad)

            with Image.open(item["absPath"]) as raw:
                im = raw.convert("RGB")
                im.thumbnail((tile_w, tile_h), Image.Resampling.LANCZOS)
                ox = x0 + (tile_w - im.width) // 2
                oy = y0 + (tile_h - im.height) // 2
                draw.rectangle([x0, y0, x0 + tile_w, y0 + tile_h], fill=(10, 11, 15))
                canvas.paste(im, (ox, oy))

            # Draw subtle 0.25 / 0.50 / 0.75 focal guide grid
            for frac in (0.25, 0.5, 0.75):
                gx = int(x0 + tile_w * frac)
                gy = int(y0 + tile_h * frac)
                color = (255, 220, 80, 120) if frac == 0.5 else (255, 255, 255, 65)
                draw.line([(gx, y0), (gx, y0 + tile_h)], fill=color, width=1)
                draw.line([(x0, gy), (x0 + tile_w, gy)], fill=color, width=1)

            draw.rectangle([x0, y0, x0 + tile_w, y0 + tile_h], outline=(90, 100, 120, 180), width=1)
            label = f"[{item['index']:02d}] {item['name']} ({item['width']}x{item['height']})"
            draw.text((x0 + 4, y0 + tile_h + 6), label[:52], fill=(240, 242, 248), font=font)
            sub = f"avg:{item['avgColor']} luma:{item['luma']} focal:{item['focal']}"
            draw.text((x0 + 4, y0 + tile_h + 26), sub, fill=(155, 165, 185), font=small_font)

        out_path = (
            sheet_base
            if total_sheets == 1
            else sheet_base.with_name(f"{sheet_base.stem}-{s_idx + 1:02d}{sheet_base.suffix}")
        )
        canvas.save(out_path)
        saved.append(str(out_path))
    return saved


def main() -> None:
    parser = argparse.ArgumentParser(description="Scan CG/sprite directory and build manifest + contact sheet.")
    parser.add_argument("assets_dir", help="Directory containing CG/sprite/background images")
    parser.add_argument("--out", required=True, help="Output asset-manifest.json path")
    parser.add_argument("--sheet", required=True, help="Output contact sheet PNG path")
    parser.add_argument("--rel-base", default=None, help="Base directory for relative paths in manifest")
    args = parser.parse_args()

    assets_dir = Path(args.assets_dir).resolve()
    rel_base = Path(args.rel_base).resolve() if args.rel_base else assets_dir
    files = sorted(
        [p for p in assets_dir.rglob("*") if p.is_file() and p.suffix.lower() in IMAGE_EXTS]
    )
    if not files:
        raise SystemExit(f"No image files found in {assets_dir}")

    items = []
    for idx, f in enumerate(files, start=1):
        with Image.open(f) as im:
            w, h = im.size
            has_alpha = im.mode in ("RGBA", "LA") or ("transparency" in im.info)
            avg_hex, luma = dominant_color_hex(im)
        try:
            rel = f.relative_to(rel_base).as_posix()
        except ValueError:
            rel = f.name
        items.append(
            {
                "index": idx,
                "name": f.name,
                "relPath": rel,
                "absPath": str(f),
                "width": w,
                "height": h,
                "aspect": round(w / max(1, h), 3),
                "hasAlpha": has_alpha,
                "avgColor": avg_hex,
                "luma": luma,
                "focal": [0.5, 0.38],
                "mood": "neutral",
                "role": "sprite" if (has_alpha and h >= w) else "cg",
                "notes": "",
            }
        )

    out_json = Path(args.out).resolve()
    out_json.parent.mkdir(parents=True, exist_ok=True)
    out_json.write_text(json.dumps({"sourceDir": str(assets_dir), "assets": items}, ensure_ascii=False, indent=2), encoding="utf-8")

    sheets = make_contact_sheets(items, Path(args.sheet).resolve())
    print(f"Scanned {len(items)} images -> {out_json}")
    for s in sheets:
        print(f"Contact sheet saved -> {s}")


if __name__ == "__main__":
    main()
