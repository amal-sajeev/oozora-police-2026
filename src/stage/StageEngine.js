import { clamp01, ease, lerpPose, makePose } from "./easings.js";

export const DESIGN_W = 1440;
export const DESIGN_H = 860;
export const NARROW_BREAKPOINT = 780;

export const ROUTES = [
  { id: "hq", key: "1", num: "01", poster: "OOZORA 2026", vertical: "大空警察 2026" },
  { id: "evidence", key: "2", num: "02", poster: "CLIPS", vertical: "証拠映像" },
  { id: "suspects", key: "3", num: "03", poster: "SUSPECTS", vertical: "容疑者一覧" },
  { id: "stats", key: "4", num: "04", poster: "STATS", vertical: "統計分析" },
  { id: "archive", key: "5", num: "05", poster: "ARCHIVE", vertical: "全通報調書" },
];

export const ROUTE_CAMERA = {
  hq: { cx: 740, cy: 430, scale: 1, rx: 0, ry: 0, rz: 0 },
  evidence: { cx: 750, cy: 425, scale: 1.0, rx: 0.5, ry: -1.1, rz: 0 },
  suspects: { cx: 760, cy: 435, scale: 1.0, rx: 0.2, ry: 0.9, rz: 0 },
  stats: { cx: 740, cy: 425, scale: 1.0, rx: -0.6, ry: -0.6, rz: 0 },
  archive: { cx: 745, cy: 430, scale: 1.0, rx: 0.3, ry: 0.5, rz: 0 },
};

/**
 * Computes responsive scale mapping the 1440x860 virtual stage to fit inside the viewport.
 */
export function computeDesignViewport(vw, vh) {
  if (vw < NARROW_BREAKPOINT) {
    return { vw, vh, w: vw, h: vh, scale: 1, compact: false, narrow: true };
  }
  const w = Math.min(vw, 1760);
  const h = Math.min(vh, 1040);
  const compact = h < 660 || w < 1180;
  return { vw, vh, w, h, scale: 1, compact, narrow: false };
}

/**
 * Route transition choreography specs: every card physically enters along a 3D arc/slide/bank
 * and exits behind/around the camera pivot.
 */
export function getChoreoSpec(fromId, toId) {
  const fromIdx = Math.max(0, ROUTES.findIndex((r) => r.id === fromId));
  const toIdx = Math.max(0, ROUTES.findIndex((r) => r.id === toId));
  const dir = toIdx >= fromIdx ? 1 : -1;

  return {
    dir,
    dur: 680,
    leaveMs: 460,
    enter: ({ target, i }) => {
      const stagger = Math.min(5, i) * 48;
      switch (toId) {
        case "evidence":
          return {
            pose: makePose({
              ...target,
              x: target.x + (i % 2 === 0 ? -360 : 380),
              y: target.y + (i % 2 === 0 ? 110 : -80),
              z: i === 1 ? 160 : -140,
              ry: i % 2 === 0 ? 28 : -24,
              rx: i === 1 ? 14 : -10,
              rz: dir * (i % 2 === 0 ? -5 : 4),
              s: 0.88,
              o: 0,
            }),
            dur: 640,
            delay: stagger,
            ease: ease.expoOut,
          };
        case "suspects":
          return {
            pose: makePose({
              ...target,
              x: target.x + dir * 240,
              y: target.y + 180 + i * 25,
              z: -220,
              rx: -18,
              ry: -dir * 22,
              rz: -dir * 6,
              s: 0.82,
              o: 0,
            }),
            dur: 680,
            delay: stagger,
            ease: ease.outBack,
          };
        case "stats":
          return {
            pose: makePose({
              ...target,
              x: target.x + (i % 2 === 0 ? -280 : 280),
              y: target.y + (i < 2 ? -180 : 180),
              z: -160 + i * 35,
              ry: i % 2 === 0 ? -38 : 38,
              rx: i < 2 ? -12 : 12,
              rz: (i % 2 === 0 ? -1 : 1) * 5,
              s: 0.84,
              o: 0,
            }),
            dur: 660,
            delay: stagger,
            ease: ease.expoOut,
          };
        case "archive":
          return {
            pose: makePose({
              ...target,
              x: target.x + (i === 0 ? -260 : 320),
              y: target.y + 90,
              z: i === 0 ? -150 : 120,
              ry: i === 0 ? 22 : -28,
              rz: i === 0 ? -3 : 4,
              s: 0.9,
              o: 0,
            }),
            dur: 600,
            delay: stagger,
            ease: ease.expoOut,
          };
        default: // hq
          return {
            pose: makePose({
              ...target,
              x: target.x - dir * 320,
              y: target.y + 130 * (i % 2 === 0 ? 1 : -0.6),
              z: -180 + i * 30,
              rx: 8,
              ry: 18,
              rz: (i % 2 === 0 ? -1 : 1) * 4,
              s: 0.86,
              o: 0,
            }),
            dur: 660,
            delay: stagger,
            ease: ease.expoOut,
          };
      }
    },
    exit: ({ target, i }) => {
      const stagger = Math.min(5, i) * 28;
      return {
        pose: makePose({
          ...target,
          x: target.x - dir * (220 + (i % 2) * 90),
          y: target.y - 70 + (i % 3) * 45,
          z: -240 - i * 24,
          rx: -8,
          ry: -dir * 20,
          rz: -dir * 5,
          s: 0.86,
          o: 0,
        }),
        dur: 400,
        delay: stagger,
        ease: ease.in3,
      };
    },
  };
}

