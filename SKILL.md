---
name: galgame-pv-director
description: >-
  Direct and render pure-CG / sprite-driven Galgame OP, ED, and PV videos using original CGs,
  clean backgrounds (BG), transparent sprites, SD chibis, 2D motion graphics, authentic Japanese
  typography, and music-synced transitions. Flexible general-purpose toolkit (24 themes, 36 layouts,
  36 transitions, 16 animated backdrops, 16 camera presets, 24 particles, 20 filters, 20 overlays —
  192 built-in presets + 10 iconic studio references) adaptable to any visual novel genre, duration
  (short PV, TV-size OP, full-song MV, or ED), and editing style.
  Use when the user asks to produce a Galgame OP, ED, VN trailer, or CG montage video.
---

# Galgame PV / OP / ED Director

Produce commercial-feeling **pure-CG / sprite-driven** Galgame OP, ED, and PV videos strictly from original CGs, clean backgrounds (BG), transparent sprites, SD chibis, and music—**no splicing original OP video clips, no crude FFmpeg slideshow workarounds, and no AI video regeneration**.

Treat the bundled presets as a **flexible creative toolbox**, not a rigid cookie-cutter formula: let the work's own story, mood, artwork, and song dictate whether the edit should be lyrical and restrained (like *AIR* / *ATRI* / *Sakura no Uta*), brisk and playful (like 2010s moe OPs), or tense and fragmented (like *Higurashi* / *Steins;Gate*).

## Core Principles (General & Anti-Formula)

1. **Use the bundled deterministic engine**: Always author `storyboard.json` and render through `assets/pv-template/` + `scripts/render_pv.mjs`. Do NOT bypass it with raw FFmpeg `zoompan`/`concat` slideshows or splice footage from an existing official OP movie.
2. **Curate clean original artwork**: Actively use clean event CGs, backgrounds (BG), transparent standing sprites, and SD chibis. Strictly reject dirty website character bio pages (baked-in web text, dialogue boxes, store banners) or blurry thumbnails.
3. **Direction over formula**: Read [references/storytelling-and-music-sync.md](references/storytelling-and-music-sync.md) and pick (or blend) an editing structure that fits *this specific work*—lyrical poetry, ensemble rom-com, non-linear mystery, relationship drama, or single visual motif—rather than stamping every video into the same fixed template.
4. **Music, vocal entry & downbeat precision**: Let `work/audio-map.json` (`vocalStructure`, `barsMs`, `strongBeatsMs`, `sections`, `hitPoints`) drive timing. Keep instrumental intros (`0 .. firstLyricMs`) for atmosphere, hook, and Title Card—**never start main heroine/character cards before the first sung lyric**, and land chorus (サビ) transitions squarely on **Beat 1 (`barsMs`)** or **Beat 3 (`strongBeatsMs`)** instead of awkward off-beats.
5. **Visual & motion restraint (No photo-album spam or constant wobble)**: Anchor **55–70%+** of the PV in **Full-Bleed Cinematic** layouts (`full-cg`, `split-diptych`, `split-mosaic`, `manga-panels`, `character-versus`, `character-card` with `feather`, `parallax-stage`, `viewfinder-memory`, `shoji-reveal`, `beat-quad`); keep white-bordered **Framed / Photo-Card** layouts (`<= 30–35%`, never 3+ in a row). Avoid continuous zoom pulsing (`beat-pump` / `beatPulse: true` are rare accents only) and never make full-body standing sprites physically bounce up and down.
6. **Restrained, authentic typography**: Follow [references/anti-ai-typography.md](references/anti-ai-typography.md)—low text density, zero AI-slop UI copy (`//`, `SCENE 01`, `FILE 01`, ALL-CAPS names), zero verbatim recipe placeholders, and expressive era-matched fonts (never monotonous thin system defaults).

## Workflow

1. **Scaffold the project**
   Pick the closest starting theme from the 24 themes in [references/preset-catalog.md](references/preset-catalog.md) and [references/studio-references.md](references/studio-references.md) (or customize `meta.palette` freely):
   ```powershell
   python scripts/new_pv_project.py <output-dir> --theme <theme> --mode <OP|ED|PV> --title "作品标题"
   ```
2. **Scan, visually curate, and lock clean assets (Gate 1)**
   ```powershell
   python scripts/scan_assets.py <assets-dir> --out <output-dir>/work/asset-manifest.json --sheet <output-dir>/work/assets-sheet.png
   ```
   - Inspect every `assets-sheet-*.png` visually. Reject web bio cards / UI-polluted images, record accurate focal points `(fx, fy)` off the 3x3 grid, and note each asset's emotional tone / role (BG, solo, daily, tension, climax, SD).
   - If the source folder is mixed or messy, confirm your `KEEP / REJECT` shortlist with the user before editing.
