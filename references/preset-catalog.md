# Commercial Galgame OP/ED Preset Arsenal (v6 — 192 Built-In Presets)

Treat this arsenal as a **creative toolbox**, not a mandatory checklist: choose the exact presets that authentically serve the game's atmosphere and the song's dynamics. Every preset below is built directly into `assets/pv-template/` (zero build, zero external downloads).

---

## 1. All 24 Themes (`meta.theme`)

| # | Theme ID | Mood / Subgenre | Signature Benchmarks |
| :-: | :--- | :--- | :--- |
| 1 | `taisho-sakura` | 大正浪漫 / 和洋折衷 | 《樱色之云＊绯色之恋》, 《千之刃涛》 |
| 2 | `pure-moe-2010s` | 10s 纯 CG 萌系校园纯爱 | Saga Planets, Palette《纯白交响曲》, SMEE |
| 3 | `sweet-pastel-pop` | 超甜马卡龙 / 恋爱喜剧 | 《星光咖啡馆》, 《らぶらぶシスターズ》 |
| 4 | `summer-azure` | 盛夏离岛 / 蓝天大海青春 | 《Summer Pockets》, 《AIR》, 《苍之彼方》 |
| 5 | `urban-cyber-2010s` | 都市奇幻 / 现代平面 | 《9-nine-》, 《近月》, 《Rewrite》 |
| 6 | `gothic-crimson` | 哥特暗黑幻想 / 夜战 | 《月姬》, 《Fate》, 《美少女万华镜》 |
| 7 | `wafu-crimson` | 纯正和风神怪 / 巫女樱吹雪 | 《千之刃涛》, 《红月摇曳》 |
| 8 | `retro-y2k-2000s` | 千禧年复古数码拼贴 | 2000–2005 Leaf / Navel / minori / 神月社 |
| 9 | `suspense-2000s` | 悬疑 / 轮回 / 电波怪谈 | 《寒蝉》, 《海猫》, 《命运石之门》, 《壳之少女》 |
| 10 | `melancholy-2000s` | 催泪 / 空气系 & 经典 ED | 《CLANNAD》, 《白色相簿2》, 《星之梦》 |
| 11 | `painterly-art` | 油画文艺 / 枕社唯美画册 | 《樱之诗》, 《樱之刻》, Innocent Grey |
| 12 | `cinematic-2020s` | 2020s 现代电影空气感 | 《ATRI》, 《GINKA》, 《星空列车》 |
| 13 | `winter-snowfall` | 冬日雪夜 / 白色恋歌 / 悲恋 | 《白色相簿2》, 《Kanon》, 《初雪樱》 |
| 14 | `autumn-maple` | 深秋红叶 / 放学怀旧校园 | 《秋之回忆》, 《黄昏的禁忌之药》 |
| 15 | `starlight-nocturne` | 星空观测 / 银河天文台夜曲 | 《星空下的记忆》, 《景之海》, 《星之终途》 |
| 16 | `mecha-scifi` | 硬核机甲 / 战术赛博动作 | 《BALDR SKY》, 《Muv-Luv》, 《装甲恶鬼村正》 |
| 17 | `fairy-tale-storybook` | 童话绘本 / 爱丽丝茶会幻想 | 《五彩斑斓的世界》, 《魔法使之夜》, Favorite |
| 18 | `neon-shibuya` | 潮酷霓虹 / 电音都市波普 | 《PARQUET》, 现代都市潮酷 PV |
| 19 | `vintage-sepia-film` | 老胶片回忆 / 昭和泛黄书信 | 《海市蜃楼之馆》, 《水仙》, 昭和推理 |
| 20 | `academy-prestige` | 名门大小姐学园 / 欧风徽章 | 《近月少女的礼仪》, 《公主恋人》, 《花吻》 |
| 21 | `deep-sea-abyss` | 深海幻想 / 沉没琉璃都市 | 《Ever17》, 《ATRI 沉海》, 《景之海》 |
| 22 | `sakura-pastel-spring` | 嫩粉春风 / 樱花入学治愈 | 《初音岛 D.C.》, 《CLANNAD 樱坂》, 《春音》 |
| 23 | `monochrome-ink` | 水墨黑白 / 文学独白 / 朱砂印 | 《素晴日》, 和风刀剑水墨, 文学对比段 |
| 24 | `sunset-rooftop` | 夕阳天台 / 橙紫黄昏青春 | 《ef》, 《夏日口袋 夕阳》, 《苍彼》 |

