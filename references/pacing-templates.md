# Beat-Synced Pacing Templates (OP / ED / PV)

Always anchor shot boundaries to `audio-map.json` beats (`beatsMs` / `barsMs`). Adjust bar counts to fit your exact track length, keeping the emotional arc intact.

---

## 1. Standard 90s TV-Size OP (`mode: "OP"`, ~85–95s, e.g., 128–150 BPM)

| Section | Approx Time | Bar Length | Pacing & Shot Rhythm | Recommended Layouts |
| :--- | :--- | :--- | :--- | :--- |
| **Intro (前奏)** | 0:00 – 0:14 | 4–8 bars | Atmospheric hook → Title Logo reveal on bar 4 or 8. Slow camera drift. | `full-cg` (establishing) → `cinematic-strip` → `title-card` |
| **Verse A (主歌A)** | 0:14 – 0:32 | 8–12 bars | World-building & mood. 2–4 bars per shot (3–6s). Introduce basic Staff credits subtly in corners/margins. | `full-cg`, `split-diptych`, `polaroid-scatter` |
| **Verse B / Character Showcase (角色登场)** | 0:32 – 0:50 | 8–12 bars | **Star showcase!** 1.5–2 bars per character (2.5–3.8s each). Sync wipes/flashes to bar starts. | `character-card` × 3–5 → `lyric-interlude` (build-up) |
| **Pre-Chorus Build (导歌蓄势)** | 0:50 – 0:56 | 2–4 bars | Accelerating cuts (1 bar → 0.5 bar), rising tension, white/dark beat pause right before chorus. | `split-triptych` → `lyric-interlude` (impact flash) |
| **Chorus (副歌高潮)** | 0:56 – 1:18 | 12–16 bars | **Emotional peak!** Alternate `montage-flash` (0.35s–0.7s per beat cut) with 1–2 iconic full-bleed climax CGs (2–3s slow dramatic push). Increase particle density slightly. | `montage-flash`, `full-cg` (climax), `split-diptych` |
| **Outro (尾奏定格)** | 1:18 – 1:30 | 4–8 bars | **"动极而静" release**: drop energy into one iconic key visual hold + final `title-card` (logo + copyright/URL) + gentle fade to black/white. | `full-cg` (long hold) → `title-card` |

---

## 1b. Full-Song OP / MV (`mode: "OP"`, 3:00 – 4:30)

Full-song Galgame OPs are fully supported! To keep a 3–4 minute track visually exciting **without repetitive CG padding**, actively mix **event CGs + clean backgrounds (BG) + transparent standing sprites + SD chibis** across every musical act:

| Section | Musical Feel | Graphic Design & Asset Strategy | Recommended Layouts |
| :--- | :--- | :--- | :--- |
| **Intro** | Hook & atmosphere | Eye-slit snap reveal (`slit-open`) + establishing BG (`cinematic-strip`) → bold Title Lockup (`title-card`). | `slit-open`, `cinematic-strip`, `title-card` |
| **Verse 1** | World & first heroines | Alternate clean **BG + transparent standing sprites (`parallax-stage`)** with first 2–3 `character-card` showcases. | `parallax-stage`, `character-card`, `split-diptych` |
| **Chorus 1** | First energy peak | Graphic sweeps (`color-sweep`, `diamond-open`), tilted multi-CG `collage-stage`, `beat-quad`, and crisp `montage-flash`. | `collage-stage`, `beat-quad`, `montage-flash`, `full-cg` |
| **Interlude (间奏)** | Playful / rhythmic breather | **Signature charm moment!** Use **SD chibis hopping on beat (`sd-parade`)** or continuous horizontal **`filmstrip-scroll`** over moving graphic stripes/polka! | `sd-parade`, `filmstrip-scroll` |
| **Verse 2** | Remaining cast & story depth | Remaining heroines (`character-card`), nostalgic `polaroid-scatter`, and new BG + sprite `parallax-stage` pairings. | `character-card`, `polaroid-scatter`, `parallax-stage` |
| **Bridge (C段 / 情绪转折)** | Quiet / dramatic contrast | Slow down dramatically: atmospheric `full-cg` (rain/twilight/night BG) + minimal `lyric-interlude` before the final drop. | `full-cg`, `lyric-interlude`, `cinematic-strip` |
| **Final Chorus** | Emotional climax | High-impact `montage-flash` → wide climax CGs (`full-cg`) with peak particles → `split-triptych` / `beat-quad`. | `montage-flash`, `full-cg`, `split-triptych`, `beat-quad` |
| **Outro** | Warm landing | Gentle `filmstrip-scroll` or playful `sd-parade` curtain call → final `title-card` + soft fade out. | `sd-parade` / `full-cg` → `title-card` |

