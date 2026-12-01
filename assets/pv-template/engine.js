/* ==========================================================================
   Galgame PV Director v2 — Deterministic Pure-CG Engine
   Features:
     - 7 authentic pure-CG Galgame themes (incl. Taisho Sakura, Pure Moe, Urban, Painterly)
     - Feather-blended Character Showcase with Ruby + Enlarged Initial + Script + CV
     - Vintage SVG ornamental frames (taisho-frame, sakura-corners, bookplate-frame, editorial-hairlines)
     - AE-style blur-to-sharp & tracking-settle text animation
     - Horizontal & vertical lyrics support
     - Deterministic Mulberry32 particles + analog film grain
   ========================================================================== */

(() => {
  const params = new URLSearchParams(window.location.search);
  const isRenderMode = params.get("render") === "1";
  if (isRenderMode) document.body.classList.add("render-mode");

  const stage = document.getElementById("stage");
  const shotPrevEl = document.getElementById("shot-prev");
  const shotCurrEl = document.getElementById("shot-curr");
  const fxCanvas = document.getElementById("fx-canvas");
  const fxCtx = fxCanvas.getContext("2d");
  const overlaysEl = document.getElementById("global-overlays");
  const lyricBarEl = document.getElementById("lyric-bar");
  const transitionFxEl = document.getElementById("transition-fx");

  const btnPlay = document.getElementById("btn-play");
  const btnPrev = document.getElementById("btn-prev");
  const btnNext = document.getElementById("btn-next");
  const scrubEl = document.getElementById("scrub");
  const timeReadout = document.getElementById("time-readout");
  const shotReadout = document.getElementById("shot-readout");
  const audioEl = document.getElementById("pv-audio");

  let storyboard = null;
  let totalDurationMs = 0;
  let currentMs = 0;
  let playing = false;
  let rafId = null;
  let playAnchorPerf = 0;
  let playAnchorMs = 0;

  let cachedCurrKey = null;
  let cachedPrevKey = null;

  const THEME_ALIAS = {
    "moe-2010s": "pure-moe-2010s",
    "editorial-2020s": "cinematic-2020s",
  };

  function resolveTheme(raw) {
    return THEME_ALIAS[raw] || raw || "taisho-sakura";
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const EASINGS = {
    linear: (t) => t,
    easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
    easeInOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
    easeOutExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    easeOutBack: (t) => {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
  };

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function ease(name, t) {
    return (EASINGS[name] || EASINGS.easeOutCubic)(clamp01(t));
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatInitialHighlight(text) {
    const s = String(text ?? "");
    if (!s) return "";
    const chars = [...s];
    if (chars.length <= 1) return escapeHtml(s);
    return `<span class="name-initial">${escapeHtml(chars[0])}</span>${escapeHtml(chars.slice(1).join(""))}`;
  }

  function formatTitleWithLead(text, emphasizeFirst) {
    const s = String(text ?? "");
    if (!emphasizeFirst || !s) return escapeHtml(s);
    const chars = [...s];
    return `<span class="title-lead">${escapeHtml(chars[0])}</span>${escapeHtml(chars.slice(1).join(""))}`;
  }

  function formatTime(ms) {
    const s = Math.max(0, ms) / 1000;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, "0")}:${rem.toFixed(2).padStart(5, "0")}`;
  }

  function fitStageToViewport() {
    if (isRenderMode) {
      stage.style.transform = "scale(1)";
      return;
    }
    const w = storyboard?.meta?.width || 1920;
    const h = storyboard?.meta?.height || 1080;
    stage.style.transform = `scale(${Math.min(window.innerWidth / w, window.innerHeight / h)})`;
  }
  window.addEventListener("resize", fitStageToViewport);

  // Ornamental SVG Frame Generators (Zero external textures needed!)
  function svgTaishoFrame() {
    return `
      <svg class="ov-svg-frame" viewBox="0 0 1920 1080" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="34" y="34" width="1852" height="1012" stroke="var(--secondary)" stroke-opacity="0.72" stroke-width="1.5"/>
        <rect x="46" y="46" width="1828" height="988" stroke="var(--secondary)" stroke-opacity="0.38" stroke-width="1"/>
        <!-- Art Nouveau / Taisho four-corner filigree -->
        <g stroke="var(--secondary)" stroke-opacity="0.88" stroke-width="1.8">
          <path d="M34 114 L34 34 L114 34 M46 96 C62 96 96 62 96 46 M62 62 L76 76"/>
          <path d="M1886 114 L1886 34 L1806 34 M1874 96 C1858 96 1824 62 1824 46 M1858 62 L1844 76"/>
          <path d="M34 966 L34 1046 L114 1046 M46 984 C62 984 96 1018 96 1034 M62 1018 L76 1004"/>
          <path d="M1886 966 L1886 1046 L1806 1046 M1874 984 C1858 984 1824 1018 1824 1034 M1858 1018 L1844 1004"/>
        </g>
        <!-- Four cardinal tiny diamonds -->
        <polygon points="960,27 967,34 960,41 953,34" fill="var(--accent)" fill-opacity="0.85"/>
        <polygon points="960,1039 967,1046 960,1053 953,1046" fill="var(--accent)" fill-opacity="0.85"/>
        <polygon points="27,540 34,533 41,540 34,547" fill="var(--secondary)" fill-opacity="0.85"/>
        <polygon points="1879,540 1886,533 1893,540 1886,547" fill="var(--secondary)" fill-opacity="0.85"/>
      </svg>
    `;
  }

  function svgBookplateFrame() {
    return `
      <svg class="ov-svg-frame" viewBox="0 0 1920 1080" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="42" y="42" width="1836" height="996" stroke="var(--secondary)" stroke-opacity="0.48" stroke-width="1"/>
        <line x1="42" y1="60" x2="108" y2="60" stroke="var(--accent)" stroke-opacity="0.65" stroke-width="1.2"/>
        <line x1="1812" y1="1020" x2="1878" y2="1020" stroke="var(--accent)" stroke-opacity="0.65" stroke-width="1.2"/>
      </svg>
    `;
  }

  function svgSakuraCorners() {
    return `
      <svg class="ov-svg-frame" viewBox="0 0 1920 1080" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g stroke="var(--accent)" stroke-opacity="0.55" stroke-width="1.4">
          <path d="M40 116 L40 40 L116 40"/>
          <path d="M1880 116 L1880 40 L1804 40"/>
          <path d="M40 964 L40 1040 L116 1040"/>
          <path d="M1880 964 L1880 1040 L1804 1040"/>
        </g>
        <g fill="var(--accent)" fill-opacity="0.42">
          <ellipse cx="78" cy="78" rx="9" ry="4" transform="rotate(-35 78 78)"/>
          <ellipse cx="1842" cy="78" rx="9" ry="4" transform="rotate(35 1842 78)"/>
          <ellipse cx="78" cy="1002" rx="9" ry="4" transform="rotate(35 78 1002)"/>
          <ellipse cx="1842" cy="1002" rx="9" ry="4" transform="rotate(-35 1842 1002)"/>
        </g>
      </svg>
    `;
  }

  function svgEditorialHairlines() {
    return `
      <svg class="ov-svg-frame" viewBox="0 0 1920 1080" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g stroke="rgba(255,255,255,0.45)" stroke-width="1">
          <path d="M44 74 L44 44 L74 44"/>
          <path d="M1876 74 L1876 44 L1846 44"/>
          <path d="M44 1006 L44 1036 L74 1036"/>
          <path d="M1876 1006 L1876 1036 L1846 1036"/>
        </g>
      </svg>
    `;
  }

  async function loadCustomFonts(fontsCfg) {
    if (!fontsCfg || typeof fontsCfg !== "object") return;
    const slotMap = {
      title: "--slot-title",
      name: "--slot-name",
      body: "--slot-body",
      latin: "--slot-latin",
      lyric: "--slot-lyric",
    };
    const promises = [];
    for (const [role, spec] of Object.entries(fontsCfg)) {
      if (!spec || !spec.family) continue;
      if (spec.src) {
        const face = new FontFace(spec.family, `url("${spec.src}")`);
        promises.push(
          face
            .load()
            .then((loaded) => {
              document.fonts.add(loaded);
            })
            .catch(() => {})
        );
      }
      const cssVar = slotMap[role];
      if (cssVar) {
        stage.style.setProperty(cssVar, `"${spec.family}", var(--theme-${role}-font, serif)`);
      }
    }
    await Promise.all(promises);
  }

  function applyMeta() {
    const meta = storyboard.meta || {};
    const theme = resolveTheme(meta.theme);
    const w = meta.width || 1920;
    const h = meta.height || 1080;
    stage.style.width = `${w}px`;
    stage.style.height = `${h}px`;
    fxCanvas.width = w;
    fxCanvas.height = h;
    stage.className = `stage theme-${theme}`;

    const p = meta.palette || {};
    if (p.bg) stage.style.setProperty("--bg", p.bg);
    if (p.ink) stage.style.setProperty("--ink", p.ink);
    if (p.accent) stage.style.setProperty("--accent", p.accent);
    if (p.secondary) stage.style.setProperty("--secondary", p.secondary);

    if (meta.title) document.title = `${meta.title} — Galgame PV`;
    if (meta.audio && meta.audio.src && !isRenderMode) audioEl.src = meta.audio.src;

    buildGlobalOverlays(meta.globalOverlays || []);
    fitStageToViewport();
  }

  function buildGlobalOverlays(list) {
    overlaysEl.innerHTML = "";
    const set = new Set(list);
    const v6 = window.PVPresetsV6;
    const simpleOverlays = [
      "letterbox-235",
      "letterbox-wide",
      "gallery-mat",
      "vignette",
      "scanlines",
      "halftone-dots",
      "diagonal-stripes",
      "light-leak",
      "film-sprockets",
      ...(v6?.SIMPLE_OVERLAYS || []),
    ];
    for (const name of simpleOverlays) {
      if (set.has(name)) {
        const div = document.createElement("div");
        div.className = `ov-${name}`;
        div.style.position = "absolute";
        div.style.inset = "0";
        overlaysEl.appendChild(div);
      }
    }
    if (set.has("taisho-frame")) overlaysEl.insertAdjacentHTML("beforeend", svgTaishoFrame());
    if (set.has("bookplate-frame")) overlaysEl.insertAdjacentHTML("beforeend", svgBookplateFrame());
    if (set.has("sakura-corners")) overlaysEl.insertAdjacentHTML("beforeend", svgSakuraCorners());
    if (set.has("editorial-hairlines") || set.has("viewfinder-hud")) {
      overlaysEl.insertAdjacentHTML("beforeend", svgEditorialHairlines());
    }
    if (v6?.svgFrames) {
      for (const name of ["gothic-arch-frame", "wafu-kumiko-corners", "cyber-hud-corners"]) {
        if (set.has(name)) overlaysEl.insertAdjacentHTML("beforeend", v6.svgFrames(name));
      }
    }
  }

  function focalPos(focal) {
    const fx = Array.isArray(focal) ? focal[0] : 0.5;
    const fy = Array.isArray(focal) ? focal[1] : 0.4;
    return `${(clamp01(fx) * 100).toFixed(2)}% ${(clamp01(fy) * 100).toFixed(2)}%`;
  }

  // Smooth musical beat impulse ∈ [0, 1] peaking on every beat
  function beatEnergy(timeMs) {
    const bpm = storyboard?.meta?.audio?.bpm || 132;
    const beatMs = 60000 / bpm;
    const phase = ((timeMs % beatMs) + beatMs) % beatMs / beatMs;
    return Math.exp(-5.8 * phase);
  }

  function cameraTransform(camera, progress, timeMs = 0) {
    if (!camera) return "scale(1.03)";
    const preset = camera.preset || null;
    let x = 0, y = 0, rot = 0, rawScale = 1.04;

    if (preset === "snap-in") {
      const snap = ease("easeOutExpo", clamp01(progress / 0.28));
      rawScale = lerp(1.22, 1.06, snap) * lerp(1.0, 0.97, progress);
      rot = lerp(-1.8, 0.4, progress);
    } else if (preset === "snap-out") {
      const snap = ease("easeOutExpo", clamp01(progress / 0.28));
      rawScale = lerp(1.02, 1.14, snap) * lerp(1.0, 1.03, progress);
      rot = lerp(1.4, -0.5, progress);
    } else if (preset === "drift-tilt") {
      rawScale = lerp(1.09, 1.03, ease("easeInOutSine", progress));
      x = lerp(-0.028, 0.028, ease("easeInOutSine", progress));
      rot = lerp(-1.5, 1.5, ease("easeInOutSine", progress));
    } else if (preset === "beat-pump") {
      const pump = beatEnergy(timeMs) * 0.026;
      rawScale = lerp(1.08, 1.02, progress) + pump;
      x = lerp(-0.015, 0.015, progress);
    } else if (preset === "pan-left-fast") {
      const p = ease("easeOutExpo", progress);
      rawScale = 1.12;
      x = lerp(0.055, -0.045, p);
    } else if (preset === "pan-right-fast") {
      const p = ease("easeOutExpo", progress);
      rawScale = 1.12;
      x = lerp(-0.055, 0.045, p);
    } else if (preset === "pendulum") {
      rawScale = 1.09;
      x = Math.sin(progress * Math.PI * 2) * 0.028;
      y = Math.cos(progress * Math.PI * 2) * 0.014;
      rot = Math.sin(progress * Math.PI * 2) * 1.4;
    } else if (preset === "dramatic-push") {
      rawScale = lerp(1.0, 1.18, ease("easeInOutSine", progress));
    } else {
      const v6Cam = preset && window.PVPresetsV6?.cameraTransform
        ? window.PVPresetsV6.cameraTransform(preset, progress, timeMs, { ease, clamp01, lerp, beatEnergy })
        : null;
      if (v6Cam) {
        x = v6Cam.x;
        y = v6Cam.y;
        rot = v6Cam.rot;
        rawScale = v6Cam.rawScale;
      } else {
        const p = ease(camera.easing || "linear", progress);
        const from = camera.from || { scale: 1.06, x: 0, y: 0, rotate: 0 };
        const to = camera.to || { scale: 1.0, x: 0, y: 0, rotate: 0 };
        x = lerp(from.x || 0, to.x || 0, p);
        y = lerp(from.y || 0, to.y || 0, p);
        rot = lerp(from.rotate || 0, to.rotate || 0, p);
        rawScale = lerp(from.scale ?? 1.06, to.scale ?? 1.0, p);
      }
    }

    const minSafeScale = 1 + Math.abs(x) * 2.1 + Math.abs(y) * 2.1 + Math.abs(rot) * 0.028;
    const scale = Math.max(rawScale, minSafeScale);
    return `translate3d(${(x * 100).toFixed(3)}%, ${(y * 100).toFixed(3)}%, 0) scale(${scale.toFixed(4)}) rotate(${rot.toFixed(3)}deg)`;
  }

  function svgSpinningCrest(size = 640, styleAttr = "") {
    return `
      <svg class="gfx-crest-svg" data-role="gfx-crest" width="${size}" height="${size}" viewBox="0 0 400 400" fill="none" style="${styleAttr}">
        <circle cx="200" cy="200" r="186" stroke="var(--shot-accent)" stroke-opacity="0.28" stroke-width="1.5" stroke-dasharray="10 8"/>
        <circle cx="200" cy="200" r="158" stroke="var(--shot-accent)" stroke-opacity="0.18" stroke-width="1"/>
        <circle cx="200" cy="200" r="124" stroke="var(--secondary)" stroke-opacity="0.26" stroke-width="1.2" stroke-dasharray="3 9"/>
        <polygon points="200,8 206,18 200,28 194,18" fill="var(--shot-accent)" fill-opacity="0.5"/>
        <polygon points="200,372 206,382 200,392 194,382" fill="var(--shot-accent)" fill-opacity="0.5"/>
        <polygon points="8,200 18,194 28,200 18,206" fill="var(--shot-accent)" fill-opacity="0.5"/>
        <polygon points="372,200 382,194 392,200 382,206" fill="var(--shot-accent)" fill-opacity="0.5"/>
        <rect x="74" y="74" width="252" height="252" stroke="var(--shot-accent)" stroke-opacity="0.14" stroke-width="1" transform="rotate(45 200 200)"/>
      </svg>
    `;
  }

  function buildMarqueeBand(text, styleAttr = "") {
    const unit = escapeHtml(text || storyboard?.meta?.subtitle || storyboard?.meta?.title || "Visual Novel");
    const repeated = `${unit}   ✦   `.repeat(10);
    return `
      <div class="gfx-marquee-band" style="${styleAttr}">
        <div class="gfx-marquee-track" data-role="gfx-marquee">${repeated}</div>
      </div>
    `;
  }

  function filterClass(name) {
    return `filter-${name || "none"}`;
  }

  // AE-style Blur-to-Sharp + Gentle Drift helper
  function applyAeTextReveal(el, localMs, delayMs = 0, durMs = 680, extraTransform = "") {
    if (!el) return;
    const p = ease("easeOutCubic", clamp01((localMs - delayMs) / durMs));
    const blur = lerp(4.5, 0, p);
    const dy = lerp(16, 0, p);
    el.style.opacity = String(p.toFixed(3));
    el.style.filter = blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : "none";
    el.style.transform = `${extraTransform} translateY(${dy.toFixed(2)}px)`.trim();
  }

  function buildGraphicBackdrop(patternName, withRibbon) {
    const pat = patternName || "stripes";
    const clsMap = {
      stripes: "gfx-pat-stripes",
      polka: "gfx-pat-polka",
      grid: "gfx-pat-grid",
      sunburst: "gfx-pat-sunburst",
      checker: "gfx-pat-checker",
      "diamonds-bg": "gfx-pat-diamonds-bg",
      waves: "gfx-pat-waves",
      "hearts-bg": "gfx-pat-hearts-bg",
      ...(window.PVPresetsV6?.BACKDROP_CLASSES || {}),
    };
    const cls = clsMap[pat] || "gfx-pat-stripes";
    return `
      <div class="gfx-backdrop">
        <div class="${cls}" data-role="gfx-pat" data-pat="${escapeHtml(pat)}"></div>
        ${withRibbon ? '<div class="gfx-ribbon" data-role="gfx-ribbon-a" style="top:18%;"></div><div class="gfx-ribbon" data-role="gfx-ribbon-b" style="bottom:16%; height:90px; opacity:0.65;"></div>' : ""}
      </div>
    `;
  }

  function svgClockworkLayer() {
    const numerals = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
    const labels = numerals
      .map((n, i) => {
        const ang = ((i * 30 - 90) * Math.PI) / 180;
        const x = (960 + Math.cos(ang) * 356).toFixed(1);
        const y = (540 + Math.sin(ang) * 356 + 10).toFixed(1);
        return `<text x="${x}" y="${y}" text-anchor="middle" fill="var(--secondary)" fill-opacity="0.72" font-family="Palatino Linotype, Georgia, serif" font-size="30" letter-spacing="2">${n}</text>`;
      })
      .join("");
    return `
      <svg class="clock-svg-layer" viewBox="0 0 1920 1080" fill="none">
        <g data-role="clock-outer" style="transform-origin:960px 540px;">
          <circle cx="960" cy="540" r="410" stroke="var(--secondary)" stroke-opacity="0.58" stroke-width="2"/>
          <circle cx="960" cy="540" r="392" stroke="var(--secondary)" stroke-opacity="0.32" stroke-width="1" stroke-dasharray="6 8"/>
          <circle cx="960" cy="540" r="316" stroke="var(--shot-accent)" stroke-opacity="0.4" stroke-width="1.4"/>
          ${labels}
        </g>
        <g data-role="clock-gear" style="transform-origin:1320px 260px;">
          <circle cx="1320" cy="260" r="145" stroke="var(--secondary)" stroke-opacity="0.28" stroke-width="2" stroke-dasharray="14 10"/>
          <circle cx="1320" cy="260" r="95" stroke="var(--secondary)" stroke-opacity="0.2" stroke-width="1.5"/>
        </g>
        <g data-role="clock-hand-h" style="transform-origin:960px 540px;">
          <line x1="960" y1="540" x2="960" y2="330" stroke="var(--secondary)" stroke-width="4" stroke-linecap="round" stroke-opacity="0.82"/>
        </g>
        <g data-role="clock-hand-m" style="transform-origin:960px 540px;">
          <line x1="960" y1="540" x2="960" y2="215" stroke="var(--shot-accent)" stroke-width="2.5" stroke-linecap="round" stroke-opacity="0.9"/>
        </g>
        <circle cx="960" cy="540" r="9" fill="var(--secondary)"/>
      </svg>
    `;
  }

  function updateGraphicBackdrop(container, progress, timeMs, enablePulse = false) {
    const tSec = timeMs / 1000;
    const pulse = enablePulse ? beatEnergy(timeMs) : 0;
    const patEl = container.querySelector('[data-role="gfx-pat"]');
    if (patEl) {
      const pat = patEl.dataset.pat;
      if (pat === "sunburst") {
        patEl.style.transform = `rotate(${(tSec * 10).toFixed(2)}deg) scale(${(1 + pulse * 0.015).toFixed(4)})`;
      } else {
        const shift = (tSec * 44) % 64;
        patEl.style.transform = `translate3d(${shift.toFixed(2)}px, ${(shift * 0.5).toFixed(2)}px, 0)`;
      }
    }
    const rA = container.querySelector('[data-role="gfx-ribbon-a"]');
    const rB = container.querySelector('[data-role="gfx-ribbon-b"]');
    if (rA) rA.style.transform = `rotate(-4deg) translateX(${lerp(-90, 90, progress).toFixed(2)}px)`;
    if (rB) rB.style.transform = `rotate(-4deg) translateX(${lerp(90, -90, progress).toFixed(2)}px)`;

    const crest = container.querySelector('[data-role="gfx-crest"]');
    if (crest) {
      crest.style.transform = `translate(-50%, -50%) rotate(${(tSec * 12).toFixed(2)}deg) scale(${(1 + pulse * 0.02).toFixed(4)})`;
    }
    const mq = container.querySelector('[data-role="gfx-marquee"]');
    if (mq) {
      const shiftX = -((tSec * 88) % 900);
      mq.style.transform = `translate3d(${shiftX.toFixed(2)}px, 0, 0)`;
    }
    const glint = container.querySelector('[data-role="gfx-glint"]');
    if (glint) {
      const gx = lerp(-420, 2340, ease("easeInOutSine", clamp01((progress - 0.12) / 0.72)));
      glint.style.transform = `translateX(${gx.toFixed(2)}px) skewX(-22deg)`;
    }
  }

  function buildShotDom(container, shot) {
    const theme = resolveTheme(storyboard.meta?.theme);
    const accent = shot.accentColor || storyboard.meta?.palette?.accent || "";
    const root = document.createElement("div");
    root.className = `shot-root layout-${shot.layout || "full-cg"}`;
    if (accent) root.style.setProperty("--shot-accent", accent);
    if (shot.bgColor) root.style.setProperty("--shot-bg", shot.bgColor);

    const layout = shot.layout || "full-cg";

    if (layout === "full-cg") {
      const hasVerticalLeft = (shot.textLayers || []).some((t) => t.style === "vertical-serif-quote" && t.position === "left");
      const hasVerticalRight = (shot.textLayers || []).some((t) => t.style === "vertical-serif-quote" && (!t.position || t.position === "right"));
      root.innerHTML = `
        <div class="media-wrap">
          <img class="media-img ${filterClass(shot.filter)}" data-role="main-img" src="${escapeHtml(shot.asset)}" style="object-position:${focalPos(shot.focal)}" />
        </div>
        ${hasVerticalLeft ? '<div class="scrim-feather-left"></div>' : ""}
        ${hasVerticalRight ? '<div class="scrim-feather-right"></div>' : ""}
        ${((shot.textLayers?.length && !hasVerticalLeft && !hasVerticalRight) || shot.staff) ? '<div class="scrim-feather-bottom"></div>' : ""}
      `;
    } else if (layout === "title-card") {
      const tc = shot.titleCard || {};
      const variant = tc.variant || (theme === "cinematic-2020s" ? "editorial-left" : "center");
      const emphasizeLead = tc.emphasizeFirst ?? (theme === "taisho-sakura" || theme === "pure-moe-2010s");
      if (variant === "vertical-jp") {
        root.innerHTML = `
          ${shot.asset ? `<img class="title-card-bg ${filterClass(shot.filter)}" data-role="bg-img" src="${escapeHtml(shot.asset)}" style="object-position:${focalPos(shot.focal)}" />` : ""}
          <div class="title-card-veil"></div>
          <div class="title-card-wrap">
            <div class="title-card-content variant-vertical-jp" data-role="title-box">
              <div class="title-vertical-meta">
                ${tc.eyebrow ? `<div class="title-eyebrow" data-role="title-eyebrow">${escapeHtml(tc.eyebrow)}</div>` : ""}
                ${tc.subtitle ? `<div class="title-sub" data-role="title-sub">${escapeHtml(tc.subtitle)}</div>` : ""}
                ${tc.footer ? `<div class="title-footer" data-role="title-footer">${escapeHtml(tc.footer)}</div>` : ""}
              </div>
              <div class="title-vertical-rule" data-role="title-rule"></div>
              <div class="title-main" data-role="title-main">${formatTitleWithLead(tc.title || storyboard.meta?.title || "", emphasizeLead)}</div>
            </div>
          </div>
        `;
      } else {
        const isLeft = variant === "editorial-left";
        const pat = shot.backdropPattern || (theme === "pure-moe-2010s" ? "polka" : theme === "taisho-sakura" ? "sunburst" : "stripes");
        root.innerHTML = `
          ${buildGraphicBackdrop(pat, theme === "pure-moe-2010s" || theme === "urban-cyber-2010s")}
          ${shot.asset ? `<img class="title-card-bg ${filterClass(shot.filter)}" data-role="bg-img" src="${escapeHtml(shot.asset)}" style="object-position:${focalPos(shot.focal)}" />` : ""}
          <div class="title-card-veil"></div>
          ${svgSpinningCrest(680, isLeft ? "left:76%;top:50%;" : "left:50%;top:50%;")}
          ${tc.marquee !== false ? buildMarqueeBand(tc.subtitle || storyboard.meta?.subtitle || tc.title, "bottom:9%;") : ""}
          <div class="gfx-light-sweep" data-role="gfx-glint"></div>
          <div class="title-card-wrap">
            <div class="title-card-content variant-${escapeHtml(variant)}" data-role="title-box">
              ${tc.eyebrow ? `<div class="title-eyebrow" data-role="title-eyebrow">${escapeHtml(tc.eyebrow)}</div>` : ""}
              <div class="title-main" data-role="title-main">${formatTitleWithLead(tc.title || storyboard.meta?.title || "", emphasizeLead)}</div>
              <div class="ornament-rule ${isLeft ? "align-left" : ""}" data-role="title-rule">
                <span class="ornament-rule-line"></span>
                <span class="ornament-diamond"></span>
                <span class="ornament-rule-line"></span>
              </div>
              ${tc.subtitle ? `<div class="title-sub" data-role="title-sub">${escapeHtml(tc.subtitle)}</div>` : ""}
              ${tc.footer ? `<div class="title-footer" data-role="title-footer">${escapeHtml(tc.footer)}</div>` : ""}
            </div>
          </div>
        `;
      }
    } else if (layout === "cinematic-strip") {
      const st = shot.strip || {};
      const style = st.style || "band";
      const heightPct = st.heightPct || 54;
      root.innerHTML = `
        <img class="strip-bg-blur" src="${escapeHtml(shot.bgAsset || shot.asset)}" />
        ${st.ghostText ? `<div class="strip-ghost-text" data-role="ghost">${escapeHtml(st.ghostText)}</div>` : ""}
        <div class="${style === "frame" ? "strip-frame" : "strip-band"}" data-role="strip-box" style="${style === "band" ? `height:${heightPct}%` : ""}">
          <img class="media-img ${filterClass(shot.filter)}" data-role="main-img" src="${escapeHtml(shot.asset)}" style="object-position:${focalPos(shot.focal)}" />
        </div>
        ${(st.caption || st.subCaption) ? `
          <div class="strip-caption-block" data-role="strip-cap">
            <div class="strip-caption-main">${escapeHtml(st.caption || "")}</div>
            <div class="strip-caption-sub">${escapeHtml(st.subCaption || "")}</div>
          </div>
        ` : ""}
      `;
    } else if (layout === "split-diptych") {
      const panels = shot.panels || [];
      const dir = shot.splitDirection || "vertical";
      if (dir === "diagonal") {
        root.innerHTML = `
          <div class="split-container">
            <div class="split-panel" data-panel="0" style="top:0;bottom:0;left:0;width:60%; clip-path: polygon(0 0, 96.7% 0, 70% 100%, 0 100%);">
              <img class="media-img ${filterClass(panels[0]?.filter || shot.filter)}" data-panel-img="0" src="${escapeHtml(panels[0]?.asset || "")}" style="object-position:${focalPos(panels[0]?.focal)}" />
              ${panels[0]?.label ? `<div class="split-label">${escapeHtml(panels[0].label)}</div>` : ""}
            </div>
            <div class="split-panel" data-panel="1" style="top:0;bottom:0;right:0;width:60%; clip-path: polygon(30% 0, 100% 0, 100% 100%, 3.3% 100%);">
              <img class="media-img ${filterClass(panels[1]?.filter || shot.filter)}" data-panel-img="1" src="${escapeHtml(panels[1]?.asset || "")}" style="object-position:${focalPos(panels[1]?.focal)}" />
              ${panels[1]?.label ? `<div class="split-label" style="left:auto;right:40px;">${escapeHtml(panels[1].label)}</div>` : ""}
            </div>
            <svg class="split-diagonal-line" viewBox="0 0 1920 1080" preserveAspectRatio="none">
              <line x1="1114" y1="0" x2="806" y2="1080" stroke="rgba(255,255,255,0.92)" stroke-width="4" />
            </svg>
          </div>
        `;
      } else if (dir === "horizontal") {
        root.innerHTML = `
          <div class="split-container">
            <div class="split-panel" data-panel="0" style="left:0;right:0;top:0;height:50%;">
              <img class="media-img ${filterClass(panels[0]?.filter || shot.filter)}" data-panel-img="0" src="${escapeHtml(panels[0]?.asset || "")}" style="object-position:${focalPos(panels[0]?.focal)}" />
              ${panels[0]?.label ? `<div class="split-label">${escapeHtml(panels[0].label)}</div>` : ""}
            </div>
            <div class="split-panel" data-panel="1" style="left:0;right:0;bottom:0;height:50%;">
              <img class="media-img ${filterClass(panels[1]?.filter || shot.filter)}" data-panel-img="1" src="${escapeHtml(panels[1]?.asset || "")}" style="object-position:${focalPos(panels[1]?.focal)}" />
              ${panels[1]?.label ? `<div class="split-label">${escapeHtml(panels[1].label)}</div>` : ""}
            </div>
            <div class="split-divider-h"></div>
          </div>
        `;
      } else {
        root.innerHTML = `
          <div class="split-container">
            <div class="split-panel" data-panel="0" style="top:0;bottom:0;left:0;width:50%;">
              <img class="media-img ${filterClass(panels[0]?.filter || shot.filter)}" data-panel-img="0" src="${escapeHtml(panels[0]?.asset || "")}" style="object-position:${focalPos(panels[0]?.focal)}" />
              ${panels[0]?.label ? `<div class="split-label">${escapeHtml(panels[0].label)}</div>` : ""}
            </div>
            <div class="split-panel" data-panel="1" style="top:0;bottom:0;right:0;width:50%;">
              <img class="media-img ${filterClass(panels[1]?.filter || shot.filter)}" data-panel-img="1" src="${escapeHtml(panels[1]?.asset || "")}" style="object-position:${focalPos(panels[1]?.focal)}" />
              ${panels[1]?.label ? `<div class="split-label" style="left:auto;right:40px;">${escapeHtml(panels[1].label)}</div>` : ""}
            </div>
            <div class="split-divider-v"></div>
          </div>
        `;
      }
    } else if (layout === "split-triptych") {
      const panels = (shot.panels || []).slice(0, 3);
      const gap = 14;
      const pad = 48;
      const colW = (1920 - pad * 2 - gap * 2) / 3;
      root.innerHTML = `
        <div class="split-container" style="padding:${pad}px;">
          ${panels.map((p, idx) => {
            const left = pad + idx * (colW + gap);
            return `
              <div class="split-panel" data-panel="${idx}" style="top:${pad}px;bottom:${pad}px;left:${left}px;width:${colW}px;border:1px solid rgba(255,255,255,0.34);">
                <img class="media-img ${filterClass(p.filter || shot.filter)}" data-panel-img="${idx}" src="${escapeHtml(p.asset)}" style="object-position:${focalPos(p.focal)}" />
                ${p.label ? `<div class="split-label">${escapeHtml(p.label)}</div>` : ""}
              </div>
            `;
          }).join("")}
        </div>
      `;
    } else if (layout === "character-card") {
      const card = shot.card || {};
      const variant = card.variant && card.variant !== "auto" ? resolveTheme(card.variant) : theme;
      const align = card.align || "left";
      const fitCls = card.imageFit === "contain" ? "fit-contain" : "";
      const leftCG = align === "left";
      const infoPosCls = leftCG ? "pos-right" : "pos-left";
      const ghostPos = leftCG ? "right: 4%; bottom: 6%;" : "left: 4%; bottom: 6%;";
      const sashPos = leftCG ? "right: 22%;" : "left: 22%;";
      const sashLinePos = leftCG ? "left: 56%;" : "right: 56%;";
      const patCls =
        variant === "taisho-sakura" || variant === "painterly-art"
          ? "pattern-taisho-seigaiha"
          : variant === "pure-moe-2010s"
            ? "pattern-moe-air"
            : "";

      const cvName = card.cv || "";
      const epigraph = card.epigraph || card.role || "";
      const useVerticalQuote = card.quoteStyle === "vertical";
      const showWatermark = card.showWatermark === true;
      const cardStyle = card.style || "feather";
      const pat = shot.backdropPattern || (variant === "pure-moe-2010s" ? "polka" : variant === "taisho-sakura" ? "sunburst" : "stripes");
      const crestPos = leftCG ? "left:76%;top:50%;" : "left:24%;top:50%;";

      root.innerHTML = `
        <div class="char-card-root char-variant-${escapeHtml(variant)}">
          ${buildGraphicBackdrop(pat, true)}
          ${patCls ? `<div class="char-bg-pattern ${patCls}"></div>` : ""}
          ${svgSpinningCrest(560, crestPos)}
          ${buildMarqueeBand(card.romaji || card.name || storyboard.meta?.subtitle, "bottom:5.5%;")}
          ${cardStyle === "graphic-frame" ? `
            <div class="char-graphic-frame align-${leftCG ? "left" : "right"}" data-role="char-portrait">
              <div class="char-graphic-frame-inner">
                <img class="media-img ${fitCls} ${filterClass(shot.filter)}" data-role="main-img" src="${escapeHtml(shot.asset)}" style="object-position:${focalPos(shot.focal)}" />
              </div>
            </div>
          ` : `
            <div class="char-cg-stage align-${leftCG ? "left" : "right"}" data-role="char-portrait">
              <img class="media-img ${fitCls} ${filterClass(shot.filter)}" data-role="main-img" src="${escapeHtml(shot.asset)}" style="object-position:${focalPos(shot.focal)}" />
            </div>
          `}
          ${showWatermark && card.romaji ? `<div class="char-ghost-romaji" data-role="ghost" style="${ghostPos}">${escapeHtml(card.romaji)}</div>` : ""}
          <div class="char-info-block ${infoPosCls}" data-role="char-info">
            ${epigraph ? `<div class="char-epigraph">${escapeHtml(epigraph)}</div>` : ""}
            ${card.ruby ? `<div class="char-ruby">${escapeHtml(card.ruby)}</div>` : ""}
            <div class="char-name-display" data-role="char-name">${formatInitialHighlight(card.name || "")}</div>
            ${card.romaji ? `<div class="char-romaji-script" data-role="char-romaji">${escapeHtml(card.romaji)}</div>` : ""}
            ${cvName ? `
              <div class="char-cv-row">
                <span class="char-cv-line"></span>
                <span class="char-cv-text"><span class="cv-prefix">CV.</span>${escapeHtml(cvName)}</span>
              </div>
            ` : ""}
            ${card.quote && !useVerticalQuote ? `<div class="char-quote-clean" data-role="char-quote">${escapeHtml(card.quote)}</div>` : ""}
          </div>
          ${card.quote && useVerticalQuote ? `<div class="char-quote-vertical" data-role="char-quote" style="${leftCG ? "right:6.5%;" : "left:6.5%;"}">${escapeHtml(card.quote)}</div>` : ""}
          <div class="gfx-light-sweep" data-role="gfx-glint"></div>
        </div>
      `;
    } else if (layout === "polaroid-scatter") {
      const photos = shot.photos || [];
      root.innerHTML = `
        ${(shot.bgAsset || photos[0]?.asset) ? `<img class="polaroid-bg" src="${escapeHtml(shot.bgAsset || photos[0].asset)}" />` : ""}
        ${photos.map((ph, idx) => `
          <div class="polaroid-card" data-photo="${idx}" style="left:${ph.x ?? 50}%; top:${ph.y ?? 50}%;">
            <div class="polaroid-photo-wrap">
              <img class="media-img ${filterClass(ph.filter || shot.filter)}" data-photo-img="${idx}" src="${escapeHtml(ph.asset)}" style="object-position:${focalPos(ph.focal)}" />
            </div>
            <div class="polaroid-caption">
              <span>${escapeHtml(ph.caption || "")}</span>
              <span style="font-family:var(--font-classic-en);font-style:italic;font-size:17px;opacity:0.55;">${escapeHtml(ph.date || "")}</span>
            </div>
          </div>
        `).join("")}
      `;
    } else if (layout === "lyric-interlude") {
      const il = shot.interlude || {};
      const style = il.style || "bold-center";
      const pat = shot.backdropPattern || (theme === "pure-moe-2010s" ? "polka" : "sunburst");
      let textHtml = escapeHtml(il.text || "");
      if (il.accentWord) {
        const safeWord = escapeHtml(il.accentWord);
        textHtml = textHtml.replace(safeWord, `<span class="accent-word">${safeWord}</span>`);
      }
      root.innerHTML = `
        ${buildGraphicBackdrop(pat, true)}
        ${shot.asset ? `<img class="interlude-bg ${filterClass(shot.filter)}" src="${escapeHtml(shot.asset)}" style="object-position:${focalPos(shot.focal)}" />` : ""}
        ${svgSpinningCrest(620, "left:50%;top:50%;")}
        <div class="interlude-wrap">
          <div class="interlude-text style-${escapeHtml(style)}" data-role="il-text">${textHtml}</div>
          ${il.sub ? `<div class="interlude-sub" data-role="il-sub">${escapeHtml(il.sub)}</div>` : ""}
        </div>
        <div class="gfx-light-sweep" data-role="gfx-glint"></div>
      `;
    } else if (layout === "montage-flash") {
      const frames = shot.frames || [];
      root.innerHTML = `
        <div class="media-wrap" data-role="montage-wrap">
          ${frames.map((fr, idx) => `
            <img class="media-img ${filterClass(fr.filter || shot.filter)}" data-mframe="${idx}" src="${escapeHtml(fr.asset)}" style="position:absolute;inset:0;opacity:0;object-position:${focalPos(fr.focal)}" />
          `).join("")}
        </div>
        <div class="montage-badge" data-role="montage-cap" style="display:none;"></div>
        <div data-role="montage-flash-fx" style="position:absolute;inset:0;pointer-events:none;z-index:8;opacity:0;"></div>
      `;
    } else if (layout === "ed-credits") {
      const cr = shot.credits || {};
      const slides = cr.slides || [];
      const sections = cr.sections || [];
      root.innerHTML = `
        <div class="ed-container">
          <div class="ed-left-col">
            <div class="ed-slide-frame">
              <div class="ed-slide-inner">
                ${slides.map((sl, idx) => `
                  <img class="media-img ${filterClass(sl.filter || shot.filter)}" data-edslide="${idx}" src="${escapeHtml(sl.asset)}" style="position:absolute;inset:0;opacity:0;object-position:${focalPos(sl.focal)}" />
                `).join("")}
              </div>
            </div>
            <div class="ed-slide-caption">
              <span data-role="ed-caption"></span>
              <span data-role="ed-counter" style="font-family:var(--font-classic-en);font-style:italic;font-size:17px;opacity:0.65;"></span>
            </div>
          </div>
          <div class="ed-right-col" data-role="ed-col">
            <div class="ed-roll-track" data-role="ed-track">
              ${sections.map((sec) => `
                <div class="ed-section">
                  <div class="ed-section-heading">${escapeHtml(sec.heading)}</div>
                  ${(sec.items || []).map((row) => `
                    <div class="ed-credit-row">
                      <span class="ed-credit-role">${escapeHtml(row[0] || "")}</span>
                      <span class="ed-credit-name">${escapeHtml(row[1] || "")}</span>
                    </div>
                  `).join("")}
                </div>
              `).join("")}
              ${cr.endMessage ? `<div class="ed-end-message">${escapeHtml(cr.endMessage)}</div>` : ""}
            </div>
          </div>
        </div>
      `;
    } else if (layout === "slit-open") {
      const slit = shot.slit || {};
      const pat = shot.backdropPattern || (theme === "pure-moe-2010s" ? "polka" : theme === "taisho-sakura" ? "sunburst" : "stripes");
      root.innerHTML = `
        ${buildGraphicBackdrop(pat, true)}
        <div class="slit-stage" data-role="slit-stage">
          <img class="media-img ${filterClass(shot.filter)}" data-role="main-img" src="${escapeHtml(shot.asset)}" style="object-position:${focalPos(shot.focal)}" />
        </div>
        <div class="slit-rule-top" data-role="slit-top"></div>
        <div class="slit-rule-bottom" data-role="slit-bottom"></div>
      `;
      void slit;
    } else if (layout === "filmstrip-scroll") {
      const panels = shot.panels || [];
      const pat = shot.backdropPattern || (theme === "pure-moe-2010s" ? "polka" : "stripes");
      root.innerHTML = `
        ${buildGraphicBackdrop(pat, false)}
        <div class="filmstrip-track-wrap">
          <div class="filmstrip-rail-top"></div>
          <div class="filmstrip-track" data-role="fs-track">
            ${panels.map((p, idx) => `
              <div class="filmstrip-card" data-fscard="${idx}">
                <div class="filmstrip-card-inner">
                  <img class="media-img ${filterClass(p.filter || shot.filter)}" data-fsimg="${idx}" src="${escapeHtml(p.asset)}" style="object-position:${focalPos(p.focal)}" />
                </div>
              </div>
            `).join("")}
          </div>
          <div class="filmstrip-rail-bottom"></div>
        </div>
      `;
    } else if (layout === "collage-stage") {
      const cards = shot.cards || shot.panels || [];
      const pat = shot.backdropPattern || (theme === "pure-moe-2010s" ? "sunburst" : "grid");
      const defaults = [
        { x: 29, y: 48, w: 760, h: 460, angle: -4 },
        { x: 71, y: 36, w: 660, h: 400, angle: 3.5 },
        { x: 65, y: 74, w: 580, h: 340, angle: -2.5 },
      ];
      root.innerHTML = `
        ${buildGraphicBackdrop(pat, true)}
        ${cards.map((c, idx) => {
          const d = defaults[idx % defaults.length];
          const w = c.w || d.w;
          const h = c.h || d.h;
          const x = c.x ?? d.x;
          const y = c.y ?? d.y;
          return `
            <div class="collage-card" data-ccard="${idx}" style="left:${x}%; top:${y}%; width:${w}px; height:${h}px;">
              <div class="collage-card-inner">
                <img class="media-img ${filterClass(c.filter || shot.filter)}" data-cimg="${idx}" src="${escapeHtml(c.asset)}" style="object-position:${focalPos(c.focal)}" />
              </div>
            </div>
          `;
        }).join("")}
      `;
    } else if (layout === "beat-quad") {
      const panels = (shot.panels || []).slice(0, 4);
      root.innerHTML = `
        <div class="quad-grid">
          ${panels.map((p, idx) => `
            <div class="quad-cell" data-qcell="${idx}">
              <img class="media-img ${filterClass(p.filter || shot.filter)}" data-qimg="${idx}" src="${escapeHtml(p.asset)}" style="object-position:${focalPos(p.focal)}" />
            </div>
          `).join("")}
        </div>
      `;
    } else if (layout === "parallax-stage") {
      const actors = shot.actors || [];
      const bgBlur = shot.bgBlurPx ?? 3;
      root.innerHTML = `
        <div class="parallax-bg-wrap">
          <img class="parallax-bg-img ${filterClass(shot.filter)}" data-role="pstage-bg" src="${escapeHtml(shot.bgAsset || shot.asset || "")}" style="object-position:${focalPos(shot.focal)}; filter:blur(${bgBlur}px);" />
        </div>
        <div class="parallax-bg-veil"></div>
        ${shot.withRibbon !== false ? '<div class="gfx-ribbon" data-role="gfx-ribbon-a" style="top:24%; z-index:3;"></div>' : ""}
        ${actors.map((a, idx) => {
          const x = a.x ?? (actors.length === 1 ? 50 : 25 + idx * (50 / Math.max(1, actors.length - 1)));
          const hPct = a.heightPct ?? 88;
          const sil = a.silhouette !== false ? "with-silhouette" : "";
          return `
            <div class="parallax-actor ${sil}" data-pactor="${idx}" style="left:${x}%; height:${hPct}%; bottom:${a.bottomPct ?? -2}%;">
              <img src="${escapeHtml(a.asset)}" />
            </div>
          `;
        }).join("")}
      `;
    } else if (layout === "sd-parade") {
      const chibis = shot.chibis || shot.actors || [];
      const pat = shot.backdropPattern || (theme === "pure-moe-2010s" ? "polka" : "stripes");
      const defaultShape = shot.shape || "circle";
      root.innerHTML = `
        ${buildGraphicBackdrop(pat, true)}
        ${svgSpinningCrest(760, "left:50%;top:42%;opacity:0.75;")}
        ${buildMarqueeBand(shot.marqueeText || storyboard.meta?.subtitle || storyboard.meta?.title, "top:8%;")}
        <div class="sd-ground-band"></div>
        <div class="sd-stage-lane">
          ${chibis.map((c, idx) => {
            const x = c.x ?? (17 + idx * (66 / Math.max(1, chibis.length - 1)));
            const hPct = c.heightPct ?? 46;
            const shp = c.shape || defaultShape;
            const shpCls = shp === "raw" ? "" : `shape-${shp}`;
            return `
              <div class="sd-chibi ${shpCls}" data-sd="${idx}" style="left:${chibis.length === 1 ? 50 : x}%; height:${hPct}%;">
                <img src="${escapeHtml(c.asset)}" style="object-position:${focalPos(c.focal || [0.5, 0.35])}" />
              </div>
            `;
          }).join("")}
        </div>
      `;
    } else if (layout === "magazine-cover") {
      const mag = shot.magazine || {};
      const pat = shot.backdropPattern || "polka";
      const side = mag.align === "right" ? "side-left" : "side-right";
      root.innerHTML = `
        ${buildGraphicBackdrop(pat, true)}
        ${svgSpinningCrest(740, "left:50%;top:50%;")}
        ${buildMarqueeBand(mag.masthead || storyboard.meta?.subtitle || "SPECIAL ISSUE", "bottom:5%;")}
        <div class="mag-page" data-role="mag-page">
          <div class="mag-masthead">${escapeHtml(mag.masthead || "SPECIAL")}</div>
          <div class="mag-photo-box">
            <img class="media-img ${filterClass(shot.filter)}" data-role="main-img" src="${escapeHtml(shot.asset)}" style="object-position:${focalPos(shot.focal)}" />
            <div class="mag-headline-overlay">
              ${mag.name ? `<div class="mag-cover-name">${escapeHtml(mag.name)}</div>` : ""}
              ${mag.sub ? `<div class="mag-cover-sub">${escapeHtml(mag.sub)}</div>` : ""}
            </div>
          </div>
        </div>
        ${(mag.issue || mag.tagline) ? `
          <div class="mag-side-callout ${side}" data-role="mag-side">
            ${mag.issue ? `<div class="mag-issue">${escapeHtml(mag.issue)}</div>` : ""}
            ${mag.tagline ? `<div class="mag-side-title">${escapeHtml(mag.tagline)}</div>` : ""}
          </div>
        ` : ""}
        <div class="gfx-light-sweep" data-role="gfx-glint"></div>
      `;
    } else if (layout === "clockwork-reveal") {
      const pat = shot.backdropPattern || "diamonds-bg";
      root.innerHTML = `
        ${buildGraphicBackdrop(pat, false)}
        <div class="clock-aperture" data-role="clock-ap">
          <img class="media-img ${filterClass(shot.filter)}" data-role="main-img" src="${escapeHtml(shot.asset)}" style="object-position:${focalPos(shot.focal)}" />
        </div>
        ${svgClockworkLayer()}
      `;
    } else if (layout === "ribbon-cross") {
      const pat = shot.backdropPattern || "hearts-bg";
      const insets = (shot.insets || shot.panels || []).slice(0, 2);
      root.innerHTML = `
        ${buildGraphicBackdrop(pat, false)}
        <div class="rc-band-a" data-role="rc-a"></div>
        <div class="rc-band-b" data-role="rc-b"></div>
        ${buildMarqueeBand(shot.marqueeText || storyboard.meta?.subtitle, "top:6%;")}
        <div class="rc-center-frame" data-role="rc-center">
          <img class="media-img ${filterClass(shot.filter)}" data-role="main-img" src="${escapeHtml(shot.asset)}" style="object-position:${focalPos(shot.focal)}" />
        </div>
        ${insets[0] ? `
          <div class="rc-inset-card" data-rcin="0" style="left:11%;top:18%;">
            <img class="media-img ${filterClass(insets[0].filter || shot.filter)}" src="${escapeHtml(insets[0].asset)}" style="object-position:${focalPos(insets[0].focal)}" />
          </div>
        ` : ""}
        ${insets[1] ? `
          <div class="rc-inset-card" data-rcin="1" style="right:11%;bottom:14%;">
            <img class="media-img ${filterClass(insets[1].filter || shot.filter)}" src="${escapeHtml(insets[1].asset)}" style="object-position:${focalPos(insets[1].focal)}" />
          </div>
        ` : ""}
      `;
    } else if (layout === "film-contact-wall") {
      const panels = shot.panels || [];
      const six = [];
      for (let i = 0; i < 6; i++) six.push(panels[i % Math.max(1, panels.length)] || { asset: shot.asset });
      root.innerHTML = `
        ${buildGraphicBackdrop(shot.backdropPattern || "stripes", false)}
        <div class="fcw-stage" data-role="fcw-stage">
          ${six.map((p, idx) => `
            <div class="fcw-tile" data-fcw="${idx}">
              <div class="fcw-tile-inner">
                <img class="media-img ${filterClass(p.filter || shot.filter)}" src="${escapeHtml(p.asset)}" style="object-position:${focalPos(p.focal)}" />
              </div>
            </div>
          `).join("")}
        </div>
      `;
    } else if (layout === "duotone-pop") {
      root.innerHTML = `
        <div class="dp-bg-layer">
          <img class="media-img filter-mono-high-contrast" data-role="dp-bg" src="${escapeHtml(shot.bgAsset || shot.asset)}" style="object-position:${focalPos(shot.focal)}" />
        </div>
        <div class="dp-tint-veil"></div>
        <div class="dp-dim-veil"></div>
        ${buildMarqueeBand(shot.marqueeText || storyboard.meta?.subtitle || storyboard.meta?.title, "top:8%;")}
        ${buildMarqueeBand(shot.marqueeText || storyboard.meta?.subtitle || storyboard.meta?.title, "bottom:8%;")}
        <div class="dp-color-window" data-role="dp-win">
          <div class="dp-color-window-inner">
            <img class="media-img ${filterClass(shot.filter)}" data-role="main-img" src="${escapeHtml(shot.asset)}" style="object-position:${focalPos(shot.focal)}" />
          </div>
        </div>
        <div class="gfx-light-sweep" data-role="gfx-glint"></div>
      `;
    } else if (layout === "petal-window") {
      const pw = shot.window || {};
      const shape = pw.shape || "arch";
      const pat = shot.backdropPattern || "waves";
      root.innerHTML = `
        ${buildGraphicBackdrop(pat, false)}
        ${svgSpinningCrest(900, "left:50%;top:50%;")}
        <div class="pw-window-wrap shape-${escapeHtml(shape)}" data-role="pw-wrap">
          <div class="pw-window-clip">
            <img class="media-img ${filterClass(shot.filter)}" data-role="main-img" src="${escapeHtml(shot.asset)}" style="object-position:${focalPos(shot.focal)}" />
          </div>
        </div>
        ${pw.title ? `<div class="pw-side-title" data-role="pw-title">${escapeHtml(pw.title)}</div>` : ""}
        <div class="gfx-light-sweep" data-role="gfx-glint"></div>
      `;
    } else if (layout === "lyric-kinetic") {
      const lines = shot.lines || [{ text: shot.interlude?.text || storyboard.meta?.title || "", hero: true }];
      const pat = shot.backdropPattern || "sunburst";
      root.innerHTML = `
        ${buildGraphicBackdrop(pat, true)}
        ${shot.asset ? `<img class="interlude-bg ${filterClass(shot.filter)}" src="${escapeHtml(shot.asset)}" style="object-position:${focalPos(shot.focal)}" />` : ""}
        ${svgSpinningCrest(680, "left:50%;top:50%;")}
        <div class="lk-stage">
          ${lines.map((ln, idx) => `
            <div class="lk-line ${ln.hero ? "is-hero" : ""}" data-lk="${idx}">${escapeHtml(typeof ln === "string" ? ln : ln.text)}</div>
          `).join("")}
        </div>
        <div class="gfx-light-sweep" data-role="gfx-glint"></div>
      `;
    } else if (layout === "gallery-carousel") {
      const panels = (shot.panels || []).slice(0, 3);
      const pat = shot.backdropPattern || "checker";
      root.innerHTML = `
        ${buildGraphicBackdrop(pat, true)}
        ${buildMarqueeBand(shot.marqueeText || storyboard.meta?.subtitle || storyboard.meta?.title, "bottom:6.5%;")}
        ${panels.map((p, idx) => `
          <div class="gc-card" data-gc="${idx}">
            <div class="gc-card-inner">
              <img class="media-img ${filterClass(p.filter || shot.filter)}" src="${escapeHtml(p.asset)}" style="object-position:${focalPos(p.focal)}" />
            </div>
          </div>
        `).join("")}
      `;
    } else if (window.PVPresetsV6?.buildLayout) {
      window.PVPresetsV6.buildLayout(root, shot, theme, {
        buildGraphicBackdrop,
        filterClass,
        escapeHtml,
        focalPos,
      });
    }

    if (Array.isArray(shot.textLayers)) {
      shot.textLayers.forEach((tl, idx) => {
        const div = document.createElement("div");
        const styleName = tl.style || "editorial-caption";
        const pos = tl.position || (styleName === "vertical-serif-quote" ? "right" : "bottom-left");
        div.className = `text-layer tl-${styleName} pos-${pos}`;
        div.dataset.tl = String(idx);
        if (styleName === "vertical-serif-quote") {
          div.innerHTML = `<div>${escapeHtml(tl.text)}</div>${tl.sub ? `<div class="tl-sub">${escapeHtml(tl.sub)}</div>` : ""}`;
        } else if (styleName === "kinetic-word") {
          div.innerHTML = `<span>${escapeHtml(tl.text)}</span>`;
        } else if (styleName === "moe-tag") {
          div.innerHTML = `<div class="tl-main">${escapeHtml(tl.text)}</div>${tl.sub ? `<div class="tl-sub">${escapeHtml(tl.sub)}</div>` : ""}`;
        } else {
          div.innerHTML = `${tl.sub ? `<div class="tl-sub">${escapeHtml(tl.sub)}</div>` : ""}<div class="tl-main">${escapeHtml(tl.text)}</div>`;
        }
        root.appendChild(div);
      });
    }

    if (shot.staff && shot.staff.name) {
      const sb = document.createElement("div");
      sb.className = `staff-badge pos-${shot.staff.position || "bottom-right"}`;
      sb.dataset.role = "staff-badge";
      sb.innerHTML = `
        <div class="staff-role">${escapeHtml(shot.staff.role || "")}</div>
        <div class="staff-name">${escapeHtml(shot.staff.name)}</div>
      `;
      root.appendChild(sb);
    }

    container.innerHTML = "";
    container.appendChild(root);
  }

  function updateShotDom(container, shot, localMs) {
    const dur = Math.max(1, shot.endMs - shot.startMs);
    const progress = clamp01(localMs / dur);
    const absMs = shot.startMs + localMs;
    const layout = shot.layout || "full-cg";

    if (layout === "full-cg") {
      const img = container.querySelector('[data-role="main-img"]');
      const cam = shot.camera || { preset: "drift-tilt" };
      if (img) img.style.transform = cameraTransform(cam, progress, absMs);
    } else if (layout === "title-card") {
      updateGraphicBackdrop(container, progress, absMs);
      const bg = container.querySelector('[data-role="bg-img"]');
      if (bg) bg.style.transform = cameraTransform(shot.camera || { preset: "snap-in" }, progress, absMs);
      applyAeTextReveal(container.querySelector('[data-role="title-eyebrow"]'), localMs, 80, 520);
      const mainEl = container.querySelector('[data-role="title-main"]');
      if (mainEl) {
        const p = ease("easeOutBack", clamp01(localMs / 680));
        const pulse = shot.beatPulse ? beatEnergy(absMs) * 0.014 : 0;
        mainEl.style.opacity = String(clamp01(localMs / 280));
        mainEl.style.transform = `translateY(${lerp(24, 0, p).toFixed(2)}px) scale(${(lerp(0.92, 1.0, p) + pulse).toFixed(4)})`;
      }
      const rule = container.querySelector('[data-role="title-rule"]');
      if (rule) {
        const rIn = ease("easeOutExpo", clamp01((localMs - 180) / 620));
        rule.style.transform = shot.titleCard?.variant === "vertical-jp" ? `scaleY(${rIn.toFixed(4)})` : `scaleX(${rIn.toFixed(4)})`;
      }
      applyAeTextReveal(container.querySelector('[data-role="title-sub"]'), localMs, 240, 580);
      const footer = container.querySelector('[data-role="title-footer"]');
      if (footer) footer.style.opacity = String((clamp01((localMs - 480) / 480) * 0.65).toFixed(3));
    } else if (layout === "cinematic-strip") {
      updateGraphicBackdrop(container, progress, absMs);
      const img = container.querySelector('[data-role="main-img"]');
      if (img) img.style.transform = cameraTransform(shot.camera || { preset: "drift-tilt" }, progress, absMs);
      const box = container.querySelector('[data-role="strip-box"]');
      const rev = ease("easeOutExpo", clamp01(localMs / 540));
      if (box) box.style.clipPath = `inset(0 ${((1 - rev) * 50).toFixed(2)}% 0 ${((1 - rev) * 50).toFixed(2)}%)`;
      const ghost = container.querySelector('[data-role="ghost"]');
      if (ghost) ghost.style.transform = `translate(${lerp(-54, -46, progress).toFixed(2)}%, -50%)`;
      applyAeTextReveal(container.querySelector('[data-role="strip-cap"]'), localMs, 240, 480);
    } else if (layout === "split-diptych") {
      const p0 = container.querySelector('[data-panel="0"]');
      const p1 = container.querySelector('[data-panel="1"]');
      const e0 = ease("easeOutExpo", clamp01(localMs / 440));
      const e1 = ease("easeOutExpo", clamp01((localMs - 160) / 460));
      if (p0) p0.style.transform = `translate3d(${lerp(-50, 0, e0).toFixed(2)}px, ${lerp(-24, 0, e0).toFixed(2)}px, 0)`;
      if (p1) {
        p1.style.opacity = String(clamp01((localMs - 120) / 180));
        p1.style.transform = `translate3d(${lerp(50, 0, e1).toFixed(2)}px, ${lerp(24, 0, e1).toFixed(2)}px, 0)`;
      }
      const img0 = container.querySelector('[data-panel-img="0"]');
      const img1 = container.querySelector('[data-panel-img="1"]');
      const pump = shot.beatPulse ? beatEnergy(absMs) * 0.016 : 0;
      if (img0) img0.style.transform = `translate3d(${lerp(-2.5, 2.5, progress).toFixed(2)}%, ${lerp(-2.5, 2.5, progress).toFixed(2)}%, 0) scale(${(lerp(1.12, 1.05, progress) + pump).toFixed(4)})`;
      if (img1) img1.style.transform = `translate3d(${lerp(2.5, -2.5, progress).toFixed(2)}%, ${lerp(2.5, -2.5, progress).toFixed(2)}%, 0) scale(${(lerp(1.05, 1.12, progress) + pump).toFixed(4)})`;
    } else if (layout === "split-triptych") {
      const stagger = shot.staggerMs ?? 220;
      for (let i = 0; i < 3; i++) {
        const panel = container.querySelector(`[data-panel="${i}"]`);
        const img = container.querySelector(`[data-panel-img="${i}"]`);
        const pIn = ease("easeOutExpo", clamp01((localMs - i * stagger) / 440));
        if (panel) {
          panel.style.opacity = String(clamp01((localMs - i * stagger) / 200));
          panel.style.transform = `translateY(${lerp(i % 2 === 0 ? -48 : 48, 0, pIn).toFixed(2)}px)`;
        }
        if (img) img.style.transform = cameraTransform(shot.camera || { from: { scale: i % 2 === 0 ? 1.1 : 1.03 }, to: { scale: i % 2 === 0 ? 1.03 : 1.1 }, easing: "linear" }, progress, absMs);
      }
    } else if (layout === "character-card") {
      updateGraphicBackdrop(container, progress, absMs);
      const card = shot.card || {};
      const dirSign = (card.align || "left") === "left" ? -1 : 1;
      const pPort = ease("easeOutBack", clamp01(localMs / 580));
      const port = container.querySelector('[data-role="char-portrait"]');
      if (port) {
        port.style.opacity = String(clamp01(localMs / 220));
        const tilt = card.style === "graphic-frame" || port.classList.contains("char-graphic-frame") ? lerp(dirSign * 2.5, dirSign * 0.8, progress) : 0;
        port.style.transform = `translateX(${lerp(dirSign * 72, 0, pPort).toFixed(2)}px) rotate(${tilt.toFixed(2)}deg)`;
      }
      const img = container.querySelector('[data-role="main-img"]');
      if (img) img.style.transform = cameraTransform(shot.camera || { preset: "snap-in" }, progress, absMs);

      const info = container.querySelector('[data-role="char-info"]');
      if (info) {
        const pInfo = ease("easeOutExpo", clamp01((localMs - 140) / 560));
        const blur = lerp(4, 0, pInfo);
        info.style.opacity = String(pInfo.toFixed(3));
        info.style.filter = blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : "none";
        info.style.transform = `translate3d(${lerp(-dirSign * 38, 0, pInfo).toFixed(2)}px, -50%, 0)`;
      }
      const ghost = container.querySelector('[data-role="ghost"]');
      if (ghost) ghost.style.transform = `translateX(${lerp(dirSign * 30, -dirSign * 30, progress).toFixed(2)}px)`;
    } else if (layout === "polaroid-scatter") {
      const photos = shot.photos || [];
      photos.forEach((ph, idx) => {
        const cardEl = container.querySelector(`[data-photo="${idx}"]`);
        const imgEl = container.querySelector(`[data-photo-img="${idx}"]`);
        const inMs = ph.inMs ?? idx * 550;
        const e = ease("easeOutBack", clamp01((localMs - inMs) / 520));
        const ang = ph.angle ?? (idx % 2 === 0 ? -4 : 4);
        const floatY = Math.sin(progress * Math.PI * 1.5 + idx) * 8;
        if (cardEl) {
          cardEl.style.opacity = String(clamp01((localMs - inMs) / 220));
          cardEl.style.transform = `translate(-50%, -50%) translateY(${(lerp(-44, 0, e) + floatY).toFixed(2)}px) rotate(${(ang + lerp(4, 0, e)).toFixed(2)}deg) scale(${lerp(1.08, 1.0, e).toFixed(4)})`;
        }
        if (imgEl) imgEl.style.transform = `scale(${lerp(1.08, 1.01, progress).toFixed(4)})`;
      });
    } else if (layout === "lyric-interlude") {
      updateGraphicBackdrop(container, progress, absMs);
      const ilText = container.querySelector('[data-role="il-text"]');
      const ilSub = container.querySelector('[data-role="il-sub"]');
      const tOut = 1 - clamp01((localMs - (dur - 260)) / 260);
      if (ilText) {
        const p = ease("easeOutBack", clamp01(localMs / 520));
        const blur = lerp(5, 0, clamp01(localMs / 400));
        ilText.style.opacity = String((clamp01(localMs / 240) * tOut).toFixed(3));
        ilText.style.filter = blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : "none";
        ilText.style.transform = `scale(${lerp(1.08, 1.0, p).toFixed(4)})`;
      }
      if (ilSub) {
        const ps = ease("easeOutCubic", clamp01((localMs - 160) / 420));
        ilSub.style.opacity = String((ps * tOut * 0.85).toFixed(3));
      }
    } else if (layout === "montage-flash") {
      const frames = shot.frames || [];
      let acc = 0;
      let activeIdx = frames.length - 1;
      let frameLocal = 0;
      let frameDur = 400;
      for (let i = 0; i < frames.length; i++) {
        const d = frames[i].durationMs || Math.floor(dur / Math.max(1, frames.length));
        if (localMs < acc + d || i === frames.length - 1) {
          activeIdx = i;
          frameLocal = Math.max(0, localMs - acc);
          frameDur = Math.max(1, d);
          break;
        }
        acc += d;
      }
      frames.forEach((fr, idx) => {
        const img = container.querySelector(`[data-mframe="${idx}"]`);
        if (!img) return;
        if (idx === activeIdx) {
          img.style.opacity = "1";
          const fp = clamp01(frameLocal / frameDur);
          img.style.transform = `scale(${lerp(1.09, 1.01, ease("easeOutCubic", fp)).toFixed(4)})`;
        } else {
          img.style.opacity = "0";
        }
      });
      const capEl = container.querySelector('[data-role="montage-cap"]');
      if (capEl) {
        const caption = frames[activeIdx]?.caption || "";
        capEl.style.display = caption ? "block" : "none";
        capEl.textContent = caption;
      }
      const flashEl = container.querySelector('[data-role="montage-flash-fx"]');
      const fb = shot.flashBetween || "white";
      if (flashEl && fb !== "none" && activeIdx > 0 && frameLocal < 110) {
        const fp = 1 - frameLocal / 110;
        flashEl.style.opacity = String((fp * 0.72).toFixed(3));
        flashEl.style.background = fb === "black" ? "#000" : fb === "chromatic" ? "linear-gradient(90deg, rgba(255,30,70,0.45), rgba(30,220,255,0.45))" : "#fff";
      } else if (flashEl) {
        flashEl.style.opacity = "0";
      }
    } else if (layout === "ed-credits") {
      const cr = shot.credits || {};
      const slides = cr.slides || [];
      if (slides.length > 0) {
        const perSlide = dur / slides.length;
        const idx = Math.min(slides.length - 1, Math.floor(localMs / perSlide));
        const slideLocal = localMs - idx * perSlide;
        const fadeDur = Math.min(900, perSlide * 0.28);
        slides.forEach((sl, i) => {
          const el = container.querySelector(`[data-edslide="${i}"]`);
          if (!el) return;
          let op = 0;
          if (i === idx) {
            op = idx === 0 ? clamp01(slideLocal / 600) : clamp01(slideLocal / fadeDur);
            el.style.zIndex = "2";
            el.style.transform = `scale(${lerp(1.06, 1.0, clamp01(slideLocal / perSlide)).toFixed(4)})`;
          } else if (i === idx - 1 && slideLocal < fadeDur) {
            op = 1;
            el.style.zIndex = "1";
          }
          el.style.opacity = String(op.toFixed(3));
        });
        const capEl = container.querySelector('[data-role="ed-caption"]');
        const cntEl = container.querySelector('[data-role="ed-counter"]');
        if (capEl) capEl.textContent = slides[idx]?.caption || "";
        if (cntEl) cntEl.textContent = `${idx + 1} / ${slides.length}`;
      }
      const col = container.querySelector('[data-role="ed-col"]');
      const track = container.querySelector('[data-role="ed-track"]');
      if (col && track) {
        const colH = col.clientHeight || 820;
        const trackH = track.scrollHeight || 1200;
        track.style.transform = `translateY(${lerp(colH * 0.78, -(trackH - colH * 0.42), progress).toFixed(2)}px)`;
      }
    } else if (layout === "slit-open") {
      updateGraphicBackdrop(container, progress, shot.startMs + localMs);
      const slit = shot.slit || {};
      const openAt = slit.openAtMs ?? Math.round(dur * 0.42);
      const openDur = slit.openDurationMs ?? 420;
      const slitHalf = slit.slitHalfPct ?? 16; // 32% tall slit centered on focal Y!
      const fy = Array.isArray(shot.focal) ? clamp01(shot.focal[1]) * 100 : 42;
      const closedTop = Math.max(4, Math.min(100 - slitHalf * 2 - 4, fy - slitHalf));
      const closedBot = Math.max(4, 100 - (closedTop + slitHalf * 2));
      const openP = ease("easeOutExpo", clamp01((localMs - openAt) / openDur));
      const topInset = lerp(closedTop, 0, openP);
      const botInset = lerp(closedBot, 0, openP);
      const slitStage = container.querySelector('[data-role="slit-stage"]');
      const ruleTop = container.querySelector('[data-role="slit-top"]');
      const ruleBot = container.querySelector('[data-role="slit-bottom"]');
      const img = container.querySelector('[data-role="main-img"]');
      if (slitStage) slitStage.style.clipPath = `inset(${topInset.toFixed(2)}% 0 ${botInset.toFixed(2)}% 0)`;
      if (ruleTop) {
        ruleTop.style.top = `${topInset.toFixed(2)}%`;
        ruleTop.style.opacity = String((1 - openP).toFixed(3));
      }
      if (ruleBot) {
        ruleBot.style.bottom = `${botInset.toFixed(2)}%`;
        ruleBot.style.opacity = String((1 - openP).toFixed(3));
      }
      if (img) {
        const zoom = lerp(1.12, 1.01, openP) * lerp(1.03, 1.0, progress);
        img.style.transform = `scale(${zoom.toFixed(4)})`;
      }
    } else if (layout === "filmstrip-scroll") {
      updateGraphicBackdrop(container, progress, shot.startMs + localMs);
      const panels = shot.panels || [];
      const track = container.querySelector('[data-role="fs-track"]');
      const dir = shot.scrollDirection === "right" ? 1 : -1;
      const totalWidth = panels.length * 984;
      const travel = Math.max(480, totalWidth - 1650);
      const startX = dir < 0 ? 120 : -travel;
      const endX = dir < 0 ? -travel : 120;
      if (track) {
        const x = lerp(startX, endX, ease("easeInOutSine", progress));
        track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
      }
      panels.forEach((p, idx) => {
        const img = container.querySelector(`[data-fsimg="${idx}"]`);
        if (img) {
          const parallax = lerp(-0.03, 0.03, progress) * (idx % 2 === 0 ? 1 : -1);
          img.style.transform = `translate3d(${(parallax * 100).toFixed(2)}%, 0, 0) scale(1.08)`;
        }
      });
    } else if (layout === "collage-stage") {
      updateGraphicBackdrop(container, progress, shot.startMs + localMs);
      const cards = shot.cards || shot.panels || [];
      const stagger = shot.staggerMs ?? 380;
      const defaultAngles = [-4, 3.5, -2.5];
      cards.forEach((c, idx) => {
        const el = container.querySelector(`[data-ccard="${idx}"]`);
        const img = container.querySelector(`[data-cimg="${idx}"]`);
        const inMs = c.inMs ?? idx * stagger;
        const t = clamp01((localMs - inMs) / 520);
        const e = ease("easeOutBack", t);
        const ang = c.angle ?? defaultAngles[idx % defaultAngles.length];
        const fromX = idx % 2 === 0 ? -110 : 110;
        const driftY = Math.sin(progress * Math.PI + idx) * 8;
        if (el) {
          el.style.opacity = String(clamp01((localMs - inMs) / 180));
          el.style.transform = `translate(-50%, -50%) translate3d(${lerp(fromX, 0, e).toFixed(2)}px, ${driftY.toFixed(2)}px, 0) rotate(${(ang + lerp(6, 0, e)).toFixed(2)}deg) scale(${lerp(0.86, 1.0, e).toFixed(4)})`;
        }
        if (img) img.style.transform = `scale(${lerp(1.08, 1.01, progress).toFixed(4)})`;
      });
    } else if (layout === "beat-quad") {
      const stagger = shot.staggerMs ?? 420;
      const dirs = [
        [-40, -30],
        [40, -30],
        [-40, 30],
        [40, 30],
      ];
      for (let i = 0; i < 4; i++) {
        const cell = container.querySelector(`[data-qcell="${i}"]`);
        const img = container.querySelector(`[data-qimg="${i}"]`);
        const t = clamp01((localMs - i * stagger) / 360);
        const e = ease("easeOutExpo", t);
        if (cell) {
          cell.style.opacity = String(clamp01((localMs - i * stagger) / 140));
          cell.style.transform = `translate3d(${lerp(dirs[i][0], 0, e).toFixed(2)}px, ${lerp(dirs[i][1], 0, e).toFixed(2)}px, 0) scale(${lerp(0.92, 1.0, e).toFixed(4)})`;
        }
        if (img) img.style.transform = `scale(${lerp(1.12, 1.02, clamp01((localMs - i * stagger) / Math.max(1, dur - i * stagger))).toFixed(4)})`;
      }
    } else if (layout === "parallax-stage") {
      const bg = container.querySelector('[data-role="pstage-bg"]');
      if (bg) bg.style.transform = cameraTransform(shot.camera || { from: { scale: 1.08, x: -0.025 }, to: { scale: 1.03, x: 0.025 }, easing: "linear" }, progress);
      updateGraphicBackdrop(container, progress, shot.startMs + localMs, Boolean(shot.beatPulse));
      const actors = shot.actors || [];
      const tSec = (shot.startMs + localMs) / 1000;
      actors.forEach((a, idx) => {
        const el = container.querySelector(`[data-pactor="${idx}"]`);
        if (!el) return;
        const inMs = a.inMs ?? idx * 240;
        const enterP = ease("easeOutCubic", clamp01((localMs - inMs) / 560));
        const enterFrom = a.enterFrom || (idx % 2 === 0 ? "left" : "right");
        const startDx = enterFrom === "left" ? -120 : enterFrom === "right" ? 120 : 0;
        const startDy = enterFrom === "bottom" ? 90 : 0;
        const drift = lerp(a.driftX ?? (idx % 2 === 0 ? -24 : 24), -(a.driftX ?? (idx % 2 === 0 ? -24 : 24)), progress);
        // Smooth gentle parallax breathing only (no physical vertical hopping on standing sprites!)
        const breatheAmp = a.breathePx ?? 0;
        const breatheY = breatheAmp > 0 ? Math.sin(tSec * 1.4 + idx * 1.1) * breatheAmp : 0;
        el.style.opacity = String(clamp01((localMs - inMs) / 220));
        el.style.transform = `translateX(-50%) translate3d(${(lerp(startDx, 0, enterP) + drift).toFixed(2)}px, ${(lerp(startDy, 0, enterP) + breatheY).toFixed(2)}px, 0)`;
      });
    } else if (layout === "sd-parade") {
      updateGraphicBackdrop(container, progress, shot.startMs + localMs, Boolean(shot.beatPulse));
      const chibis = shot.chibis || shot.actors || [];
      const bpm = storyboard.meta?.audio?.bpm || 132;
      const beatSec = 60 / bpm;
      const tSec = (shot.startMs + localMs) / 1000;
      const stagger = shot.staggerMs ?? Math.round(beatSec * 500);
      const march = shot.marchPx ?? 90;
      chibis.forEach((c, idx) => {
        const el = container.querySelector(`[data-sd="${idx}"]`);
        if (!el) return;
        const inMs = c.inMs ?? idx * stagger;
        const popP = ease("easeOutBack", clamp01((localMs - inMs) / 420));
        const hopPhase = (tSec / beatSec) * Math.PI * 0.5 + idx * 0.9;
        const hopY = -Math.abs(Math.sin(hopPhase)) * (c.hopPx ?? 16);
        const tilt = Math.sin(hopPhase) * 3.8;
        const marchX = lerp(-march, march, progress);
        el.style.opacity = String(clamp01((localMs - inMs) / 150));
        el.style.transform = `translateX(-50%) translate3d(${marchX.toFixed(2)}px, ${(lerp(120, 0, popP) + hopY).toFixed(2)}px, 0) rotate(${tilt.toFixed(2)}deg) scale(${lerp(0.8, 1.0, popP).toFixed(4)})`;
      });
    } else if (layout === "magazine-cover") {
      updateGraphicBackdrop(container, progress, absMs, Boolean(shot.beatPulse));
      const pageEl = container.querySelector('[data-role="mag-page"]');
      const img = container.querySelector('[data-role="main-img"]');
      const side = container.querySelector('[data-role="mag-side"]');
      const enter = ease("easeOutBack", clamp01(localMs / 560));
      const tilt = lerp(-8, -3, enter) + Math.sin(progress * Math.PI) * 1.2;
      const pulse = shot.beatPulse ? beatEnergy(absMs) * 0.014 : 0;
      if (pageEl) {
        pageEl.style.opacity = String(clamp01(localMs / 200));
        pageEl.style.transform = `translate(-50%, -50%) translateY(${lerp(72, 0, enter).toFixed(2)}px) rotate(${tilt.toFixed(2)}deg) scale(${(lerp(0.86, 0.96, enter) + pulse).toFixed(4)})`;
      }
      if (img) img.style.transform = cameraTransform(shot.camera || { preset: "snap-in" }, progress, absMs);
      if (side) applyAeTextReveal(side, localMs, 200, 480, "translateY(-50%)");
    } else if (layout === "clockwork-reveal") {
      updateGraphicBackdrop(container, progress, absMs);
      const tSec = absMs / 1000;
      const outer = container.querySelector('[data-role="clock-outer"]');
      const gear = container.querySelector('[data-role="clock-gear"]');
      const handH = container.querySelector('[data-role="clock-hand-h"]');
      const handM = container.querySelector('[data-role="clock-hand-m"]');
      const ap = container.querySelector('[data-role="clock-ap"]');
      const img = container.querySelector('[data-role="main-img"]');
      if (outer) outer.style.transform = `rotate(${(tSec * 8).toFixed(2)}deg)`;
      if (gear) gear.style.transform = `rotate(${(-tSec * 22).toFixed(2)}deg)`;
      if (handH) handH.style.transform = `rotate(${(tSec * 18).toFixed(2)}deg)`;
      if (handM) handM.style.transform = `rotate(${(tSec * 110).toFixed(2)}deg)`;
      if (ap) {
        const openP = ease("easeOutExpo", clamp01(localMs / 900));
        const r = lerp(24, 78, openP);
        ap.style.clipPath = `circle(${r.toFixed(2)}% at 50% 50%)`;
      }
      if (img) img.style.transform = cameraTransform(shot.camera || { preset: "dramatic-push" }, progress, absMs);
    } else if (layout === "ribbon-cross") {
      updateGraphicBackdrop(container, progress, absMs);
      const bA = container.querySelector('[data-role="rc-a"]');
      const bB = container.querySelector('[data-role="rc-b"]');
      const ctr = container.querySelector('[data-role="rc-center"]');
      const img = container.querySelector('[data-role="main-img"]');
      const e = ease("easeOutExpo", clamp01(localMs / 460));
      if (bA) bA.style.transform = `rotate(-14deg) translateX(${lerp(-180, 50, progress).toFixed(2)}px)`;
      if (bB) bB.style.transform = `rotate(14deg) translateX(${lerp(180, -50, progress).toFixed(2)}px)`;
      if (ctr) {
        const pulse = shot.beatPulse ? beatEnergy(absMs) * 0.014 : 0;
        ctr.style.opacity = String(clamp01(localMs / 180));
        ctr.style.transform = `translate(-50%, -50%) rotate(${lerp(-5, -1.5, e).toFixed(2)}deg) scale(${(lerp(0.84, 1.0, e) + pulse).toFixed(4)})`;
      }
      if (img) img.style.transform = cameraTransform(shot.camera || { preset: "snap-in" }, progress, absMs);
      for (let i = 0; i < 2; i++) {
        const card = container.querySelector(`[data-rcin="${i}"]`);
        if (!card) continue;
        const ie = ease("easeOutBack", clamp01((localMs - 220 - i * 220) / 480));
        card.style.opacity = String(clamp01((localMs - 200 - i * 220) / 180));
        card.style.transform = `translateY(${lerp(i === 0 ? -50 : 50, 0, ie).toFixed(2)}px) rotate(${(i === 0 ? -6 : 5).toFixed(1)}deg) scale(${lerp(0.8, 1.0, ie).toFixed(4)})`;
      }
    } else if (layout === "film-contact-wall") {
      updateGraphicBackdrop(container, progress, absMs, Boolean(shot.beatPulse));
      const stageEl = container.querySelector('[data-role="fcw-stage"]');
      const spotIdx = shot.spotlightIndex ?? Math.min(5, Math.floor(progress * 6));
      if (stageEl) {
        const dx = lerp(70, -70, progress);
        const dy = lerp(35, -35, progress);
        stageEl.style.transform = `translate(-50%, -50%) translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) rotate(-4.5deg) scale(${lerp(0.92, 0.98, progress).toFixed(4)})`;
      }
      for (let i = 0; i < 6; i++) {
        const tile = container.querySelector(`[data-fcw="${i}"]`);
        if (!tile) continue;
        const isSpot = i === spotIdx;
        const pulse = shot.beatPulse ? beatEnergy(absMs) * 0.016 : 0;
        tile.style.transform = isSpot ? `scale(${(1.06 + pulse).toFixed(4)})` : "scale(0.97)";
        tile.style.filter = isSpot ? "brightness(1.06) saturate(1.1)" : "brightness(0.76) saturate(0.72)";
        tile.style.zIndex = isSpot ? "5" : "2";
      }
    } else if (layout === "duotone-pop") {
      updateGraphicBackdrop(container, progress, absMs, Boolean(shot.beatPulse));
      const bg = container.querySelector('[data-role="dp-bg"]');
      const win = container.querySelector('[data-role="dp-win"]');
      const img = container.querySelector('[data-role="main-img"]');
      const e = ease("easeOutExpo", clamp01(localMs / 500));
      if (bg) bg.style.transform = `scale(${lerp(1.16, 1.08, progress).toFixed(4)}) translateX(${lerp(-2, 2, progress).toFixed(2)}%)`;
      if (win) {
        const pulse = shot.beatPulse ? beatEnergy(absMs) * 0.015 : 0;
        win.style.opacity = String(clamp01(localMs / 180));
        win.style.transform = `translate(-50%, -50%) translateX(${lerp(-90, 0, e).toFixed(2)}px) rotate(${lerp(-3, -1, progress).toFixed(2)}deg) scale(${(lerp(0.88, 1.0, e) + pulse).toFixed(4)})`;
      }
      if (img) img.style.transform = cameraTransform(shot.camera || { preset: "snap-in" }, progress, absMs);
    } else if (layout === "petal-window") {
      updateGraphicBackdrop(container, progress, absMs);
      const wrap = container.querySelector('[data-role="pw-wrap"]');
      const img = container.querySelector('[data-role="main-img"]');
      const title = container.querySelector('[data-role="pw-title"]');
      const e = ease("easeOutBack", clamp01(localMs / 620));
      if (wrap) {
        wrap.style.opacity = String(clamp01(localMs / 240));
        wrap.style.transform = `translate(-50%, -50%) scale(${lerp(0.78, 1.0, e).toFixed(4)})`;
      }
      if (img) img.style.transform = cameraTransform(shot.camera || { preset: "drift-tilt" }, progress, absMs);
      if (title) applyAeTextReveal(title, localMs, 240, 520, "translateY(-50%)");
    } else if (layout === "lyric-kinetic") {
      updateGraphicBackdrop(container, progress, absMs);
      const lines = shot.lines || [{}];
      const stagger = shot.staggerMs ?? Math.round((dur * 0.55) / Math.max(1, lines.length));
      lines.forEach((_, idx) => {
        const el = container.querySelector(`[data-lk="${idx}"]`);
        if (!el) return;
        const p = ease("easeOutBack", clamp01((localMs - idx * stagger) / 420));
        const dir = idx % 2 === 0 ? -64 : 64;
        const blur = lerp(4, 0, clamp01((localMs - idx * stagger) / 300));
        el.style.opacity = String(clamp01((localMs - idx * stagger) / 160));
        el.style.filter = blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : "none";
        el.style.transform = `translateX(${lerp(dir, 0, p).toFixed(2)}px) scale(${lerp(0.9, 1.0, p).toFixed(4)})`;
      });
    } else if (layout === "gallery-carousel") {
      updateGraphicBackdrop(container, progress, absMs);
      const panels = (shot.panels || []).slice(0, 3);
      // Smoothly glide center focus from card 0 -> 1 -> 2 across progress!
      const focusFloat = lerp(0, Math.max(0, panels.length - 1), ease("easeInOutSine", progress));
      panels.forEach((_, idx) => {
        const card = container.querySelector(`[data-gc="${idx}"]`);
        if (!card) return;
        const offset = idx - focusFloat; // -1 left, 0 center, +1 right
        const cx = 960 + offset * 640;
        const dist = Math.abs(offset);
        const pulse = shot.beatPulse && dist < 0.25 ? beatEnergy(absMs) * 0.015 : 0;
        const scale = Math.max(0.72, 1.02 - dist * 0.22) + pulse;
        const rot = offset * 6.5;
        const bright = Math.max(0.62, 1.02 - dist * 0.34);
        card.style.left = `${cx.toFixed(2)}px`;
        card.style.zIndex = String(Math.round(10 - dist * 4));
        card.style.filter = `brightness(${bright.toFixed(3)})`;
        card.style.transform = `translate(-50%, -50%) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      });
    } else if (window.PVPresetsV6?.updateLayout) {
      window.PVPresetsV6.updateLayout(container, shot, localMs, progress, absMs, {
        updateGraphicBackdrop,
        cameraTransform,
        applyAeTextReveal,
        beatEnergy,
        ease,
        clamp01,
        lerp,
      });
    }

    // AE Blur-to-sharp reveal for floating textLayers
    if (Array.isArray(shot.textLayers)) {
      shot.textLayers.forEach((tl, idx) => {
        const el = container.querySelector(`[data-tl="${idx}"]`);
        if (!el) return;
        const inMs = tl.inMs ?? 350;
        const outMs = tl.outMs ?? (dur - 250);
        const fadeIn = ease("easeOutCubic", clamp01((localMs - inMs) / 560));
        const fadeOut = 1 - clamp01((localMs - outMs) / 320);
        const blur = lerp(4, 0, fadeIn);
        el.style.opacity = String((fadeIn * fadeOut).toFixed(3));
        el.style.filter = blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : "none";
        if (tl.style !== "kinetic-word") {
          el.style.transform = `translateY(${lerp(14, 0, fadeIn).toFixed(2)}px)`;
        }
      });
    }

    const staffEl = container.querySelector('[data-role="staff-badge"]');
    if (staffEl) {
      const sIn = ease("easeOutCubic", clamp01((localMs - 380) / 520));
      const sOut = 1 - clamp01((localMs - (dur - 320)) / 300);
      const blur = lerp(3, 0, sIn);
      staffEl.style.opacity = String((sIn * sOut).toFixed(3));
      staffEl.style.filter = blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : "none";
      staffEl.style.transform = `translateY(${lerp(8, 0, sIn).toFixed(2)}px)`;
    }
  }

  function applyTransitions(shot, prevShot, localMs, timeMs) {
    const dur = Math.max(1, shot.endMs - shot.startMs);
    const tIn = shot.transitionIn || { type: "cut", durationMs: 0 };
    const tOut = shot.transitionOut || { type: "cut", durationMs: 0 };

    shotCurrEl.style.opacity = "1";
    shotCurrEl.style.clipPath = "none";
    shotCurrEl.style.transform = "none";
    shotCurrEl.style.filter = "none";
    shotPrevEl.style.display = "none";
    shotPrevEl.style.transform = "none";
    transitionFxEl.style.opacity = "0";
    transitionFxEl.style.background = "transparent";
    transitionFxEl.style.backgroundImage = "none";
    transitionFxEl.style.backgroundSize = "";
    transitionFxEl.innerHTML = "";

    const inDur = tIn.durationMs || 0;
    if (inDur > 0 && localMs < inDur) {
      const p = clamp01(localMs / inDur);
      const pe = ease("easeOutExpo", p);
      const type = tIn.type || "cut";
      const needsPrev = [
        "fade",
        "wipe-left",
        "wipe-right",
        "wipe-up",
        "diagonal-wipe",
        "curtain-split",
        "blinds",
        "zoom-punch",
        "color-sweep",
        "iris-open",
        "diamond-open",
        "slide-left",
        "slide-up",
        "shutter-bars",
        "star-wipe",
        "heart-open",
        "double-door",
        "diagonal-curtain",
        "glitch-slice",
        ...(window.PVPresetsV6?.NEEDS_PREV_TRANSITIONS || []),
      ].includes(type);
      if (needsPrev && prevShot) {
        shotPrevEl.style.display = "block";
        if (cachedPrevKey !== prevShot.id) {
          buildShotDom(shotPrevEl, prevShot);
          cachedPrevKey = prevShot.id;
        }
        updateShotDom(shotPrevEl, prevShot, Math.max(0, timeMs - prevShot.startMs));
      }

      if (type === "fade") {
        shotCurrEl.style.opacity = String(p.toFixed(4));
      } else if (type === "wipe-left") {
        shotCurrEl.style.clipPath = `inset(0 0 0 ${((1 - pe) * 100).toFixed(2)}%)`;
      } else if (type === "wipe-right") {
        shotCurrEl.style.clipPath = `inset(0 ${((1 - pe) * 100).toFixed(2)}% 0 0)`;
      } else if (type === "wipe-up") {
        shotCurrEl.style.clipPath = `inset(${((1 - pe) * 100).toFixed(2)}% 0 0 0)`;
      } else if (type === "diagonal-wipe") {
        const edge = lerp(-24, 124, pe);
        shotCurrEl.style.clipPath = `polygon(0 0, ${edge.toFixed(2)}% 0, ${(edge - 24).toFixed(2)}% 100%, 0 100%)`;
      } else if (type === "curtain-split") {
        const half = ((1 - pe) * 50).toFixed(2);
        shotCurrEl.style.clipPath = `inset(0 ${half}% 0 ${half}%)`;
      } else if (type === "blinds" || type === "shutter-bars") {
        // True multi-strip slanted/horizontal shutter reveal
        const edge = lerp(0, 100, pe);
        shotCurrEl.style.clipPath = `inset(0 0 ${(100 - edge).toFixed(2)}% 0)`;
        if (type === "shutter-bars") {
          const accent = shot.accentColor || storyboard.meta?.palette?.accent || "#eb6d93";
          transitionFxEl.style.opacity = "1";
          const yBand = lerp(-12, 112, pe);
          transitionFxEl.innerHTML = `
            <div style="position:absolute;left:0;right:0;top:${yBand.toFixed(2)}%;height:56px;background:${escapeHtml(accent)};opacity:0.9;"></div>
            <div style="position:absolute;left:0;right:0;top:${(yBand - 4).toFixed(2)}%;height:14px;background:#ffffff;opacity:0.95;"></div>
          `;
        }
      } else if (type === "color-sweep") {
        // Downbeat-locked graphic ribbon sweep: cut lands right on startMs (p=0), ribbon wipes cleanly across incoming shot!
        const accent = shot.accentColor || storyboard.meta?.palette?.accent || "#eb6d93";
        const secondary = storyboard.meta?.palette?.secondary || "#ffffff";
        shotCurrEl.style.clipPath = `polygon(0 0, ${lerp(0, 128, pe).toFixed(1)}% 0, ${lerp(-18, 110, pe).toFixed(1)}% 100%, 0 100%)`;
        transitionFxEl.style.opacity = String((1 - Math.pow(p, 2.2)).toFixed(3));
        const x1 = lerp(-28, 118, pe);
        const x2 = lerp(-42, 108, pe);
        transitionFxEl.innerHTML = `
          <div class="tfx-band" style="left:${x2.toFixed(2)}%; width:18%; background:${escapeHtml(secondary)}; opacity:0.9;"></div>
          <div class="tfx-band" style="left:${x1.toFixed(2)}%; width:14%; background:${escapeHtml(accent)};"></div>
        `;
      } else if (type === "iris-open") {
        const r = lerp(0, 88, pe);
        shotCurrEl.style.clipPath = `circle(${r.toFixed(2)}% at 50% 50%)`;
      } else if (type === "diamond-open") {
        const d = lerp(0, 110, pe);
        shotCurrEl.style.clipPath = `polygon(50% ${(50 - d).toFixed(2)}%, ${(50 + d).toFixed(2)}% 50%, 50% ${(50 + d).toFixed(2)}%, ${(50 - d).toFixed(2)}% 50%)`;
      } else if (type === "slide-left") {
        shotCurrEl.style.transform = `translate3d(${lerp(100, 0, pe).toFixed(2)}%, 0, 0)`;
        if (prevShot) shotPrevEl.style.transform = `translate3d(${lerp(0, -32, pe).toFixed(2)}%, 0, 0)`;
      } else if (type === "slide-up") {
        shotCurrEl.style.transform = `translate3d(0, ${lerp(100, 0, pe).toFixed(2)}%, 0)`;
        if (prevShot) shotPrevEl.style.transform = `translate3d(0, ${lerp(0, -28, pe).toFixed(2)}%, 0)`;
      } else if (type === "star-wipe") {
        // Expanding 4-point star polygon mask
        const r = lerp(0, 145, pe);
        const m = r * 0.32;
        shotCurrEl.style.clipPath = `polygon(50% ${(50 - r).toFixed(1)}%, ${(50 + m).toFixed(1)}% ${(50 - m).toFixed(1)}%, ${(50 + r).toFixed(1)}% 50%, ${(50 + m).toFixed(1)}% ${(50 + m).toFixed(1)}%, 50% ${(50 + r).toFixed(1)}%, ${(50 - m).toFixed(1)}% ${(50 + m).toFixed(1)}%, ${(50 - r).toFixed(1)}% 50%, ${(50 - m).toFixed(1)}% ${(50 - m).toFixed(1)}%)`;
      } else if (type === "heart-open") {
        const s = lerp(0, 125, pe);
        shotCurrEl.style.clipPath = `polygon(50% ${(50 + s * 0.72).toFixed(1)}%, ${(50 - s).toFixed(1)}% ${(50 - s * 0.12).toFixed(1)}%, ${(50 - s * 0.55).toFixed(1)}% ${(50 - s * 0.72).toFixed(1)}%, 50% ${(50 - s * 0.28).toFixed(1)}%, ${(50 + s * 0.55).toFixed(1)}% ${(50 - s * 0.72).toFixed(1)}%, ${(50 + s).toFixed(1)}% ${(50 - s * 0.12).toFixed(1)}%)`;
      } else if (type === "double-door") {
        // Downbeat-locked: doors snap open immediately from p=0 so the visual reveal hits squarely on startMs!
        const accent = shot.accentColor || storyboard.meta?.palette?.accent || "#eb6d93";
        shotCurrEl.style.opacity = "1";
        transitionFxEl.style.opacity = "1";
        const openPct = pe * 56;
        transitionFxEl.innerHTML = `
          <div style="position:absolute;top:0;bottom:0;left:${(-openPct).toFixed(2)}%;width:51%;background:${escapeHtml(accent)};border-right:4px solid #fff;"></div>
          <div style="position:absolute;top:0;bottom:0;right:${(-openPct).toFixed(2)}%;width:51%;background:${escapeHtml(accent)};border-left:4px solid #fff;"></div>
        `;
      } else if (type === "diagonal-curtain") {
        const edge = lerp(0, 75, pe);
        shotCurrEl.style.clipPath = `polygon(${(50 - edge).toFixed(1)}% 0, ${(50 + edge).toFixed(1)}% 0, ${(50 + edge - 18).toFixed(1)}% 100%, ${(50 - edge - 18).toFixed(1)}% 100%)`;
      } else if (type === "glitch-slice") {
        const k = 1 - p;
        const jx = Math.sin(p * 42) * 28 * k;
        shotCurrEl.style.transform = `translateX(${jx.toFixed(1)}px)`;
        shotCurrEl.style.filter = `contrast(${(1 + k * 0.5).toFixed(2)}) hue-rotate(${(k * 28).toFixed(1)}deg)`;
        transitionFxEl.style.opacity = String((k * 0.65).toFixed(3));
        transitionFxEl.innerHTML = `
          <div style="position:absolute;left:0;right:0;top:${((p * 170) % 80).toFixed(1)}%;height:26px;background:rgba(255,40,100,0.45);"></div>
          <div style="position:absolute;left:0;right:0;top:${((p * 230 + 30) % 85).toFixed(1)}%;height:18px;background:rgba(40,220,255,0.45);"></div>
        `;
      } else if (type === "zoom-punch") {
        shotCurrEl.style.opacity = String(clamp01(p * 1.8).toFixed(3));
        shotCurrEl.style.transform = `scale(${lerp(1.12, 1.0, pe).toFixed(4)})`;
      } else if (type === "dip-black") {
        transitionFxEl.style.background = "#050507";
        transitionFxEl.style.opacity = String((1 - ease("easeOutCubic", p)).toFixed(3));
      } else if (type === "white-flash") {
        transitionFxEl.style.background = "#ffffff";
        transitionFxEl.style.opacity = String((Math.pow(1 - p, 1.6)).toFixed(3));
      } else if (type === "bloom-white") {
        transitionFxEl.style.background = "radial-gradient(circle, #ffffff 0%, rgba(255,252,246,0.92) 70%, #ffffff 100%)";
        transitionFxEl.style.opacity = String((1 - ease("easeInOutSine", p)).toFixed(3));
      } else if (type === "chromatic-flash") {
        const k = 1 - p;
        shotCurrEl.style.filter = `contrast(${(1 + k * 0.55).toFixed(2)}) saturate(${(1 + k * 1.4).toFixed(2)})`;
        shotCurrEl.style.transform = `translateX(${(Math.sin(p * 28) * 10 * k).toFixed(2)}px)`;
        transitionFxEl.style.background = "linear-gradient(90deg, rgba(220,30,60,0.4), transparent 45%, rgba(40,210,255,0.4))";
        transitionFxEl.style.opacity = String((k * 0.8).toFixed(3));
      } else if (window.PVPresetsV6?.applyTransition) {
        window.PVPresetsV6.applyTransition(
          type,
          p,
          pe,
          shot,
          prevShot,
          shotCurrEl,
          shotPrevEl,
          transitionFxEl,
          storyboard,
          { ease, clamp01, lerp }
        );
      }
    }

    const outDur = tOut.durationMs || 0;
    const rem = dur - localMs;
    if (outDur > 0 && rem < outDur) {
      const p = clamp01(1 - rem / outDur);
      const type = tOut.type || "cut";
      if (type === "dip-black") {
        transitionFxEl.style.background = "#050507";
        transitionFxEl.style.opacity = String(ease("easeInOutSine", p).toFixed(3));
      } else if (type === "white-flash" || type === "bloom-white") {
        transitionFxEl.style.background = "#ffffff";
        transitionFxEl.style.opacity = String(Math.pow(p, 1.4).toFixed(3));
      } else if (type === "chromatic-flash") {
        transitionFxEl.style.background = "linear-gradient(90deg, rgba(220,30,60,0.45), transparent 45%, rgba(40,210,255,0.45))";
        transitionFxEl.style.opacity = String((p * 0.8).toFixed(3));
      }
    }
  }

  function renderCanvasFx(shot, timeMs) {
    const W = fxCanvas.width;
    const H = fxCanvas.height;
    fxCtx.clearRect(0, 0, W, H);

    const pCfg = shot?.particles;
    if (pCfg && pCfg.type && pCfg.type !== "none") {
      const type = pCfg.type;
      const density = clamp01(pCfg.density ?? 0.45);
      const seed = pCfg.seed ?? 42;
      const tSec = timeMs / 1000;
      const rand = mulberry32(seed * 9973 + 17);

      if (type === "rain") {
        const count = Math.floor(60 + density * 150);
        fxCtx.save();
        fxCtx.strokeStyle = pCfg.color || "rgba(215, 232, 255, 0.34)";
        fxCtx.lineWidth = 1.5;
        for (let i = 0; i < count; i++) {
          const x0 = rand() * (W + 300) - 150;
          const y0 = rand() * H;
          const speed = 1100 + rand() * 800;
          const len = 34 + rand() * 44;
          const x = ((x0 - tSec * speed * 0.16) % (W + 300) + (W + 300)) % (W + 300) - 150;
          const y = (y0 + tSec * speed) % (H + 120) - 60;
          fxCtx.beginPath();
          fxCtx.moveTo(x, y);
          fxCtx.lineTo(x - len * 0.16, y + len);
          fxCtx.stroke();
        }
        fxCtx.restore();
      } else if (type === "snow" || type === "dust" || type === "stardust" || type === "gold-dust") {
        const count = Math.floor(35 + density * 90);
        fxCtx.save();
        for (let i = 0; i < count; i++) {
          const x0 = rand() * W;
          const y0 = rand() * H;
          const r = type === "snow" ? (2 + rand() * 4.2) : (1.3 + rand() * 2.8);
          const speed = type === "snow" ? (55 + rand() * 80) : (14 + rand() * 26);
          const phase = rand() * Math.PI * 2;
          const sway = type === "snow" ? Math.sin(tSec * (1.1 + rand()) + phase) * 32 : Math.cos(tSec * 0.7 + phase) * 18;
          const x = ((x0 + sway) % W + W) % W;
          const y = (type === "dust" || type === "gold-dust")
            ? ((y0 - tSec * speed) % H + H) % H
            : ((y0 + tSec * speed) % H + H) % H;
          const twinkle = (type === "stardust" || type === "gold-dust") ? (0.3 + 0.65 * Math.abs(Math.sin(tSec * 2.2 + phase))) : (0.35 + rand() * 0.5);
          fxCtx.fillStyle = pCfg.color || (type === "gold-dust" ? `rgba(222, 184, 108, ${twinkle.toFixed(3)})` : `rgba(255, 255, 255, ${twinkle.toFixed(3)})`);
          fxCtx.beginPath();
          fxCtx.arc(x, y, r, 0, Math.PI * 2);
          fxCtx.fill();
        }
        fxCtx.restore();
      } else if (type === "petals") {
        const count = Math.floor(18 + density * 44);
        fxCtx.save();
        for (let i = 0; i < count; i++) {
          const x0 = rand() * (W + 200);
          const y0 = rand() * H;
          const size = 9 + rand() * 14;
          const vx = 68 + rand() * 88;
          const vy = 52 + rand() * 72;
          const phase = rand() * Math.PI * 2;
          const x = ((x0 - tSec * vx + Math.sin(tSec * 1.5 + phase) * 36) % (W + 200) + (W + 200)) % (W + 200) - 100;
          const y = ((y0 + tSec * vy) % (H + 100)) - 50;
          const rot = tSec * (1.1 + rand() * 1.3) + phase;
          const alpha = 0.42 + rand() * 0.42;
          fxCtx.save();
          fxCtx.translate(x, y);
          fxCtx.rotate(rot);
          fxCtx.fillStyle = pCfg.color || `rgba(248, 178, 198, ${alpha.toFixed(3)})`;
          fxCtx.beginPath();
          fxCtx.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
          fxCtx.fill();
          fxCtx.restore();
        }
        fxCtx.restore();
      } else if (type === "bokeh" || type === "orbs") {
        const count = Math.floor(14 + density * 28);
        fxCtx.save();
        fxCtx.globalCompositeOperation = "screen";
        for (let i = 0; i < count; i++) {
          const x0 = rand() * W;
          const y0 = rand() * H;
          const r = type === "orbs" ? (14 + rand() * 34) : (26 + rand() * 64);
          const speed = type === "orbs" ? (26 + rand() * 42) : (12 + rand() * 18);
          const phase = rand() * Math.PI * 2;
          const x = ((x0 + Math.sin(tSec * 0.55 + phase) * 38) % W + W) % W;
          const y = ((y0 - tSec * speed) % (H + r * 2) + (H + r * 2)) % (H + r * 2) - r;
          const pulse = 0.12 + 0.15 * (0.5 + 0.5 * Math.sin(tSec * 1.4 + phase));
          const grad = fxCtx.createRadialGradient(x, y, 0, x, y, r);
          const baseColor = pCfg.color || (type === "orbs" ? "215, 240, 255" : "255, 234, 200");
          grad.addColorStop(0, `rgba(${baseColor}, ${(pulse * 1.45).toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(${baseColor}, ${(pulse * 0.58).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${baseColor}, 0)`);
          fxCtx.fillStyle = grad;
          fxCtx.beginPath();
          fxCtx.arc(x, y, r, 0, Math.PI * 2);
          fxCtx.fill();
        }
        fxCtx.restore();
      } else if (type === "sparkles") {
        const count = Math.floor(14 + density * 32);
        fxCtx.save();
        for (let i = 0; i < count; i++) {
          const x = rand() * W;
          const y = rand() * H;
          const phase = rand() * Math.PI * 2;
          const scale = Math.max(0, Math.sin(tSec * (2.0 + rand() * 1.6) + phase));
          if (scale < 0.08) continue;
          const r = (7 + rand() * 13) * scale;
          fxCtx.save();
          fxCtx.translate(x, y);
          fxCtx.fillStyle = pCfg.color || `rgba(255, 248, 224, ${(0.82 * scale).toFixed(3)})`;
          fxCtx.beginPath();
          fxCtx.moveTo(0, -r);
          fxCtx.quadraticCurveTo(0, 0, r, 0);
          fxCtx.quadraticCurveTo(0, 0, 0, r);
          fxCtx.quadraticCurveTo(0, 0, -r, 0);
          fxCtx.quadraticCurveTo(0, 0, 0, -r);
          fxCtx.fill();
          fxCtx.restore();
        }
        fxCtx.restore();
      } else if (type === "embers") {
        const count = Math.floor(22 + density * 52);
        fxCtx.save();
        for (let i = 0; i < count; i++) {
          const x0 = rand() * W;
          const y0 = rand() * H;
          const speed = 44 + rand() * 86;
          const phase = rand() * Math.PI * 2;
          const x = ((x0 + Math.sin(tSec * 2 + phase) * 28) % W + W) % W;
          const y = ((y0 - tSec * speed) % H + H) % H;
          const r = 1.6 + rand() * 3.0;
          fxCtx.fillStyle = pCfg.color || `rgba(225, 76, 58, ${(0.38 + 0.48 * Math.abs(Math.sin(tSec * 3 + phase))).toFixed(3)})`;
          fxCtx.beginPath();
          fxCtx.arc(x, y, r, 0, Math.PI * 2);
          fxCtx.fill();
        }
        fxCtx.restore();
      } else if (type === "light-beams") {
        fxCtx.save();
        fxCtx.globalCompositeOperation = "screen";
        const drift = Math.sin(tSec * 0.4) * 56;
        for (let i = 0; i < 4; i++) {
          const x = W * (0.15 + i * 0.24) + drift * (i % 2 === 0 ? 1 : -0.7);
          const grad = fxCtx.createLinearGradient(x, 0, x - 260, H);
          grad.addColorStop(0, "rgba(255, 250, 232, 0.14)");
          grad.addColorStop(1, "rgba(255, 250, 232, 0)");
          fxCtx.fillStyle = grad;
          fxCtx.beginPath();
          fxCtx.moveTo(x - 60, 0);
          fxCtx.lineTo(x + 90, 0);
          fxCtx.lineTo(x - 160, H);
          fxCtx.lineTo(x - 360, H);
          fxCtx.closePath();
          fxCtx.fill();
        }
        fxCtx.restore();
      } else if (type === "hearts" || type === "diamonds" || type === "confetti") {
        const paletteColors = [
          "#ff7aa8",
          "#68b8e8",
          "#ffd166",
          "#9b89f6",
          "#ffffff",
        ];
        const count = Math.floor(20 + density * 44);
        fxCtx.save();
        for (let i = 0; i < count; i++) {
          const x0 = rand() * W;
          const y0 = rand() * H;
          const speed = type === "confetti" ? (120 + rand() * 140) : (48 + rand() * 72);
          const phase = rand() * Math.PI * 2;
          const size = type === "confetti" ? (10 + rand() * 14) : (12 + rand() * 18);
          const x = ((x0 + Math.sin(tSec * 1.4 + phase) * 44) % W + W) % W;
          const y = type === "confetti"
            ? ((y0 + tSec * speed) % (H + 80)) - 40
            : ((y0 - tSec * speed) % (H + 80) + (H + 80)) % (H + 80) - 40;
          const rot = tSec * (1.2 + rand() * 1.8) + phase;
          const color = pCfg.color || paletteColors[i % paletteColors.length];
          fxCtx.save();
          fxCtx.translate(x, y);
          fxCtx.rotate(rot);
          fxCtx.globalAlpha = 0.48 + rand() * 0.38;
          fxCtx.fillStyle = color;
          fxCtx.strokeStyle = color;
          if (type === "hearts") {
            const s = size * 0.5;
            fxCtx.beginPath();
            fxCtx.moveTo(0, s * 0.7);
            fxCtx.bezierCurveTo(-s * 1.3, -s * 0.2, -s * 0.7, -s * 1.2, 0, -s * 0.4);
            fxCtx.bezierCurveTo(s * 0.7, -s * 1.2, s * 1.3, -s * 0.2, 0, s * 0.7);
            fxCtx.fill();
          } else if (type === "diamonds") {
            fxCtx.lineWidth = 2.2;
            fxCtx.beginPath();
            fxCtx.moveTo(0, -size);
            fxCtx.lineTo(size * 0.7, 0);
            fxCtx.lineTo(0, size);
            fxCtx.lineTo(-size * 0.7, 0);
            fxCtx.closePath();
            if (i % 2 === 0) fxCtx.fill();
            else fxCtx.stroke();
          } else {
            const flip = Math.cos(tSec * 4.5 + phase);
            fxCtx.fillRect(-size * 0.6, -size * 0.28 * flip, size * 1.2, size * 0.56 * Math.abs(flip) + 2);
          }
          fxCtx.restore();
        }
        fxCtx.restore();
      } else if (type === "music-notes") {
        const notes = ["♪", "♫", "♩"];
        const colors = ["#ff6b9d", "#68b8e8", "#ffb703", "#ffffff"];
        const count = Math.floor(14 + density * 28);
        fxCtx.save();
        for (let i = 0; i < count; i++) {
          const x0 = rand() * W;
          const y0 = rand() * H;
          const speed = 55 + rand() * 75;
          const phase = rand() * Math.PI * 2;
          const x = ((x0 + Math.sin(tSec * 1.8 + phase) * 38) % W + W) % W;
          const y = ((y0 - tSec * speed) % (H + 80) + (H + 80)) % (H + 80) - 40;
          const sz = Math.round(22 + rand() * 24);
          fxCtx.save();
          fxCtx.translate(x, y);
          fxCtx.rotate(Math.sin(tSec * 2 + phase) * 0.28);
          fxCtx.globalAlpha = 0.5 + rand() * 0.4;
          fxCtx.font = `bold ${sz}px Georgia, serif`;
          fxCtx.fillStyle = pCfg.color || colors[i % colors.length];
          fxCtx.fillText(notes[i % notes.length], 0, 0);
          fxCtx.restore();
        }
        fxCtx.restore();
      } else if (type === "feathers") {
        const count = Math.floor(12 + density * 24);
        fxCtx.save();
        for (let i = 0; i < count; i++) {
          const x0 = rand() * W;
          const y0 = rand() * H;
          const speed = 38 + rand() * 52;
          const phase = rand() * Math.PI * 2;
          const x = ((x0 + Math.sin(tSec * 1.1 + phase) * 75) % (W + 160) + (W + 160)) % (W + 160) - 80;
          const y = ((y0 + tSec * speed) % (H + 100)) - 50;
          const sz = 16 + rand() * 20;
          fxCtx.save();
          fxCtx.translate(x, y);
          fxCtx.rotate(Math.sin(tSec * 1.1 + phase) * 0.65);
          fxCtx.fillStyle = pCfg.color || `rgba(255, 255, 255, ${(0.45 + rand() * 0.4).toFixed(3)})`;
          fxCtx.beginPath();
          fxCtx.ellipse(0, 0, sz, sz * 0.24, 0, 0, Math.PI * 2);
          fxCtx.fill();
          fxCtx.restore();
        }
        fxCtx.restore();
      } else if (type === "bubbles") {
        const count = Math.floor(14 + density * 28);
        fxCtx.save();
        for (let i = 0; i < count; i++) {
          const x0 = rand() * W;
          const y0 = rand() * H;
          const speed = 42 + rand() * 68;
          const phase = rand() * Math.PI * 2;
          const r = 10 + rand() * 26;
          const x = ((x0 + Math.sin(tSec * 1.2 + phase) * 32) % W + W) % W;
          const y = ((y0 - tSec * speed) % (H + r * 2) + (H + r * 2)) % (H + r * 2) - r;
          fxCtx.strokeStyle = pCfg.color || `rgba(255, 255, 255, ${(0.42 + rand() * 0.35).toFixed(3)})`;
          fxCtx.lineWidth = 2;
          fxCtx.beginPath();
          fxCtx.arc(x, y, r, 0, Math.PI * 2);
          fxCtx.stroke();
          fxCtx.fillStyle = "rgba(255, 255, 255, 0.35)";
          fxCtx.beginPath();
          fxCtx.arc(x - r * 0.32, y - r * 0.32, r * 0.18, 0, Math.PI * 2);
          fxCtx.fill();
        }
        fxCtx.restore();
      } else if (window.PVPresetsV6?.renderParticles) {
        window.PVPresetsV6.renderParticles(type, fxCtx, W, H, density, tSec, rand, pCfg);
      }
    }

    const globals = storyboard?.meta?.globalOverlays || [];
    if (globals.includes("film-grain")) {
      const grainStep = Math.floor(timeMs / 62);
      const rand = mulberry32(grainStep * 7919 + 31);
      fxCtx.save();
      for (let i = 0; i < 380; i++) {
        const x = rand() * W;
        const y = rand() * H;
        const bright = rand() > 0.5 ? 255 : 0;
        const a = 0.025 + rand() * 0.06;
        fxCtx.fillStyle = `rgba(${bright},${bright},${bright},${a.toFixed(3)})`;
        fxCtx.fillRect(x, y, 2, 2);
      }
      fxCtx.restore();
    }
  }

  function updateLyrics(timeMs) {
    const lyrics = storyboard?.lyrics || [];
    const active = lyrics.find((l) => timeMs >= l.startMs && timeMs <= l.endMs);
    if (active) {
      const pos = active.position || storyboard?.meta?.lyricPosition || "bottom-center";
      lyricBarEl.className = `lyric-bar pos-${pos}`;
      const fadeIn = ease("easeOutCubic", clamp01((timeMs - active.startMs) / 340));
      const fadeOut = clamp01((active.endMs - timeMs) / 260);
      const blur = lerp(3.5, 0, fadeIn);
      lyricBarEl.style.opacity = String(Math.min(fadeIn, fadeOut).toFixed(3));
      lyricBarEl.style.filter = blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : "none";
      lyricBarEl.innerHTML = `<div class="lyric-main">${escapeHtml(active.text)}</div>${active.sub ? `<div class="lyric-sub">${escapeHtml(active.sub)}</div>` : ""}`;
    } else {
      lyricBarEl.style.opacity = "0";
      lyricBarEl.innerHTML = "";
    }
  }

  function seek(ms) {
    if (!storyboard || !storyboard.shots?.length) return;
    currentMs = Math.max(0, Math.min(totalDurationMs, ms));
    const shots = storyboard.shots;
    let idx = shots.findIndex((s) => currentMs >= s.startMs && currentMs < s.endMs);
    if (idx === -1) idx = shots.length - 1;
    const shot = shots[idx];
    const prevShot = idx > 0 ? shots[idx - 1] : null;
    const localMs = Math.max(0, currentMs - shot.startMs);

    if (cachedCurrKey !== shot.id) {
      buildShotDom(shotCurrEl, shot);
      cachedCurrKey = shot.id;
    }

    updateShotDom(shotCurrEl, shot, localMs);
    applyTransitions(shot, prevShot, localMs, currentMs);
    renderCanvasFx(shot, currentMs);
    updateLyrics(currentMs);

    if (!isRenderMode) {
      scrubEl.value = String(Math.round(currentMs));
      timeReadout.textContent = `${formatTime(currentMs)} / ${formatTime(totalDurationMs)}`;
      shotReadout.textContent = `${idx + 1}/${shots.length} ${shot.id}`;
    }
  }

  function tick(now) {
    if (!playing) return;
    const nextMs = playAnchorMs + (now - playAnchorPerf);
    if (nextMs >= totalDurationMs) {
      seek(totalDurationMs);
      pause();
      return;
    }
    seek(nextMs);
    rafId = requestAnimationFrame(tick);
  }

  function play() {
    if (playing || !storyboard) return;
    if (currentMs >= totalDurationMs) currentMs = 0;
    playing = true;
    playAnchorPerf = performance.now();
    playAnchorMs = currentMs;
    if (audioEl.src) {
      audioEl.currentTime = currentMs / 1000;
      audioEl.play().catch(() => {});
    }
    if (btnPlay) btnPlay.textContent = "⏸ Pause";
    rafId = requestAnimationFrame(tick);
  }

  function pause() {
    playing = false;
    if (rafId) cancelAnimationFrame(rafId);
    if (audioEl.src) audioEl.pause();
    if (btnPlay) btnPlay.textContent = "▶ Play";
  }

  function collectAssetUrls(sb) {
    const urls = new Set();
    for (const s of sb.shots || []) {
      if (s.asset) urls.add(s.asset);
      if (s.bgAsset) urls.add(s.bgAsset);
      if (s.left?.asset) urls.add(s.left.asset);
      if (s.right?.asset) urls.add(s.right.asset);
      for (const p of s.panels || []) if (p.asset) urls.add(p.asset);
      for (const ins of s.insets || []) if (ins.asset) urls.add(ins.asset);
      for (const c of s.cards || []) if (c.asset) urls.add(c.asset);
      for (const a of s.actors || []) if (a.asset) urls.add(a.asset);
      for (const ch of s.chibis || []) if (ch.asset) urls.add(ch.asset);
      for (const ph of s.photos || []) if (ph.asset) urls.add(ph.asset);
      for (const fr of s.frames || []) if (fr.asset) urls.add(fr.asset);
      for (const sl of s.credits?.slides || []) if (sl.asset) urls.add(sl.asset);
    }
    return [...urls];
  }

  async function preloadImages(urls) {
    await Promise.all(
      urls.map(
        (src) =>
          new Promise((resolve) => {
            const img = new Image();
            img.onload = () => (img.decode ? img.decode().catch(() => {}).finally(resolve) : resolve());
            img.onerror = resolve;
            img.src = src;
          })
      )
    );
  }

  async function loadStoryboard(data) {
    storyboard = data;
    cachedCurrKey = null;
    cachedPrevKey = null;
    totalDurationMs = Math.max(0, ...(storyboard.shots || []).map((s) => s.endMs || 0));
    scrubEl.max = String(totalDurationMs);
    applyMeta();
    await loadCustomFonts(storyboard.meta?.fonts);
    await document.fonts.ready;
    await preloadImages(collectAssetUrls(storyboard));
    seek(0);
  }

  btnPlay?.addEventListener("click", () => (playing ? pause() : play()));
  btnPrev?.addEventListener("click", () => {
    pause();
    const shots = storyboard?.shots || [];
    const prev = [...shots].reverse().find((s) => s.startMs < currentMs - 50);
    seek(prev ? prev.startMs : 0);
  });
  btnNext?.addEventListener("click", () => {
    pause();
    const shots = storyboard?.shots || [];
    const next = shots.find((s) => s.startMs > currentMs + 50);
    seek(next ? next.startMs : totalDurationMs);
  });
  scrubEl?.addEventListener("input", () => {
    pause();
    seek(Number(scrubEl.value));
  });
  window.addEventListener("keydown", (e) => {
    if (isRenderMode) return;
    if (e.code === "Space") {
      e.preventDefault();
      playing ? pause() : play();
    } else if (e.code === "ArrowRight") {
      pause();
      seek(currentMs + 100);
    } else if (e.code === "ArrowLeft") {
      pause();
      seek(currentMs - 100);
    }
  });

  window.PVPlayer = {
    seek,
    play,
    pause,
    totalDuration: () => totalDurationMs,
    getShots: () => storyboard?.shots || [],
    getMeta: () => storyboard?.meta || {},
    setStoryboard: loadStoryboard,
  };

  window.PV_READY = (async () => {
    if (window.__INLINE_STORYBOARD__) {
      await loadStoryboard(window.__INLINE_STORYBOARD__);
      return;
    }
    const resp = await fetch("storyboard.json");
    if (!resp.ok) throw new Error(`Failed to fetch storyboard.json: ${resp.status}`);
    await loadStoryboard(await resp.json());
  })();
})();