*(For studio inspiration and matching recipes, also read [studio-references.md](studio-references.md).)*

---

## 2. All 36 Layouts (`shot.layout`) — Grouped by Visual Silhouette!

> **Visual Balance Golden Rule (Avoid "Photo-Album Spam")**:
> Anchor **55–70%+** of your PV in **Full-Bleed Cinematic** layouts so original CGs fill the 16:9 canvas edge-to-edge. Use **Framed / Photo-Card** layouts sparingly (`<= 30–35%` total, never 3+ in a row) as rhythmic punctuation or nostalgia moments!

### Family A: Full-Bleed Cinematic Layouts (15 — Primary Workhorses, Edge-to-Edge Artwork)
1. `full-cg` — Clean full-frame CG hold (pair with smooth cameras like `drift-tilt`, `snap-in`, `dolly-up`, `handheld-float`, `dramatic-push`; avoid overusing `beat-pump`!).
2. `slit-open` — Eye-slit locked on `focal[1]` → snaps open to full CG on beat.
3. `character-card` (`style: "feather"`, **default**) — Seamless feather-melted full-bleed CG + calligraphy name + ruby + `CV.`.
4. `character-versus` — Dramatic diagonal face-off splitting 2 heroines/rivals edge-to-edge with opposing names.
5. `split-diptych` — 2-panel full-bleed split (`vertical` / `horizontal` / `diagonal`).
6. `split-triptych` — 3-column full-bleed staggered reveal.
7. `split-mosaic` — Golden-ratio asymmetric 1-hero + 2-detail full-bleed modern grid.
8. `manga-panels` — Dynamic diagonal 3-panel comic/manga cuts with crisp white gutters.
9. `beat-quad` — 4-panel full-bleed grid popping in on beats 1–2–3–4.
10. `parallax-stage` — Clean panning `bgAsset` + transparent standing sprites with smooth horizontal parallax depth (no goofy bouncing!).
11. `shoji-reveal` — Traditional Japanese washi lattice sliding doors parting on beat to reveal full-bleed CG.
12. `stage-curtain` — Ornate velvet & gold-trimmed proscenium curtains parting gracefully to unveil full-bleed CG.
13. `ink-brush-reveal` — Sweeping sumi-e ink-wash reveal + vertical brush phrase + crimson hanko stamp.
14. `viewfinder-memory` — 35mm analog camera focus-rack (blur → crisp lock) + shutter flash snap + date caption.
15. `montage-flash` — Rapid beat-synced chorus burst (4–8 full-bleed cuts).

### Family B: Aperture & Symbolic Motif Layouts (6 — Great for Section Turns & Mood Peaks)
16. `stained-glass` — 3–5 cathedral lancet stained-glass panes with gold/lead mullions.
17. `petal-window` — Circular moon-window (`shape: "circle"`) or Gothic/Taisho arch (`shape: "arch"`) + vertical side title.
18. `clockwork-reveal` — Spinning Roman-numeral clockface + counter-rotating gears + expanding circular aperture.
19. `kaleidoscope-prism` — Rotating faceted hexagonal prism aperture + orbiting translucent mirrored shards.
20. `vinyl-record` — Spinning LP disc with circular CG center label + track/title display over musical staves.
21. `cinematic-strip` — Widescreen cinema band (`style: "band"`) or gallery frame (`style: "frame"`) over blurred backdrop.

### Family C: Framed / Photo-Card Layouts (11 — Use Sparingly, `<= 35%` Total & Never 3+ Consecutive!)
22. `character-card` (`style: "graphic-frame"`) — Tilted framed portrait + offset shadow + spinning crest + marquee.
23. `magazine-cover` — Glossy tilted magazine cover (ALWAYS write work-specific masthead/tagline—never copy placeholder strings!).
24. `duotone-pop` — Bold monochrome-duotone backdrop + vivid full-color cutout window + dual marquees.
25. `collage-stage` — 2–3 tilted framed CGs flying in staggered over animated backdrop.
26. `ribbon-cross` — X-crossing dual-color ribbons cradling main tilted CG + 2 corner inset cards.
27. `filmstrip-scroll` — 3–6 framed CGs scrolling continuously along a horizontal filmstrip reel.
28. `gallery-carousel` — 3-card pseudo-3D depth arc smoothly gliding center focus from card 1 → 2 → 3.
29. `film-contact-wall` — Tilted 3×2 drifting 6-CG contact wall with spotlight tile.
30. `floating-cards-3d` — 3–5 framed memory CG cards fanned in pseudo-3D perspective.
31. `polaroid-scatter` — 1–3 tilted vintage Polaroid prints dropping in over blurred backdrop.
32. `letter-envelope` — Ruled vintage stationery letter + tucked Polaroid CG + crimson wax seal + epigraph.