export const EDITION_ORDER = [
  "2021_march",
  "2021_july",
  "2022",
  "2023",
  "2024",
  "2025",
  "2026",
  "all",
];

/**
 * Physical 3D time-shift choreography when switching between Oozora Police editions
 * on the same route (e.g. 2026 -> 2024 rewinds right-to-left; ALL unfolds from depth).
 */
export function getEditionChoreoSpec(fromEd, toEd) {
  const fromIdx = EDITION_ORDER.indexOf(fromEd);
  const toIdx = EDITION_ORDER.indexOf(toEd);
  const toAll = toEd === "all";
  const fromAll = fromEd === "all";
  // dir = +1 moving forward in time (2022 -> 2026), -1 moving back in time (2026 -> 2022)
  const dir = fromIdx >= 0 && toIdx >= 0 && fromIdx !== toIdx ? (toIdx > fromIdx ? 1 : -1) : 1;

  return {
    dir,
    dur: 580,
    leaveMs: 390,
    enter: ({ target, i }) => {
      const stagger = Math.min(5, i) * 38;
      if (toAll) {
        return {
          pose: makePose({
            ...target,
            x: target.x + (i % 2 === 0 ? -120 : 120),
            y: target.y + 70,
            z: -240 - i * 24,
            rx: -10,
            ry: i % 2 === 0 ? 16 : -16,
            rz: (i % 2 === 0 ? -1 : 1) * 2.4,
            s: 0.88,
            o: 0,
          }),
          dur: 580,
          delay: stagger,
          ease: ease.expoOut,
        };
      }
      if (fromAll) {
        return {
          pose: makePose({
            ...target,
            x: target.x + (i % 2 === 0 ? 110 : -110),
            y: target.y - 50,
            z: 150 + i * 18,
            rx: 8,
            ry: i % 2 === 0 ? -14 : 14,
            rz: (i % 2 === 0 ? 1 : -1) * 2,
            s: 0.92,
            o: 0,
          }),
          dur: 540,
          delay: stagger,
          ease: ease.expoOut,
        };
      }
      return {
        pose: makePose({
          ...target,
          x: target.x + dir * (300 + (i % 2) * 70),
          y: target.y + (i % 2 === 0 ? 55 : -45),
          z: -110 + i * 22,
          rx: i % 2 === 0 ? 6 : -5,
          ry: -dir * 22,
          rz: dir * (i % 2 === 0 ? 3.2 : -2.4),
          s: 0.9,
          o: 0,
        }),
        dur: 560,
        delay: stagger,
        ease: ease.expoOut,
      };
    },
    exit: ({ target, i }) => {
      const stagger = Math.min(5, i) * 24;
      if (toAll) {
        return {
          pose: makePose({
            ...target,
            x: target.x,
            y: target.y - 35,
            z: 160 + i * 18,
            rx: 8,
            ry: (i % 2 === 0 ? -1 : 1) * 10,
            rz: 0,
            s: 1.05,
            o: 0,
          }),
          dur: 340,
          delay: stagger,
          ease: ease.in3,
        };
      }
      return {
        pose: makePose({
          ...target,
          x: target.x - dir * (260 + (i % 2) * 65),
          y: target.y + (i % 2 === 0 ? -42 : 48),
          z: -210 - i * 20,
          rx: -6,
          ry: dir * 20,
          rz: -dir * 3.4,
          s: 0.88,
          o: 0,
        }),
        dur: 340,
        delay: stagger,
        ease: ease.in3,
      };
    },
  };
}

