// Drawing kit of the storybook style: soft painted fills, thin tinted lines, no black outline.
export type C = CanvasRenderingContext2D;
export type V = [number, number];
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x); };
export const out = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
/** goes a little past the end, then settles */
export const back = (t: number, s = 1.6) => { const x = clamp(t) - 1; return 1 + (s + 1) * x * x * x + s * x * x; };
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const mixV = (a: V, b: V, t: number): V => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
/** keyframes: [time, value, easing?] */
export function key(t: number, ks: [number, number, ((x: number) => number)?][]) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], (ks[i][2] ?? ease)((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0])));
  return ks[ks.length - 1][1];
}
export function rng(seed: number) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => { const x = hex(a), y = hex(b); return "#" + x.map((v, i) => Math.round(clamp(lerp(v, y[i], t), 0, 255)).toString(16).padStart(2, "0")).join(""); };
export const rgba = (h: string, a: number) => `rgba(${hex(h).join(",")},${a})`;
export const line = (c: string) => mix(c, "#2a1020", 0.72);
export const lin = (c: C, x0: number, y0: number, x1: number, y1: number, ...s: [number, string][]) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach(([p, k]) => g.addColorStop(p, k)); return g; };
export const rad = (c: C, x: number, y: number, r: number, ...s: [number, string][]) => { const g = c.createRadialGradient(x, y, 0, x, y, r); s.forEach(([p, k]) => g.addColorStop(p, k)); return g; };

export const ell = (x: number, y: number, rx: number, ry = rx, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, 7); return p; };
export const box = (x: number, y: number, w: number, h: number, r = 0) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
export const poly = (...a: V[]) => { const p = new Path2D(); a.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
/** smooth closed curve that passes through the points */
export function blob(...a: V[]) {
  const p = new Path2D(), n = a.length; p.moveTo(...a[0]);
  for (let i = 0; i < n; i++) { const p0 = a[(i + n - 1) % n], p1 = a[i], p2 = a[(i + 1) % n], p3 = a[(i + 2) % n], k = 1 / 6; p.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k, p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]); }
  p.closePath(); return p;
}
export const curve = (...a: V[]) => { const p = new Path2D(); p.moveTo(...a[0]); if (a.length === 2) p.lineTo(...a[1]); else for (let i = 0; i < a.length - 1; i++) { const p0 = a[i - 1] ?? a[i], p1 = a[i], p2 = a[i + 1], p3 = a[i + 2] ?? p2, k = 1 / 6; p.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k, p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]); } return p; };

export type Paint = { lw?: number; shade?: number; dx?: number; dy?: number; line?: string; pat?: (c: C) => void };
/** painted shape: base colour, its pattern, one soft shadow on the side away from the light, thin tinted line */
export function paint(c: C, p: Path2D, col: string, o: Paint = {}) {
  c.fillStyle = col; c.fill(p);
  const sh = o.shade ?? 0.3;
  if (o.pat || sh > 0) {
    c.save(); c.clip(p); o.pat?.(c);
    if (sh > 0) for (const [k, a] of [[1, 0.55], [0.5, 0.45]] as V[]) { c.save(); c.translate((o.dx ?? 16) * k, (o.dy ?? -10) * k); const q = new Path2D(); q.rect(-4000, -4000, 8000, 8000); q.addPath(p); c.fillStyle = rgba(mix(col, "#3a1440", 0.75), sh * a); c.fill(q, "evenodd"); c.restore(); }
    c.restore();
  }
  const lw = o.lw ?? 3.2; if (lw) { c.lineWidth = lw; c.lineJoin = c.lineCap = "round"; c.strokeStyle = o.line ?? line(col); c.stroke(p); }
}
export function stroke(c: C, p: Path2D, col: string, w: number, a = 1) { c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = "round"; c.stroke(p); c.restore(); }
export function glow(c: C, x: number, y: number, r: number, col: string, a = 1) { c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = rad(c, x, y, r, [0, rgba(col, a)], [0.4, rgba(col, a * 0.38)], [1, rgba(col, 0)]); c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }

/** a sleeve, trouser leg or neck: a soft tube through three points, w = width at start, joint, end. Built from discs, so a sharp bend never folds.
 *  flat: cut straight at the end. open: no line at the start, so that the limb grows out of the body. */
export function tube(c: C, a: V, j: V, b: V, w: [number, number, number], col: string, o: { flat?: boolean; open?: boolean; shade?: number; pat?: (c: C) => void } = {}) {
  const N = 34, q: V = [2 * j[0] - (a[0] + b[0]) / 2, 2 * j[1] - (a[1] + b[1]) / 2], m: V = mixV(j, q, 0.42), pt: [number, number, number][] = [];
  for (let i = 0; i <= N; i++) { const u = i / N; pt.push([(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * m[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * m[1] + u * u * b[1], (u < 0.5 ? lerp(w[0], w[1], u * 2) : lerp(w[1], w[2], u * 2 - 1)) / 2]); }
  const fat = (d: number, from: number, dx = 0, dy = 0) => { const p = new Path2D(); for (let i = from; i <= N; i++) { const [x, y, r] = pt[i]; p.moveTo(x + dx + Math.max(1, r + d), y + dy); p.arc(x + dx, y + dy, Math.max(1, r + d), 0, Math.PI * 2); } return p; }, sh = mix(col, "#3a1440", 0.75 * (o.shade ?? 0.3) * 0.8);
  c.save(); if (o.flat) { const [x1, y1] = pt[N], [x0, y0] = pt[N - 5], g = Math.atan2(y1 - y0, x1 - x0), h = new Path2D(); h.moveTo(x1 - Math.sin(g) * 200, y1 + Math.cos(g) * 200); h.lineTo(x1 + Math.sin(g) * 200, y1 - Math.cos(g) * 200); h.lineTo(x1 + Math.sin(g) * 200 - Math.cos(g) * 500, y1 - Math.cos(g) * 200 - Math.sin(g) * 500); h.lineTo(x1 - Math.sin(g) * 200 - Math.cos(g) * 500, y1 + Math.cos(g) * 200 - Math.sin(g) * 500); h.closePath(); c.clip(h); }
  c.fillStyle = line(col); c.fill(fat(1.6, o.open ? 6 : 0)); c.fillStyle = sh; c.fill(fat(-1.6, 0)); c.save(); c.clip(fat(-1.6, 0)); c.fillStyle = mix(sh, col, 0.5); c.fill(fat(-1.6, 0, 7, -5)); c.fillStyle = col; c.fill(fat(-1.6, 0, 13, -9)); if (o.open) { c.fillStyle = col; c.globalAlpha = 0.6; c.fill(ell(a[0], a[1], w[0] * 0.5)); c.globalAlpha = 1; } o.pat?.(c); c.restore(); c.restore();
}
/** two-bone reach. side picks the way the joint bends. Never stretches: the end stops where the limb ends. */
export function reach(a: V, b: V, l1: number, l2: number, side: number): { j: V; e: V; miss: number } {
  const dx = b[0] - a[0], dy = b[1] - a[1], d0 = Math.hypot(dx, dy) || 1, d = clamp(d0, Math.abs(l1 - l2) + 6, (l1 + l2) * 0.995), g = Math.atan2(dy, dx), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * side;
  return { j: [a[0] + Math.cos(g + k) * l1, a[1] + Math.sin(g + k) * l1], e: [a[0] + Math.cos(g) * d, a[1] + Math.sin(g) * d], miss: Math.max(0, d0 - d) };
}
export const canvas = (w: number, h: number) => { const k = document.createElement("canvas"); k.width = Math.ceil(w); k.height = Math.ceil(h); return k; };
const kept = new Map<string, HTMLCanvasElement>();
/** drawn once, then reused in every frame */
export function once(id: string, w: number, h: number, f: (c: C) => void) { let k = kept.get(id); if (!k) { k = canvas(w, h); f(k.getContext("2d")!); kept.set(id, k); } return k; }