### Family D: Typography, Chibi & Credits Stages (4)
33. `title-card` — Spinning crest + backdrop + marquee + light sweep + Title lockup (`center` / `editorial-left` / `vertical-jp`). Avoid putting two title cards back-to-back!
34. `lyric-interlude` — Single bold silk-ribbon / poetic phrase over spinning crest.
35. `lyric-kinetic` — 2–4 beat-staggered kinetic MV lines (`lines: [{ text, hero }]`) flying in from alternating sides.
36. `sd-parade` — Playful hopping SD chibis (`shape: "circle" | "rounded" | "raw"`) & `ed-credits` — Left matted CG slideshow + right scrolling Cast/Staff credits. *(36 distinct layout keys total!)*

---

## 3. Ready-to-Use JSON Recipes (12 Brand-New v6 Layouts)

### `stained-glass`
```json
{
  "id": "s_glass", "startMs": 0, "endMs": 3600, "layout": "stained-glass",
  "title": "緋色の聖堂", "backdropPattern": "diamonds-bg",
  "panels": [
    { "asset": "assets/cg/1.jpg", "focal": [0.5, 0.35] },
    { "asset": "assets/cg/2.jpg", "focal": [0.5, 0.35] },
    { "asset": "assets/cg/3.jpg", "focal": [0.5, 0.35] }
  ],
  "particles": { "type": "butterflies", "density": 0.45, "seed": 11 },
  "transitionIn": { "type": "radial-clock", "durationMs": 420 }
}
```

### `shoji-reveal`
```json
{
  "id": "s_shoji", "startMs": 0, "endMs": 3400, "layout": "shoji-reveal",
  "asset": "assets/cg/wafu.jpg", "focal": [0.5, 0.38],
  "shoji": { "openAtMs": 220, "openDurationMs": 820, "poem": "桜吹雪の向こうへ" },
  "particles": { "type": "petals", "density": 0.5, "seed": 12 },
  "transitionIn": { "type": "shoji-slide", "durationMs": 450 }
}
```

### `letter-envelope`
```json
{
  "id": "s_letter", "startMs": 0, "endMs": 3800, "layout": "letter-envelope",
  "asset": "assets/cg/memory.jpg", "focal": [0.5, 0.38],
  "backdropPattern": "watercolor-wash",
  "letter": { "salutation": "Dear You,", "body": "あの夏の約束を、今でも覚えていますか。", "signature": "August 14th", "monogram": "A" },
  "particles": { "type": "dandelion", "density": 0.4, "seed": 13 },
  "transitionIn": { "type": "film-burn", "durationMs": 480 }
}
```

### `kaleidoscope-prism`
```json
{
  "id": "s_prism", "startMs": 0, "endMs": 3200, "layout": "kaleidoscope-prism",
  "asset": "assets/cg/fantasy.jpg", "focal": [0.5, 0.38],
  "backdropPattern": "starfield",
  "particles": { "type": "sparkles", "density": 0.5, "seed": 14 },
  "transitionIn": { "type": "prism-split", "durationMs": 380 }
}
```

### `manga-panels`
```json
{
  "id": "s_manga", "startMs": 0, "endMs": 2800, "layout": "manga-panels",
  "staggerMs": 210,
  "panels": [
    { "asset": "assets/cg/1.jpg", "focal": [0.5, 0.35] },
    { "asset": "assets/cg/2.jpg", "focal": [0.5, 0.35] },
    { "asset": "assets/cg/3.jpg", "focal": [0.5, 0.35] }
  ],
  "particles": { "type": "speed-lines", "density": 0.45, "seed": 15 },
  "transitionIn": { "type": "cross-zoom", "durationMs": 300 }
}
```

