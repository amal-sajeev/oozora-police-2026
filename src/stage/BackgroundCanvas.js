import { DESIGN_W, DESIGN_H } from "./StageEngine.js";

// Color palettes: crisp dossier paper (light) & TRON Legacy grid (dark)
const INK = "#0f171e";
const PAPER = "#eef2f5";
const CYAN = "#38d6ff";
const TRON_CYAN = "#22e5ff";
const AMBER = "#ffd026";
const RED = "#f03c2e";
const TRON_RED = "#ff3b47";

// 9 morphing diagonal tactical stripes per route (modeled on the demo's 9 morphing bands)
const ROUTE_STRIPES = {
  hq: [
    { x: 1090, y: 120, w: 680, h: 120, a: -18, c: CYAN, o: 0.24 },
    { x: 1230, y: 260, w: 560, h: 28, a: -18, c: AMBER, o: 0.85 },
    { x: 1320, y: 318, w: 480, h: 12, a: -18, c: INK, o: 0.72 },
    { x: 380, y: 740, w: 620, h: 90, a: -14, c: CYAN, o: 0.16 },
    { x: 180, y: 90, w: 460, h: 20, a: -22, c: RED, o: 0.14 },
    { x: 890, y: 690, w: 720, h: 42, a: -18, c: INK, o: 0.08 },
    { x: 520, y: 65, w: 420, h: 8, a: -18, c: CYAN, o: 0.55 },
    { x: 1180, y: 620, w: 340, h: 18, a: -18, c: RED, o: 0.28 },
    { x: 960, y: 460, w: 620, h: 190, a: -18, c: "#ffffff", o: 0.52 },
  ],
  evidence: [
    { x: 950, y: 160, w: 940, h: 220, a: -11, c: INK, o: 0.08 },
    { x: 1120, y: 92, w: 520, h: 24, a: -11, c: RED, o: 0.62 },
    { x: 1080, y: 760, w: 640, h: 36, a: -11, c: CYAN, o: 0.34 },
    { x: 360, y: 430, w: 480, h: 160, a: -24, c: CYAN, o: 0.14 },
    { x: 240, y: 780, w: 420, h: 16, a: -11, c: AMBER, o: 0.72 },
    { x: 840, y: 440, w: 800, h: 6, a: -11, c: INK, o: 0.32 },
    { x: 1290, y: 520, w: 380, h: 100, a: -11, c: AMBER, o: 0.18 },
    { x: 640, y: 120, w: 320, h: 12, a: -11, c: CYAN, o: 0.45 },
    { x: 1020, y: 310, w: 540, h: 26, a: -11, c: INK, o: 0.12 },
  ],
  suspects: [
    { x: 1150, y: 200, w: 720, h: 190, a: 14, c: RED, o: 0.12 },
    { x: 1190, y: 410, w: 540, h: 24, a: 14, c: AMBER, o: 0.78 },
    { x: 1160, y: 452, w: 600, h: 10, a: 14, c: INK, o: 0.6 },
    { x: 420, y: 690, w: 680, h: 120, a: 14, c: CYAN, o: 0.18 },
    { x: 560, y: 100, w: 540, h: 30, a: 14, c: INK, o: 0.09 },
    { x: 840, y: 760, w: 580, h: 18, a: 14, c: RED, o: 0.36 },
    { x: 260, y: 260, w: 380, h: 12, a: 14, c: AMBER, o: 0.65 },
    { x: 980, y: 560, w: 500, h: 110, a: 14, c: "#ffffff", o: 0.5 },
    { x: 1320, y: 690, w: 320, h: 48, a: 14, c: CYAN, o: 0.3 },
  ],
  stats: [
    { x: 760, y: 140, w: 860, h: 80, a: -6, c: CYAN, o: 0.18 },
    { x: 1180, y: 310, w: 640, h: 22, a: -6, c: AMBER, o: 0.78 },
    { x: 420, y: 720, w: 720, h: 48, a: -6, c: INK, o: 0.09 },
    { x: 1080, y: 640, w: 540, h: 120, a: -6, c: RED, o: 0.1 },
    { x: 320, y: 260, w: 460, h: 14, a: -6, c: RED, o: 0.25 },
    { x: 920, y: 450, w: 920, h: 6, a: -6, c: INK, o: 0.28 },
    { x: 1240, y: 110, w: 340, h: 32, a: -6, c: CYAN, o: 0.42 },
    { x: 640, y: 520, w: 420, h: 160, a: -6, c: "#ffffff", o: 0.48 },
    { x: 1320, y: 770, w: 360, h: 14, a: -6, c: AMBER, o: 0.6 },
  ],
  archive: [
    { x: 1040, y: 140, w: 720, h: 110, a: -22, c: INK, o: 0.07 },
    { x: 1210, y: 240, w: 480, h: 20, a: -22, c: CYAN, o: 0.56 },
    { x: 1240, y: 280, w: 420, h: 12, a: -22, c: AMBER, o: 0.75 },
    { x: 460, y: 760, w: 660, h: 72, a: -22, c: CYAN, o: 0.14 },
    { x: 860, y: 680, w: 560, h: 14, a: -22, c: INK, o: 0.28 },
    { x: 260, y: 120, w: 480, h: 18, a: -22, c: RED, o: 0.22 },
    { x: 980, y: 480, w: 580, h: 160, a: -22, c: "#ffffff", o: 0.45 },
    { x: 1280, y: 580, w: 320, h: 24, a: -22, c: RED, o: 0.24 },
    { x: 680, y: 80, w: 360, h: 8, a: -22, c: CYAN, o: 0.48 },
  ],
};

