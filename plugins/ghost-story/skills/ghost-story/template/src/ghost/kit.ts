// Night kit: everything is a dark shape in fog, and the only light is a lamp or the moon.
import { clamp, lerp, rng, type C, type V } from "../tale/kit";
export { blob, clamp, curve, ease, ell, key, lerp, lin, mix, out, poly, rad, rgba, rng, seg, type C, type V } from "../tale/kit";
export const W = 1920, H = 1080;
export const canvas = (w: number, h: number) => { const k = document.createElement("canvas"); k.width = Math.max(1, Math.round(w)); k.height = Math.max(1, Math.round(h)); return k; };

/** smooth noise that repeats in both directions, 0..1 */
function field(w: number, h: number, seed: number, octaves = 5, sx = 4, sy = 4) {
  const o = new Float32Array(w * h); let amp = 1, sum = 0;
  for (let k = 0; k < octaves; k++) {
    const gx = sx << k, gy = sy << k, r = rng(seed + k * 31), g = Float32Array.from({ length: gx * gy }, () => r());
    for (let y = 0; y < h; y++) { const fy = (y / h) * gy, y0 = Math.floor(fy), ty = fy - y0, uy = ty * ty * (3 - 2 * ty), a = (y0 % gy) * gx, b = ((y0 + 1) % gy) * gx; for (let x = 0; x < w; x++) { const fx = (x / w) * gx, x0 = Math.floor(fx), tx = fx - x0, ux = tx * tx * (3 - 2 * tx), i = x0 % gx, j = (x0 + 1) % gx; o[y * w + x] += amp * lerp(lerp(g[a + i], g[a + j], ux), lerp(g[b + i], g[b + j], ux), uy); } }
    sum += amp; amp *= 0.55;
  }
  return o.map((v) => v / sum);
}
const store = new Map<string, HTMLCanvasElement>();
const once = (k: string, make: () => HTMLCanvasElement) => { let v = store.get(k); if (!v) store.set(k, (v = make())); return v; };
/** layers of a place are big: only the last few are kept */
const recent: string[] = [];
export function layer(k: string, w: number, h: number, draw: (c: C) => void) { const id = `L:${k}`; if (!store.has(id)) { const cv = canvas(w, h); draw(cv.getContext("2d")!); store.set(id, cv); recent.push(id); while (recent.length > 16) store.delete(recent.shift()!); } return store.get(id)!; }

export const fogTexture = (n: number) => once(`fog${n}`, () => { const w = 1024, h = 512, m = 200, fw = w + m, f = field(fw, h, 90 + n * 7, 7, 3, 4), k = canvas(w, h), c = k.getContext("2d")!, d = c.createImageData(w, h); for (let i = 0; i < w * h; i++) { const x = i % w, row = Math.floor(i / w), y = row / h, q = x < m ? lerp(f[row * fw + x + w], f[row * fw + x], x / m) : f[row * fw + x], v = clamp((q - 0.42) * 3.1) * Math.sin(Math.PI * y) ** 0.8; d.data[i * 4] = 190; d.data[i * 4 + 1] = 208; d.data[i * 4 + 2] = 214; d.data[i * 4 + 3] = v * 255; } c.putImageData(d, 0, 0); return k; });
const grainTexture = (n: number) => once(`grain${n}`, () => { const s = 320, k = canvas(s, s), c = k.getContext("2d")!, d = c.createImageData(s, s), r = rng(500 + n); for (let i = 0; i < s * s; i++) { const v = r() > 0.5 ? 255 : 0; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = r() * 26; } c.putImageData(d, 0, 0); return k; });
/** old, stained surface: walls, ground, water, cloth */
const stain = () => once("stain", () => { const w = 1024, h = 1024, f = field(w, h, 11, 7, 5, 5), k = canvas(w, h), c = k.getContext("2d")!, d = c.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = f[i]; d.data[i * 4 + 3] = clamp(Math.abs(v - 0.5) * 3.4) * 150; const s = v > 0.5 ? 210 : 0; d.data[i * 4] = s; d.data[i * 4 + 1] = s; d.data[i * 4 + 2] = s; } c.putImageData(d, 0, 0); return k; });
/** roughens what is already painted on this canvas */
export function rough(c: C, w: number, h: number, a = 0.3, scale = 1) { c.save(); c.globalCompositeOperation = "source-atop"; c.globalAlpha = a; const p = c.createPattern(stain(), "repeat")!; p.setTransform(new DOMMatrix().scale(scale, scale)); c.fillStyle = p; c.setTransform(1, 0, 0, 1, 0, 0); c.fillRect(0, 0, w, h); c.restore(); }
export function grain(c: C, w: number, h: number, f: number, a = 0.5) { const g = grainTexture(f % 4), r = rng(f + 3), p = c.createPattern(g, "repeat")!; p.setTransform(new DOMMatrix().translate(r() * 300, r() * 300).scale(w / 1500, w / 1500)); c.save(); c.globalAlpha = a; c.globalCompositeOperation = "overlay"; c.fillStyle = p; c.fillRect(0, 0, w, h); c.restore(); }
/** the unsteady light of an oil lamp, about 1 */
export const flame = (t: number, s = 0) => 1 + 0.05 * Math.sin(t * 9.1 + s) + 0.04 * Math.sin(t * 17.3 + s * 2) + 0.05 * Math.sin(t * 3.7 + s * 3);
export const glow = (c: C, x: number, y: number, r: number, col: string, a: number) => { if (a <= 0.003) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.25, `rgba(${col},${a * 0.52})`); g.addColorStop(0.55, `rgba(${col},${a * 0.16})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
/** thick line that gets thinner */
export function limb(c: C, a: V, b: V, ra: number, rb: number, col: string | CanvasGradient) { const t = Math.atan2(b[1] - a[1], b[0] - a[0]), n = Math.PI / 2; c.fillStyle = col; c.beginPath(); c.arc(a[0], a[1], ra, t + n, t - n); c.arc(b[0], b[1], rb, t - n, t + n); c.closePath(); c.fill(); }