/**
 * Imperative 60fps 3D stage controller. Owns all card pose tweens, pointer tilt,
 * camera rig transforms, shockwave pulses, and background canvas synchronization.
 */
export class StageEngine {
  constructor() {
    this.cards = new Map();
    this.cameraRigEl = null;
    this.bgCanvas = null;
    this.rafId = null;
    this.lastTime = 0;
    this.route = "hq";
    this.editionId = "2026";
    this.editionYear = "2026";
    this.lang = "en";
    this.theme =
      typeof document !== "undefined" && document.documentElement.dataset.theme === "light" ? "light" : "dark";
    this.posterText = "OOZORA 2026";
    this.posterVertical = "";
    this.accentColor = "#38d6ff";
    this.reducedMotion = false;
    this.tiltEnabled = true;

    this.pointer = { x: 0, y: 0, smoothX: 0, smoothY: 0 };
    this.cam = { rx: 0, ry: 0, rz: 0, sx: 0, sy: 0 };
    this.camTarget = { rx: 0, ry: 0, rz: 0 };
    this.viewport = computeDesignViewport(window.innerWidth, window.innerHeight);

    this.pulses = [];
    this.onFrameListeners = new Set();
    this._lastCamTransform = "";
    this._lastCamSize = "";
    if (typeof document !== "undefined") {
      document.documentElement.dataset.compact = this.viewport.compact ? "true" : "false";
    }
  }

  setCameraRig(el) {
    this.cameraRigEl = el;
    this.applyCameraTransform();
  }

  setBgCanvas(bg) {
    this.bgCanvas = bg;
  }

  setViewport(vw, vh) {
    this.viewport = computeDesignViewport(vw, vh);
    if (typeof document !== "undefined") {
      document.documentElement.dataset.compact = this.viewport.compact ? "true" : "false";
    }
    this.applyCameraTransform();
  }

  setLang(lang) {
    this.lang = lang === "ja" ? "ja" : "en";
    this.setPosterOverride(null, null);
  }

  setTheme(theme) {
    this.theme = theme === "light" ? "light" : "dark";
  }

  _defaultPosterForRoute(routeId) {
    const def = ROUTES.find((r) => r.id === routeId) || ROUTES[0];
    if (routeId === "hq") {
      const enPoster = this.editionId === "all" ? "ALL YEARS" : `OOZORA ${this.editionYear}`;
      const jaVertical = this.editionId === "all" ? "全期間アーカイブ" : `大空警察 ${this.editionYear}`;
      return { poster: enPoster, vertical: jaVertical };
    }
    return { poster: def.poster, vertical: def.vertical };
  }

  setEdition(editionId, yearLabel, { pulse = false } = {}) {
    const nextEd = editionId || "2026";
    const nextYr = yearLabel || "2026";
    const changed = nextEd !== this.editionId || nextYr !== this.editionYear;
    this.editionId = nextEd;
    this.editionYear = nextYr;
    if (this.route === "hq") {
      const d = this._defaultPosterForRoute("hq");
      this.posterText = d.poster;
      this.posterVertical = this.lang === "ja" ? d.vertical : "";
    }
    if (changed && pulse) {
      const tone = nextEd === "all" ? "#ffd026" : "#38d6ff";
      this.spawnPulse(this.viewport.w * 0.54, this.viewport.h * 0.5, tone, 1.05);
      this.impulseCard("persist:broadcast-badge", { z: -26, rx: 4, ry: -8, rz: -3.5 });
      this.impulseCard("persist:command-menu", { z: -12, ry: 3.5, rz: -0.6 });
    }
  }