### `ink-brush-reveal`
```json
{
  "id": "s_ink", "startMs": 0, "endMs": 3400, "layout": "ink-brush-reveal",
  "asset": "assets/cg/key.jpg", "focal": [0.5, 0.4],
  "backdropPattern": "asanoha",
  "ink": { "text": "夢幻の彼方", "seal": "桜" },
  "particles": { "type": "maple-leaves", "density": 0.45, "seed": 16 },
  "transitionIn": { "type": "ink-spread", "durationMs": 460 }
}
```

### `viewfinder-memory`
```json
{
  "id": "s_vf", "startMs": 0, "endMs": 3400, "layout": "viewfinder-memory",
  "asset": "assets/cg/summer.jpg", "focal": [0.5, 0.38],
  "camera": { "preset": "handheld-float" },
  "viewfinder": { "caption": "海辺の帰り道", "date": "July 28", "shutterAtMs": 1800 },
  "particles": { "type": "fireflies", "density": 0.4, "seed": 17 },
  "transitionIn": { "type": "zoom-out-fade", "durationMs": 450 }
}
```

### `character-versus`
```json
{
  "id": "s_vs", "startMs": 0, "endMs": 3200, "layout": "character-versus",
  "left": { "asset": "assets/cg/h1.jpg", "focal": [0.5, 0.35], "name": "冬馬 かずさ", "romaji": "Kazusa Touma", "accentColor": "#58a6db" },
  "right": { "asset": "assets/cg/h2.jpg", "focal": [0.5, 0.35], "name": "小木曽 雪菜", "romaji": "Setsuna Ogiso", "accentColor": "#d1495b" },
  "transitionIn": { "type": "diagonal-curtain", "durationMs": 360 }
}
```

### `vinyl-record`
```json
{
  "id": "s_vinyl", "startMs": 0, "endMs": 3600, "layout": "vinyl-record",
  "asset": "assets/cg/cover.jpg", "focal": [0.5, 0.36],
  "backdropPattern": "musical-staves",
  "vinyl": { "side": "Side A · Prelude", "title": "届かない恋", "subtitle": "Winter Memory" },
  "particles": { "type": "music-notes", "density": 0.35, "seed": 18 },
  "transitionIn": { "type": "circle-wipe-corner", "durationMs": 420 }
}
```

### `stage-curtain`
```json
{
  "id": "s_curtain", "startMs": 0, "endMs": 3400, "layout": "stage-curtain",
  "asset": "assets/cg/hero.jpg", "focal": [0.5, 0.38],
  "camera": { "preset": "dramatic-push" },
  "particles": { "type": "gold-dust", "density": 0.45, "seed": 19 },
  "transitionIn": { "type": "dip-black", "durationMs": 380 }
}
```

### `split-mosaic`
```json
{
  "id": "s_mosaic", "startMs": 0, "endMs": 3200, "layout": "split-mosaic",
  "backdropPattern": "diagonal-chevron",
  "panels": [
    { "asset": "assets/cg/1.jpg", "focal": [0.5, 0.35] },
    { "asset": "assets/cg/2.jpg", "focal": [0.5, 0.35] },
    { "asset": "assets/cg/3.jpg", "focal": [0.5, 0.35] }
  ],
  "transitionIn": { "type": "venetian-v", "durationMs": 360 }
}
```

### `floating-cards-3d`
```json
{
  "id": "s_fc3d", "startMs": 0, "endMs": 3600, "layout": "floating-cards-3d",
  "backdropPattern": "starfield",
  "panels": [
    { "asset": "assets/cg/1.jpg", "focal": [0.5, 0.35] },
    { "asset": "assets/cg/2.jpg", "focal": [0.5, 0.35] },
    { "asset": "assets/cg/3.jpg", "focal": [0.5, 0.35] },
    { "asset": "assets/cg/4.jpg", "focal": [0.5, 0.35] }
  ],
  "particles": { "type": "stardust", "density": 0.5, "seed": 20 },
  "transitionIn": { "type": "pixel-blocks", "durationMs": 380 }
}
```

---

## 4. Complete Quick Reference (192 Total Built-In Presets)

