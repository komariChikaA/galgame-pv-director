/* ==========================================================================
   Galgame PV Director v6 — Modular Preset Expansion Runtime
   Registers window.PVPresetsV6 hooked seamlessly by engine.js:
     - +12 Layouts (36 total)
     - +12 Transitions (36 total)
     - +8 Animated Backdrops (16 total)
     - +8 AE Camera Presets (16 total)
     - +6 Deterministic Canvas Particles (24 total)
     - +7 Global Overlays (20 total)
   ========================================================================== */

(() => {
  const SIMPLE_OVERLAYS = [
    "aurora-glow",
    "paper-texture",
    "warm-vignette",
    "cinema-bars-subtle",
  ];

  const BACKDROP_CLASSES = {
    seigaiha: "gfx-pat-seigaiha",
    asanoha: "gfx-pat-asanoha",
    starfield: "gfx-pat-starfield",
    "hex-mesh": "gfx-pat-hex-mesh",
    "watercolor-wash": "gfx-pat-watercolor-wash",
    "tartan-plaid": "gfx-pat-tartan-plaid",
    "musical-staves": "gfx-pat-musical-staves",
    "diagonal-chevron": "gfx-pat-diagonal-chevron",
  };

  const NEEDS_PREV_TRANSITIONS = [
    "ink-spread",
    "shoji-slide",
    "radial-clock",
    "pixel-blocks",
    "prism-split",
    "slide-right",
    "slide-down",
    "zoom-out-fade",
    "venetian-v",
    "circle-wipe-corner",
    "film-burn",
    "cross-zoom",
  ];

  function svgFrames(name) {
    if (name === "gothic-arch-frame") {
      return `
        <svg class="ov-svg-frame" viewBox="0 0 1920 1080" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M56 1036 L56 260 Q56 54 290 54 L1630 54 Q1864 54 1864 260 L1864 1036 Z" stroke="var(--secondary)" stroke-opacity="0.7" stroke-width="2"/>
          <path d="M74 1018 L74 268 Q74 72 296 72 L1624 72 Q1846 72 1846 268 L1846 1018 Z" stroke="var(--secondary)" stroke-opacity="0.34" stroke-width="1"/>
          <polygon points="960,36 972,54 960,72 948,54" fill="var(--accent)" fill-opacity="0.86"/>
          <circle cx="56" cy="540" r="5" fill="var(--secondary)" fill-opacity="0.8"/>
          <circle cx="1864" cy="540" r="5" fill="var(--secondary)" fill-opacity="0.8"/>
        </svg>
      `;
    }
    if (name === "wafu-kumiko-corners") {
      return `
        <svg class="ov-svg-frame" viewBox="0 0 1920 1080" fill="none" xmlns="http://www.w3.org/2000/svg">
          <g stroke="var(--secondary)" stroke-opacity="0.78" stroke-width="1.8">
            <path d="M36 160 L36 36 L160 36 M36 96 L96 96 L96 36 M36 66 L126 66 M66 36 L66 126"/>
            <path d="M1884 160 L1884 36 L1760 36 M1884 96 L1824 96 L1824 36 M1884 66 L1794 66 M1854 36 L1854 126"/>
            <path d="M36 920 L36 1044 L160 1044 M36 984 L96 984 L96 1044 M36 1014 L126 1014 M66 1044 L66 954"/>
            <path d="M1884 920 L1884 1044 L1760 1044 M1884 984 L1824 984 L1824 1044 M1884 1014 L1794 1014 M1854 1044 L1854 954"/>
          </g>
          <rect x="48" y="48" width="1824" height="984" stroke="var(--accent)" stroke-opacity="0.28" stroke-width="1"/>
        </svg>
      `;
    }
    if (name === "cyber-hud-corners") {
      return `
        <svg class="ov-svg-frame" viewBox="0 0 1920 1080" fill="none" xmlns="http://www.w3.org/2000/svg">
          <g stroke="var(--accent)" stroke-opacity="0.72" stroke-width="2">
            <path d="M44 128 L44 44 L128 44"/>
            <path d="M1876 128 L1876 44 L1792 44"/>
            <path d="M44 952 L44 1036 L128 1036"/>
            <path d="M1876 952 L1876 1036 L1792 1036"/>
          </g>
          <g stroke="var(--secondary)" stroke-opacity="0.52" stroke-width="1.2">
            <line x1="920" y1="36" x2="1000" y2="36"/>
            <line x1="920" y1="1044" x2="1000" y2="1044"/>
            <line x1="36" y1="500" x2="36" y2="580"/>
            <line x1="1884" y1="500" x2="1884" y2="580"/>
          </g>
        </svg>
      `;
    }
    return "";
  }

  function cameraTransform(preset, progress, timeMs, h) {
    const tSec = timeMs / 1000;
    let x = 0, y = 0, rot = 0, rawScale = 1.04;
    if (preset === "handheld-float") {
      rawScale = 1.07;
      x = Math.sin(tSec * 1.15) * 0.014 + Math.cos(tSec * 0.6) * 0.008;
      y = Math.cos(tSec * 0.95) * 0.012;
      rot = Math.sin(tSec * 0.72) * 0.75;
    } else if (preset === "zoom-breathe") {
      rawScale = 1.05 + Math.sin(progress * Math.PI * 2) * 0.032;
      y = Math.sin(progress * Math.PI) * -0.008;
    } else if (preset === "whip-pan-left") {
      const p = h.ease("easeOutExpo", h.clamp01(progress / 0.34));
      rawScale = h.lerp(1.18, 1.06, p);
      x = h.lerp(0.085, -0.02, p) + h.lerp(0, -0.015, progress);
      rot = h.lerp(-2.2, 0, p);
    } else if (preset === "whip-pan-right") {
      const p = h.ease("easeOutExpo", h.clamp01(progress / 0.34));
      rawScale = h.lerp(1.18, 1.06, p);
      x = h.lerp(-0.085, 0.02, p) + h.lerp(0, 0.015, progress);
      rot = h.lerp(2.2, 0, p);
    } else if (preset === "dolly-up") {
      const p = h.ease("easeInOutSine", progress);
      rawScale = h.lerp(1.12, 1.05, p);
      y = h.lerp(0.042, -0.042, p);
    } else if (preset === "dolly-down") {
      const p = h.ease("easeInOutSine", progress);
      rawScale = h.lerp(1.12, 1.05, p);
      y = h.lerp(-0.042, 0.042, p);
    } else if (preset === "impact-shake") {
      const decay = Math.exp(-9.5 * progress);
      rawScale = h.lerp(1.16, 1.03, h.ease("easeOutExpo", h.clamp01(progress / 0.35))) + decay * 0.04;
      x = Math.sin(progress * 68) * 0.024 * decay;
      y = Math.cos(progress * 54) * 0.018 * decay;
      rot = Math.sin(progress * 44) * 1.9 * decay;
    } else if (preset === "spiral-drift") {
      const ang = progress * Math.PI * 1.5;
      rawScale = h.lerp(1.12, 1.04, progress);
      x = Math.cos(ang) * 0.022;
      y = Math.sin(ang) * 0.016;
      rot = h.lerp(-1.6, 1.6, progress);
    } else {
      return null;
    }
    return { x, y, rot, rawScale };
  }

  function buildLayout(root, shot, theme, h) {
    const layout = shot.layout;
    if (layout === "stained-glass") {
      const panels = (shot.panels && shot.panels.length ? shot.panels : [{ asset: shot.asset, focal: shot.focal }]).slice(0, 5);
      const list = panels.length === 1 ? [panels[0], panels[0], panels[0]] : panels;
      const mid = Math.floor(list.length / 2);
      const pat = shot.backdropPattern || "diamonds-bg";
      root.innerHTML = `
        ${h.buildGraphicBackdrop(pat, false)}
        <div class="sg-frame">
          ${list.map((p, idx) => `
            <div class="sg-pane ${idx === mid ? "is-center" : ""}" data-sgpane="${idx}">
              <img class="media-img ${h.filterClass(p.filter || shot.filter)}" data-sgimg="${idx}" src="${h.escapeHtml(p.asset)}" style="object-position:${h.focalPos(p.focal || shot.focal)}" />
              <div class="sg-lead-grid"></div>
            </div>
          `).join("")}
        </div>
        ${shot.title ? `<div class="sg-title" data-role="sg-title">${h.escapeHtml(shot.title)}</div>` : ""}
      `;
      return true;
    }

    if (layout === "shoji-reveal") {
      const shoji = shot.shoji || {};
      root.innerHTML = `
        <div class="media-wrap">
          <img class="media-img ${h.filterClass(shot.filter)}" data-role="main-img" src="${h.escapeHtml(shot.asset)}" style="object-position:${h.focalPos(shot.focal)}" />
        </div>
        ${shoji.poem ? `<div class="shoji-poem" data-role="shoji-poem">${h.escapeHtml(shoji.poem)}</div>` : ""}
        <div class="shoji-door left" data-role="shoji-l"><div class="shoji-kumiko"></div></div>
        <div class="shoji-door right" data-role="shoji-r"><div class="shoji-kumiko"></div></div>
      `;
      return true;
    }

    if (layout === "letter-envelope") {
      const ltr = shot.letter || {};
      const pat = shot.backdropPattern || "watercolor-wash";
      root.innerHTML = `
        ${h.buildGraphicBackdrop(pat, false)}
        <div class="ltr-paper" data-role="ltr-paper">
          <div class="ltr-photo-card" data-role="ltr-photo">
            <div class="ltr-photo-inner">
              <img class="media-img ${h.filterClass(shot.filter)}" data-role="main-img" src="${h.escapeHtml(shot.asset)}" style="object-position:${h.focalPos(shot.focal)}" />
            </div>
          </div>
          <div class="ltr-copy" data-role="ltr-copy">
            ${ltr.salutation ? `<div class="ltr-salutation">${h.escapeHtml(ltr.salutation)}</div>` : ""}
            <div class="ltr-body">${h.escapeHtml(ltr.body || "")}</div>
            ${ltr.signature ? `<div class="ltr-sign">${h.escapeHtml(ltr.signature)}</div>` : ""}
          </div>
          <div class="ltr-wax-seal" data-role="ltr-seal">${h.escapeHtml(ltr.monogram || "S")}</div>
        </div>
      `;
      return true;
    }

    if (layout === "kaleidoscope-prism") {
      const pat = shot.backdropPattern || "starfield";
      root.innerHTML = `
        ${h.buildGraphicBackdrop(pat, false)}
        <div class="kp-shard ghost-a" data-role="kp-ga">
          <img class="media-img ${h.filterClass(shot.filter)}" src="${h.escapeHtml(shot.asset)}" style="object-position:${h.focalPos(shot.focal)}" />
        </div>
        <div class="kp-shard ghost-b" data-role="kp-gb">
          <img class="media-img ${h.filterClass(shot.filter)}" src="${h.escapeHtml(shot.asset)}" style="object-position:${h.focalPos(shot.focal)}" />
        </div>
        <div class="kp-shard core" data-role="kp-core">
          <img class="media-img ${h.filterClass(shot.filter)}" data-role="main-img" src="${h.escapeHtml(shot.asset)}" style="object-position:${h.focalPos(shot.focal)}" />
        </div>
        <svg class="kp-ring-svg" viewBox="0 0 1920 1080" fill="none">
          <polygon data-role="kp-ring-a" style="transform-origin:960px 540px;" points="960,110 1332,325 1332,755 960,970 588,755 588,325" stroke="var(--secondary)" stroke-opacity="0.72" stroke-width="2"/>
          <polygon data-role="kp-ring-b" style="transform-origin:960px 540px;" points="960,72 1365,306 1365,774 960,1008 555,774 555,306" stroke="var(--shot-accent)" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="12 10"/>
        </svg>
      `;
      return true;
    }

    if (layout === "manga-panels") {
      const raw = shot.panels || [];
      const panels = [
        raw[0] || { asset: shot.asset, focal: shot.focal },
        raw[1] || raw[0] || { asset: shot.asset, focal: shot.focal },
        raw[2] || raw[1] || raw[0] || { asset: shot.asset, focal: shot.focal },
      ];
      root.innerHTML = `
        <div class="mp-canvas">
          ${panels.map((p, idx) => `
            <div class="mp-panel mp-panel-${idx}" data-mppanel="${idx}">
              <img class="media-img ${h.filterClass(p.filter || shot.filter)}" data-mpimg="${idx}" src="${h.escapeHtml(p.asset)}" style="object-position:${h.focalPos(p.focal)}" />
            </div>
          `).join("")}
          <svg class="mp-gutters" viewBox="0 0 1920 1080" preserveAspectRatio="none">
            <line x1="1084" y1="36" x2="846" y2="1044" stroke="#ffffff" stroke-width="12"/>
            <line x1="960" y1="534" x2="1886" y2="534" stroke="#ffffff" stroke-width="12"/>
          </svg>
        </div>
      `;
      return true;
    }

    if (layout === "ink-brush-reveal") {
      const ink = shot.ink || {};
      const pat = shot.backdropPattern || "asanoha";
      root.innerHTML = `
        ${h.buildGraphicBackdrop(pat, false)}
        <div class="ink-reveal-box" data-role="ink-box">
          <img class="media-img ${h.filterClass(shot.filter)}" data-role="main-img" src="${h.escapeHtml(shot.asset)}" style="object-position:${h.focalPos(shot.focal)}" />
        </div>
        ${ink.text ? `<div class="ink-calligraphy" data-role="ink-text">${h.escapeHtml(ink.text)}</div>` : ""}
        ${ink.seal ? `<div class="ink-hanko" data-role="ink-seal">${h.escapeHtml(ink.seal)}</div>` : ""}
      `;
      return true;
    }

    if (layout === "viewfinder-memory") {
      const vf = shot.viewfinder || {};
      root.innerHTML = `
        <div class="media-wrap">
          <img class="media-img ${h.filterClass(shot.filter)}" data-role="main-img" src="${h.escapeHtml(shot.asset)}" style="object-position:${h.focalPos(shot.focal)}" />
        </div>
        <svg class="vf-hud-svg" viewBox="0 0 1920 1080" fill="none">
          <g stroke="rgba(255,255,255,0.72)" stroke-width="2">
            <path d="M96 168 L96 96 L168 96"/><path d="M1824 168 L1824 96 L1752 96"/>
            <path d="M96 912 L96 984 L168 984"/><path d="M1824 912 L1824 984 L1752 984"/>
          </g>
          <g data-role="vf-reticle" stroke="rgba(255,255,255,0.68)" stroke-width="1.5" style="transform-origin:960px 540px;">
            <rect x="868" y="476" width="184" height="128" rx="4"/>
            <line x1="960" y1="522" x2="960" y2="558"/>
            <line x1="942" y1="540" x2="978" y2="540"/>
          </g>
        </svg>
        ${(vf.caption || vf.date) ? `
          <div class="vf-caption" data-role="vf-cap">
            ${vf.caption ? `<div class="vf-caption-main">${h.escapeHtml(vf.caption)}</div>` : ""}
            ${vf.date ? `<div class="vf-caption-date">${h.escapeHtml(vf.date)}</div>` : ""}
          </div>
        ` : ""}
        <div class="vf-shutter-flash" data-role="vf-flash"></div>
      `;
      return true;
    }

    if (layout === "character-versus") {
      const left = shot.left || (shot.panels && shot.panels[0]) || { asset: shot.asset };
      const right = shot.right || (shot.panels && shot.panels[1]) || { asset: shot.asset };
      root.innerHTML = `
        <div class="cv-half left" data-role="cv-l">
          <img class="media-img ${h.filterClass(left.filter || shot.filter)}" data-role="cv-img-l" src="${h.escapeHtml(left.asset)}" style="object-position:${h.focalPos(left.focal)}" />
        </div>
        <div class="cv-half right" data-role="cv-r">
          <img class="media-img ${h.filterClass(right.filter || shot.filter)}" data-role="cv-img-r" src="${h.escapeHtml(right.asset)}" style="object-position:${h.focalPos(right.focal)}" />
        </div>
        <svg class="cv-slash-svg" viewBox="0 0 1920 1080" preserveAspectRatio="none">
          <line data-role="cv-slash" x1="1152" y1="0" x2="784" y2="1080" stroke="#ffffff" stroke-width="10"/>
          <line x1="1140" y1="0" x2="772" y2="1080" stroke="${h.escapeHtml(left.accentColor || "var(--shot-accent)")}" stroke-width="5"/>
          <line x1="1164" y1="0" x2="796" y2="1080" stroke="${h.escapeHtml(right.accentColor || "var(--secondary)")}" stroke-width="5"/>
        </svg>
        ${left.name ? `<div class="cv-name-tag left" data-role="cv-nl"><div class="cv-name-jp">${h.escapeHtml(left.name)}</div>${left.romaji ? `<div class="cv-name-en">${h.escapeHtml(left.romaji)}</div>` : ""}</div>` : ""}
        ${right.name ? `<div class="cv-name-tag right" data-role="cv-nr"><div class="cv-name-jp">${h.escapeHtml(right.name)}</div>${right.romaji ? `<div class="cv-name-en">${h.escapeHtml(right.romaji)}</div>` : ""}</div>` : ""}
      `;
      return true;
    }

    if (layout === "vinyl-record") {
      const vr = shot.vinyl || {};
      const pat = shot.backdropPattern || "musical-staves";
      root.innerHTML = `
        ${h.buildGraphicBackdrop(pat, false)}
        <div class="vr-stage">
          <div class="vr-turntable" data-role="vr-wrap">
            <div class="vr-disc" data-role="vr-disc">
              <div class="vr-label">
                <img class="media-img ${h.filterClass(shot.filter)}" src="${h.escapeHtml(shot.asset)}" style="object-position:${h.focalPos(shot.focal)}" />
              </div>
              <div class="vr-spindle"></div>
            </div>
          </div>
          <div class="vr-info" data-role="vr-info">
            ${vr.side ? `<div class="vr-side-label">${h.escapeHtml(vr.side)}</div>` : ""}
            <div class="vr-track-title">${h.escapeHtml(vr.title || shot.title || "")}</div>
            ${vr.subtitle ? `<div class="vr-track-sub">${h.escapeHtml(vr.subtitle)}</div>` : ""}
          </div>
        </div>
      `;
      return true;
    }

    if (layout === "stage-curtain") {
      root.innerHTML = `
        <div class="media-wrap">
          <img class="media-img ${h.filterClass(shot.filter)}" data-role="main-img" src="${h.escapeHtml(shot.asset)}" style="object-position:${h.focalPos(shot.focal)}" />
        </div>
        <div class="sc-drape left" data-role="sc-l"></div>
        <div class="sc-drape right" data-role="sc-r"></div>
        <div class="sc-valance"></div>
      `;
      return true;
    }

    if (layout === "split-mosaic") {
      const raw = shot.panels || [];
      const panels = [
        raw[0] || { asset: shot.asset, focal: shot.focal },
        raw[1] || raw[0] || { asset: shot.asset, focal: shot.focal },
        raw[2] || raw[1] || raw[0] || { asset: shot.asset, focal: shot.focal },
      ];
      const pat = shot.backdropPattern || "diagonal-chevron";
      root.innerHTML = `
        ${h.buildGraphicBackdrop(pat, false)}
        <div class="sm-grid">
          ${panels.map((p, idx) => `
            <div class="sm-cell ${idx === 0 ? "hero" : ""}" data-smcell="${idx}">
              <img class="media-img ${h.filterClass(p.filter || shot.filter)}" data-smimg="${idx}" src="${h.escapeHtml(p.asset)}" style="object-position:${h.focalPos(p.focal)}" />
            </div>
          `).join("")}
        </div>
      `;
      return true;
    }

    if (layout === "floating-cards-3d") {
      const panels = (shot.panels || shot.cards || [{ asset: shot.asset, focal: shot.focal }]).slice(0, 5);
      const pat = shot.backdropPattern || "starfield";
      root.innerHTML = `
        ${h.buildGraphicBackdrop(pat, true)}
        <div class="fc3d-stage">
          ${panels.map((p, idx) => `
            <div class="fc3d-card" data-fc3d="${idx}">
              <div class="fc3d-card-inner">
                <img class="media-img ${h.filterClass(p.filter || shot.filter)}" src="${h.escapeHtml(p.asset)}" style="object-position:${h.focalPos(p.focal)}" />
              </div>
            </div>
          `).join("")}
        </div>
      `;
      return true;
    }

    void theme;
    return false;
  }

  function updateLayout(container, shot, localMs, progress, absMs, h) {
    const layout = shot.layout;
    const tSec = absMs / 1000;

    if (layout === "stained-glass") {
      h.updateGraphicBackdrop(container, progress, absMs);
      const panes = container.querySelectorAll("[data-sgpane]");
      const stagger = shot.staggerMs ?? 190;
      panes.forEach((el, idx) => {
        const p = h.ease("easeOutExpo", h.clamp01((localMs - idx * stagger) / 540));
        el.style.opacity = String(h.clamp01((localMs - idx * stagger) / 240));
        el.style.transform = `translateY(${h.lerp(48, 0, p).toFixed(2)}px) scale(${h.lerp(0.94, 1.0, p).toFixed(4)})`;
        const img = container.querySelector(`[data-sgimg="${idx}"]`);
        if (img) img.style.transform = `scale(${h.lerp(1.12, 1.02, progress).toFixed(4)})`;
      });
      h.applyAeTextReveal(container.querySelector('[data-role="sg-title"]'), localMs, 380, 560);
      return true;
    }

    if (layout === "shoji-reveal") {
      const openDelay = shot.shoji?.openAtMs ?? 180;
      const openDur = shot.shoji?.openDurationMs ?? 780;
      const openP = h.ease("easeOutExpo", h.clamp01((localMs - openDelay) / openDur));
      const dl = container.querySelector('[data-role="shoji-l"]');
      const dr = container.querySelector('[data-role="shoji-r"]');
      const img = container.querySelector('[data-role="main-img"]');
      if (dl) dl.style.transform = `translateX(${h.lerp(0, -102, openP).toFixed(2)}%)`;
      if (dr) dr.style.transform = `translateX(${h.lerp(0, 102, openP).toFixed(2)}%)`;
      if (img) img.style.transform = h.cameraTransform(shot.camera || { preset: "dramatic-push" }, progress, absMs);
      h.applyAeTextReveal(container.querySelector('[data-role="shoji-poem"]'), localMs, openDelay + 260, 620, "translateY(-50%)");
      return true;
    }

    if (layout === "letter-envelope") {
      h.updateGraphicBackdrop(container, progress, absMs);
      const paper = container.querySelector('[data-role="ltr-paper"]');
      const e = h.ease("easeOutCubic", h.clamp01(localMs / 640));
      const tilt = h.lerp(-3.2, -0.8, progress);
      if (paper) {
        paper.style.opacity = String(h.clamp01(localMs / 260));
        paper.style.transform = `translate(-50%, -50%) translateY(${h.lerp(56, 0, e).toFixed(2)}px) rotate(${tilt.toFixed(2)}deg) scale(${h.lerp(0.93, 1.0, e).toFixed(4)})`;
      }
      const img = container.querySelector('[data-role="main-img"]');
      if (img) img.style.transform = h.cameraTransform(shot.camera || { preset: "zoom-breathe" }, progress, absMs);
      h.applyAeTextReveal(container.querySelector('[data-role="ltr-copy"]'), localMs, 260, 640);
      return true;
    }

    if (layout === "kaleidoscope-prism") {
      h.updateGraphicBackdrop(container, progress, absMs);
      const core = container.querySelector('[data-role="kp-core"]');
      const ga = container.querySelector('[data-role="kp-ga"]');
      const gb = container.querySelector('[data-role="kp-gb"]');
      const ra = container.querySelector('[data-role="kp-ring-a"]');
      const rb = container.querySelector('[data-role="kp-ring-b"]');
      const img = container.querySelector('[data-role="main-img"]');
      const e = h.ease("easeOutExpo", h.clamp01(localMs / 620));
      const pulse = shot.beatPulse ? h.beatEnergy(absMs) * 0.02 : 0;
      if (core) core.style.transform = `translate(-50%, -50%) scale(${(h.lerp(0.68, 1.0, e) + pulse).toFixed(4)}) rotate(${(tSec * 4).toFixed(2)}deg)`;
      if (ga) ga.style.transform = `translate(-50%, -50%) scale(${(1.16 + pulse).toFixed(4)}) rotate(${(tSec * 14).toFixed(2)}deg)`;
      if (gb) gb.style.transform = `translate(-50%, -50%) scale(${(1.24 + pulse * 0.6).toFixed(4)}) rotate(${(-tSec * 11).toFixed(2)}deg)`;
      if (ra) ra.style.transform = `rotate(${(tSec * 10).toFixed(2)}deg)`;
      if (rb) rb.style.transform = `rotate(${(-tSec * 16).toFixed(2)}deg)`;
      if (img) img.style.transform = `rotate(${(-tSec * 4).toFixed(2)}deg) scale(${h.lerp(1.2, 1.08, progress).toFixed(4)})`;
      return true;
    }

    if (layout === "manga-panels") {
      const stagger = shot.staggerMs ?? 210;
      const dirs = [[-80, 0], [80, -40], [80, 40]];
      for (let i = 0; i < 3; i++) {
        const pEl = container.querySelector(`[data-mppanel="${i}"]`);
        const img = container.querySelector(`[data-mpimg="${i}"]`);
        const p = h.ease("easeOutExpo", h.clamp01((localMs - i * stagger) / 420));
        if (pEl) {
          pEl.style.opacity = String(h.clamp01((localMs - i * stagger) / 160));
          pEl.style.transform = `translate3d(${h.lerp(dirs[i][0], 0, p).toFixed(2)}px, ${h.lerp(dirs[i][1], 0, p).toFixed(2)}px, 0)`;
        }
        if (img) img.style.transform = h.cameraTransform(shot.camera || { from: { scale: i === 0 ? 1.1 : 1.04 }, to: { scale: i === 0 ? 1.03 : 1.1 }, easing: "linear" }, progress, absMs);
      }
      return true;
    }

    if (layout === "ink-brush-reveal") {
      h.updateGraphicBackdrop(container, progress, absMs);
      const box = container.querySelector('[data-role="ink-box"]');
      const img = container.querySelector('[data-role="main-img"]');
      const rev = h.ease("easeOutExpo", h.clamp01(localMs / 780));
      const rightEdge = h.lerp(0, 118, rev);
      const wave = Math.sin(rev * Math.PI) * 9;
      if (box) {
        box.style.clipPath = `polygon(0 0, ${rightEdge.toFixed(1)}% 0, ${(rightEdge - wave).toFixed(1)}% 35%, ${(rightEdge + wave * 0.6).toFixed(1)}% 68%, ${(rightEdge - 4).toFixed(1)}% 100%, 0 100%)`;
      }
      if (img) img.style.transform = h.cameraTransform(shot.camera || { preset: "drift-tilt" }, progress, absMs);
      h.applyAeTextReveal(container.querySelector('[data-role="ink-text"]'), localMs, 320, 600, "translateY(-50%)");
      const seal = container.querySelector('[data-role="ink-seal"]');
      if (seal) {
        const sp = h.ease("easeOutBack", h.clamp01((localMs - 480) / 360));
        seal.style.opacity = String(h.clamp01((localMs - 480) / 160));
        seal.style.transform = `scale(${h.lerp(1.45, 1.0, sp).toFixed(4)}) rotate(-4deg)`;
      }
      return true;
    }

    if (layout === "viewfinder-memory") {
      const img = container.querySelector('[data-role="main-img"]');
      const ret = container.querySelector('[data-role="vf-reticle"]');
      const flash = container.querySelector('[data-role="vf-flash"]');
      const snapAt = shot.viewfinder?.shutterAtMs ?? Math.round((shot.endMs - shot.startMs) * 0.56);
      const focusP = h.ease("easeOutCubic", h.clamp01(localMs / Math.max(260, snapAt * 0.72)));
      const blurPx = h.lerp(7.5, 0, focusP);
      if (img) {
        img.style.filter = blurPx > 0.12 ? `blur(${blurPx.toFixed(2)}px)` : "";
        img.style.transform = h.cameraTransform(shot.camera || { preset: "handheld-float" }, progress, absMs);
      }
      if (ret) {
        ret.style.transform = `scale(${h.lerp(1.22, 1.0, focusP).toFixed(4)})`;
        ret.style.stroke = localMs >= snapAt ? "var(--shot-accent)" : "rgba(255,255,255,0.72)";
      }
      if (flash) {
        const dt = localMs - snapAt;
        flash.style.opacity = dt >= 0 && dt < 180 ? String((Math.pow(1 - dt / 180, 1.8) * 0.85).toFixed(3)) : "0";
      }
      h.applyAeTextReveal(container.querySelector('[data-role="vf-cap"]'), localMs, 260, 520);
      return true;
    }

    if (layout === "character-versus") {
      const hl = container.querySelector('[data-role="cv-l"]');
      const hr = container.querySelector('[data-role="cv-r"]');
      const il = container.querySelector('[data-role="cv-img-l"]');
      const ir = container.querySelector('[data-role="cv-img-r"]');
      const e = h.ease("easeOutExpo", h.clamp01(localMs / 460));
      const pump = shot.beatPulse ? h.beatEnergy(absMs) * 0.015 : 0;
      if (hl) hl.style.transform = `translateX(${h.lerp(-120, 0, e).toFixed(2)}px)`;
      if (hr) hr.style.transform = `translateX(${h.lerp(120, 0, e).toFixed(2)}px)`;
      if (il) il.style.transform = `scale(${(h.lerp(1.14, 1.04, progress) + pump).toFixed(4)}) translateX(${h.lerp(-2, 2, progress).toFixed(2)}%)`;
      if (ir) ir.style.transform = `scale(${(h.lerp(1.04, 1.14, progress) + pump).toFixed(4)}) translateX(${h.lerp(2, -2, progress).toFixed(2)}%)`;
      h.applyAeTextReveal(container.querySelector('[data-role="cv-nl"]'), localMs, 180, 440);
      h.applyAeTextReveal(container.querySelector('[data-role="cv-nr"]'), localMs, 260, 440);
      return true;
    }

    if (layout === "vinyl-record") {
      h.updateGraphicBackdrop(container, progress, absMs);
      const disc = container.querySelector('[data-role="vr-disc"]');
      const wrap = container.querySelector('[data-role="vr-wrap"]');
      const e = h.ease("easeOutBack", h.clamp01(localMs / 600));
      if (wrap) {
        wrap.style.opacity = String(h.clamp01(localMs / 240));
        wrap.style.transform = `translateX(${h.lerp(-90, 0, e).toFixed(2)}px) scale(${h.lerp(0.88, 1.0, e).toFixed(4)})`;
      }
      if (disc) disc.style.transform = `rotate(${(tSec * 42).toFixed(2)}deg)`;
      h.applyAeTextReveal(container.querySelector('[data-role="vr-info"]'), localMs, 240, 560);
      return true;
    }

    if (layout === "stage-curtain") {
      const openP = h.ease("easeInOutSine", h.clamp01((localMs - 140) / 860));
      const dl = container.querySelector('[data-role="sc-l"]');
      const dr = container.querySelector('[data-role="sc-r"]');
      const img = container.querySelector('[data-role="main-img"]');
      if (dl) dl.style.transform = `translateX(${h.lerp(0, -86, openP).toFixed(2)}%)`;
      if (dr) dr.style.transform = `translateX(${h.lerp(0, 86, openP).toFixed(2)}%)`;
      if (img) img.style.transform = h.cameraTransform(shot.camera || { preset: "dramatic-push" }, progress, absMs);
      return true;
    }

    if (layout === "split-mosaic") {
      h.updateGraphicBackdrop(container, progress, absMs);
      const stagger = shot.staggerMs ?? 190;
      const dirs = [[-60, 0], [60, -40], [60, 40]];
      for (let i = 0; i < 3; i++) {
        const c = container.querySelector(`[data-smcell="${i}"]`);
        const img = container.querySelector(`[data-smimg="${i}"]`);
        const p = h.ease("easeOutExpo", h.clamp01((localMs - i * stagger) / 480));
        if (c) {
          c.style.opacity = String(h.clamp01((localMs - i * stagger) / 180));
          c.style.transform = `translate3d(${h.lerp(dirs[i][0], 0, p).toFixed(2)}px, ${h.lerp(dirs[i][1], 0, p).toFixed(2)}px, 0)`;
        }
        if (img) img.style.transform = `scale(${h.lerp(i === 0 ? 1.12 : 1.04, i === 0 ? 1.03 : 1.11, progress).toFixed(4)})`;
      }
      return true;
    }

    if (layout === "floating-cards-3d") {
      h.updateGraphicBackdrop(container, progress, absMs);
      const cards = container.querySelectorAll("[data-fc3d]");
      const n = cards.length;
      const mid = (n - 1) / 2;
      const spread = h.ease("easeOutBack", h.clamp01(localMs / 720));
      cards.forEach((card, idx) => {
        const rel = idx - mid;
        const tx = rel * 320 * spread + Math.sin(progress * Math.PI * 1.4 + idx) * 26;
        const ty = Math.abs(rel) * 34 * spread + Math.cos(progress * Math.PI * 1.6 + idx) * 18;
        const rotY = -rel * 16;
        const rotZ = rel * 4.5 + h.lerp(-2, 2, progress);
        const tz = -Math.abs(rel) * 120;
        card.style.opacity = String(h.clamp01((localMs - idx * 90) / 220));
        card.style.zIndex = String(10 - Math.round(Math.abs(rel) * 2));
        card.style.transform = `translate(-50%, -50%) translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, ${tz.toFixed(1)}px) rotateY(${rotY.toFixed(1)}deg) rotateZ(${rotZ.toFixed(1)}deg)`;
      });
      return true;
    }

    return false;
  }

  function applyTransition(type, p, pe, shot, prevShot, shotCurrEl, shotPrevEl, transitionFxEl, storyboard, h) {
    if (type === "ink-spread") {
      const r1 = h.lerp(0, 88, pe);
      const r2 = h.lerp(0, 118, h.ease("easeInOutSine", p));
      shotCurrEl.style.clipPath = `circle(${r1.toFixed(1)}% at 50% 50%)`;
      transitionFxEl.style.opacity = String((Math.sin(p * Math.PI) * 0.55).toFixed(3));
      transitionFxEl.style.background = `radial-gradient(circle at 50% 50%, transparent ${(r1 * 0.82).toFixed(1)}%, #0b0a0e ${r1.toFixed(1)}%, transparent ${r2.toFixed(1)}%)`;
      return true;
    }
    if (type === "shoji-slide") {
      // Downbeat-locked: doors open immediately at p=0 so reveal hits squarely on startMs!
      shotCurrEl.style.opacity = "1";
      transitionFxEl.style.opacity = "1";
      const open = pe * 55;
      transitionFxEl.innerHTML = `
        <div style="position:absolute;top:0;bottom:0;left:${(-open).toFixed(2)}%;width:51%;background:#f4ead8;border-right:10px solid #3c261b;background-image:repeating-linear-gradient(to right,#3c261b 0 4px,transparent 4px 110px),repeating-linear-gradient(to bottom,#3c261b 0 4px,transparent 4px 100px);"></div>
        <div style="position:absolute;top:0;bottom:0;right:${(-open).toFixed(2)}%;width:51%;background:#f4ead8;border-left:10px solid #3c261b;background-image:repeating-linear-gradient(to right,#3c261b 0 4px,transparent 4px 110px),repeating-linear-gradient(to bottom,#3c261b 0 4px,transparent 4px 100px);"></div>
      `;
      return true;
    }
    if (type === "radial-clock") {
      const deg = pe * 360;
      const pts = ["50% 50%", "50% 0%"];
      if (deg > 45) pts.push("100% 0%");
      if (deg > 135) pts.push("100% 100%");
      if (deg > 225) pts.push("0% 100%");
      if (deg > 315) pts.push("0% 0%");
      const rad = ((deg - 90) * Math.PI) / 180;
      pts.push(`${(50 + Math.cos(rad) * 140).toFixed(1)}% ${(50 + Math.sin(rad) * 140).toFixed(1)}%`);
      shotCurrEl.style.clipPath = `polygon(${pts.join(", ")})`;
      return true;
    }
    if (type === "pixel-blocks") {
      const k = pe;
      const inset = h.lerp(42, 0, k);
      shotCurrEl.style.clipPath = `inset(${inset.toFixed(1)}% ${(inset * 0.7).toFixed(1)}% ${inset.toFixed(1)}% ${(inset * 0.7).toFixed(1)}%)`;
      transitionFxEl.style.opacity = String((Math.sin(p * Math.PI) * 0.72).toFixed(3));
      const acc = shot.accentColor || storyboard.meta?.palette?.accent || "#3d9df6";
      transitionFxEl.style.backgroundImage = `repeating-conic-gradient(${acc} 0% 25%, transparent 0% 50%)`;
      transitionFxEl.style.backgroundSize = "160px 160px";
      return true;
    }
    if (type === "prism-split") {
      const e = h.lerp(0, 75, pe);
      shotCurrEl.style.clipPath = `polygon(50% 0%, ${(50 + e).toFixed(1)}% 0%, ${(50 + e).toFixed(1)}% 100%, ${(50 - e).toFixed(1)}% 100%, ${(50 - e).toFixed(1)}% 0%)`;
      const k = 1 - p;
      shotCurrEl.style.filter = `saturate(${(1 + k * 0.9).toFixed(2)}) hue-rotate(${(k * 20).toFixed(1)}deg)`;
      return true;
    }
    if (type === "slide-right") {
      shotCurrEl.style.transform = `translate3d(${h.lerp(-100, 0, pe).toFixed(2)}%, 0, 0)`;
      if (prevShot) shotPrevEl.style.transform = `translate3d(${h.lerp(0, 32, pe).toFixed(2)}%, 0, 0)`;
      return true;
    }
    if (type === "slide-down") {
      shotCurrEl.style.transform = `translate3d(0, ${h.lerp(-100, 0, pe).toFixed(2)}%, 0)`;
      if (prevShot) shotPrevEl.style.transform = `translate3d(0, ${h.lerp(0, 28, pe).toFixed(2)}%, 0)`;
      return true;
    }
    if (type === "zoom-out-fade") {
      shotCurrEl.style.opacity = String(h.ease("easeInOutSine", p).toFixed(3));
      shotCurrEl.style.transform = `scale(${h.lerp(1.12, 1.0, pe).toFixed(4)})`;
      if (prevShot) shotPrevEl.style.transform = `scale(${h.lerp(1.0, 0.94, pe).toFixed(4)})`;
      return true;
    }
    if (type === "venetian-v") {
      const edge = h.lerp(0, 100, pe);
      shotCurrEl.style.clipPath = `inset(0 ${(100 - edge).toFixed(2)}% 0 0)`;
      transitionFxEl.style.opacity = String((Math.sin(p * Math.PI) * 0.55).toFixed(3));
      transitionFxEl.style.backgroundImage = "repeating-linear-gradient(to right, rgba(255,255,255,0.65) 0 8px, transparent 8px 120px)";
      return true;
    }
    if (type === "circle-wipe-corner") {
      shotCurrEl.style.clipPath = `circle(${h.lerp(0, 145, pe).toFixed(2)}% at 0% 0%)`;
      return true;
    }
    if (type === "film-burn") {
      // Downbeat-locked: incoming shot appears immediately at p=0 under a decaying warm film-burn flare
      shotCurrEl.style.opacity = String(h.ease("easeOutCubic", h.clamp01(p * 1.4)).toFixed(3));
      const glow = Math.pow(1 - p, 1.35);
      transitionFxEl.style.opacity = String((glow * 0.92).toFixed(3));
      transitionFxEl.style.background = "radial-gradient(circle at 72% 28%, rgba(255,235,165,0.95) 0%, rgba(255,108,42,0.85) 38%, rgba(168,24,42,0.55) 75%, transparent 100%)";
      return true;
    }
    if (type === "cross-zoom") {
      const k = 1 - p;
      shotCurrEl.style.opacity = String(h.clamp01(p * 1.6).toFixed(3));
      shotCurrEl.style.transform = `scale(${h.lerp(1.24, 1.0, pe).toFixed(4)})`;
      shotCurrEl.style.filter = k > 0.15 ? `blur(${(k * 6).toFixed(2)}px) brightness(${(1 + k * 0.25).toFixed(2)})` : "none";
      if (prevShot) shotPrevEl.style.transform = `scale(${h.lerp(1.0, 0.88, pe).toFixed(4)})`;
      return true;
    }
    return false;
  }

  function renderParticles(type, fxCtx, W, H, density, tSec, rand, pCfg) {
    if (type === "fireflies") {
      const count = Math.floor(18 + density * 42);
      fxCtx.save();
      fxCtx.globalCompositeOperation = "screen";
      for (let i = 0; i < count; i++) {
        const x0 = rand() * W;
        const y0 = rand() * H;
        const phase = rand() * Math.PI * 2;
        const x = ((x0 + Math.sin(tSec * (0.6 + rand() * 0.5) + phase) * 90) % W + W) % W;
        const y = ((y0 + Math.cos(tSec * (0.5 + rand() * 0.5) + phase) * 60 - tSec * 16) % H + H) % H;
        const pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(tSec * (1.8 + rand() * 1.4) + phase), 2);
        const r = 10 + rand() * 18;
        const grad = fxCtx.createRadialGradient(x, y, 0, x, y, r);
        const rgb = pCfg.color || "220, 255, 130";
        grad.addColorStop(0, `rgba(255, 255, 225, ${(pulse * 0.9).toFixed(3)})`);
        grad.addColorStop(0.35, `rgba(${rgb}, ${(pulse * 0.55).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        fxCtx.fillStyle = grad;
        fxCtx.beginPath();
        fxCtx.arc(x, y, r, 0, Math.PI * 2);
        fxCtx.fill();
      }
      fxCtx.restore();
      return true;
    }

    if (type === "maple-leaves") {
      const colors = ["#d64526", "#e87a24", "#b82925", "#f0b429"];
      const count = Math.floor(16 + density * 34);
      fxCtx.save();
      for (let i = 0; i < count; i++) {
        const x0 = rand() * (W + 200);
        const y0 = rand() * H;
        const sz = 11 + rand() * 14;
        const vx = 58 + rand() * 76;
        const vy = 48 + rand() * 68;
        const phase = rand() * Math.PI * 2;
        const x = ((x0 - tSec * vx + Math.sin(tSec * 1.4 + phase) * 42) % (W + 200) + (W + 200)) % (W + 200) - 100;
        const y = ((y0 + tSec * vy) % (H + 100)) - 50;
        fxCtx.save();
        fxCtx.translate(x, y);
        fxCtx.rotate(tSec * (0.9 + rand() * 1.4) + phase);
        fxCtx.globalAlpha = 0.52 + rand() * 0.36;
        fxCtx.fillStyle = pCfg.color || colors[i % colors.length];
        fxCtx.beginPath();
        for (let k = 0; k < 5; k++) {
          const a = ((k * 72 - 90) * Math.PI) / 180;
          const a2 = (((k * 72 + 36) - 90) * Math.PI) / 180;
          if (k === 0) fxCtx.moveTo(Math.cos(a) * sz, Math.sin(a) * sz);
          else fxCtx.lineTo(Math.cos(a) * sz, Math.sin(a) * sz);
          fxCtx.lineTo(Math.cos(a2) * sz * 0.42, Math.sin(a2) * sz * 0.42);
        }
        fxCtx.closePath();
        fxCtx.fill();
        fxCtx.restore();
      }
      fxCtx.restore();
      return true;
    }

    if (type === "digital-rain") {
      const count = Math.floor(32 + density * 64);
      fxCtx.save();
      fxCtx.font = "600 18px Consolas, monospace";
      for (let i = 0; i < count; i++) {
        const x = Math.floor(rand() * (W / 28)) * 28;
        const y0 = rand() * H;
        const speed = 180 + rand() * 340;
        const y = ((y0 + tSec * speed) % (H + 180)) - 90;
        const len = 3 + Math.floor(rand() * 5);
        for (let j = 0; j < len; j++) {
          const alpha = (1 - j / len) * 0.52;
          fxCtx.fillStyle = pCfg.color || `rgba(0, 218, 255, ${alpha.toFixed(3)})`;
          const ch = String.fromCharCode(0x30a1 + ((i * 7 + j * 13 + Math.floor(tSec * 6)) % 48));
          fxCtx.fillText(ch, x, y - j * 22);
        }
      }
      fxCtx.restore();
      return true;
    }

    if (type === "speed-lines") {
      const count = Math.floor(24 + density * 48);
      const step = Math.floor(tSec * 14);
      fxCtx.save();
      fxCtx.strokeStyle = pCfg.color || "rgba(255, 255, 255, 0.28)";
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + (step * 0.13);
        const rIn = 520 + ((i * 53 + step * 37) % 240);
        const rOut = 1280;
        fxCtx.lineWidth = 1.5 + (i % 3);
        fxCtx.beginPath();
        fxCtx.moveTo(W / 2 + Math.cos(ang) * rIn, H / 2 + Math.sin(ang) * rIn);
        fxCtx.lineTo(W / 2 + Math.cos(ang) * rOut, H / 2 + Math.sin(ang) * rOut);
        fxCtx.stroke();
      }
      fxCtx.restore();
      return true;
    }

    if (type === "dandelion") {
      const count = Math.floor(14 + density * 28);
      fxCtx.save();
      for (let i = 0; i < count; i++) {
        const x0 = rand() * W;
        const y0 = rand() * H;
        const phase = rand() * Math.PI * 2;
        const x = ((x0 + tSec * (28 + rand() * 34) + Math.sin(tSec * 1.1 + phase) * 32) % (W + 100)) - 50;
        const y = ((y0 - tSec * (16 + rand() * 24) + Math.cos(tSec * 0.9 + phase) * 20) % (H + 100) + (H + 100)) % (H + 100) - 50;
        const sz = 7 + rand() * 9;
        fxCtx.save();
        fxCtx.translate(x, y);
        fxCtx.rotate(Math.sin(tSec + phase) * 0.35);
        fxCtx.strokeStyle = pCfg.color || "rgba(255, 255, 255, 0.65)";
        fxCtx.lineWidth = 1.1;
        fxCtx.beginPath();
        fxCtx.moveTo(0, 0);
        fxCtx.lineTo(0, sz * 1.6);
        for (let k = -2; k <= 2; k++) {
          fxCtx.moveTo(0, 0);
          fxCtx.lineTo(k * sz * 0.45, -sz * 0.85);
        }
        fxCtx.stroke();
        fxCtx.restore();
      }
      fxCtx.restore();
      return true;
    }

    if (type === "butterflies") {
      const count = Math.floor(8 + density * 18);
      fxCtx.save();
      for (let i = 0; i < count; i++) {
        const x0 = rand() * W;
        const y0 = rand() * H;
        const phase = rand() * Math.PI * 2;
        const x = ((x0 + tSec * (36 + rand() * 44) + Math.sin(tSec * 1.5 + phase) * 48) % (W + 140)) - 70;
        const y = ((y0 - tSec * (22 + rand() * 30) + Math.cos(tSec * 2.1 + phase) * 34) % (H + 120) + (H + 120)) % (H + 120) - 60;
        const flap = 0.25 + 0.75 * Math.abs(Math.sin(tSec * (6.5 + rand() * 2.5) + phase));
        const sz = 12 + rand() * 14;
        fxCtx.save();
        fxCtx.translate(x, y);
        fxCtx.rotate(-0.2 + Math.sin(tSec * 1.8 + phase) * 0.25);
        fxCtx.fillStyle = pCfg.color || `rgba(244, 200, 96, ${(0.55 + rand() * 0.35).toFixed(3)})`;
        fxCtx.beginPath();
        fxCtx.ellipse(-sz * 0.45 * flap, -sz * 0.15, sz * 0.55 * flap, sz * 0.38, -0.3, 0, Math.PI * 2);
        fxCtx.ellipse(sz * 0.45 * flap, -sz * 0.15, sz * 0.55 * flap, sz * 0.38, 0.3, 0, Math.PI * 2);
        fxCtx.ellipse(-sz * 0.32 * flap, sz * 0.32, sz * 0.36 * flap, sz * 0.26, 0.3, 0, Math.PI * 2);
        fxCtx.ellipse(sz * 0.32 * flap, sz * 0.32, sz * 0.36 * flap, sz * 0.26, -0.3, 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.restore();
      }
      fxCtx.restore();
      return true;
    }

    return false;
  }

  window.PVPresetsV6 = {
    SIMPLE_OVERLAYS,
    BACKDROP_CLASSES,
    NEEDS_PREV_TRANSITIONS,
    svgFrames,
    cameraTransform,
    buildLayout,
    updateLayout,
    applyTransition,
    renderParticles,
  };
})();
