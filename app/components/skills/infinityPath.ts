/**
 * The ∞ curve (lemniscate of Bernoulli), measured by arc length so that tags spread
 * along it evenly and move at an even speed (the raw parameter bunches points at the
 * crossing).
 *
 *   x(t) = cos t / (1 + sin² t)          (−1 … 1)
 *   y(t) = sin t · cos t / (1 + sin² t)  (−0.354 … 0.354)
 *
 * Depth: z = sin t. The half from the right loop's tip through the crossing to the
 * left tip (0 < t < π) is the front strand; the other half passes behind it, so the
 * crossing reads as one strand over the other.
 */

export type Geometry = { cx: number; cy: number; ax: number; ay: number };
export type CurvePoint = { x: number; y: number; z: number };

const SAMPLES = 900;
const raw = (t: number) => {
  const s = Math.sin(t);
  const c = Math.cos(t);
  const d = 1 + s * s;
  return { x: c / d, y: (s * c) / d, z: s };
};

/** Where the strands cross, as a fraction of the loop (t = π/2). */
export const CROSSING = 0.25;

export function geometry(width: number, height: number): Geometry {
  const narrow = width < 640;
  // horizontal reach: leave room for half a tag at each tip
  const ax = Math.max(60, width / 2 - (narrow ? 50 : Math.max(70, width * 0.09)));
  // vertical reach: the curve's y spans ±0.354, scaled to leave room for a tag above and
  // below — but never taller than ∞ proportions (loop height ≤ 0.6 × half-width)
  const fit = (height / 2 - (narrow ? 20 : 30)) / 0.3536;
  const ay = Math.max(40, Math.min(fit, (0.6 * ax) / 0.3536));
  return { cx: width / 2, cy: height / 2, ax, ay };
}

/**
 * Arc-length table for a given geometry. `at(u)` gives the screen point at a fraction
 * u ∈ [0, 1) of the loop's length; `length` is the loop's length in px.
 */
export function measure(g: Geometry) {
  const ts = new Float64Array(SAMPLES + 1);
  const lens = new Float64Array(SAMPLES + 1);
  let prev = raw(0);
  let total = 0;
  for (let i = 0; i <= SAMPLES; i++) {
    const t = (i / SAMPLES) * Math.PI * 2;
    const p = raw(t);
    if (i > 0) total += Math.hypot((p.x - prev.x) * g.ax, (p.y - prev.y) * g.ay);
    ts[i] = t;
    lens[i] = total;
    prev = p;
  }

  const at = (u: number): CurvePoint => {
    const target = (((u % 1) + 1) % 1) * total;
    let lo = 0;
    let hi = SAMPLES;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (lens[mid] < target) lo = mid;
      else hi = mid;
    }
    const span = lens[hi] - lens[lo] || 1;
    const t = ts[lo] + ((target - lens[lo]) / span) * (ts[hi] - ts[lo]);
    const p = raw(t);
    return { x: g.cx + p.x * g.ax, y: g.cy + p.y * g.ay, z: p.z };
  };

  /** SVG path data for one strand: "front" (z ≥ 0) or "back". */
  const strand = (which: "front" | "back", steps = 220) => {
    const from = which === "front" ? 0 : Math.PI;
    let d = "";
    for (let i = 0; i <= steps; i++) {
      const p = raw(from + (i / steps) * Math.PI);
      const x = g.cx + p.x * g.ax;
      const y = g.cy + p.y * g.ay;
      d += `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return d;
  };

  return { at, length: total, strand };
}

/* The still layout (server render, no JavaScript, first paint) in percentages of a
   desktop-proportioned stage; JavaScript re-measures for the real size before it moves. */
export const STILL_RATIO = 2.15; // stage width / height on desktop
const REF = { w: 1120, h: 1120 / STILL_RATIO };
let refCurve: ReturnType<typeof measure> | null = null;

const ref = () => (refCurve ??= measure(geometry(REF.w, REF.h)));

export function stillPoint(u: number) {
  const p = ref().at(u);
  return { left: (p.x / REF.w) * 100, top: (p.y / REF.h) * 100, z: p.z };
}

/** The strands for the still figure (viewBox REF.w × REF.h, stretched to the stage). */
export function stillStrands() {
  const c = ref();
  const front = c.strand("front", 120);
  const back = c.strand("back", 120);
  return { front, back, track: front + back.replace(/^M/, "L"), viewBox: `0 0 ${REF.w} ${Math.round(REF.h)}` };
}

/** Shortest signed distance from a to b on a loop of length 1. */
export const loopDelta = (a: number, b: number) => {
  let d = (((b - a) % 1) + 1) % 1;
  if (d > 0.5) d -= 1;
  return d;
};