const ROUTE_RINGS = {
  hq: { cx: 880, cy: 425, r: 290 },
  evidence: { cx: 930, cy: 360, r: 325 },
  suspects: { cx: 850, cy: 430, r: 310 },
  stats: { cx: 820, cy: 440, r: 345 },
  archive: { cx: 1020, cy: 420, r: 265 },
};

function hexToRgba(hex, a) {
  const clean = (hex || "#38d6ff").replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const n = parseInt(full, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export class BackgroundCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.theme =
      typeof document !== "undefined" && document.documentElement.dataset.theme === "light" ? "light" : "dark";
    this.stripes = ROUTE_STRIPES.hq.map((s) => ({ ...s }));
    this.ring = { ...ROUTE_RINGS.hq };
    this.spin = 0;
    this.posterOffsetX = 0;
    this.lastPoster = "OOZORA HQ";

    this.baseLayer = document.createElement("canvas");
    this.posterLayer = document.createElement("canvas");
    this.posterKey = "";
    this.shadowSprite = this.buildShadowSprite(false);
    this.shadowSpriteDark = this.buildShadowSprite(true);
    this.reticleAccent = "";
    this.reticleTheme = "";
    this.reticleSprite = this.buildReticleSprite(this.theme === "dark" ? TRON_CYAN : CYAN, this.theme);

    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        this.posterKey = "";
      });
    }
  }

  buildShadowSprite(isDark) {
    const size = 128;
    const pad = 28;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const g = c.getContext("2d");
    g.shadowColor = isDark ? "rgba(0, 0, 0, 1)" : "rgba(15, 23, 30, 1)";
    g.shadowBlur = isDark ? 20 : 16;
    g.shadowOffsetX = 0;
    g.shadowOffsetY = 0;
    g.fillStyle = isDark ? "rgba(0, 0, 0, 0.55)" : "rgba(15, 23, 30, 0.28)";
    g.fillRect(pad, pad, size - pad * 2, size - pad * 2);
    if (isDark) {
      g.shadowBlur = 0;
      g.strokeStyle = "rgba(34, 229, 255, 0.14)";
      g.lineWidth = 2;
      g.strokeRect(pad, pad, size - pad * 2, size - pad * 2);
    }
    return { canvas: c, size, pad };
  }

  buildReticleSprite(accent = CYAN, theme = "light") {
    const isDark = theme === "dark";
    const r = 340;
    const size = 760;
    const cx = size * 0.5;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const g = c.getContext("2d");
    g.translate(cx, cx);

    g.strokeStyle = hexToRgba(accent || (isDark ? TRON_CYAN : CYAN), isDark ? 0.85 : 0.68);
    g.lineWidth = isDark ? 3.5 : 3;
    g.beginPath();
    g.arc(0, 0, r + 8, -0.5, 0.65);
    g.stroke();

    g.strokeStyle = isDark ? "rgba(255, 59, 71, 0.72)" : "rgba(240, 60, 46, 0.55)";
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(0, 0, r + 8, Math.PI - 0.35, Math.PI + 0.3);
    g.stroke();

    for (let i = 0; i < 60; i++) {
      const ang = (i / 60) * Math.PI * 2;
      const len = i % 5 === 0 ? 11 : 5;
      g.strokeStyle = isDark
        ? i % 5 === 0
          ? "rgba(34, 229, 255, 0.36)"
          : "rgba(34, 229, 255, 0.14)"
        : i % 5 === 0
        ? "rgba(15, 23, 30, 0.3)"
        : "rgba(15, 23, 30, 0.14)";
      g.lineWidth = i % 5 === 0 ? 1.5 : 1;
      g.beginPath();
      g.moveTo(Math.cos(ang) * (r - len), Math.sin(ang) * (r - len));
      g.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      g.stroke();
    }
    return { canvas: c, size, r };
  }

  rebuildBaseLayer(viewport, theme = this.theme) {
    const isDark = theme === "dark";
    const c = this.baseLayer;
    const dpr = this.dpr;
    c.width = Math.max(1, Math.floor(this.width * dpr));
    c.height = Math.max(1, Math.floor(this.height * dpr));
    const g = c.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    const grad = g.createRadialGradient(
      this.width * 0.62,
      this.height * 0.36,
      40,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.85
    );
    if (isDark) {
      grad.addColorStop(0, "#0b1628");
      grad.addColorStop(0.55, "#050c17");
      grad.addColorStop(1, "#02050a");
    } else {
      grad.addColorStop(0, "#f9fbfc");
      grad.addColorStop(0.55, PAPER);
      grad.addColorStop(1, "#dce3e9");
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, this.width, this.height);

    const stageW = viewport?.narrow ? this.width : (viewport?.w || DESIGN_W);
    const stageH = viewport?.narrow ? this.height : (viewport?.h || DESIGN_H);
    const ox = viewport?.narrow ? 0 : (this.width - stageW) * 0.5;
    const oy = viewport?.narrow ? 0 : (this.height - stageH) * 0.5;

    g.save();
    g.translate(ox, oy);

    const step = 64;

    g.strokeStyle = isDark ? "rgba(34, 229, 255, 0.085)" : "rgba(15, 23, 30, 0.055)";
    g.lineWidth = 1;
    g.beginPath();
    for (let x = -step * 3; x <= stageW + step * 3; x += step) {
      g.moveTo(x, -step * 2);
      g.lineTo(x, stageH + step * 2);
    }
    for (let y = -step * 2; y <= stageH + step * 2; y += step) {
      g.moveTo(-step * 3, y);
      g.lineTo(stageW + step * 3, y);
    }
    g.stroke();

    g.strokeStyle = isDark ? "rgba(34, 229, 255, 0.28)" : "rgba(15, 23, 30, 0.16)";
    for (let x = step * 2; x < stageW; x += step * 4) {
      for (let y = step * 2; y < stageH; y += step * 3) {
        g.beginPath();
        g.moveTo(x - 5, y);
        g.lineTo(x + 5, y);
        g.moveTo(x, y - 5);
        g.lineTo(x, y + 5);
        g.stroke();
      }
    }

    if (!viewport?.narrow) {
      g.strokeStyle = isDark ? "rgba(34, 229, 255, 0.36)" : "rgba(15, 23, 30, 0.25)";
      g.lineWidth = 1;
      g.beginPath();
      for (let x = 20; x < stageW - 20; x += 24) {
        const h = x % 120 === 20 ? 10 : 5;
        g.moveTo(x, 0);
        g.lineTo(x, h);
      }
      g.stroke();
    }
    g.restore();
  }

  rebuildPosterLayer(posterText, posterVertical, lang, theme = this.theme, editionYear = "2026") {
    const isDark = theme === "dark";
    const c = this.posterLayer;
    c.width = DESIGN_W;
    c.height = DESIGN_H;
    const g = c.getContext("2d");
    g.clearRect(0, 0, DESIGN_W, DESIGN_H);

    g.save();
    const bigText = (posterText || "OOZORA HQ").toUpperCase();
    g.font = `400 ${bigText.length > 12 ? 158 : 210}px "Anton", "Saira Condensed", sans-serif`;
    g.textAlign = "right";
    g.textBaseline = "middle";
    g.lineWidth = 2.2;
    g.strokeStyle = isDark ? "rgba(34, 229, 255, 0.16)" : "rgba(15, 23, 30, 0.11)";
    g.translate(DESIGN_W - 22, DESIGN_H * 0.25);
    g.transform(1, 0, -0.18, 1, 0, 0);
    g.strokeText(bigText, 0, 0);
    g.restore();

    g.save();
    g.font = '400 116px "Anton", sans-serif';
    g.fillStyle = isDark ? "rgba(34, 229, 255, 0.045)" : "rgba(15, 23, 30, 0.035)";
    g.textAlign = "left";
    g.translate(250, DESIGN_H - 96);
    g.transform(1, 0, -0.18, 1, 0, 0);
    const yr = editionYear || "2026";
    g.fillText(lang === "ja" ? `大空警察 ${yr}` : `${yr} ARCHIVE`, 0, 0);
    g.restore();

    if (lang === "ja" && posterVertical) {
      g.save();
      g.font = '400 18px "Dela Gothic One", "Noto Sans JP Variable", sans-serif';
      g.fillStyle = isDark ? "rgba(34, 229, 255, 0.26)" : "rgba(15, 23, 30, 0.18)";
      g.textAlign = "center";
      const chars = [...posterVertical];
      const vx = DESIGN_W - 18;
      let vy = 166;
      for (const ch of chars) {
        g.fillText(ch, vx, vy);
        vy += 22;
      }
      g.restore();
    }
  }

  resize(vw, vh, viewport) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.width = vw;
    this.height = vh;
    this.dpr = dpr;
    this.canvas.width = Math.max(1, Math.floor(vw * dpr));
    this.canvas.height = Math.max(1, Math.floor(vh * dpr));
    this.canvas.style.width = `${vw}px`;
    this.canvas.style.height = `${vh}px`;
    this.rebuildBaseLayer(viewport || { narrow: vw < 780, w: Math.min(vw, 1760), h: Math.min(vh, 1040) }, this.theme);
  }

  render({ dt, route, lang, theme, posterText, posterVertical, editionYear, accentColor, viewport, pointer, cam, shadowCards, pulses, reducedMotion }) {
    const ctx = this.ctx;
    if (!ctx || this.width === 0 || this.height === 0) return;

    const nextTheme = theme === "light" ? "light" : "dark";
    const isDark = nextTheme === "dark";
    if (nextTheme !== this.theme) {
      this.theme = nextTheme;
      this.rebuildBaseLayer(viewport, nextTheme);
      this.posterKey = "";
      this.reticleAccent = "";
    }

    const dpr = this.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.drawImage(this.baseLayer, 0, 0, this.width, this.height);

    const stageW = viewport.narrow ? this.width : (viewport.w || DESIGN_W);
    const stageH = viewport.narrow ? this.height : (viewport.h || DESIGN_H);
    const sx = stageW / DESIGN_W;
    const sy = stageH / DESIGN_H;
    const sMin = Math.min(sx, sy);
    const ox = viewport.narrow ? 0 : (this.width - stageW) * 0.5 + cam.sx * 0.45;
    const oy = viewport.narrow ? 0 : (this.height - stageH) * 0.5 + cam.sy * 0.45;

    ctx.save();
    ctx.translate(ox, oy);

    // Morphing diagonal tactical stripes / TRON light ribbons
    const targetStripes = ROUTE_STRIPES[route] || ROUTE_STRIPES.hq;
    const k = reducedMotion ? 1 : Math.min(1, dt * 4.2);
    const pxShift = reducedMotion ? 0 : -pointer.smoothX * 26;
    const pyShift = reducedMotion ? 0 : -pointer.smoothY * 18;

    for (let i = 0; i < this.stripes.length; i++) {
      const s = this.stripes[i];
      const t = targetStripes[i];
      s.x += (t.x - s.x) * k;
      s.y += (t.y - s.y) * k;
      s.w += (t.w - s.w) * k;
      s.h += (t.h - s.h) * k;
      s.a += (t.a - s.a) * k;
      s.o += (t.o - s.o) * k;

      let col = i === 0 && accentColor ? accentColor : t.c;
      let alpha = s.o;
      if (isDark) {
        if (t.c === "#ffffff") {
          col = "#0f2744";
          alpha = Math.min(0.42, s.o);
        } else if (t.c === INK) {
          col = "#153358";
          alpha = Math.min(0.38, s.o);
        } else if (t.c === CYAN) {
          col = TRON_CYAN;
          alpha = s.o * 0.72;
        } else if (t.c === RED) {
          col = TRON_RED;
          alpha = s.o * 0.65;
        } else if (t.c === AMBER) {
          col = AMBER;
          alpha = s.o * 0.58;
        }
      }

      ctx.save();
      ctx.translate(s.x * sx + pxShift * (0.4 + i * 0.08), s.y * sy + pyShift * (0.4 + i * 0.08));
      ctx.rotate((s.a * Math.PI) / 180);
      ctx.fillStyle = hexToRgba(col, alpha);
      ctx.fillRect(-s.w * sx * 0.5, -s.h * sy * 0.5, s.w * sx, s.h * sy);
      ctx.restore();
    }

    // Giant kinetic outlined poster typography
    if (!viewport.narrow) {
      const yr = editionYear || "2026";
      const posterSlideKey = `${posterText}|${yr}`;
      if (posterSlideKey !== this.lastPoster) {
        this.lastPoster = posterSlideKey;
        this.posterOffsetX = 56;
      }
      this.posterOffsetX *= Math.exp(-dt * 5.2);

      const pKey = `${posterText}|${posterVertical}|${yr}|${lang}|${nextTheme}`;
      if (pKey !== this.posterKey) {
        this.posterKey = pKey;
        this.rebuildPosterLayer(posterText, posterVertical, lang, nextTheme, yr);
      }
      ctx.drawImage(this.posterLayer, this.posterOffsetX + pxShift * 0.4, pyShift * 0.3, stageW, stageH);
    }

    // Rotating tactical radar / reticle ring
    if (!viewport.narrow) {
      const tr = ROUTE_RINGS[route] || ROUTE_RINGS.hq;
      this.ring.cx += (tr.cx - this.ring.cx) * Math.min(1, dt * 3.8);
      this.ring.cy += (tr.cy - this.ring.cy) * Math.min(1, dt * 3.8);
      this.ring.r += (tr.r - this.ring.r) * Math.min(1, dt * 3.8);
      if (!reducedMotion) this.spin += dt * 0.09;

      const acc = accentColor || (isDark ? TRON_CYAN : CYAN);
      if (acc !== this.reticleAccent || nextTheme !== this.reticleTheme) {
        this.reticleAccent = acc;
        this.reticleTheme = nextTheme;
        this.reticleSprite = this.buildReticleSprite(acc, nextTheme);
      }

      const ringR = this.ring.r * sMin;
      ctx.save();
      ctx.translate(this.ring.cx * sx + pxShift * 0.65, this.ring.cy * sy + pyShift * 0.65);

      ctx.strokeStyle = isDark ? "rgba(34, 229, 255, 0.2)" : "rgba(15, 23, 30, 0.16)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();

      const rScale = ringR / this.reticleSprite.r;
      ctx.save();
      ctx.rotate(this.spin);
      ctx.scale(rScale, rScale);
      ctx.drawImage(
        this.reticleSprite.canvas,
        -this.reticleSprite.size * 0.5,
        -this.reticleSprite.size * 0.5
      );
      ctx.restore();

      ctx.strokeStyle = isDark ? "rgba(34, 229, 255, 0.14)" : "rgba(15, 23, 30, 0.08)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, ringR * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.restore();
    }

    // Fast sprite-blitted projected 3D floor shadows
    if (!viewport.narrow && shadowCards.length) {
      const lx = 0.18;
      const ly = 0.24;
      const sp = isDark ? this.shadowSpriteDark : this.shadowSprite;
      for (const c of shadowCards) {
        const heightAboveFloor = Math.max(0, c.z + 160);
        const offsetX = heightAboveFloor * lx * 0.42;
        const offsetY = heightAboveFloor * ly * 0.42 + 6;
        const spread = 1 + Math.max(0, c.z) * 0.0008;
        const alpha = Math.min(isDark ? 0.72 : 0.62, Math.max(0.08, (isDark ? 0.58 : 0.45) - c.z * 0.0005) * c.o);
        const pad = Math.min(34, Math.max(12, 12 + heightAboveFloor * 0.06));
        const drawW = c.w + pad * 2;
        const drawH = c.h + pad * 2;

        ctx.save();
        ctx.translate(c.x + offsetX, c.y + offsetY);
        ctx.rotate((c.rz * Math.PI) / 180);
        ctx.scale(c.s * spread, c.s * spread);
        ctx.globalAlpha = alpha;
        ctx.drawImage(sp.canvas, 0, 0, sp.size, sp.size, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    // Interactive shockwave scan pulses
    for (const p of pulses) {
      const t = p.age / p.maxAge;
      const radius = 28 + Math.pow(t, 0.65) * 680;
      const alpha = (1 - t) * (isDark ? 0.72 : 0.55) * p.strength;
      ctx.save();
      ctx.strokeStyle = hexToRgba(p.color || (isDark ? TRON_CYAN : CYAN), alpha);
      ctx.lineWidth = Math.max(1, (1 - t) * 7);
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = isDark ? `rgba(232, 245, 255, ${(alpha * 0.45).toFixed(3)})` : hexToRgba(INK, alpha * 0.35);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius + 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }
}
