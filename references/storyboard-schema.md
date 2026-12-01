# Storyboard JSON Schema (`storyboard.json`)

The bundled deterministic player reads `storyboard.json` and renders every frame purely as a function of `timeMs`. Never hardcode shot content inside `index.html` or `engine.js`.

> **Important**: Before authoring any text strings, read [anti-ai-typography.md](anti-ai-typography.md). Never put code slashes (`//`), ALL-CAPS English heroines, or SaaS telemetry (`SCENE 01`, `FILE 01`, `REC // OP`) in copy.

---

## Top-Level Structure

```json
{
  "meta": {
    "title": "桜色の記憶",
    "subtitle": "Memories of a Crimson Spring",
    "credit": "Studio Name",
    "mode": "OP",
    "theme": "taisho-sakura",
    "lyricPosition": "bottom-center",
    "width": 1920,
    "height": 1080,
    "fps": 30,
    "palette": {
      "bg": "#faf3e8",
      "ink": "#2c1a22",
      "accent": "#a6263d",
      "secondary": "#c59b52"
    },
    "globalOverlays": ["taisho-frame", "light-leak"],
    "audio": {
      "src": "assets/bgm.mp3",
      "bpm": 132,
      "fadeOutMs": 1500
    }
  },
  "lyrics": [
    { "startMs": 4000, "endMs": 8200, "text": "舞い散る花びらに　そっと手を伸ばした" }
  ],
  "shots": [ ]
}
```

### `meta` Fields
- `theme`:
  - `"taisho-sakura"` (大正浪漫 / 和洋折衷萌系: 《樱色之云＊绯色之恋》)
  - `"pure-moe-2010s"` (2010s 纯 CG 萌系: Saga Planets / Palette / SMEE)
  - `"urban-cyber-2010s"` (2010s 都市奇幻时尚平面: 《9-nine-》/《近月》)
  - `"suspense-2000s"` (2000s 悬疑/怪谈/轮回: 《寒蝉》《海猫》《命运石之门》《壳之少女》)
  - `"melancholy-2000s"` (2000s 催泪/Key 系 & 经典 ED: 《CLANNAD》《AIR》《白色相簿2》)
  - `"painterly-art"` (油画文艺/枕社唯美: 《樱之诗》《樱之刻》)
  - `"cinematic-2020s"` (2020s 现代电影空气感: 《ATRI》《Summer Pockets》《GINKA》《星空列车》)
- `mode`: `"OP"` | `"ED"` | `"PV"`
- `lyricPosition`: `"bottom-center"` | `"bottom-left"` | `"bottom-right"` | `"vertical-right"` | `"vertical-left"` (can also be overridden per lyric item)
- `globalOverlays`: Zero or more of:
  - Ornamental SVG frames: `"taisho-frame"`, `"sakura-corners"`, `"bookplate-frame"`, `"editorial-hairlines"`
  - Matte / Cinema framing: `"letterbox-235"`, `"letterbox-wide"`, `"gallery-mat"`, `"film-sprockets"`
  - Atmosphere: `"vignette"`, `"film-grain"`, `"scanlines"`, `"halftone-dots"`, `"diagonal-stripes"`, `"light-leak"`

---

## Common Shot Fields

```json
{
  "id": "s01_intro",
  "startMs": 0,
  "endMs": 4500,
  "layout": "full-cg",
  "asset": "assets/cg/CG_01.jpg",
  "focal": [0.52, 0.36],
  "filter": "taisho-glow",
  "accentColor": "#a6263d",
  "bgColor": null,
  "camera": {
    "from": { "scale": 1.08, "x": 0.0, "y": -0.02, "rotate": 0 },
    "to":   { "scale": 1.00, "x": 0.0, "y":  0.02, "rotate": 0 },
    "easing": "easeOutCubic"
  },
  "particles": { "type": "petals", "density": 0.45, "seed": 11, "color": null },
  "staff": { "role": "原画", "name": "白玉 工房", "position": "bottom-right" },
  "textLayers": [
    {
      "style": "vertical-serif-quote",
      "text": "桜の雲の下、緋色の恋が目を覚ます。",
      "sub": "Under the Sakura Clouds",
      "position": "right",
      "inMs": 600,
      "outMs": 4100
    }
  ],
  "transitionIn": { "type": "bloom-white", "durationMs": 700 },
  "transitionOut": { "type": "white-flash", "durationMs": 260 }
}
```

