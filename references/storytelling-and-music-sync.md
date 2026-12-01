# Narrative Direction & Music Synchronization (Anti-Formula Guide)

There is **no single template** for a great Galgame OP/ED. Forcing every project into the exact same "Intro → Heroine Cards → SD Parade → Sad Bridge → Montage" sequence makes videos feel stamped from a factory.

Instead, **let the specific work's mood, assets, and music dictate the structure**. Treat the 36 layouts and 36 transitions in [preset-catalog.md](preset-catalog.md) as a **creative toolbox**, not a checklist you must exhaust.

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

2. **Music-First Editing, Vocal Entry & Downbeat Precision**:
   - Read `work/audio-map.json`'s `vocalStructure`, `barsMs`, `strongBeatsMs`, `sections[]`, and `hitPoints` (`CHORUS_DROP`, `SECTION_HIT`, `QUIET_BREAK`).
   - **Respect Vocal Entry (人声入歌锚点)**:
     - The **Instrumental Intro (`0 .. firstLyricMs`)** belongs to atmosphere, world BG, brief hook flashes, and a single crisp **Title Card** (never put two redundant title cards back-to-back!).
     - **NEVER launch Heroine #1's main character introduction card before the first sung lyric (`firstLyricMs`)!** Start Verse 1 character showcases or main narrative beats *on or after* the vocal entry downbeat.
   - **Land Chorus (サビ) Cuts Strictly on Downbeats / Strong Beats (禁止奇怪的反拍)**:
     - Snap major chorus transitions (`startMs`) to **Beat 1 (`barsMs`)** or **Beat 3 (`strongBeatsMs`)**—NOT arbitrary half-beats or beats 2 & 4 off-beats!
     - Keep chorus `transitionIn.durationMs` snappy (`240–380ms`) so every reveal hits cleanly on the kick/downbeat without dragging into the next off-beat.
   - **Let acoustic energy drive cut speed and graphic density**:
     - When instruments thin out or pause (`QUIET_BREAK` / `drop-pause`), drop busy particles/fast grids immediately and let a clean frame breathe.
     - When drums/chorus hit (`CHORUS_DROP` / `SECTION_HIT`), land a decisive visual change right on the downbeat.
   - **Follow lyric meaning when lyrics exist**: align key imagery (sky, rain, bells, smiles, farewell, hands) to the lines where the singer sings them.

3. **Visual Silhouette & Motion Restraint (拒绝“相册贴图感”与“滥用抖动弹跳”)**:
   - **Avoid Photo-Album Overuse**: Anchor **55–70%+** of your PV in **Full-Bleed Cinematic** layouts (`full-cg`, `split-diptych`, `split-mosaic`, `manga-panels`, `character-versus`, `character-card` with `style: "feather"`, `parallax-stage`, `viewfinder-memory`, `shoji-reveal`, `stage-curtain`, `beat-quad`). Treat floating white-bordered **Framed / Photo-Card** layouts (`collage-stage`, `polaroid-scatter`, `ribbon-cross`, `magazine-cover`, `gallery-carousel`, `film-contact-wall`, `floating-cards-3d`) as occasional seasoning (`<= 30–35%` of shots, and never 3+ in a row).
   - **No Constant Zoom Pumping / Throbbing**: Do NOT make every shot continuously pulse in-and-out (`camera.preset: "beat-pump"` or `beatPulse: true`). Reserve rhythmic zoom pulsing for rare accents (`<= 15–20%` of shots); let most shots move with smooth cinematic pans, gentle drifts, or crisp one-shot entrance snaps (`snap-in`, `drift-tilt`, `dolly-up`, `handheld-float`).
   - **No Physical Bouncing on Standing Sprites**: Full-body standing sprites in `parallax-stage` should glide smoothly with horizontal parallax depth (NOT bounce vertically like rubber balls!). Reserve gentle hopping strictly for occasional `sd-parade` chibi moments.

4. **Keep a Brief Concept Note (`work/concept.md` or `work/narrative-plan.md`)**:
   - Before cutting, jot down 10–15 lines summarizing: (1) chosen archetype & visual motif, (2) exact vocal entry & chorus downbeats from `audio-map.json`, (3) asset grouping & silhouette balance. Keep it flexible—no rigid mandatory table required.
