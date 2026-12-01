#!/usr/bin/env python3
"""
Local Eagle <-> Syncthing Font Bridge Daemon.

Watches `<exchange>/fonts/requests/req-*.json` synced from a cloud agent (e.g., Muse),
fulfills `specimen` (render visual preview PNG of matching Eagle fonts) or `fetch`
(copy requested .ttf/.otf files into `<exchange>/fonts/pack/requested/`), and writes
an atomic receipt to `<exchange>/fonts/responses/res-<id>.json`.

Usage:
  # Run continuously in the background / terminal:
  python scripts/eagle_font_bridge.py --exchange "/path/to/syncthing/exchange"

  # Process pending requests once and exit:
  python scripts/eagle_font_bridge.py --exchange "/path/to/syncthing/exchange" --once
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from find_fonts import (
    PIL_RENDERABLE_EXTS,
    collect_from_eagle,
    detect_eagle_font_libraries,
    glyph_coverage_score,
    render_specimen_sheet,
)

MAX_FILES_PER_REQUEST = 10
MAX_SPECIMEN_PER_REQUEST = 16


def sanitize_id(raw: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_\-]", "", str(raw or ""))
    return cleaned[:64] or f"req_{int(time.time())}"


def safe_filename(name: str) -> str:
    return re.sub(r"[^\w\.\-\u4e00-\u9fff\u3040-\u30ff]+", "_", name)


def atomic_write_json(path: Path, payload: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, path)


def match_entries(entries: list[dict], names: list[str], query: str | None, sample: str, limit: int) -> list[dict]:
    renderable = [e for e in entries if e["ext"] in PIL_RENDERABLE_EXTS]
    matched: list[dict] = []
    seen = set()

    def add_if_valid(e: dict) -> bool:
        key = e["name"].lower()
        if key in seen:
            return False
        if sample and glyph_coverage_score(e["file"], sample) < 0.65:
            return False
        seen.add(key)
        matched.append(e)
        return True

    # 1. Exact / substring name matches first
    for target in names:
        t_low = target.strip().lower()
        if not t_low:
            continue
        exact = [e for e in renderable if e["name"].lower() == t_low]
        partial = [e for e in renderable if t_low in e["name"].lower()]
        for cand in exact + partial:
            if add_if_valid(cand):
                break
        if len(matched) >= limit:
            return matched

    # 2. Regex query across name + Eagle folders + tags
    if query and len(matched) < limit:
        try:
            rx = re.compile(query, re.IGNORECASE)
        except re.error:
            rx = re.compile(re.escape(query), re.IGNORECASE)
        for e in renderable:
            hay = " ".join([e["name"], *e["folders"], *e["tags"]])
            if rx.search(hay):
                add_if_valid(e)
                if len(matched) >= limit:
                    break

    return matched


def process_request(req_path: Path, entries: list[dict], fonts_root: Path) -> None:
    try:
        req = json.loads(req_path.read_text(encoding="utf-8"))
    except Exception as exc:
        print(f"[WARN] Skipping unreadable request {req_path.name}: {exc}")
        return

    req_id = sanitize_id(req.get("id") or req_path.stem)
    mode = (req.get("mode") or "fetch").lower()
    names = [str(x) for x in (req.get("names") or []) if x]
    query = req.get("query") or None
    sample = str(req.get("sample") or "")
    sub_sample = str(req.get("subSample") or "Sakura no Kumo  CV. 花宮 凛")

    responses_dir = fonts_root / "responses"
    done_dir = fonts_root / "requests" / "done"
    requested_pack_dir = fonts_root / "pack" / "requested"
    responses_dir.mkdir(parents=True, exist_ok=True)
    done_dir.mkdir(parents=True, exist_ok=True)

    cap = MAX_SPECIMEN_PER_REQUEST if mode == "specimen" else MAX_FILES_PER_REQUEST
    limit = max(1, min(int(req.get("limit") or (12 if mode == "specimen" else 4)), cap))

    print(f"[REQ {req_id}] mode={mode} names={names} query={query!r} sample={sample!r} limit={limit}")
    matched = match_entries(entries, names, query, sample, limit)

    res_payload: dict = {
        "id": req_id,
        "mode": mode,
        "status": "ok" if matched else "not_found",
        "matchedCount": len(matched),
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S"),
        "fonts": [],
    }

    if mode == "specimen":
        if matched:
            spec_name = f"{req_id}-specimen.png"
            spec_tmp = responses_dir / f"{req_id}-specimen.tmp.png"
            spec_final = responses_dir / spec_name
            render_specimen_sheet(matched, sample or "桜色の雲、星彩メモリーズ", sub_sample, spec_tmp)
            os.replace(spec_tmp, spec_final)
            res_payload["specimenRelPath"] = f"responses/{spec_name}"
            for e in matched:
                res_payload["fonts"].append(
                    {"name": e["name"], "folders": e["folders"], "ext": e["ext"]}
                )
    else:
        requested_pack_dir.mkdir(parents=True, exist_ok=True)
        for e in matched:
            src = Path(e["file"])
            if not src.exists():
                continue
            dest_name = safe_filename(src.name)
            dest = requested_pack_dir / dest_name
            if not dest.exists():
                tmp_dest = dest.with_suffix(dest.suffix + ".tmp")
                shutil.copy2(src, tmp_dest)
                os.replace(tmp_dest, dest)
            res_payload["fonts"].append(
                {
                    "name": e["name"],
                    "relPath": f"pack/requested/{dest_name}",
                    "folders": e["folders"],
                    "sizeKB": round(dest.stat().st_size / 1024, 1),
                }
            )

    res_path = responses_dir / f"{req_id}.json"
    atomic_write_json(res_path, res_payload)

    # Move processed request to requests/done/
    try:
        os.replace(req_path, done_dir / req_path.name)
    except Exception:
        pass

    print(f"[RES {req_id}] status={res_payload['status']} matched={len(matched)} -> {res_path.name}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Watch Syncthing exchange/fonts/requests and fulfill from Eagle.")
    parser.add_argument(
        "--exchange",
        default=os.environ.get("GALGAME_EXCHANGE_DIR", "./exchange"),
        help="Root of synced exchange folder (or set GALGAME_EXCHANGE_DIR)",
    )
    parser.add_argument("--eagle", default=None, help="Explicit Eagle .library path (auto-detected if omitted)")
    parser.add_argument("--poll", type=float, default=1.5, help="Poll interval in seconds")
    parser.add_argument("--once", action="store_true", help="Process any pending requests once and exit")
    args = parser.parse_args()

    libs = [Path(args.eagle)] if args.eagle else detect_eagle_font_libraries()
    if not libs:
        raise SystemExit("No Eagle font library found. Pass --eagle <path/to/字体.library>.")

    entries: list[dict] = []
    for lib in libs:
        print(f"Indexing Eagle library: {lib} ...")
        entries.extend(collect_from_eagle(lib))
    print(f"Indexed {len(entries)} Eagle font items.")

    fonts_root = Path(args.exchange).resolve() / "fonts"
    req_dir = fonts_root / "requests"
    req_dir.mkdir(parents=True, exist_ok=True)
    (fonts_root / "responses").mkdir(parents=True, exist_ok=True)
    (fonts_root / "pack" / "requested").mkdir(parents=True, exist_ok=True)

    print(f"Watching for Muse font requests in: {req_dir}")
    while True:
        pending = sorted(
            [p for p in req_dir.glob("*.json") if p.is_file() and not p.name.endswith(".tmp")]
        )
        for p in pending:
            process_request(p, entries, fonts_root)
        if args.once:
            break
        time.sleep(args.poll)


if __name__ == "__main__":
    main()
