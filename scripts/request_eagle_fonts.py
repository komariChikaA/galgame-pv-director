#!/usr/bin/env python3
"""
Cloud-Agent (Muse) Font Request Client over Syncthing `exchange/fonts/`.

Allows a cloud agent to request either:
  - `--mode specimen`: ask the user's local Eagle bridge to render a visual specimen PNG of matching fonts
  - `--mode fetch`:    ask the user's local Eagle bridge to copy specific .ttf/.otf font files into `exchange/fonts/pack/requested/`

And optionally wait for Syncthing to deliver the response JSON & files!

Usage:
  # 1. Request a visual specimen sheet from the user's 5,000+ Eagle fonts:
  python scripts/request_eagle_fonts.py --mode specimen --query "筑紫|Tsuku|ほのか" --sample "桜色の雲、緋色の恋" --limit 8 --wait 45

  # 2. Fetch specific chosen font files into exchange/fonts/pack/requested/:
  python scripts/request_eagle_fonts.py --mode fetch --names "FOT-TsukuBMinPr6-B" "FOT-MatissePro-B" --wait 45

  # 3. Fetch AND immediately install into a PV project:
  python scripts/request_eagle_fonts.py --mode fetch --names "FOT-TsukuBMinPr6-B" --install-to <project-dir> --role title --wait 45
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import time
import uuid
from pathlib import Path


def detect_exchange_fonts_root(explicit_exchange: str | None) -> Path:
    if explicit_exchange:
        p = Path(explicit_exchange).resolve()
        return p if p.name.lower() == "fonts" else (p / "fonts")
    if os.environ.get("GALGAME_EXCHANGE_DIR"):
        return Path(os.environ["GALGAME_EXCHANGE_DIR"]).resolve() / "fonts"

    cwd = Path.cwd()
    skill_parent = Path(__file__).resolve().parent.parent.parent
    for base in (skill_parent, cwd, cwd.parent, Path.home()):
        for rel in ("fonts", "exchange/fonts"):
            cand = (base / rel).resolve()
            if (cand / "pack").exists() or (cand / "eagle-catalog.json").exists() or (cand / "requests").exists():
                return cand
    raise SystemExit("Could not locate synced exchange/fonts directory. Pass --exchange <path/to/exchange>.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Request fonts or specimens from local Eagle via Syncthing exchange.")
    parser.add_argument("--exchange", default=None, help="Path to exchange root (or exchange/fonts). Auto-detected if omitted.")
    parser.add_argument("--mode", choices=["fetch", "specimen"], default="fetch", help="Request mode")
    parser.add_argument("--names", nargs="*", default=[], help="Exact or partial font names (from eagle-catalog.json)")
    parser.add_argument("--query", default=None, help="Regex query matching Eagle font names, folders, or tags")
    parser.add_argument("--sample", default="", help="Sample text for glyph coverage check / specimen rendering")
    parser.add_argument("--sub-sample", default="Sakura no Kumo  CV. 花宮 凛", help="Secondary line for specimen sheet")
    parser.add_argument("--limit", type=int, default=None, help="Max matched fonts")
    parser.add_argument("--wait", type=float, default=60.0, help="Seconds to wait for Syncthing response (0 = don't wait)")
    parser.add_argument("--install-to", default=None, help="Optional PV project dir to auto-install the first fetched font")
    parser.add_argument("--role", choices=["title", "name", "body", "latin", "lyric"], default="title", help="Font slot for --install-to")
    args = parser.parse_args()

    if not args.names and not args.query:
        parser.error("Provide --names and/or --query.")

    fonts_root = detect_exchange_fonts_root(args.exchange)
    req_dir = fonts_root / "requests"
    res_dir = fonts_root / "responses"
    req_dir.mkdir(parents=True, exist_ok=True)
    res_dir.mkdir(parents=True, exist_ok=True)

    req_id = f"req_{time.strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:6]}"
    payload = {
        "id": req_id,
        "mode": args.mode,
        "names": args.names,
        "query": args.query,
        "sample": args.sample,
        "subSample": args.sub_sample,
        "limit": args.limit or (10 if args.mode == "specimen" else max(1, len(args.names) or 3)),
        "requestedAt": time.strftime("%Y-%m-%dT%H:%M:%S"),
    }

    req_path = req_dir / f"{req_id}.json"
    tmp_path = req_dir / f"{req_id}.json.tmp"
    tmp_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp_path, req_path)
    print(f"Submitted font request -> {req_path}")

    if args.wait <= 0:
        print(f"Not waiting (--wait 0). Poll {res_dir / (req_id + '.json')} later.")
        return

    res_path = res_dir / f"{req_id}.json"
    deadline = time.time() + args.wait
    print(f"Waiting up to {args.wait:.0f}s for local Eagle bridge via Syncthing...")
    while time.time() < deadline:
        if res_path.exists():
            # Wait briefly to ensure Syncthing finished writing any companion files
            time.sleep(0.4)
            try:
                res = json.loads(res_path.read_text(encoding="utf-8"))
            except Exception:
                time.sleep(0.5)
                continue

            # Ensure all referenced files have actually arrived via Syncthing
            expected_files = []
            if res.get("specimenRelPath"):
                expected_files.append(fonts_root / res["specimenRelPath"])
            for f in res.get("fonts", []):
                if f.get("relPath"):
                    expected_files.append(fonts_root / f["relPath"])
            if all(p.exists() and p.stat().st_size > 0 for p in expected_files):
                print(json.dumps(res, ensure_ascii=False, indent=2))
                if args.install_to and args.mode == "fetch" and res.get("fonts"):
                    first_rel = res["fonts"][0].get("relPath")
                    if first_rel:
                        font_abs = fonts_root / first_rel
                        find_script = Path(__file__).resolve().parent / "find_fonts.py"
                        subprocess.run(
                            [sys.executable, str(find_script), "install", args.install_to, "--role", args.role, "--font", str(font_abs)],
                            check=True,
                        )
                return
        time.sleep(1.2)

    print(
        f"TIMEOUT after {args.wait:.0f}s waiting for {res_path}.\n"
        f"Make sure the local PC is running `eagle_font_bridge.py` (or `启动Eagle字体桥接.cmd`) and Syncthing is connected.",
        file=sys.stderr,
    )
    raise SystemExit(2)


if __name__ == "__main__":
    main()