  setRoute(routeId, opts = {}) {
    this.route = routeId;
    const def = this._defaultPosterForRoute(routeId);
    this.posterText = opts.posterText || def.poster;
    this.posterVertical = opts.posterVertical !== undefined ? opts.posterVertical : this.lang === "ja" ? def.vertical : "";
    const rc = ROUTE_CAMERA[routeId] || ROUTE_CAMERA.hq;
    this.camTarget.rx = rc.rx;
    this.camTarget.ry = rc.ry;
    this.camTarget.rz = rc.rz;
    if (opts.pulse !== false) {
      this.spawnPulse(this.viewport.w * 0.54, this.viewport.h * 0.48, opts.accentColor || this.accentColor, 1.0);
    }
  }

  setPosterOverride(posterText, posterVertical, accentColor) {
    const def = this._defaultPosterForRoute(this.route);
    this.posterText = posterText || def.poster;
    if (posterVertical !== null && posterVertical !== undefined) {
      this.posterVertical = this.lang === "ja" ? posterVertical : "";
    } else {
      this.posterVertical = this.lang === "ja" ? def.vertical : "";
    }
    if (accentColor) this.accentColor = accentColor;
  }

  setReducedMotion(flag) {
    this.reducedMotion = Boolean(flag);
    document.documentElement.dataset.reducedMotion = flag ? "true" : "false";
    if (flag) {
      this.cam.rx = 0;
      this.cam.ry = 0;
      this.cam.sx = 0;
      this.cam.sy = 0;
      for (const card of this.cards.values()) {
        if (card.tween) {
          card.pose = { ...card.tween.to };
          card.tween = null;
          card.pathFn = null;
          card.dirty = true;
          this.applyCardDom(card);
        }
      }
    }
  }

  setTiltEnabled(flag) {
    this.tiltEnabled = Boolean(flag);
  }

  setPointerNormalized(nx, ny) {
    this.pointer.x = Math.max(-0.5, Math.min(0.5, nx));
    this.pointer.y = Math.max(-0.5, Math.min(0.5, ny));
  }

  spawnPulse(x = this.viewport.w * 0.5, y = this.viewport.h * 0.5, color = "#38d6ff", strength = 0.85) {
    if (this.reducedMotion) return;
    this.pulses.push({
      x,
      y,
      color,
      strength,
      age: 0,
      maxAge: 1.05,
    });
    if (this.pulses.length > 6) this.pulses.shift();
  }

  addCard(id, el, w, h, initialPose) {
    const card = {
      id,
      el,
      w,
      h,
      pose: makePose(initialPose),
      tween: null,
      pathFn: null,
      impulse: { z: 0, rx: 0, ry: 0, rz: 0, vz: 0, vrx: 0, vry: 0, vrz: 0 },
      castShadow: true,
      dirty: true,
      _domCache: { transform: "", opacity: "", zIndex: "", visibility: "" },
    };
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    this.cards.set(id, card);
    this.applyCardDom(card);
    return card;
  }

  updateCardSize(id, w, h, castShadow = true) {
    const card = this.cards.get(id);
    if (!card) return;
    const sizeChanged = card.w !== w || card.h !== h;
    card.w = w;
    card.h = h;
    card.castShadow = castShadow;
    if (sizeChanged && card.el) {
      card.el.style.width = `${w}px`;
      card.el.style.height = `${h}px`;
      card.dirty = true;
      this.applyCardDom(card);
    }
  }

  removeCard(id) {
    this.cards.delete(id);
  }

  getPose(id) {
    return this.cards.get(id)?.pose || null;
  }

  animate(id, toPose, dur = 580, delay = 0, easing = ease.expoOut) {
    const card = this.cards.get(id);
    if (!card) return;
    const target = makePose(toPose);
    if (dur <= 0 || this.reducedMotion) {
      card.pose = target;
      card.tween = null;
      card.pathFn = null;
      card.dirty = true;
      this.applyCardDom(card);
      return;
    }
    card.pathFn = null;
    card.tween = {
      from: { ...card.pose },
      to: target,
      start: null,
      delay,
      warmup: 1,
      dur,
      easing,
    };
    card.dirty = true;
  }