- `focal`: `[fx, fy]` in `[0, 1]`, maps to `object-position` so faces/eyes stay framed cleanly.
- `camera`: Either explicit `{ from, to, easing }` OR punchy AE presets via `camera.preset`:
  - `"snap-in"` (fast Expo punch-in on beat 1 + gentle settle)
  - `"snap-out"` (fast Expo pull-out + subtle roll)
  - `"drift-tilt"` (smooth horizontal drift + subtle ±1.5° camera roll)
  - `"beat-pump"` (subtle rhythmic scale breath synced to `meta.audio.bpm`)
- `filter`: `"none"` | `"taisho-glow"` | `"retro-warm"` | `"retro-cool"` | `"suspense-noir"` | `"crimson-tint"` | `"moe-vivid"` | `"summer-air"` | `"nostalgic-fade"` | `"duotone-blue"` | `"duotone-red"` | `"duotone-pink"` | `"mono-high-contrast"`
- `particles.type`: `"none"` | `"rain"` | `"snow"` | `"petals"` | `"bokeh"` | `"orbs"` | `"sparkles"` | `"dust"` | `"stardust"` | `"gold-dust"` | `"embers"` | `"light-beams"` | **`"hearts"`** | **`"diamonds"`** | **`"confetti"`**
- `transitionIn` / `transitionOut`:
  - `type`: `"cut"` | `"fade"` | `"dip-black"` | `"white-flash"` | `"bloom-white"` | `"wipe-left"` | `"wipe-right"` | `"wipe-up"` | `"diagonal-wipe"` | `"curtain-split"` | `"blinds"` | `"chromatic-flash"` | `"zoom-punch"` | **`"color-sweep"`** *(2-tone slanted graphic ribbon sweep!)* | **`"iris-open"`** *(expanding circle mask)* | **`"diamond-open"`** *(expanding diamond mask)* | **`"slide-left"`** | **`"slide-up"`** | **`"shutter-bars"`** *(graphic shutter bar reveal)*
- `backdropPattern` (for `slit-open`, `filmstrip-scroll`, `collage-stage`): `"stripes"` | `"polka"` | `"grid"` | `"sunburst"` (all deterministically animated—never static!)

---

## Supported Layouts (`shot.layout`)

### 1. `full-cg`
Full-bleed CG with focal-aware camera drift, optional natural feathered edge scrim when text/staff is present, particles, `textLayers`, and `staff`.

### 2. `title-card`
Literary/calligraphy title lockup with AE blur-to-sharp reveal and diamond hairline ornament.
```json
"titleCard": {
  "eyebrow": "Story of the Crimson Spring",
  "title": "桜色の雲、緋色の恋",
  "subtitle": "Sakura no Kumo, Scarlet no Koi",
  "footer": "Presented by Atelier Sakura",
  "variant": "center",
  "emphasizeFirst": true
}
```
`variant`: `"center"` | `"editorial-left"` | `"vertical-jp"`

### 3. `cinematic-strip`
Widescreen cinema band (`style: "band"`) or double-lined gallery frame (`style: "frame"`) over a softly blurred backdrop with subtle script/serif ghost watermark.
```json
"strip": {
  "heightPct": 54,
  "ghostText": "Scarlet Spring",
  "caption": "海風掠过铁道口的那一天",
  "subCaption": "By the Coastal Crossing",
  "style": "frame"
}
```

### 4. `split-diptych`
2-panel split screen (`splitDirection`: `"vertical"` | `"horizontal"` | `"diagonal"`) with opposing parallax drift. In `diagonal` mode, each panel is centered within its own 60% half so focal portraits are never sliced.
```json
"panels": [
  { "asset": "assets/cg/a.jpg", "focal": [0.52, 0.34], "label": "Kokoro" },
  { "asset": "assets/cg/b.jpg", "focal": [0.57, 0.36], "label": "Shiori" }
],
"splitDirection": "diagonal"
```

