# Anti-AI Typography & Low Text-Density Rules for Authentic Galgame OP/EDs

Most LLM-generated PVs immediately scream "AI-made" for **three specific reasons**:
1. **Way too much text per shot** (piling epigraph + ruby + name + romaji + CV + long quote + giant watermark onto a 3-second cut).
2. **Monotonous thin/spindly fonts** (using ultra-thin serif everywhere instead of expressive thick/bubbly/retro/calligraphic display fonts).
3. **SaaS / Cyberpunk UI copy & boxes** (`//` double slashes, `SCENE 01`, `FILE 01`, ALL-CAPS English heroines, pill badges, callout boxes).

Follow these strict rules so every frame breathes like a real commercial Japanese PC Galgame OP/ED.

---

## 1. The Low Text-Density Budget (Subtraction First!)

Real Galgame OPs let **the original CG artwork carry 80% of the screen**. Cut text ruthlessly:

| Layout / Shot Type | Strict Text Budget | What to OMIT by Default |
| :--- | :--- | :--- |
| **`full-cg` / `split-diptych` / `montage-flash`** | **0 or 1 element** (either pure CG with ZERO text, OR 1 quiet lyric line, OR 1 short Staff name like `原画　白玉`). | Never stack `textLayers` + `staff` + `lyrics` on the same shot! Keep **≥ 30% of OP shots completely text-free** (pure CG + camera + particles). |
| **`character-card`** | **2 items** (max 3): **Character Name** + **1 companion** (`CV. 〇〇` OR short `romaji`). | Do **NOT** stack `epigraph` + `ruby` + `name` + `romaji` + `cv` + `quote` + `ghost watermark` together! Save quotes (`「……」`) for voiced Character PVs, not 3s OP cuts. |
| **`title-card`** | **1 or 2 items**: **Main Title** (+ optional short `subtitle`). | Omit `eyebrow` and `footer` on most OP title cards—let the bold title lockup float cleanly! |
| **`cinematic-strip`** | **0 or 1 short line** (`caption` OR `subCaption`, not both + ghost text + lyric). | Omit `ghostText` unless the frame is intentionally minimalist. |
| **`lyrics`** | **1 restrained line** (no forced ALL-CAPS English translation underneath). | Do not overlap lyrics onto `title-card` or `character-card` when avoidable. |

---

## 2. Expressive Font Diversity (Never All-Thin!)

Always inspect and pull real display fonts from the user's Eagle library (`scripts/find_fonts.py`) before settling for defaults—see [font-discovery.md](font-discovery.md):
- **Moe / Pure Love (`pure-moe-2010s`)**: Bold rounded POP / playful bubbly Japanese display (`萌豚` / `丸` / `けいふぉんと` / `HGPSoeiKakupoptai`), NOT thin Mincho!
- **Taisho Romance (`taisho-sakura`)**: Rich heavy retro/Showa Mincho or vintage woodblock serif with bold stroke contrast, NOT wispy hairlines!
- **Urban Fantasy (`urban-cyber-2010s`)**: Chunky ultra-bold gothic / heavy sans (`HGSoeiKakugothicUB` / `粗非衬线`), high graphic punch!
- **Suspense (`suspense-2000s`)**: Sharp heavy Mincho (`装甲明朝` / `HGPMinchoE`) or raw brush calligraphy (`书法体`).

---

## 3. Banned "AI Slop" Text Patterns

- **NEVER use**: `//` double slashes, `SCENE 01`, `FILE 01`, `CH.01`, `REC`, `1920x1080 / 30FPS`, `MAIN HEROINE`, `2010s MOE VISUAL NOVEL OP`, or ALL-CAPS English heroines (`SAKURAI KOKORO`).
- **ALWAYS use**: authentic Japanese/Chinese Staff roles (`原画`, `シナリオ`, `音楽`, `主題歌`), Title Case Latin (`Sakurai Kokoro`), clean `CV. 花宮 凛`, and unboxed feather-blended layouts.
