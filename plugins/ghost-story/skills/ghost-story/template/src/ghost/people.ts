// People of the night: grown-up proportions, plain clothes, almost no face. What scares is how they stand.
import { blob, clamp, curve, ease, ell, lerp, limb, mix, poly, rng, type C, type V } from "./kit";
export type Look = { shirt: string; pants: string; skin: string; hair: "bun" | "short" | "long" | "bald" | "grey"; hat?: "cone" | "scarf"; beard?: boolean; robe?: boolean; hairCol?: string };
export const LOOKS: Record<string, Look> = {
  oilman: { shirt: "#5b4632", pants: "#221d20", skin: "#8d6245", hair: "short", hat: "cone" },
  frogman: { shirt: "#39424a", pants: "#1d1c22", skin: "#8a6046", hair: "short", hat: "scarf" },
  oldman: { shirt: "#4a4138", pants: "#221f22", skin: "#7d5a44", hair: "grey", hat: "scarf", beard: true },
  mourner: { shirt: "#b9b5a6", pants: "#a29e90", skin: "#7d5a44", hair: "short", hat: "cone", robe: true },
  ghost: { shirt: "#a9b8b4", pants: "#8f9e9b", skin: "#a7b3a8", hair: "long", robe: true, hairCol: "#07090b" },
};
export const ACTS = ["stand", "walk", "carry", "sit", "drink", "laugh", "sleep", "turn", "hang", "squat", "reach"] as const;
export type Act = (typeof ACTS)[number];
type Pose = { hip: V; lean: number; head: number; l: V; r: V; kl?: V; kr?: V; hl: V; hr: V };
/** joints in units of the height, feet on 0, up is negative */
function pose(act: Act, t: number, p: number): Pose {
  const sway = Math.sin(t * 1.3 + p) * 0.004, s = Math.sin((t * 1.55 + p) * Math.PI), q = Math.cos((t * 1.55 + p) * Math.PI), up = (v: number) => -Math.max(0, v) * 0.045;
  if (act === "walk") return { hip: [0, -0.5 + Math.abs(s) * 0.008], lean: 0.05, head: 0.04, l: [s * 0.13, up(q)], r: [-s * 0.13, up(-q)], hl: [-s * 0.1, -0.47], hr: [s * 0.1 + 0.02, -0.47] };
  if (act === "carry") return { hip: [0, -0.495 + Math.abs(s) * 0.012], lean: 0.08, head: 0.1, l: [s * 0.11, up(q)], r: [-s * 0.11, up(-q)], hl: [0.1, -0.86], hr: [0.2, -0.56 + s * 0.006] };
  if (act === "sit" || act === "drink" || act === "laugh" || act === "sleep") {
    const d = act === "drink" ? ease((Math.sin(t * 1.1 + p) + 0.4) / 1.4) : 0, k = act === "laugh" ? Math.sin(t * 11) * 0.008 : 0, z = act === "sleep";
    return { hip: [0, -0.1], lean: z ? 0.62 + Math.sin(t * 1.2) * 0.012 : act === "laugh" ? -0.2 + k : 0.06 + sway, head: z ? 0.75 : act === "laugh" ? -0.34 + k * 3 : 0.08, l: [0.17, -0.03], r: [-0.13, -0.03], kl: [0.23, -0.1], kr: [-0.2, -0.09], hl: z ? [0.42, -0.17] : [0.21, -0.14], hr: z ? [0.36, -0.15] : [lerp(0.27, 0.13, d), lerp(-0.19, -0.44, d) + k] };
  }
  if (act === "squat") return { hip: [-0.05, -0.17], lean: 0.42 + sway, head: 0.2, l: [0.09, 0], r: [-0.03, 0], kl: [0.19, -0.27], kr: [0.13, -0.25], hl: [0.32, -0.1], hr: [0.29, -0.08] };
  if (act === "reach") return { hip: [0, -0.5], lean: 0.16, head: 0.12, l: [0.06, 0], r: [-0.07, 0], hl: [0.36, -0.74 + sway], hr: [0.33, -0.66 - sway] };
  if (act === "hang") return { hip: [0, -0.5], lean: 0.02 + sway, head: 0.42, l: [0.025, 0.02], r: [-0.025, 0.03], hl: [0.05, -0.4], hr: [-0.04, -0.4] };
  return { hip: [0, -0.5], lean: act === "turn" ? -0.03 : 0.015 + sway, head: act === "turn" ? -0.1 : 0.03, l: [0.05, 0], r: [-0.05, 0], hl: [0.06, -0.45], hr: [-0.05, -0.45] };
}
const knee = (h: V, f: V, dir: number): V => { const d = Math.hypot(f[0] - h[0], f[1] - h[1]), l = 0.255, b = Math.sqrt(Math.max(0, l * l - (d * d) / 4)), m: V = [(h[0] + f[0]) / 2, (h[1] + f[1]) / 2]; return [m[0] + ((h[1] - f[1]) / (d || 1)) * -b * dir, m[1] + ((h[0] - f[0]) / (d || 1)) * b * dir]; };
export type Fig = { as: string; at: V; size?: number; act?: Act; left?: boolean; hold?: "lamp" | "cup" | "drum" | "horn"; phase?: number; wet?: boolean };
/** where the things of a figure ended up, for its light and its props */
export type Spots = { hand: V; head: V; load?: V[] };
export function figure(c: C, f: Fig, t: number): Spots {
  const k = LOOKS[f.as] ?? LOOKS.frogman, s = f.size ?? 300, act = f.act ?? "stand", p = pose(act, t, f.phase ?? 0), dir = f.left ? -1 : 1, sit = act === "sit" || act === "drink" || act === "laugh" || act === "sleep";
  const X = (v: V): V => [f.at[0] + v[0] * s * dir, f.at[1] + v[1] * s], hip = p.hip, ca = Math.cos(p.lean), sa = Math.sin(p.lean), up = (d: number, x = 0): V => [hip[0] + sa * d + ca * x, hip[1] - ca * d + sa * x];
  const neck = up(0.33), sh = up(0.31), hd = p.lean + p.head, head: V = [neck[0] + Math.sin(hd) * 0.082, neck[1] - Math.cos(hd) * 0.082], dark = (q: string, a = 0.45) => mix(q, "#06070a", a), R = s * 0.058;
  const leg = (to: V, kn: V | undefined, col: string) => { const a = X([hip[0], hip[1] + 0.01]), b = X(kn ?? knee(hip, to, -1)), e = X([to[0], to[1] - 0.03]); limb(c, a, b, s * 0.058, s * 0.046, col); limb(c, b, e, s * 0.046, s * 0.032, col); c.fillStyle = k.skin; c.fill(ell(...X([to[0] + 0.022, to[1] - 0.013]), s * 0.042, s * 0.015)); };
  const arm = (to: V, col: string) => { const a = X(sh), d = Math.hypot(to[0] - sh[0], to[1] - sh[1]), l = Math.max(0.172, d / 2 + 0.002), b = Math.sqrt(Math.max(0, l * l - (d * d) / 4)), m: V = [(sh[0] + to[0]) / 2, (sh[1] + to[1]) / 2], el = X([m[0] - ((to[1] - sh[1]) / (d || 1)) * -b * -1, m[1] + ((to[0] - sh[0]) / (d || 1)) * b * (to[1] < sh[1] ? 1 : 1)]), h = X(to); limb(c, el, h, s * 0.02, s * 0.014, k.skin); limb(c, a, el, s * 0.042, s * 0.036, col); limb(c, el, [lerp(el[0], h[0], 0.5), lerp(el[1], h[1], 0.5)], s * 0.036, s * 0.033, col); c.fillStyle = k.skin; c.fill(ell(h[0], h[1], s * 0.02, s * 0.024)); };
  const hair = k.hairCol ?? (k.hair === "grey" ? "#8f8c84" : "#141116");
  const back = () => { if (k.hair !== "long") return; const h = X(head), d = X(up(0.02, -0.02)); c.fillStyle = hair; const w = Math.sin(t * 1.1) * s * 0.01; c.fill(blob([h[0] - R * 1.2, h[1] - R * 0.7], [h[0], h[1] - R * 1.35], [h[0] + R * 1.2, h[1] - R * 0.6], [h[0] + R * 1.35, h[1] + R * 2], [d[0] + R * 1.5 + w, d[1]], [d[0] + w, d[1] + R * 0.8], [d[0] - R * 1.6 + w, d[1]], [h[0] - R * 1.4, h[1] + R * 2])); };
  arm(p.hr[0] > p.hl[0] && act !== "carry" ? p.hr : p.hl, dark(k.shirt, 0.35)); if (act !== "hang") back();
  if (!k.robe || act === "walk") { leg(p.r, p.kr, dark(k.pants, 0.35)); leg(p.l, p.kl, k.pants); } else if (act !== "hang") { leg(p.r, p.kr, dark(k.pants, 0.35)); leg(p.l, p.kl, k.pants); }
  // the shirt hangs from the shoulders; a robe goes down to the shins
  const low = k.robe ? 0.36 : sit || act === "squat" ? 0.03 : 0.08, sw = Math.sin(t * 1.7 + (f.phase ?? 0)) * 0.012, b1 = up(0.335, 0.035), b2 = up(0.3, 0.092), b3 = up(0.3, -0.098), b4 = up(0.335, -0.035); c.fillStyle = k.shirt;
  c.fill(blob(X(b4), X(b1), X(b2), X(up(0.12, 0.085)), X([hip[0] + 0.105 + sw + (k.robe ? 0.03 : 0), hip[1] + low]), X([hip[0] + sw, hip[1] + low + 0.012]), X([hip[0] - 0.105 + sw * 1.4 - (k.robe ? 0.03 : 0), hip[1] + low]), X(up(0.12, -0.09)), X(b3)));
  c.strokeStyle = dark(k.shirt, 0.5); c.lineWidth = s * 0.006; c.stroke(curve(X(up(0.3, 0.012)), X(up(0.12, 0.02)), X([hip[0] + 0.012 + sw, hip[1] + low]))); c.stroke(curve(X(up(0.2, -0.06)), X([hip[0] - 0.05 + sw, hip[1] + low]))); c.stroke(curve(X(up(0.16, 0.06)), X([hip[0] + 0.07 + sw, hip[1] + low])));
  // head
  const h = X(head); c.save(); c.translate(...h); c.scale(dir, 1); c.rotate(hd * 0.8); limb(c, [0, R * 0.6], [-R * 0.25, R * 1.7], R * 0.46, R * 0.52, dark(k.skin, 0.3)); c.fillStyle = k.skin; c.fill(blob([-R * 0.86, -R * 0.3], [-R * 0.3, -R * 1.12], [R * 0.6, -R * 0.95], [R * 0.86, -R * 0.2], [R * 1.02, R * 0.12], [R * 0.84, R * 0.3], [R * 0.72, R * 0.82], [R * 0.3, R * 1.12], [-R * 0.3, R * 0.82], [-R * 0.8, R * 0.3]));
  c.fillStyle = dark(k.skin, 0.72); c.fill(ell(R * 0.55, -R * 0.12, R * 0.2, R * 0.09, 0.1)); c.fillRect(R * 0.5, R * 0.58, R * 0.32, R * 0.05); if (act === "laugh") c.fill(ell(R * 0.6, R * 0.56, R * 0.2, R * 0.15));
  c.fillStyle = hair; if (k.hair === "long") c.fill(blob([-R, -R * 0.2], [-R * 0.5, -R * 1.3], [R * 0.7, -R * 1.2], [R * 1.12, 0], [R * 0.96, R * 1.6], [R * 0.6, R * 2.4], [R * 0.72, R * 0.8], [R * 0.3, -R * 0.5], [-R * 0.2, R * 1.2], [-R * 0.8, R * 1.6])); else if (k.hair !== "bald") c.fill(blob([-R * 1.0, R * 0.3], [-R * 1.02, -R * 0.5], [-R * 0.3, -R * 1.24], [R * 0.66, -R * 1.04], [R * 0.74, -R * 0.62], [R * 0.1, -R * 0.64], [-R * 0.45, -R * 0.1], [-R * 0.5, R * 0.4])); if (k.hair === "bun") c.fill(ell(-R * 1.15, -R * 0.45, R * 0.42));
  if (k.beard) { c.fillStyle = "#a5a298"; c.fill(blob([R * 0.05, R * 0.66], [R * 0.8, R * 0.62], [R * 0.72, R * 1.4], [R * 0.45, R * 2.1], [R * 0.2, R * 1.4])); }
  if (k.hat === "cone") { c.fillStyle = "#8a7850"; c.fill(poly([-R * 2.15, -R * 0.12], [0, -R * 1.95], [R * 2.15, -R * 0.12], [0, R * 0.22])); c.strokeStyle = "rgba(30,22,12,.45)"; c.lineWidth = R * 0.07; for (const q of [0.3, 0.6, 0.86]) c.stroke(curve([-R * 2.15 * q, -R * 1.95 + R * 1.83 * q], [0, -R * 1.95 + R * 2.1 * q], [R * 2.15 * q, -R * 1.95 + R * 1.83 * q])); c.fillStyle = "rgba(0,0,0,.35)"; c.fill(poly([-R * 2.15, -R * 0.12], [0, -R * 0.45], [R * 2.15, -R * 0.12], [0, R * 0.22])); }
  if (k.hat === "scarf") { c.fillStyle = "#7c756a"; c.fill(blob([-R * 1.06, -R * 0.36], [-R * 0.3, -R * 1.02], [R * 0.86, -R * 0.78], [R * 0.86, -R * 0.42], [-R * 0.2, -R * 0.52], [-R * 1.0, R * 0.02])); c.fill(blob([-R * 1.0, -R * 0.2], [-R * 1.35, R * 0.5], [-R * 1.15, R * 1.3], [-R * 0.85, R * 0.4])); }
  c.restore(); if (act === "hang") back();
  const near = p.hr[0] > p.hl[0] && act !== "carry" ? p.hl : p.hr; arm(near, k.shirt); const hand = X(near), spots: Spots = { hand, head: h };
  if (act === "carry") { const y = -0.865 + p.hip[1] + 0.495, bob = Math.sin((t * 1.55 + (f.phase ?? 0)) * Math.PI * 2) * 0.012, e: V[] = [X([-0.52, y + 0.03 + bob]), X([0.6, y + 0.03 + bob])]; c.strokeStyle = "#7a5c34"; c.lineWidth = s * 0.017; c.lineCap = "round"; c.stroke(curve(e[0], X([0.03, y - 0.012]), e[1])); spots.load = e.map((q, i) => { const g: V = [q[0] + Math.sin(t * 2.4 + i) * s * 0.012, q[1] + s * 0.42]; c.strokeStyle = "#5a4630"; c.lineWidth = s * 0.005; c.stroke(poly(q, [g[0] - s * 0.07, g[1]], [g[0] + s * 0.07, g[1]])); c.fillStyle = "#4a3f34"; c.fill(blob([g[0] - s * 0.075, g[1]], [g[0] + s * 0.075, g[1]], [g[0] + s * 0.085, g[1] + s * 0.15], [g[0] - s * 0.085, g[1] + s * 0.15])); c.fillStyle = "#2b2521"; c.fillRect(g[0] - s * 0.03, g[1] - s * 0.03, s * 0.06, s * 0.035); return [g[0], g[1] + s * 0.05]; }); }
  if (f.hold === "cup") { c.fillStyle = "#b5a58c"; c.fill(ell(hand[0], hand[1] - s * 0.025, s * 0.024, s * 0.018)); }
  return spots;
}
/** hurricane lamp; (x, y) is its handle */
export function lampBody(c: C, x: number, y: number, s: number, lit = true) { c.strokeStyle = "#3b332b"; c.lineWidth = s * 0.05; c.stroke(ell(x, y + s * 0.3, s * 0.3, s * 0.3)); c.fillStyle = "#33291f"; c.fill(blob([x - s * 0.2, y + s * 0.12], [x, y], [x + s * 0.2, y + s * 0.12])); c.fillStyle = lit ? "#ffdf9a" : "#1a2224"; c.fill(ell(x, y + s * 0.42, s * 0.2, s * 0.29)); c.fillStyle = "#33291f"; c.fill(blob([x - s * 0.3, y + s * 0.72], [x + s * 0.3, y + s * 0.72], [x + s * 0.27, y + s * 1.02], [x - s * 0.27, y + s * 1.02])); }