### 5. `split-triptych`
3-panel beat-staggered gallery (`staggerMs`: e.g. `220`).

### 6. `character-card` *(Feather-Blended Pure-CG Showcase)*
CG extends across 72% of the frame and **feathers organically** into the backdrop—zero boxy cards! Displays authentic ruby reading, enlarged-initial name, calligraphy/serif Title Case romaji, `CV.` line, and unboxed poetic quote.
```json
"asset": "assets/cg/cg_moe_heroine1.jpg",
"focal": [0.52, 0.34],
"accentColor": "#a6263d",
"card": {
  "epigraph": "― 帝都の小さな探偵 ―",
  "ruby": "さくらい こころ",
  "name": "桜井 こころ",
  "romaji": "Sakurai Kokoro",
  "cv": "花宮 凛",
  "quote": "「桜が散ってしまう前に、もう一度だけ約束して。」",
  "quoteStyle": "horizontal",
  "align": "left",
  "variant": "auto",
  "imageFit": "cover"
}
```
- `quoteStyle`: `"horizontal"` (default) | `"vertical"` (places quote vertically at the far margin—gorgeous for `taisho-sakura`, `painterly-art`, `suspense-2000s`).
- `style`: `"feather"` (soft edge melt, default for Taisho/Melancholy/Painterly) | **`"graphic-frame"`** (bold framed portrait with offset color-block shadow, spinning SVG crest, and kinetic marquee band—default for `pure-moe-2010s` and `urban-cyber-2010s`!).
- `align`: `"left"` | `"right"` (alternate between consecutive heroines!).

### 7. `polaroid-scatter`
1–3 vintage printed photos gently resting on a blurred backdrop with Kyokasho captions and optional italic `date`.

### 8. `lyric-interlude`
Poetic breather shot (`style`: `"bold-center"` | `"vertical-stark"` | `"moe-ribbon"`) with AE blur-to-sharp reveal and optional `accentWord` highlight.

### 9. `montage-flash`
Rapid beat-synced chorus montage (`frames[]`, `flashBetween`: `"none"` | `"white"` | `"black"` | `"chromatic"`).

### 10. `ed-credits`
Classic left matted CG slideshow + right scrolling Cast/Staff credits with calligraphy `endMessage`.

### 11. `slit-open` *(Signature Eye-Slit -> Full CG Beat Snap!)*
Starts as a tight cinema slit framing the CG's eyes/focal point over an animated graphic pattern + sweeping ribbons, then snaps open smoothly to full CG on the beat (`openAtMs`).
```json
"layout": "slit-open",
"asset": "assets/cg/cg_heroine.jpg",
"focal": [0.52, 0.34],
"backdropPattern": "polka",
"slit": { "openAtMs": 1200, "openDurationMs": 420, "closedInsetPct": 34 }
```

### 12. `filmstrip-scroll` *(Continuous Framed CG Reel)*
3–6 framed CG plates scrolling smoothly horizontally over a moving graphic pattern backdrop with filmstrip rails and per-card opposing parallax.
```json
"layout": "filmstrip-scroll",
"backdropPattern": "stripes",
"scrollDirection": "left",
"panels": [
  { "asset": "assets/cg/a.jpg", "focal": [0.52, 0.34] },
  { "asset": "assets/cg/b.jpg", "focal": [0.57, 0.36] },
  { "asset": "assets/cg/c.jpg", "focal": [0.68, 0.31] }
]
```