  animatePath(id, pathFn, toPose, dur = 640, delay = 0, easing = ease.inOut3) {
    const card = this.cards.get(id);
    if (!card) return;
    const target = makePose(toPose);
    if (dur <= 0 || this.reducedMotion) {
      card.pose = target;
      card.tween = null;
      card.pathFn = null;
      card.dirty = true;
      this.applyCardDom(card);
      return;
    }
    card.pathFn = pathFn;
    card.tween = {
      from: { ...card.pose },
      to: target,
      start: null,
      delay,
      warmup: 1,
      dur,
      easing,
    };
    card.dirty = true;
  }

  /**
   * Fires a crisp physical knock/bank impulse on a card (used for clip swaps, dossier flips, seeks).
   */
  impulseCard(id, { z = -22, rx = 3.2, ry = -4.5, rz = 0.8 } = {}) {
    if (this.reducedMotion) return;
    const card = this.cards.get(id);
    if (!card) return;
    card.impulse.z = z;
    card.impulse.rx = rx;
    card.impulse.ry = ry;
    card.impulse.rz = rz;
    card.dirty = true;
  }

  start() {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.step(now, dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  step(now, dt) {
    // 1. Pointer tilt smoothing (matching demo's { ry: 3.2, rx: 2.4, shift: 14 })
    const useTilt = this.tiltEnabled && !this.reducedMotion && !this.viewport.narrow;
    const tx = useTilt ? this.pointer.x : 0;
    const ty = useTilt ? this.pointer.y : 0;
    const camEase = Math.min(1, dt * 4.5);

    this.pointer.smoothX += (tx - this.pointer.smoothX) * camEase;
    this.pointer.smoothY += (ty - this.pointer.smoothY) * camEase;

    const targetRy = (useTilt ? this.camTarget.ry : 0) + this.pointer.smoothX * 2.6;
    const targetRx = (useTilt ? this.camTarget.rx : 0) - this.pointer.smoothY * 1.9;
    this.cam.ry += (targetRy - this.cam.ry) * camEase;
    this.cam.rx += (targetRx - this.cam.rx) * camEase;
    this.cam.rz += ((useTilt ? this.camTarget.rz : 0) - this.cam.rz) * camEase;
    this.cam.sx += (-this.pointer.smoothX * 14 - this.cam.sx) * camEase;
    this.cam.sy += (-this.pointer.smoothY * 10 - this.cam.sy) * camEase;

    this.applyCameraTransform();

    // 2. Step all physical card tweens and impulses
    const shadowCards = [];
    for (const card of this.cards.values()) {
      let animating = false;
      if (card.tween) {
        animating = true;
        if (card.tween.start === null) {
          // Wait one clean paint frame so GPU layer promotion settles before latching clock
          if (card.tween.warmup > 0) {
            card.tween.warmup--;
          } else {
            card.tween.start = now + card.tween.delay;
          }
        }
        if (card.tween.start !== null) {
          const raw = (now - card.tween.start) / card.tween.dur;
          if (raw >= 1) {
            card.pose = { ...card.tween.to };
            card.tween = null;
            card.pathFn = null;
            card.dirty = true;
          } else if (raw >= 0) {
            const e = card.tween.easing(clamp01(raw));
            if (card.pathFn) {
              card.pose = card.pathFn(e);
            } else {
              card.pose = lerpPose(card.tween.from, card.tween.to, e);
            }
            card.dirty = true;
          }
        }
      }

      // Exponentially damp impulses back to zero
      const imp = card.impulse;
      if (Math.abs(imp.z) > 0.05 || Math.abs(imp.rx) > 0.02 || Math.abs(imp.ry) > 0.02 || Math.abs(imp.rz) > 0.02) {
        animating = true;
        const damp = Math.exp(-dt * 11);
        imp.z *= damp;
        imp.rx *= damp;
        imp.ry *= damp;
        imp.rz *= damp;
        if (Math.abs(imp.z) <= 0.05) imp.z = 0;
        if (Math.abs(imp.rx) <= 0.02) imp.rx = 0;
        if (Math.abs(imp.ry) <= 0.02) imp.ry = 0;
        if (Math.abs(imp.rz) <= 0.02) imp.rz = 0;
        card.dirty = true;
      }

      if (card.dirty) {
        this.applyCardDom(card);
        if (!animating) card.dirty = false;
      }

      if (card.castShadow && card.pose.o > 0.04) {
        shadowCards.push({
          x: card.pose.x,
          y: card.pose.y,
          z: card.pose.z + imp.z,
          rz: card.pose.rz + imp.rz,
          s: card.pose.s,
          o: card.pose.o,
          w: card.w,
          h: card.h,
        });
      }
    }

    // 3. Step shockwave pulses
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      this.pulses[i].age += dt;
      if (this.pulses[i].age >= this.pulses[i].maxAge) {
        this.pulses.splice(i, 1);
      }
    }

    // 4. Render Layer 0 procedural canvas backdrop & live projected shadows
    if (this.bgCanvas) {
      this.bgCanvas.render({
        dt,
        now,
        route: this.route,
        lang: this.lang,
        theme: this.theme,
        posterText: this.posterText,
        posterVertical: this.posterVertical,
        editionYear: this.editionYear,
        accentColor: this.accentColor,
        viewport: this.viewport,
        pointer: this.pointer,
        cam: this.cam,
        shadowCards,
        pulses: this.pulses,
        reducedMotion: this.reducedMotion,
      });
    }
  }

  applyCameraTransform() {
    if (!this.cameraRigEl) return;
    if (this.viewport.narrow) {
      if (this._lastCamSize !== "narrow") {
        this._lastCamSize = "narrow";
        this.cameraRigEl.style.width = "100%";
        this.cameraRigEl.style.height = "auto";
      }
      if (this._lastCamTransform !== "none") {
        this._lastCamTransform = "none";
        this.cameraRigEl.style.transform = "none";
      }
      return;
    }
    const sizeKey = `${this.viewport.w}x${this.viewport.h}`;
    if (this._lastCamSize !== sizeKey) {
      this._lastCamSize = sizeKey;
      this.cameraRigEl.style.width = `${this.viewport.w}px`;
      this.cameraRigEl.style.height = `${this.viewport.h}px`;
    }
    const nextTransform =
      `translate(-50%, -50%) scale(1) ` +
      `translate3d(${this.cam.sx.toFixed(2)}px, ${this.cam.sy.toFixed(2)}px, 0px) ` +
      `rotateX(${this.cam.rx.toFixed(3)}deg) rotateY(${this.cam.ry.toFixed(3)}deg) rotateZ(${this.cam.rz.toFixed(3)}deg)`;
    if (nextTransform !== this._lastCamTransform) {
      this._lastCamTransform = nextTransform;
      this.cameraRigEl.style.transform = nextTransform;
    }
  }

  applyCardDom(card) {
    const el = card.el;
    if (!el || this.viewport.narrow) return;
    const p = card.pose;
    const imp = card.impulse;
    const cache = card._domCache || (card._domCache = { transform: "", opacity: "", zIndex: "", visibility: "" });
    const x = p.x - card.w * 0.5;
    const y = p.y - card.h * 0.5;
    const z = p.z + imp.z;
    const rx = p.rx + imp.rx;
    const ry = p.ry + imp.ry;
    const rz = p.rz + imp.rz;
    const o = clamp01(p.o);

    const nextOpacity = o.toFixed(3);
    const nextZ = String(Math.max(1, Math.round(500 + z * 2)));
    const nextVis = o <= 0.008 ? "hidden" : "visible";
    const nextTransform =
      `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, ${z.toFixed(2)}px) ` +
      `rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg) rotateZ(${rz.toFixed(3)}deg) ` +
      `scale(${p.s.toFixed(4)})`;

    if (cache.opacity !== nextOpacity) {
      cache.opacity = nextOpacity;
      el.style.opacity = nextOpacity;
    }
    if (cache.zIndex !== nextZ) {
      cache.zIndex = nextZ;
      el.style.zIndex = nextZ;
    }
    if (cache.visibility !== nextVis) {
      cache.visibility = nextVis;
      el.style.visibility = nextVis;
    }
    if (cache.transform !== nextTransform) {
      cache.transform = nextTransform;
      el.style.transform = nextTransform;
    }
  }
}
