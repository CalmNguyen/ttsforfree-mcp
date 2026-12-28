// Small canvas toolbox: inked shapes, limbs, glows and repeatable random numbers.
export type C = CanvasRenderingContext2D;
export const INK = "#0d0a14";
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x); };
export const out = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const rad = (d: number) => (d * Math.PI) / 180;

export function rng(seed: number) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function mix(a: string, b: string, t: number) {
  const p = (h: string) => { const v = h.replace("#", ""); const f = v.length === 3 ? [...v].map((c) => c + c).join("") : v; return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)); };
  const x = p(a), y = p(b);
  return "#" + x.map((v, i) => Math.round(lerp(v, y[i], t)).toString(16).padStart(2, "0")).join("");
}
export const dark = (c: string, t = 0.35) => mix(c, "#0a0618", t);
export const light = (c: string, t = 0.25) => mix(c, "#ffffff", t);

/** Fill + one flat shadow on the right + ink outline. */
export function ink(c: C, path: Path2D, fill: string, o: { lw?: number; shade?: number; sx?: number; line?: string } = {}) {
  c.fillStyle = fill;
  c.fill(path);
  const shade = o.shade ?? 0.28;
  if (shade > 0) {
    c.save();
    c.clip(path);
    c.translate(o.sx ?? -26, -10);
    c.fillStyle = dark(fill, shade);
    // everything of the shape that the shifted copy does not cover is in shadow
    const inv = new Path2D();
    inv.rect(-3000, -3000, 6000, 6000);
    inv.addPath(path);
    c.fill(inv, "evenodd");
    c.restore();
  }
  const lw = o.lw ?? 8;
  if (lw > 0) { c.lineWidth = lw; c.lineJoin = "round"; c.lineCap = "round"; c.strokeStyle = o.line ?? INK; c.stroke(path); }
}

export type P = { x: number; y: number };
export function limb(c: C, pts: P[], w: number, color: string, lw = 8) {
  const go = () => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); };
  c.lineCap = "round"; c.lineJoin = "round";
  go(); c.strokeStyle = INK; c.lineWidth = w + lw * 2; c.stroke();
  go(); c.strokeStyle = dark(color, 0.3); c.lineWidth = w; c.stroke();
  c.save(); c.translate(-w * 0.13, -w * 0.05); go(); c.strokeStyle = color; c.lineWidth = w * 0.72; c.stroke(); c.restore();
}

export function poly(pts: number[][], close = true) {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  if (close) p.closePath();
  return p;
}
export function ell(x: number, y: number, rx: number, ry = rx, rot = 0) { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, 7); return p; }
/** Smooth closed curve through points. */
export function blob(pts: number[][]) {
  const p = new Path2D(), n = pts.length, m = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const s = m(pts[n - 1], pts[0]);
  p.moveTo(s[0], s[1]);
  for (let i = 0; i < n; i++) { const e = m(pts[i], pts[(i + 1) % n]); p.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]); }
  p.closePath();
  return p;
}

const sprites = new Map<string, HTMLCanvasElement>();
function sprite(color: string) {
  let s = sprites.get(color);
  if (!s) {
    s = document.createElement("canvas");
    s.width = s.height = 128;
    const g = s.getContext("2d")!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, color); r.addColorStop(0.35, color + "88"); r.addColorStop(1, color + "00");
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    sprites.set(color, s);
  }
  return s;
}
/** Soft light, added to the picture. color must be #rrggbb. */
export function glow(c: C, x: number, y: number, r: number, color: string, a = 1, add = true) {
  if (a <= 0.004 || r <= 0) return;
  c.save();
  c.globalAlpha *= clamp(a);
  if (add) c.globalCompositeOperation = "lighter";
  c.drawImage(sprite(color), x - r, y - r, r * 2, r * 2);
  c.restore();
}