### 13. `collage-stage` *(Dynamic 2D Magazine / Pop Graphic Collage)*
Animated graphic pattern + sweeping angled color ribbons + 2–3 tilted framed CG cards flying in with staggered overshoot easing on consecutive beats.
```json
"layout": "collage-stage",
"backdropPattern": "sunburst",
"staggerMs": 420,
"cards": [
  { "asset": "assets/cg/a.jpg", "focal": [0.52, 0.34], "x": 29, "y": 48, "w": 760, "h": 460, "angle": -4 },
  { "asset": "assets/cg/b.jpg", "focal": [0.57, 0.36], "x": 71, "y": 36, "w": 660, "h": 400, "angle": 3.5 },
  { "asset": "assets/cg/c.jpg", "focal": [0.68, 0.31], "x": 65, "y": 74, "w": 580, "h": 340, "angle": -2.5 }
]
```

### 14. `beat-quad` *(4-Panel Beat-Synced Grid)*
4 CG panels popping in strictly on beats 1–2–3–4 (`staggerMs` = 1 beat) with directional momentum and zoom settle.
```json
"layout": "beat-quad",
"staggerMs": 455,
"panels": [
  { "asset": "assets/cg/a.jpg", "focal": [0.52, 0.34] },
  { "asset": "assets/cg/b.jpg", "focal": [0.57, 0.36] },
  { "asset": "assets/cg/c.jpg", "focal": [0.68, 0.31] },
  { "asset": "assets/cg/d.jpg", "focal": [0.72, 0.55] }
]
```

### 15. `parallax-stage` *(Clean BG + Graphic Ribbon + Layered Transparent Sprites / SD Chibis)*
Combines a clean panning background (`bgAsset`), subtle depth blur (`bgBlurPx`), sweeping graphic ribbon, and 1–3 transparent standing sprites or SD chibis (`actors[]`) moving at faster parallax speeds with optional silhouette offset (`silhouette: true`) and gentle beat-synced bob (`bobAmp`).
```json
"layout": "parallax-stage",
"bgAsset": "assets/bg/school_corridor.jpg",
"bgBlurPx": 3,
"accentColor": "#eb6d93",
"actors": [
  { "asset": "assets/stand/heroine_a.png", "x": 35, "heightPct": 90, "enterFrom": "left", "silhouette": true, "bobAmp": 7 },
  { "asset": "assets/stand/heroine_b.png", "x": 68, "heightPct": 88, "enterFrom": "right", "inMs": 260, "silhouette": true, "bobAmp": 7 }
]
```

### 16. `sd-parade` *(Rhythmic Hopping SD Chibi / Q-Version Parade Stage)*
Ideal for 2010s moe / full-song interludes and outros! Animated graphic pattern backdrop (`polka`, `stripes`, `sunburst`) + spinning SVG crest + scrolling marquee band + stage lane + 2–5 SD chibis (`chibis[]`) hopping/tilting on beat!
- `shape`: **`"circle"`** (default — cute white-bordered circular sticker medallion, works even on opaque square SD CGs!) | **`"rounded"`** (rounded sticker card with offset accent shadow) | **`"raw"`** (use ONLY for true transparent-background PNG cutouts!).
```json
"layout": "sd-parade",
"backdropPattern": "polka",
"shape": "circle",
"accentColor": "#eb6d93",
"staggerMs": 220,
"marchPx": 85,
"chibis": [
  { "asset": "assets/sd/sd_01.png", "focal": [0.5, 0.38], "heightPct": 46, "hopPx": 26 },
  { "asset": "assets/sd/sd_02.png", "focal": [0.5, 0.38], "heightPct": 46, "hopPx": 30 },
  { "asset": "assets/sd/sd_03.png", "focal": [0.5, 0.38], "heightPct": 46, "hopPx": 26 }
]
```

---

## Text Layer Styles (`textLayers[]`)
- `vertical-serif-quote`: Vertical Mincho quote (`position`: `"left"` | `"right"` | `"center"`).
- `editorial-caption`: Unboxed literary headline with thin underline & italic subline (`position`: `"bottom-left"` | `"bottom-right"` | `"top-left"` | `"top-right"`).
- `moe-tag`: Delicate Kyokasho Japanese line with warm rose halo + script subline (`position`: `"bottom-left"` | `"bottom-right"` | `"top-left"` | `"top-right"`).
- `kinetic-word`: Large atmospheric phrase (`position`: `"center"` | `"bottom-left"`).