- **`meta.theme` (24)**: `taisho-sakura`, `pure-moe-2010s`, `sweet-pastel-pop`, `summer-azure`, `urban-cyber-2010s`, `gothic-crimson`, `wafu-crimson`, `retro-y2k-2000s`, `suspense-2000s`, `melancholy-2000s`, `painterly-art`, `cinematic-2020s`, `winter-snowfall`, `autumn-maple`, `starlight-nocturne`, `mecha-scifi`, `fairy-tale-storybook`, `neon-shibuya`, `vintage-sepia-film`, `academy-prestige`, `deep-sea-abyss`, `sakura-pastel-spring`, `monochrome-ink`, `sunset-rooftop`
- **`shot.layout` (36)**: `full-cg`, `title-card`, `cinematic-strip`, `split-diptych`, `split-triptych`, `character-card`, `polaroid-scatter`, `lyric-interlude`, `montage-flash`, `ed-credits`, `slit-open`, `filmstrip-scroll`, `collage-stage`, `beat-quad`, `parallax-stage`, `sd-parade`, `magazine-cover`, `clockwork-reveal`, `ribbon-cross`, `film-contact-wall`, `duotone-pop`, `petal-window`, `lyric-kinetic`, `gallery-carousel`, `stained-glass`, `shoji-reveal`, `letter-envelope`, `kaleidoscope-prism`, `manga-panels`, `ink-brush-reveal`, `viewfinder-memory`, `character-versus`, `vinyl-record`, `stage-curtain`, `split-mosaic`, `floating-cards-3d`
- **`transitionIn.type` (36)**: `color-sweep`, `star-wipe`, `heart-open`, `double-door`, `diagonal-curtain`, `diamond-open`, `iris-open`, `slide-left`, `slide-right`, `slide-up`, `slide-down`, `shutter-bars`, `diagonal-wipe`, `curtain-split`, `wipe-left`, `wipe-right`, `wipe-up`, `blinds`, `venetian-v`, `glitch-slice`, `chromatic-flash`, `zoom-punch`, `cross-zoom`, `zoom-out-fade`, `ink-spread`, `shoji-slide`, `radial-clock`, `pixel-blocks`, `prism-split`, `circle-wipe-corner`, `film-burn`, `fade`, `bloom-white`, `white-flash`, `dip-black`, `cut`
- **`backdropPattern` (16)**: `stripes`, `polka`, `grid`, `sunburst`, `checker`, `diamonds-bg`, `waves`, `hearts-bg`, `seigaiha`, `asanoha`, `starfield`, `hex-mesh`, `watercolor-wash`, `tartan-plaid`, `musical-staves`, `diagonal-chevron`
- **`camera.preset` (16)**: `snap-in`, `snap-out`, `drift-tilt`, `beat-pump`, `pan-left-fast`, `pan-right-fast`, `pendulum`, `dramatic-push`, `handheld-float`, `zoom-breathe`, `whip-pan-left`, `whip-pan-right`, `dolly-up`, `dolly-down`, `impact-shake`, `spiral-drift`
- **`particles.type` (24)**: `petals`, `hearts`, `diamonds`, `confetti`, `music-notes`, `feathers`, `bubbles`, `sparkles`, `bokeh`, `orbs`, `snow`, `rain`, `stardust`, `gold-dust`, `dust`, `embers`, `light-beams`, `fireflies`, `maple-leaves`, `digital-rain`, `speed-lines`, `dandelion`, `butterflies`, `none`
- **`shot.filter` (20)**: `none`, `taisho-glow`, `retro-warm`, `retro-cool`, `suspense-noir`, `crimson-tint`, `moe-vivid`, `summer-air`, `nostalgic-fade`, `duotone-blue`, `duotone-red`, `duotone-pink`, `mono-high-contrast`, `dreamy-bloom`, `sunset-amber`, `moonlight-blue`, `vintage-kodak`, `cyber-neon`, `watercolor-soft`, `sepia-memory`
- **`meta.globalOverlays` (20)**: `taisho-frame`, `sakura-corners`, `bookplate-frame`, `editorial-hairlines`, `gothic-arch-frame`, `wafu-kumiko-corners`, `cyber-hud-corners`, `letterbox-235`, `letterbox-wide`, `cinema-bars-subtle`, `gallery-mat`, `vignette`, `warm-vignette`, `light-leak`, `aurora-glow`, `paper-texture`, `film-grain`, `film-sprockets`, `scanlines`, `halftone-dots`, `diagonal-stripes`
