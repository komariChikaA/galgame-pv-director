# Narrative Direction & Music Synchronization (Anti-Formula Guide)

There is **no single template** for a great Galgame OP/ED. Forcing every project into the exact same "Intro → Heroine Cards → SD Parade → Sad Bridge → Montage" sequence makes videos feel stamped from a factory.

Instead, **let the specific work's mood, assets, and music dictate the structure**. Treat the 24 layouts and 24 transitions in [preset-catalog.md](preset-catalog.md) as a **creative toolbox**, not a checklist you must exhaust.

---

## 1. Choose (or Blend) a Structural Archetype That Fits the Work

| Archetype | Best For | Visual & Pacing Philosophy |
| :--- | :--- | :--- |
| **A. Lyrical / Atmospheric Poetry (散文诗・空气感流)** | Key《AIR》《CLANNAD》, 《ATRI》, 《Summer Pockets》, 枕社《樱之诗》, EDs | Restrained layouts (3–5 well-chosen types are plenty!), unhurried 4–8s holds on skies/scenery/expressions, gentle dissolves & light leaks, seasonal/light motifs carrying emotion without busy collages. |
| **B. Ensemble / Character-Driven (群像・角色魅力流)** | 多女主萌系, 恋爱喜剧, 校园日常, 大正群像 | Brisk 1.8–3.5s cuts, varied per-heroine showcases (`character-card`, `magazine-cover`, `parallax-stage`, `duotone-pop`), playful `sd-parade` / `ribbon-cross` / `collage-stage` during upbeat choruses & interludes. |
| **C. Non-Linear Mystery / Puzzle (倒叙・悬疑拼图流)** | 《寒蝉》《海猫》《命运石之门》《壳之少女》《9-nine-》 | Open with fragments or a stark motif (`clockwork-reveal`, `slit-open`, `polaroid-scatter`), juxtapose peaceful daylight with sudden dark flashes (`glitch-slice`, `chromatic-flash`), withhold full clarity until the end. |
| **D. Relationship / Drama Tension (人物关系・情感张力流)** | 《白色相簿2》, 单/双女主核心剧情作 | Focus on 2–3 characters' emotional distance and turning points: use `split-diptych` for separation/contrast, shift palette temperature (warm → cold → dawn), save intimate/climax CGs for the musical peak. |
| **E. Single Visual Motif Concept (单一视觉母题贯穿流)** | 概念感强的独立/文艺作 | Anchor the whole PV around one recurring visual metaphor (e.g., film reels, vintage photos, stained-glass windows, train/corridor parallax, falling petals/snow) so every cut feels unified rather than random. |

---

## 2. Universal Storytelling Craft (Works for ANY Genre)

1. **Intentional CG Order (Never Random Shuffle)**:
   - Before writing `storyboard.json`, sort your clean assets by **emotional tone, character focus, and time-of-day** (e.g., morning/day/sunset/night, calm/playful/tense/climax).
   - **Save your strongest climax CGs** for the song's real emotional peak instead of spending them randomly at the start (unless briefly teased as a mysterious cropped flash-forward).
   - **Kuleshov Pairings**: Pair *environment → character reaction* or *quiet detail → wide reveal* so the cut itself implies story and feeling.
   - **Emotional Contrast**: Even joyful PVs feel richer when a brief calmer moment (a warm glance, a quiet sky, a slowed breath) sets up the next energetic burst.

2. **Music-First Editing (Match the Song's Real Shape)**:
   - Read `work/audio-map.json`'s `sections[]` and `hitPoints` (`CHORUS_DROP`, `SECTION_HIT`, `QUIET_BREAK`).
   - **Let acoustic energy drive cut speed and graphic density**:
     - When instruments thin out or pause (`QUIET_BREAK` / `drop-pause`), drop busy particles/fast grids immediately and let a clean frame breathe.
     - When drums/chorus hit (`CHORUS_DROP` / `SECTION_HIT`), land a decisive visual change (a crisp cut, `slit-open` snap, `color-sweep`, `heart-open`, or `montage-flash`) right on the beat.
   - **Follow lyric meaning when lyrics exist**: align key imagery (sky, rain, bells, smiles, farewell, hands) to the lines where the singer sings them.

3. **Keep a Brief Concept Note (`work/concept.md` or `work/narrative-plan.md`)**:
   - Before cutting, jot down 10–15 lines summarizing: (1) chosen archetype & visual motif, (2) asset grouping, (3) how the song's key turns/drops map to visual shifts. Keep it flexible—no rigid mandatory table required.