/** the drowned face. open 0..1: the jaw drops and the pupils catch the light. Units: the face is about 1.2 wide and 2 high */
export function ghostFace(c: C, x: number, y: number, s: number, t: number, open = 0, tilt = 0) {
  c.save(); c.translate(x, y); c.rotate(tilt + Math.sin(t * 0.7) * 0.012); c.scale(s, s); const jaw = open * 0.34, soft = (path: Path2D, col: string, blur: number, a = 1) => { c.save(); c.globalAlpha *= a; c.filter = `blur(${Math.max(0.5, blur * s)}px)`; c.fillStyle = col; c.fill(path); c.restore(); };
  // hair behind
  c.fillStyle = "#030506"; c.fill(blob([-0.8, -0.5], [-0.44, -1.1], [0.02, -1.22], [0.5, -1.08], [0.84, -0.46], [1.0, 0.8], [0.86, 2.2], [0.3, 2.5], [-0.34, 2.5], [-0.88, 2.2], [-1.0, 0.8]));
  // neck and skin, bright in the middle, gone at the edges
  c.fillStyle = "#20292a"; c.fill(blob([-0.24, 0.7], [0.24, 0.7], [0.3, 1.9], [-0.3, 1.9])); const skin = blob([-0.58, -0.4], [-0.34, -0.88], [0, -0.98], [0.34, -0.88], [0.58, -0.4], [0.57, 0.12], [0.42, 0.62 + jaw * 0.6], [0.16, 0.98 + jaw], [-0.16, 0.98 + jaw], [-0.42, 0.62 + jaw * 0.6], [-0.57, 0.12]);
  const g = c.createRadialGradient(-0.08, -0.28, 0.04, 0, 0.05, 1.12); g.addColorStop(0, "#c3cbbd"); g.addColorStop(0.42, "#8d9a90"); g.addColorStop(0.78, "#465350"); g.addColorStop(1, "#151c1d"); c.fillStyle = g; c.fill(skin); c.save(); c.clip(skin);
  // hollow cheeks, brow, nose
  for (const q of [-1, 1]) { soft(blob([q * 0.5, 0.1], [q * 0.34, 0.24], [q * 0.26, 0.62 + jaw * 0.5], [q * 0.46, 0.74 + jaw * 0.5], [q * 0.6, 0.4]), "#0c1213", 0.07, 0.72); soft(ell(q * 0.255, -0.1, 0.225, 0.2), "#010203", 0.055, 1); soft(ell(q * 0.262, -0.06, 0.15, 0.15), "#000000", 0.03, 1); c.strokeStyle = "rgba(20,28,28,.5)"; c.lineWidth = 0.013; c.stroke(curve([q * 0.12, 0.13], [q * 0.24, 0.2], [q * 0.36, 0.16])); c.stroke(curve([q * 0.15, 0.2], [q * 0.25, 0.27], [q * 0.33, 0.25])); }
  soft(blob([-0.05, 0.06], [-0.11, 0.3], [0, 0.36], [0.11, 0.3], [0.05, 0.06]), "#141b1b", 0.035, 0.5); soft(ell(-0.05, 0.305, 0.028, 0.018), "#020303", 0.008); soft(ell(0.05, 0.305, 0.028, 0.018), "#020303", 0.008);
  // veins
  const v = rng(14); c.strokeStyle = "rgba(38,58,60,.42)"; for (let i = 0; i < 14; i++) { const q = v() > 0.5 ? 1 : -1, x0 = q * (0.52 - v() * 0.1), y0 = -0.7 + v() * 1.3; c.lineWidth = 0.007 + v() * 0.008; c.stroke(curve([x0, y0], [x0 - q * 0.09, y0 + (v() - 0.3) * 0.14], [x0 - q * (0.16 + v() * 0.12), y0 + (v() - 0.2) * 0.26])); }
  // mouth: a thin line that turns down, then a black hole
  if (open < 0.05) { c.strokeStyle = "rgba(4,6,7,.95)"; c.lineWidth = 0.026; c.lineCap = "round"; c.stroke(curve([-0.2, 0.625], [-0.09, 0.59], [0, 0.595], [0.09, 0.59], [0.2, 0.625])); soft(ell(0, 0.68, 0.12, 0.03), "#0a0f10", 0.03, 0.6); } else { const m = blob([-0.17 - open * 0.03, 0.58], [0, 0.5], [0.17 + open * 0.03, 0.58], [0.16, 0.68 + jaw * 1.3], [0, 0.76 + jaw * 1.6], [-0.16, 0.68 + jaw * 1.3]); soft(m, "#1c1413", 0.03); c.save(); c.translate(0, 0.04); c.scale(0.86, 0.94); c.fillStyle = "#000"; c.fill(m); c.restore(); }
  c.restore();
  // the eyes: only a point of light, deep inside
  for (const q of [-1, 1]) { const e = 0.028 + open * 0.014, a = 0.55 + open * 0.45, h = c.createRadialGradient(q * 0.255, -0.075, 0, q * 0.255, -0.075, e * 4); h.addColorStop(0, `rgba(226,236,222,${a})`); h.addColorStop(0.22, `rgba(210,224,212,${a * 0.9})`); h.addColorStop(0.34, `rgba(150,176,166,${a * 0.22})`); h.addColorStop(1, "rgba(120,150,140,0)"); c.fillStyle = h; c.fillRect(q * 0.255 - 0.2, -0.28, 0.4, 0.4); }
  // wet hair: parted in the middle, a few strands across the face
  const r = rng(8); c.lineCap = "round"; for (let i = 0; i < 120; i++) { const q = i % 2 ? 1 : -1, a = 0.42 + r() * 0.42, w = Math.sin(t * 0.9 + i) * 0.012, l = 1.5 + r() * 0.95; c.strokeStyle = r() > 0.86 ? "#1d2829" : "#040607"; c.lineWidth = 0.018 + r() * 0.032; c.stroke(curve([q * r() * 0.05, -1.1 + r() * 0.06], [q * (a * 0.62), -0.86], [q * (a + 0.04), -0.3], [q * (a + 0.02) + w, 0.4], [q * (a - 0.04 + (r() - 0.5) * 0.14) + w * 2, -0.86 + l + 0.5])); }
  for (let i = 0; i < 13; i++) { const q = i % 3 ? 1 : -1, a = q * (0.08 + r() * 0.36), w = Math.sin(t * 0.8 + i * 2) * 0.014; c.strokeStyle = "#050708"; c.lineWidth = 0.01 + r() * 0.016; c.stroke(curve([q * 0.03, -1.06], [a * 0.8, -0.7], [a * 1.06 + w, -0.1 + r() * 0.2], [a * 0.9 + w * 2, 0.42 + r() * 0.5], [a * 1.02 + w * 3, 0.9 + r() * 0.6])); }
  c.restore();
}
/** two eyes that catch the light */
export const eyes = (c: C, x: number, y: number, gap: number, r: number, col: string, a: number) => { c.save(); c.globalAlpha = clamp(a); for (const q of [-1, 1]) { const g = c.createRadialGradient(x + q * gap, y, 0, x + q * gap, y, r * 3); g.addColorStop(0, col); g.addColorStop(0.3, col); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x + q * gap - r * 3, y - r * 3, r * 6, r * 6); } c.restore(); };
/** bìm bịp (coucal) and le le (whistling duck) */
export function bird(c: C, kind: "coucal" | "duck", x: number, y: number, s: number, t: number, left = false) {
  c.save(); c.translate(x, y); c.scale(left ? -s : s, s); const n = Math.sin(t * 2.2 + x) * 0.02; if (kind === "coucal") { c.fillStyle = "#17131a"; c.fill(blob([-1.5, 0.72], [-0.7, 0.05], [0.05, -0.3], [0.42, -0.1], [0.4, 0.4], [-0.1, 0.62], [-0.7, 0.5])); c.fillStyle = "#6d3a20"; c.fill(blob([-0.8, 0.36], [-0.35, -0.02], [0.18, 0], [0.1, 0.36], [-0.3, 0.52])); c.fillStyle = "#17131a"; c.fill(ell(0.42, -0.38 + n, 0.24, 0.22)); c.fill(poly([0.6, -0.48 + n], [0.95, -0.28 + n], [0.6, -0.26 + n])); }
  else { c.fillStyle = "#5d452f"; c.fill(blob([-0.95, 0.18], [-0.4, -0.05], [0.2, 0], [0.5, 0.26], [0.2, 0.6], [-0.5, 0.56])); limb(c, [0.34, 0.2], [0.5, -0.42 + n], 0.15, 0.1, "#6b513a"); c.fill(ell(0.55, -0.5 + n, 0.19, 0.17)); c.fillStyle = "#2a2320"; c.fill(poly([0.68, -0.56 + n], [1.0, -0.42 + n], [0.68, -0.38 + n])); }
  c.strokeStyle = "#2a2320"; c.lineWidth = 0.05; for (const q of [0.02, 0.18]) c.stroke(curve([q, 0.52], [q + 0.02, 0.82])); c.restore();
}