---

## 2. Compact Teaser / Demo PV (`mode: "PV"`, 20–35s)

Ideal for fast iteration, social promos, or testing a new style preset before committing to a full 90s OP:

1. **Hook (0–4s, 2 bars)**: Atmospheric establishing CG (`cinematic-strip` or `full-cg`) + poetic opening line.
2. **Title Hit (4–7s, 2 bars)**: Clean `title-card` landing on a strong beat with `white-flash` or `diagonal-wipe`.
3. **Character / World Showcase (7–16s, 4–6 bars)**: 2 `character-card` shots + 1 `split-diptych` or `polaroid-scatter`.
4. **Climax Burst (16–22s, 3–4 bars)**: 1 `lyric-interlude` → 1 beat-synced `montage-flash` (4–6 CGs flashing on beats).
5. **Emotional Hold + End Card (22–28s, 3–4 bars)**: Slow-zoom key CG → crisp closing `title-card` + fade out.

---

## 3. Classic Galgame ED (`mode: "ED"`, 60–120s)

Restrained, lyrical, and nostalgic—never rush an ED!

### Variant A: Album & Split Credit Roll (Key / 2000s Classic)
1. **Soft Opening (0–8s)**: Slow fade from black into lingering final-scene CG (`full-cg`, 6–8s) with "Fin" or epilogue tagline.
2. **Main Credits (`ed-credits`, 8s – end-10s)**: Single continuous `ed-credits` shot where:
   - Left matte frame smoothly crossfades through 8–14 story CGs (every 6–8s, aligned to musical phrases).
   - Right column smoothly scrolls structured Cast & Staff credits from bottom to top.
3. **Final Card (last 8–10s)**: Credits finish cleanly; transition (`fade` or `bloom-white`) into one warm closing CG or `title-card` ("Thank you for playing") + gentle dip to black.

### Variant B: Polaroid / Editorial Gallery ED (2010s–2020s)
Alternate 6–9 second `polaroid-scatter`, `cinematic-strip`, and `full-cg` shots with soft `fade` transitions (800–1200ms), placing Staff credit blocks cleanly in the margin of each shot instead of a continuous scroll.

---

## Cut Duration Cheat Sheet (at ~130 BPM, 1 beat ≈ 462ms, 1 bar ≈ 1846ms)

- **Ultra-fast chorus impact (`montage-flash`)**: 0.5–1 beat (`230–460ms`)
- **Energetic chorus cut / moe transition**: 1–2 beats (`460–920ms`)
- **Character card showcase**: 6–8 beats (`2.8–3.7s`)
- **Verse storytelling CG**: 8–12 beats (`3.7–5.5s`)
- **ED contemplative hold / Intro**: 12–16 beats (`5.5–7.5s`)
- **Transition duration**:
  - `cut`: `0ms`
  - `white-flash` / `chromatic-flash`: `220–360ms`
  - `diagonal-wipe` / `wipe-*` / `curtain-split` / `blinds`: `280–450ms`
  - `fade` / `dip-black` / `bloom-white`: `500–1100ms`