3. **Select expressive fonts (Synced `exchange/fonts` → Eagle Bridge → Cloud Google Fonts JP)**
   - Read [references/font-discovery.md](references/font-discovery.md).
   - **Priority A (Synced `exchange/fonts/pack` or local Eagle)**:
     ```powershell
     python scripts/find_fonts.py search --preset <theme> --sample "作品标题" --sheet <output-dir>/work/fonts-sheet.png
     python scripts/find_fonts.py install <output-dir> --role title --font "<chosen-font-path>"
     ```
   - **Priority B (Request any font on-demand from user's full Eagle library via Syncthing)**:
     ```powershell
     python scripts/request_eagle_fonts.py --mode specimen --query "<style-or-font>" --sample "作品标题" --limit 8 --wait 45
     python scripts/request_eagle_fonts.py --mode fetch --names "<ChosenFontName>" --install-to <output-dir> --role title --wait 45
     ```
   - **Priority C (Cloud sandbox fallback)**:
     ```powershell
     python scripts/fetch_web_fonts.py <output-dir> --theme <theme>
     ```
4. **Analyze the music & sketch a lightweight creative concept**
   ```powershell
   python scripts/analyze_audio.py <audio-file> --out <output-dir>/work/audio-map.json [--lrc <lyrics.lrc>]
   ```
   - Read [references/storytelling-and-music-sync.md](references/storytelling-and-music-sync.md) and jot a brief `work/concept.md` describing the chosen editing style/motif, asset grouping (saving peak climax CGs for the real emotional payoff), and how visual pacing responds to the song's rises, drops, and quiet breaks.
5. **Author and validate `storyboard.json`**
   - Consult [references/preset-catalog.md](references/preset-catalog.md) (24 themes, 36 layouts, 36 transitions, 16 backdrops, 16 cameras, 24 particles, 20 filters, 20 overlays — 192 presets + JSON recipes), [references/studio-references.md](references/studio-references.md) (10 iconic Galgame OP studios), and [references/storyboard-schema.md](references/storyboard-schema.md).
   - Use ONLY the layouts, motion intensity, and duration (30s PV, 90s TV-size OP, 3–4 min Full-Song OP, or ED) that genuinely serve the work's mood.
   - Validate technical integrity, anti-AI copy rules, and beat-sync stats:
     ```powershell
     python scripts/validate_storyboard.py <output-dir>
     ```
6. **Visual QA on keyframes BEFORE full render (Gate 2)**
   ```powershell
   node scripts/render_pv.mjs <output-dir> --mode keyframes
   ```
   Inspect `<output-dir>/work/qa-contact-sheet.png` visually and confirm with the user before full MP4 export.
7. **Render final MP4 and verify**
   ```powershell
   node scripts/render_pv.mjs <output-dir> --mode video --fps 30 [--audio <audio-file>] --out <output-dir>/output/pv.mp4
   ```
   Verify resolution, fps, duration, and audio stream with `ffprobe`.

## Bundled resources

- `scripts/new_pv_project.py`: Scaffold a project from `assets/pv-template/` with any of the 24 themes.
- `scripts/find_fonts.py`: Search synced `exchange/fonts/pack` or local Eagle fonts, verify glyph coverage, render specimen sheets, and install into `assets/fonts/`.
- `scripts/request_eagle_fonts.py` & `scripts/eagle_font_bridge.py`: On-demand Syncthing drop-box bridge to query specimens or pull any font from the user's local Eagle library.
- `scripts/fetch_web_fonts.py` & `scripts/export_font_pack.py`: Cloud SIL OFL Google Fonts JP subset fetcher and local curated pack exporter.
- `scripts/scan_assets.py`: Measure asset metadata and render 3x3 gridded contact sheets.
- `scripts/analyze_audio.py`: Detect BPM, beat grid, musical sections (`calm`/`groove`/`build`/`climax`/`drop-pause`), drop/hit cues (`hitPoints`), and `.lrc` lyrics.
- `scripts/validate_storyboard.py`: Check technical integrity, anti-AI typography, and beat-sync diagnostics.
- `scripts/render_pv.mjs`: Headless Chromium frame capture for QA contact sheets and FFmpeg H.264 + AAC MP4 export.
- `assets/pv-template/`: Zero-build deterministic HTML/CSS/Canvas 2D motion graphics player (`window.PVPlayer.seek(ms)`).
- `references/`: `preset-catalog.md`, `studio-references.md`, `storytelling-and-music-sync.md`, `era-styles.md`, `anti-ai-typography.md`, `font-discovery.md`, `pacing-templates.md`, `storyboard-schema.md`.
