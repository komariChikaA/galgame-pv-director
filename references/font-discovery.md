# Font Discovery, Eagle Library Integration & CJK Font Identification

Never settle for default spindly thin system fonts across every PV. A Galgame OP/ED gets 50% of its era authenticity from **distinctive display typography** (chunky bubbly pop for moe, heavy engraved retro Mincho for Taisho/Showa, ultra-bold gothic for urban fantasy, raw brush/stencil Mincho for suspense).

---

## Workflow 0: Cloud Agents (Muse + Synced `exchange/` Folder)

When running inside a cloud agent container (such as Muse) where a synced `exchange/` folder is mounted instead of the local Windows Eagle drive, resolve fonts in this exact priority order:

1. **Check the synced font pack first** (`exchange/fonts/pack/` or `$GALGAME_FONT_DIR`):
   - `find_fonts.py search` automatically detects `exchange/fonts/pack` (or pass `--dir <exchange>/fonts/pack`) and renders a visual specimen sheet so you can pick from the user's curated Eagle fonts immediately.
2. **Request ANY font from the user's full 5,000+ Eagle library via Syncthing Drop-Box (`scripts/request_eagle_fonts.py`)**:
   - Inspect `exchange/fonts/eagle-catalog.json` (lightweight catalog of all Eagle font names, folders, and tags) or search by style regex.
   - **Step A — Ask the user's local bridge to render a live visual specimen PNG** of matching fonts from Eagle:
     ```bash
     python scripts/request_eagle_fonts.py --mode specimen --query "筑紫|Tsuku|ほのか|丸" --sample "桜色の雲、緋色の恋" --limit 8 --wait 45
     ```
     Open the returned `exchange/fonts/responses/<req_id>-specimen.png` with your image reader to compare styles!
   - **Step B — Fetch the chosen font file(s) directly from Eagle into `exchange/fonts/pack/requested/` (and auto-install into your PV project)**:
     ```bash
     python scripts/request_eagle_fonts.py --mode fetch --names "FOT-TsukuBMinPr6-B" --install-to <project-dir> --role title --wait 45
     ```
   - *(Note: Requires the user's local PC to be running `eagle_font_bridge.py` / `启动Eagle字体桥接.cmd`. If `--wait` times out with exit code 2, fall back cleanly to `exchange/fonts/pack/` or `fetch_web_fonts.py` and inform the user which font names you requested.)*
3. **Instant cloud open-source Japanese Galgame fonts (`scripts/fetch_web_fonts.py`)**:
   - If `exchange/fonts/pack/` is empty or you want authentic SIL OFL Japanese display fonts immediately in a cloud Linux container, run:
     ```powershell
     python scripts/fetch_web_fonts.py <project-dir> --theme <theme>
     ```
   - This downloads curated, non-monotonous Google Fonts JP directly into `<project-dir>/assets/fonts/` and binds `meta.fonts`:
     - `taisho-sakura`: `Kaisei Decol` (Bold) + `Shippori Mincho B1` + `Cormorant Garamond`
     - `pure-moe-2010s`: `Mochiy Pop One` + `M PLUS Rounded 1c` (800) + `Kiwi Maru` + `Great Vibes`
     - `urban-cyber-2010s`: `Dela Gothic One` + `RocknRoll One` + `Noto Sans JP` (700)
     - `suspense-2000s`: `Yuji Syuku` (brush) + `Zen Antique` + `Shippori Mincho B1`
     - `melancholy-2000s`: `Klee One` (Kyokasho) + `Zen Old Mincho`
     - `painterly-art` / `cinematic-2020s`: `Shippori Antique B1` + `Kaisei Opti` / `Zen Old Mincho` + `Klee One`

### One-Time Local Setup for the User (Export Eagle Starter Pack -> `exchange/fonts/`)
```powershell
python scripts/export_font_pack.py --out "<你的exchange文件夹路径>\fonts" --curated --catalog
```
This exports ~18 curated multi-era Galgame fonts (~40–60 MB total), a visual `pack-specimen.png`, and the lightweight `eagle-catalog.json` into your synced `exchange/fonts/` folder.

---

## Workflow 1: Pick Fonts Directly From the User's Eagle Font Library (Local Agent)

`scripts/find_fonts.py` automatically discovers local Eagle font libraries (`%APPDATA%/Eagle/Settings` → `*.library`), filters for actual glyph coverage against your PV's Japanese/Chinese title text (no tofu boxes!), and renders a **visual specimen sheet** so you can choose fonts with your own eyes.

```powershell
# 1. Search by preset or custom regex (matches font name, Eagle tags, and folder names)
python scripts/find_fonts.py search --preset taisho-sakura --sample "桜色の雲、緋色の恋" --sheet work/fonts-candidates.png --out work/fonts-candidates.json

# Or search specific Eagle folders/styles (e.g. chunky moe, retro Showa, brush, bold sans)
python scripts/find_fonts.py search --query "萌豚|丸|POP|可爱|少儿|手写" --sample "星彩メモリーズ" --sheet work/fonts-moe.png
python scripts/find_fonts.py search --query "民国|复古|昭和|明朝|书法" --sample "雨夜神社の残響" --sheet work/fonts-retro.png
python scripts/find_fonts.py search --query "粗非衬线|特黑|Yuta|Bold" --sample "蒼穹のフラグメント" --sheet work/fonts-urban.png

# 2. Visually inspect work/fonts-candidates.png with your image reader!
#    Look for strong stroke personality—avoid monotonous ultra-thin fonts for titles/names.

# 3. Install chosen fonts into <project-dir>/assets/fonts/ and auto-bind to storyboard.json meta.fonts
python scripts/find_fonts.py install <project-dir> --role title --font "<exact-font-path>"
python scripts/find_fonts.py install <project-dir> --role name  --font "<exact-font-path>"
python scripts/find_fonts.py install <project-dir> --role lyric --font "<exact-font-path>"
python scripts/find_fonts.py install <project-dir> --role latin --font "<exact-font-path>"
```

Supported font slots in `storyboard.json` → `meta.fonts`:
- `title`: Main Title Card & `lyric-interlude` display headline
- `name`: Character names on `character-card` & floating `staff` names
- `lyric`: OP/ED lyrics
- `body`: Quotes, captions, ED credits
- `latin`: English/Romaji subtitles & small dates

The bundled engine loads every file in `meta.fonts` via the browser `FontFace` API before frame 0—no OS font installation required!

---

## Workflow 2: Identify Fonts From a Reference OP/ED Screenshot

When the user supplies a screenshot of a favorite Galgame OP/ED and asks for "the same font vibe":

1. **Open-source CJK Font Recognition (`YuzuMarker.FontDetection`)**:
   - Repository: `github.com/JeffersonQin/YuzuMarker.FontDetection` (specifically trained for Japanese/Chinese manga, anime, and visual novel fonts—far more accurate on kanji/kana than Latin-only recognizers).
   - Community inference space: HuggingFace `fffonion/yuzumarker-font-detection` (crop a clean line of text from the reference screenshot and query top-K font candidates).
   - Complementary web tools the user can also run manually: **LikeFont（识字体）**, **求字体（qiuziti.com）**, or **WhatTheFont** (for Latin subtitles).
2. **Match Locally First**:
   - Once you have the identified font name or style family (e.g., 筑紫明朝, 筑紫丸ゴシック, ラグランパンチ, 装甲明朝, けいふぉんと, マティス, 麗雅宋), search the user's Eagle library first (`find_fonts.py search --query "<name|family>"`) to check if they already own it or a close visual twin!
3. **Free Commercial-Safe Japanese Galgame Display Alternatives** (if not in Eagle):
   - **Taisho / Retro / Heavy Mincho**: `装甲明朝 (Soukou Mincho)`, `源暎ラテミン (GenEi LateMin)`, `源暎アンチック (GenEi Antique)`, `ほのか新明朝`, `うつくし明朝体`
   - **2010s Moe / Chunky Cute**: `けいふぉんと！(Keifont)`, `ほのか丸ゴシック`, `チェックポイント★リベンジ`, `にくまるフォント (Nikumaru)`
   - **Urban / Bold Impact**: `源暎ゴシック (GenEi Gothic Heavy)`, `Dela Gothic One`, `RocknRoll One`, `M PLUS Rounded 1c ExtraBold`

---

## Font Pairing Rules (Anti-Monotony)

- **Contrast weight & personality**: Never use the exact same thin font for Title, Character Name, and Lyrics.
  - **Taisho / Retro**: Chunky retro Mincho / Showa poster serif for `title` & `name`, restrained balanced Mincho for `lyric`.
  - **Pure Moe**: Bouncy thick rounded/POP display (`Keifont` / `萌豚` / `丸ゴシック Bold`) for `title` & `name`, clean gentle rounded/Kyokasho for `lyric`.
  - **Urban / 9-nine-**: Heavy geometric bold sans/gothic for `title` & `name`, clean sharp sans for `lyric`.
  - **Suspense / 2000s**: Heavy sharp Mincho (`装甲明朝` / `HGPMinchoE` / brush calligraphy) for `title` & impact cuts, clean crisp Mincho for subtitles.
