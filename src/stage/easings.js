// Easing curves and 3D orbital path choreography matching the demo's physical motion language

export const ease = {
  linear: (t) => t,
  in3: (t) => t * t * t,
  out3: (t) => 1 - Math.pow(1 - t, 3),
  inOut3: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  expoOut: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  outBack: (t) => {
    const c1 = 1.45;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  snappyIn: (t) => t * t * (2.2 * t - 1.2),
};

export function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function makePose(overrides = {}) {
  return {
    x: 0,
    y: 0,
    z: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    s: 1,
    o: 1,
    ...overrides,
  };
}

export function lerpPose(a, b, t) {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
    rx: lerp(a.rx, b.rx, t),
    ry: lerp(a.ry, b.ry, t),
    rz: lerp(a.rz, b.rz, t),
    s: lerp(a.s, b.s, t),
    o: lerp(a.o, b.o, t),
  };
}

/**
 * Computes a curved orbital arc path in 3D space (mirroring `rs()` in the reference demo).
 * Cards swing around a pivot center while lifting/receding in Z and scaling gracefully.
 */
export function arcPath(from, to, pivot = { cx: 720, cy: 430 }, sweepRad = 0.45, opts = {}) {
  const { liftZ = 95, spinDeg = 0, bankRy = 0, bankRx = 0, sMid = null, oFadeIn = false, oFadeOut = false } = opts;

  const dx0 = from.x - pivot.cx;
  const dy0 = from.y - pivot.cy;
  const r0 = Math.hypot(dx0, dy0);
  const a0 = Math.atan2(dy0, dx0);

  const dx1 = to.x - pivot.cx;
  const dy1 = to.y - pivot.cy;
  const r1 = Math.hypot(dx1, dy1);
  const a1 = Math.atan2(dy1, dx1);

  return (t) => {
    const k = clamp01(t);
    const bell = Math.sin(k * Math.PI);
    const ang = lerp(a0, a0 + sweepRad, k) * (1 - k) + lerp(a1 - sweepRad, a1, k) * k;
    const rad = lerp(r0, r1, k) + bell * 42;
    let o = lerp(from.o, to.o, k);
    if (oFadeIn) o = to.o * clamp01(k / 0.35);
    if (oFadeOut) o = from.o * (1 - clamp01((k - 0.55) / 0.45));

    return {
      x: pivot.cx + Math.cos(ang) * rad,
      y: pivot.cy + Math.sin(ang) * rad,
      z: lerp(from.z, to.z, k) + bell * liftZ,
      rx: lerp(from.rx, to.rx, k) + bell * bankRx,
      ry: lerp(from.ry, to.ry, k) + bell * bankRy,
      rz: lerp(from.rz, to.rz, k) + bell * spinDeg,
      s: sMid !== null ? lerp(lerp(from.s, to.s, k), sMid, bell * 0.6) : lerp(from.s, to.s, k),
      o,
    };
  };
}

export class SpringValue {
  constructor(k = 260, c = 28) {
    this.k = k;
    this.c = c;
    this.x = 0;
    this.v = 0;
  }
  step(target, dt, reduced = false) {
    if (reduced) {
      this.x = target;
      this.v = 0;
      return this.x;
    }
    const sub = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / sub;
    for (let i = 0; i < sub; i++) {
      const a = this.k * (target - this.x) - this.c * this.v;
      this.v += a * h;
      this.x += this.v * h;
    }
    if (Math.abs(target - this.x) < 0.0005 && Math.abs(this.v) < 0.001) {
      this.x = target;
      this.v = 0;
    }
    return this.x;
  }
}
