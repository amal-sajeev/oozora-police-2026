import { DESIGN_W, DESIGN_H } from "./StageEngine.js";

// Color palette echoing Oozora Police patrol lights on crisp 2000s dossier paper
const INK = "#0f171e";
const PAPER = "#eef2f5";
const CYAN = "#38d6ff";
const AMBER = "#ffd026";
const RED = "#f03c2e";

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
    this.ctx = canvas.getContext("2d");
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.stripes = ROUTE_STRIPES.hq.map((s) => ({ ...s }));
    this.ring = { ...ROUTE_RINGS.hq };
    this.spin = 0;
    this.posterOffsetX = 0;
    this.lastPoster = "OOZORA HQ";
  }

  resize(vw, vh) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = vw;
    this.height = vh;
    this.dpr = dpr;
    this.canvas.width = Math.max(1, Math.floor(vw * dpr));
    this.canvas.height = Math.max(1, Math.floor(vh * dpr));
    this.canvas.style.width = `${vw}px`;
    this.canvas.style.height = `${vh}px`;
  }

  render({ dt, route, lang, posterText, posterVertical, accentColor, viewport, pointer, cam, shadowCards, pulses, reducedMotion }) {
    const ctx = this.ctx;
    if (!ctx || this.width === 0 || this.height === 0) return;

    const dpr = this.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Crisp dossier paper base with subtle directional studio vignette
    const grad = ctx.createRadialGradient(
      this.width * 0.62,
      this.height * 0.36,
      40,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.85
    );
    grad.addColorStop(0, "#f9fbfc");
    grad.addColorStop(0.55, PAPER);
    grad.addColorStop(1, "#dce3e9");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Compute mapping from virtual 1440x860 stage coords to screen pixels
    const scale = viewport.narrow ? 1 : viewport.scale;
    const ox = viewport.narrow ? 0 : (this.width - DESIGN_W * scale) * 0.5 + cam.sx * scale * 0.45;
    const oy = viewport.narrow ? 0 : (this.height - DESIGN_H * scale) * 0.5 + cam.sy * scale * 0.45;

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    const vw = viewport.narrow ? this.width : DESIGN_W;
    const vh = viewport.narrow ? this.height : DESIGN_H;

    // 2. Blueprint gridlines + subtle registration crosses
    ctx.strokeStyle = "rgba(15, 23, 30, 0.055)";
    ctx.lineWidth = 1;
    const step = 64;
    ctx.beginPath();
    for (let x = -step; x <= vw + step * 2; x += step) {
      ctx.moveTo(x, -step);
      ctx.lineTo(x, vh + step * 2);
    }
    for (let y = -step; y <= vh + step * 2; y += step) {
      ctx.moveTo(-step, y);
      ctx.lineTo(vw + step * 2, y);
    }
    ctx.stroke();

    // Subtle registration marks (+)
    ctx.strokeStyle = "rgba(15, 23, 30, 0.16)";
    for (let x = step * 2; x < vw; x += step * 4) {
      for (let y = step * 2; y < vh; y += step * 3) {
        ctx.beginPath();
        ctx.moveTo(x - 5, y);
        ctx.lineTo(x + 5, y);
        ctx.moveTo(x, y - 5);
        ctx.lineTo(x, y + 5);
        ctx.stroke();
      }
    }

    // 3. Interpolate and draw 9 morphing diagonal tactical stripes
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
      const col = i === 0 && accentColor ? accentColor : t.c;

      ctx.save();
      ctx.translate(s.x + pxShift * (0.4 + i * 0.08), s.y + pyShift * (0.4 + i * 0.08));
      ctx.rotate((s.a * Math.PI) / 180);
      ctx.fillStyle = hexToRgba(col, s.o);
      ctx.fillRect(-s.w * 0.5, -s.h * 0.5, s.w, s.h);
      ctx.restore();
    }

    // 4. Giant kinetic outlined poster typography behind cards
    if (!viewport.narrow) {
      if (posterText !== this.lastPoster) {
        this.lastPoster = posterText;
        this.posterOffsetX = 48;
      }
      this.posterOffsetX *= Math.exp(-dt * 5.2);

      ctx.save();
      const bigText = (posterText || "OOZORA HQ").toUpperCase();
      ctx.font = `400 ${bigText.length > 12 ? 158 : 210}px "Anton", "Saira Condensed", sans-serif`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = "rgba(15, 23, 30, 0.11)";
      ctx.translate(DESIGN_W - 22 + this.posterOffsetX + pxShift * 0.5, DESIGN_H * 0.25 + pyShift * 0.35);
      ctx.transform(1, 0, -0.18, 1, 0, 0);
      ctx.strokeText(bigText, 0, 0);
      ctx.restore();

      // Secondary ghost echo at bottom
      ctx.save();
      ctx.font = '400 116px "Anton", sans-serif';
      ctx.fillStyle = "rgba(15, 23, 30, 0.035)";
      ctx.textAlign = "left";
      ctx.translate(250 - pxShift * 0.3, DESIGN_H - 96);
      ctx.transform(1, 0, -0.18, 1, 0, 0);
      ctx.fillText(lang === "ja" ? "大空警察 2026" : "2026 ARCHIVE", 0, 0);
      ctx.restore();

      // Vertical Dela Gothic watermark on far right margin (Japanese mode only)
      if (lang === "ja" && posterVertical) {
        ctx.save();
        ctx.font = '400 18px "Dela Gothic One", "Noto Sans JP Variable", sans-serif';
        ctx.fillStyle = "rgba(15, 23, 30, 0.18)";
        ctx.textAlign = "center";
        const chars = [...posterVertical];
        const vx = DESIGN_W - 18;
        let vy = 166;
        for (const ch of chars) {
          ctx.fillText(ch, vx, vy);
          vy += 22;
        }
        ctx.restore();
      }
    }

    // 5. Rotating tactical radar / reticle ring
    if (!viewport.narrow) {
      const tr = ROUTE_RINGS[route] || ROUTE_RINGS.hq;
      this.ring.cx += (tr.cx - this.ring.cx) * Math.min(1, dt * 3.8);
      this.ring.cy += (tr.cy - this.ring.cy) * Math.min(1, dt * 3.8);
      this.ring.r += (tr.r - this.ring.r) * Math.min(1, dt * 3.8);
      if (!reducedMotion) this.spin += dt * 0.09;

      ctx.save();
      ctx.translate(this.ring.cx + pxShift * 0.65, this.ring.cy + pyShift * 0.65);

      // Outer dashed guide circle
      ctx.strokeStyle = "rgba(15, 23, 30, 0.16)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, this.ring.r, 0, Math.PI * 2);
      ctx.stroke();

      // Highlighted patrol cyan arc
      ctx.save();
      ctx.rotate(this.spin);
      ctx.strokeStyle = hexToRgba(accentColor || CYAN, 0.68);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, this.ring.r + 8, -0.5, 0.65);
      ctx.stroke();
      ctx.strokeStyle = "rgba(240, 60, 46, 0.55)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, this.ring.r + 8, Math.PI - 0.35, Math.PI + 0.3);
      ctx.stroke();

      // 60 compass graduation ticks
      for (let i = 0; i < 60; i++) {
        const ang = (i / 60) * Math.PI * 2;
        const len = i % 5 === 0 ? 11 : 5;
        ctx.strokeStyle = i % 5 === 0 ? "rgba(15, 23, 30, 0.3)" : "rgba(15, 23, 30, 0.14)";
        ctx.lineWidth = i % 5 === 0 ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * (this.ring.r - len), Math.sin(ang) * (this.ring.r - len));
        ctx.lineTo(Math.cos(ang) * this.ring.r, Math.sin(ang) * this.ring.r);
        ctx.stroke();
      }
      ctx.restore();

      // Inner hairline ring
      ctx.strokeStyle = "rgba(15, 23, 30, 0.08)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, this.ring.r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.restore();
    }

    // 6. Real-time projected 3D floor shadows beneath every physical StageCard
    if (!viewport.narrow && shadowCards.length) {
      const lx = 0.18;
      const ly = 0.24;
      for (const c of shadowCards) {
        const heightAboveFloor = Math.max(0, c.z + 160);
        const offsetX = heightAboveFloor * lx * 0.42;
        const offsetY = heightAboveFloor * ly * 0.42 + 6;
        const spread = 1 + Math.max(0, c.z) * 0.0008;
        const alpha = Math.min(0.24, Math.max(0.03, (0.14 - c.z * 0.0002) * c.o));
        const blur = Math.min(44, Math.max(10, 10 + heightAboveFloor * 0.09));

        ctx.save();
        ctx.translate(c.x + offsetX, c.y + offsetY);
        ctx.rotate((c.rz * Math.PI) / 180);
        ctx.scale(c.s * spread, c.s * spread);
        ctx.shadowColor = `rgba(15, 23, 30, ${alpha.toFixed(3)})`;
        ctx.shadowBlur = blur;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
        ctx.fillStyle = "rgba(15, 23, 30, 0.04)";
        ctx.fillRect(-c.w * 0.5 + 8, -c.h * 0.5 + 8, c.w - 16, c.h - 16);
        ctx.restore();
      }
    }

    // 7. Interactive shockwave scan pulses
    for (const p of pulses) {
      const t = p.age / p.maxAge;
      const radius = 28 + Math.pow(t, 0.65) * 680;
      const alpha = (1 - t) * 0.55 * p.strength;
      ctx.save();
      ctx.strokeStyle = hexToRgba(p.color || CYAN, alpha);
      ctx.lineWidth = Math.max(1, (1 - t) * 7);
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = hexToRgba(INK, alpha * 0.35);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius + 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Top & left technical drafting edge ticks
    if (!viewport.narrow) {
      ctx.strokeStyle = "rgba(15, 23, 30, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 20; x < DESIGN_W - 20; x += 24) {
        const h = x % 120 === 20 ? 10 : 5;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      ctx.stroke();
    }

    ctx.restore();
  }
}
