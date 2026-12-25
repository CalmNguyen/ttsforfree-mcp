// Stylised human for everyday family stories. Everything is computed in world space from one Pose per frame:
// lofted torso, tube limbs with two-bone IK, a sculpted head with eyelids, brows, mouth and hair that follows a hairline.
import * as THREE from "three";
import { ball, clamp, flat, mesh, mix, skin, smooth } from "./mats";

export type V3 = [number, number, number];
const v = (a: V3) => new THREE.Vector3(...a);
const UP = new THREE.Vector3(0, 1, 0);

/** Surface made of rings; used for torso, sleeves, legs and hair strands. */
export class Loft {
  mesh: THREE.Mesh; private geo = new THREE.BufferGeometry();
  constructor(private n: number, private seg: number, mat: THREE.Material, uv: [number, number] = [1, 1]) {
    const idx: number[] = [], uvs: number[] = [];
    for (let i = 0; i < n; i++) for (let j = 0; j <= seg; j++) { uvs.push((j / seg) * uv[0], (i / (n - 1)) * uv[1]); if (i < n - 1 && j < seg) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } }
    this.geo.setIndex(idx); this.geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    this.geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * (seg + 1) * 3), 3));
    (mat as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    this.mesh = mesh(this.geo, mat); this.mesh.frustumCulled = false;
  }
  set(ring: (i: number, k: number) => { c: THREE.Vector3; a: THREE.Vector3; b: THREE.Vector3; ra: number; rb: number }) {
    const p = this.geo.attributes.position as THREE.BufferAttribute; let q = 0;
    for (let i = 0; i < this.n; i++) { const r = ring(i, i / (this.n - 1)); for (let j = 0; j <= this.seg; j++) { const t = (j / this.seg) * Math.PI * 2, x = Math.cos(t) * r.ra, y = Math.sin(t) * r.rb; p.setXYZ(q++, r.c.x + r.a.x * x + r.b.x * y, r.c.y + r.a.y * x + r.b.y * y, r.c.z + r.a.z * x + r.b.z * y); } }
    p.needsUpdate = true; this.geo.computeVertexNormals();
    const N = this.geo.attributes.normal as THREE.BufferAttribute; // close the seam
    for (let i = 0; i < this.n; i++) { const a = i * (this.seg + 1), b = a + this.seg, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
  }
  tube(pts: THREE.Vector3[], rad: (k: number) => number) {
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal"); let a = new THREE.Vector3(1, 0, 0);
    this.set((_, k) => { const c = curve.getPoint(k), t = curve.getTangent(k); a = a.clone().addScaledVector(t, -a.dot(t)); if (a.lengthSq() < 1e-4) a.set(0, 0, 1).addScaledVector(t, -t.z); a.normalize(); const r = rad(k); return { c, a, b: new THREE.Vector3().crossVectors(a, t), ra: r, rb: r }; }); // winding faces out
  }
}

export type Face = { brow: number; tilt: number; lid: number; low: number; smile: number; wide: number; wet: number; /** red, tired eyes */ red: number };
const F = (o: Partial<Face>): Face => ({ brow: 0, tilt: 0, lid: 0.12, low: 0.08, smile: 0.25, wide: 1, wet: 0, red: 0, ...o });
export const FACES = {
  calm: F({}), warm: F({ brow: 0.005, tilt: -0.24, lid: 0.18, low: 0.26, smile: 0.95, wide: 1.15 }), joy: F({ brow: 0.013, tilt: -0.3, lid: 0.12, low: 0.42, smile: 1.25, wide: 1.3 }),
  tired: F({ brow: 0.002, tilt: -0.26, lid: 0.42, low: 0.12, smile: 0.35, wide: 0.95 }), sad: F({ brow: 0.006, tilt: -0.46, lid: 0.2, low: 0.14, smile: -0.5, wide: 0.8 }),
  hurt: F({ brow: 0.008, tilt: -0.6, lid: 0.2, low: 0.3, smile: -0.65, wide: 0.85, wet: 1 }), surprised: F({ brow: 0.022, tilt: -0.12, lid: 0.02, low: 0, smile: 0, wide: 0.75 }),
  shy: F({ brow: 0.008, tilt: -0.34, lid: 0.36, low: 0.24, smile: 0.5, wide: 0.9 }), curious: F({ brow: 0.014, tilt: -0.1, lid: 0.08, low: 0.05, smile: 0.15, wide: 0.85 }), angry: F({ brow: -0.006, tilt: 0.42, lid: 0.18, low: 0.12, smile: -0.55, wide: 0.9 }), worn: F({ brow: 0.003, tilt: -0.3, lid: 0.34, low: 0.2, smile: 0.12, wide: 0.9, red: 1, wet: 0.6 }), down: F({ brow: 0, tilt: -0.3, lid: 0.66, low: 0.05, smile: -0.1, wide: 0.85 }),
};
export type Mood = keyof typeof FACES;
export const blend = (a: Face, b: Face, k: number) => { const o = { ...a }; (Object.keys(a) as (keyof Face)[]).forEach((q) => (o[q] = mix(a[q], b[q], clamp(k)))); return o; };

export type HairStyle = "bun" | "boy" | "youth" | "short" | "ponytail";
export type Spec = { skin: string; hair: HairStyle; hairColor: string; grey?: number; shirt: string; shirtTex?: THREE.Texture; pants: string; pantsTex?: THREE.Texture; sleeve: number; pantLen?: number; age?: number;
  hip: number; torso: number; shoulder: number; girth: number; arm: number; leg: number; head: number; backpack?: string; mustache?: boolean };
export type Pose = {
  at: V3; yaw?: number; /** pelvis height; default standing */ hip?: number; lean?: number; hunch?: number; twist?: number;
  look?: V3; headTilt?: number; nod?: number; r?: V3; l?: V3; /** hand direction */ rDir?: V3; lDir?: V3; grip?: number; gripL?: number; elbow?: number;
  walk?: number; sit?: boolean; feet?: number; face?: Mood | Face; open?: number; blink?: number; chew?: number; gaze?: [number, number];
  /** chopsticks tip in world space */ sticks?: V3; gap?: number; tear?: number; /** wears the backpack */ pack?: boolean; /** gold earrings */ gold?: boolean; /** lies on the back: the head points away from `yaw` */ lie?: boolean;
};

const shape = (d: THREE.Vector3, k = 1) => { // head surface for a unit direction
  const { x, y, z } = d, cheek = Math.exp(-(((y + 0.34) / 0.3) ** 2)) * Math.max(0, z + 0.4) * 0.045, jaw = 1 - 0.15 * smooth((-y - 0.05) / 0.95);
  return new THREE.Vector3(x * 0.2 * (1 + cheek) * jaw * (1 + 0.13 * Math.exp(-(((y + 0.74) / 0.24) ** 2))), y * 0.222 + (z > 0 && y < -0.6 ? 0.006 : 0), z * (z > 0 ? 0.186 + cheek * 0.1 : 0.208) * (y < -0.4 && z < 0 ? 1 - 0.25 * smooth((-y - 0.4) / 0.6) : 1)).multiplyScalar(k);
};
const front = (x: number, y: number) => { // z of the face at (x, y)
  const d = new THREE.Vector3(x / 0.2, y / 0.222, 0); d.z = Math.sqrt(Math.max(0.02, 1 - d.x * d.x - d.y * d.y));
  for (let i = 0; i < 8; i++) { d.normalize(); const p = shape(d); d.x += (x - p.x) * 4; d.y += (y - p.y) * 4; } return shape(d.normalize()).z;
};
const curveAt = (pts: [number, number][], x: number) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, p] = pts[i - 1], [b, q] = pts[i]; return mix(p, q, smooth((x - a) / (b - a))); } return pts[pts.length - 1][1]; };

function hair(style: HairStyle, color: string, grey = 0) {
  const g = new THREE.Group(), mat = skin(color, { rough: 0.48, rim: 0.5, grain: 0.03 }); (mat as THREE.MeshStandardMaterial).vertexColors = true;
  const geo = new THREE.SphereGeometry(1, 180, 110), p = geo.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), gc = new THREE.Color(1.95, 2.0, 2.15), one = new THREE.Color(1, 1, 1);
  const pull = style === "bun" || style === "ponytail";
  const line: [number, number][] = pull ? [[0, 0.62], [0.7, 0.5], [1.05, 0.26], [1.35, -0.02], [1.62, -0.2], [1.95, -0.52], [3.2, -0.72]] : style === "boy" ? [[0, 0.36], [0.8, 0.36], [1.1, 0.14], [1.4, -0.12], [1.62, -0.14], [2.0, -0.42], [3.2, -0.55]] : [[0, 0.5], [0.75, 0.46], [1.1, 0.2], [1.38, -0.16], [1.6, -0.14], [2.0, -0.46], [3.2, -0.58]];
  if (style === "short") line.splice(0, 4, [0, 0.6], [0.7, 0.6], [1.0, 0.3], [1.32, -0.1]);
  for (let i = 0; i < p.count; i++) {
    const d = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).normalize(), az = Math.atan2(d.x, d.z), el = Math.asin(clamp(d.y, -1, 1)), A = Math.abs(az);
    let L = curveAt(line, A), groove = 0, vol = 0.055, tint = 0;
    if (pull) { const q = Math.atan2(d.x, d.y + 0.15); groove = Math.sin(q * 46 + Math.sin(d.z * 5) * 1.2) * 0.35 + Math.sin(q * 19 + 1) * 0.65; vol = 0.05 + 0.05 * smooth((d.y - 0.1) / 0.8); const part = Math.exp(-(((d.x + 0.12) / 0.035) ** 2)) * smooth((d.z + 0.1) / 0.5); vol -= part * 0.045; tint = grey * clamp(Math.max(0, Math.sin(q * 23 + 2)) * 0.8 + Math.exp(-(((A - 1.05) / 0.3) ** 2)) * 0.9); }
    else { const sw = style === "boy" ? az * 1 : az + 0.5 * Math.cos(el); const q0 = sw * (style === "boy" ? 5.2 : 4.4) + 0.55 * Math.sin(sw * 3.1 + 0.6), lock = Math.abs(Math.sin(q0)) ** 0.55, j = 1 - lock; L += (style === "short" ? 0.02 * j : A < 1.15 ? 0.085 * j + 0.03 * Math.sin(sw * 2.7 + 1) - 0.035 : 0.025 * j); if (style !== "boy" && A < 1) L -= 0.13 * smooth((az + 0.6) / 1.2) * (style === "youth" ? 1 : 0);
      groove = Math.sin(sw * 40 + Math.sin(el * 6) * 1.5) * 0.5 + (0.5 - j) * 0.9; vol = (style === "short" ? 0.045 : 0.085) + 0.055 * smooth((d.y - 0.2) / 0.7) + 0.035 * smooth((1.25 - A) / 0.4) * smooth((1.2 - el) / 0.5); tint = grey * Math.max(0, Math.sin(sw * 31)) * (A > 0.9 ? 1 : 0.5); vol *= 0.42 + 0.58 * smooth((el - L) / 0.4); }
    const m = smooth((el - L) / 0.09), s = shape(d, 1 + (vol + groove * 0.009) * m - 0.05 * (1 - m)); p.setXYZ(i, s.x, s.y, s.z);
    const c = one.clone().lerp(gc, tint).multiplyScalar(0.86 + 0.2 * groove); col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); g.add(mesh(geo, mat));
  const plain = skin(color, { rough: 0.5, rim: 0.5, grain: 0.05 });
  if (style === "bun") { const b = new THREE.Group(); for (let i = 0; i < 3; i++) { const t = mesh(new THREE.TorusGeometry(0.048 - i * 0.014, 0.03, 14, 40), plain); t.position.z = -i * 0.014; t.rotation.set(0.1 * i, 0.12 * i, i); b.add(t); } b.position.set(0, -0.075, -0.235); b.rotation.x = 0.35; g.add(b); const tie = mesh(new THREE.TorusGeometry(0.05, 0.012, 10, 30), skin("#8e3b46")); tie.position.set(0, -0.068, -0.205); tie.rotation.x = 0.35; g.add(tie); }
  if (style === "ponytail") { const t = new Loft(24, 14, plain); t.tube([new THREE.Vector3(0, 0.075, -0.17), new THREE.Vector3(0, 0.1, -0.25), new THREE.Vector3(0, 0.02, -0.3), new THREE.Vector3(0.012, -0.12, -0.285), new THREE.Vector3(0.02, -0.21, -0.255)], (k) => 0.05 * Math.sin(Math.PI * mix(0.2, 0.97, k)) ** 0.7); g.add(t.mesh); const tie = mesh(new THREE.TorusGeometry(0.04, 0.014, 10, 26), skin("#c9485a")); tie.position.set(0, 0.092, -0.21); tie.rotation.set(0.5, 0, 0); g.add(tie); }
  if (pull) for (const s of [-1, 1]) { const t = new Loft(14, 7, plain); const x = s * 0.178; t.tube([new THREE.Vector3(x * 0.92, 0.075, 0.075), new THREE.Vector3(x * 1.1, 0.02, 0.085), new THREE.Vector3(x * 1.12, -0.05, 0.075), new THREE.Vector3(x * 1.02, -0.105, 0.085)], (k) => 0.0045 * (1 - k * 0.75)); g.add(t.mesh); }
  if (!pull && style !== "short") for (const [x, y, a, h] of [[0.02, 0.232, 0.5, 0.05], [-0.03, 0.235, -0.35, 0.06], [0.0, 0.225, 0.1, 0.055]] as const) { const t = new Loft(10, 8, plain); t.tube([new THREE.Vector3(x, y - 0.01, -0.06), new THREE.Vector3(x + a * 0.03, y + h * 0.6, -0.075), new THREE.Vector3(x + a * 0.09, y + h * 0.8, -0.1)], (k) => 0.015 * (1 - k * 0.9)); g.add(t.mesh); }
  return g;
}

function makeEye(skinMat: THREE.Material) { // a large, deep ball: only a shallow cap shows, so the lids stay flush with the face
  const r = 0.062, g = new THREE.Group(), gaze = new THREE.Group(); const plain = { rim: 0, grain: 0 };
  const wm = skin("#f3ece4", { rough: 0.22, ...plain }) as THREE.MeshStandardMaterial, wc = new THREE.Color("#f3ece4"), rc = new THREE.Color("#e8a49a"), white = ball(r, wm, 1, 1, 1, 36); white.castShadow = false; g.add(white, gaze);
  const cap = (th: number, k: number, m: THREE.Material) => { const c = new THREE.SphereGeometry(r * k, 32, 8, 0, Math.PI * 2, 0, th); c.rotateX(Math.PI / 2); gaze.add(mesh(c, m, false, false)); };
  cap(0.455, 1.003, skin("#1d0f09", { rough: 0.15, ...plain })); cap(0.4, 1.007, skin("#5a3018", { rough: 0.12, ...plain })); cap(0.255, 1.011, skin("#0b0706", { rough: 0.08, ...plain }));
  for (const [x, y, q] of [[-0.0105, 0.0125, 0.0066], [0.0095, -0.009, 0.0029]]) { const hi = ball(q, flat("#ffffff", 1.2), 1, 1, 0.25, 12); hi.position.set(x, y, Math.sqrt(r * r - x * x - y * y) + 0.0008); hi.castShadow = false; hi.userData.y = y; hi.name = "hi"; g.add(hi); }
  const up = new THREE.Group(), lo = new THREE.Group(); g.add(up, lo); const lash = skin("#24130d", { rough: 0.7, ...plain }), R = r * 1.04;
  up.add(mesh(new THREE.SphereGeometry(R, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), skinMat, false)); lo.add(mesh(new THREE.SphereGeometry(r * 1.032, 40, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), skinMat, false));
  const l1 = mesh(new THREE.TorusGeometry(R, 0.0024, 8, 40, Math.PI), lash, false); l1.rotation.x = Math.PI / 2; up.add(l1); const l2 = mesh(new THREE.TorusGeometry(r * 1.032, 0.0011, 8, 40, Math.PI), skin("#8a5238", { rough: 0.8, ...plain }), false); l2.rotation.x = Math.PI / 2; lo.add(l2);
  const wet = mesh(new THREE.TorusGeometry(r * 1.02, 0.0026, 8, 40, Math.PI), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.03, transparent: true, opacity: 0.5, envMapIntensity: 2 }), false); wet.rotation.x = Math.PI / 2; lo.add(wet);
  return { g, set: (lid: number, low: number, tilt: number, gx: number, gy: number, w: number, red = 0) => { wm.color.copy(wc).lerp(rc, red); gaze.rotation.set(-gy * 0.7, gx * 0.72, 0, "YXZ"); g.children.forEach((c) => { if (c.name === "hi") c.visible = c.userData.y > 0 ? lid < 0.5 : lid < 0.75 && low < 0.45; }); up.rotation.set(mix(-0.72, 0.4, clamp(lid)), 0, 0); lo.rotation.set(mix(0.74, -0.3, clamp(low)), 0, 0); up.rotation.z = tilt; lo.rotation.z = tilt * 0.4; wet.visible = w > 0.05; } };
}

function makeMouth(line: string) {
  const U = 26, V = 5, g = new THREE.Group(), sheet = (c: string, o: number) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array((U + 1) * (V + 1) * 3), 3)); const idx: number[] = []; for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const a = i * (V + 1) + j, b = a + V + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } geo.setIndex(idx); const m = new THREE.Mesh(geo, skin(c, { rough: 0.7, rim: 0, grain: 0 })); (m.material as THREE.Material).side = THREE.DoubleSide; m.renderOrder = o; m.frustumCulled = false; g.add(m); return geo; };
  const lip = sheet(line, 1), inn = sheet("#5b1a1c", 2), ton = sheet("#d0686c", 3), tee = sheet("#fbf4ea", 4), CY = -0.108;
  const fill = (geo: THREE.BufferGeometry, lo: (u: number) => number, hi: (u: number) => number, w: number, e: number) => { const p = geo.attributes.position as THREE.BufferAttribute; let k = 0; for (let i = 0; i <= U; i++) { const u = -1 + (2 * i) / U, a = lo(u), b = Math.max(a, hi(u)); for (let j = 0; j <= V; j++) { const y = mix(a, b, j / V); p.setXYZ(k++, u * w, y, front(u * w, y) + e); } } p.needsUpdate = true; geo.computeVertexNormals(); };
  return { g, set: (open: number, smile: number, wide: number) => {
    const w = 0.043 * wide, H = open * 0.05, c = (u: number) => CY + smile * 0.017 * (u * u - 0.4), top = (u: number) => c(u) + H * 0.22 * Math.sqrt(Math.max(0, 1 - u * u)), bot = (u: number) => c(u) - H * 0.85 * Math.sqrt(Math.max(0, 1 - u * u)), e = (u: number) => 0.0042 * (1.05 - 0.75 * u * u), on = H > 0.003;
    fill(lip, (u) => bot(u) - e(u) * 1.15, (u) => top(u) + e(u) * 0.75, w + 0.004, 0.0022); fill(inn, bot, (u) => (on ? top(u) : bot(u)), w, 0.0036); fill(ton, (u) => bot(u * 0.7) + 0.001, (u) => bot(u * 0.7) + (on ? H * 0.38 * Math.sqrt(Math.max(0, 1 - u * u)) : 0), w * 0.7, 0.0046); fill(tee, (u) => top(u * 0.8) - (on ? Math.min(0.009, H * 0.3) : 0), (u) => (on ? top(u * 0.8) : top(u * 0.8) - 1), w * 0.8, 0.005);
  } };
}

function makeHand(mat: THREE.Material, side: number) { // +z = fingers, +y = back of the hand
  const g = new THREE.Group(), palm = ball(1, mat, 0.033, 0.017, 0.038, 20); palm.position.z = 0.03; g.add(palm); const f: THREE.Group[][] = [];
  for (let i = 0; i < 4; i++) { const a = new THREE.Group(), b = new THREE.Group(), L = [0.024, 0.028, 0.026, 0.02][i], cap = (n: number, r: number) => { const m = mesh(new THREE.CapsuleGeometry(r, n, 6, 10), mat); m.rotation.x = Math.PI / 2; m.position.z = n / 2; return m; }; a.position.set((i - 1.5) * 0.0155 * -side, 0.001, 0.058); a.rotation.y = (i - 1.5) * -0.05 * side; a.add(cap(L, 0.0092)); b.position.z = L; b.add(cap(L * 0.85, 0.0084)); a.add(b); g.add(a); f.push([a, b]); }
  const th = new THREE.Group(), t1 = mesh(new THREE.CapsuleGeometry(0.0105, 0.03, 6, 10), mat); t1.rotation.x = Math.PI / 2; t1.position.z = 0.018; th.add(t1); th.position.set(side * -0.026, -0.004, 0.018); g.add(th);
  return { g, set: (grip: number) => { for (const [a, b] of f) { a.rotation.x = grip * 1.15 + 0.12; b.rotation.x = grip * 1.35 + 0.15; } th.rotation.set(0.25 + grip * 0.45, side * -(0.75 - grip * 0.55), 0); } };
}

export type Person = { root: THREE.Group; spec: Spec; set: (p: Pose, t: number) => void; headAt: THREE.Vector3 };
export function buildPerson(S: Spec): Person {
  const root = new THREE.Group(), sk = skin(S.skin, { rough: 0.62, rim: 0.4, grain: 0.012 }), cloth = (c: string, tex?: THREE.Texture) => { const m = skin(tex ? "#ffffff" : c, { rough: 0.92, rim: 0.32, grain: 0.05 }) as THREE.MeshStandardMaterial; if (tex) m.map = tex; return m; };
  const shirt = cloth(S.shirt, S.shirtTex), pants = cloth(S.pants, S.pantsTex), headK = S.head;
  const torso = new Loft(26, 44, shirt, [3, 2]), neck = new Loft(6, 24, sk), arms = [-1, 1].map(() => new Loft(26, 20, shirt, [1, 2])), fore = [-1, 1].map(() => new Loft(20, 18, sk)), legs = [-1, 1].map(() => new Loft(26, 22, pants, [1.3, 3])), shins = [-1, 1].map(() => new Loft(8, 16, sk)), seat = new Loft(12, 32, pants, [3, 0.6]);
  root.add(torso.mesh, neck.mesh, seat.mesh, ...arms.map((a) => a.mesh), ...fore.map((a) => a.mesh), ...legs.map((a) => a.mesh), ...shins.map((a) => a.mesh));
  const hands = [-1, 1].map((s) => makeHand(sk, s)); hands.forEach((h) => { h.g.scale.setScalar(mix(0.78, 1.12, clamp((S.arm - 0.15) / 0.12))); root.add(h.g); });
  const feet = [-1, 1].map(() => { const g = new THREE.Group(), k = S.leg / 0.34, f = ball(1, sk, 0.042 * k, 0.028 * k, 0.085 * k, 20); f.position.set(0, 0.034, 0.045 * k); const sole = ball(1, skin("#5b3a2c"), 0.05 * k, 0.012, 0.1 * k, 20); sole.position.set(0, 0.012, 0.045 * k); const st = mesh(new THREE.TorusGeometry(0.043 * k, 0.009, 8, 20, Math.PI), skin("#3d2a22")); st.position.set(0, 0.014, 0.06 * k); g.add(f, sole, st); root.add(g); return g; });
  // head
  const head = new THREE.Group(), geo = new THREE.SphereGeometry(1, 72, 54), hp = geo.attributes.position as THREE.BufferAttribute; for (let i = 0; i < hp.count; i++) { const q = shape(new THREE.Vector3(hp.getX(i), hp.getY(i), hp.getZ(i)).normalize()); hp.setXYZ(i, q.x, q.y, q.z); } geo.computeVertexNormals(); head.add(mesh(geo, sk)); head.scale.setScalar(headK); root.add(head);
  for (const s of [-1, 1]) { const e = ball(1, sk, 0.018, 0.043, 0.03, 20); e.position.set(s * 0.2, -0.018, -0.012); e.rotation.set(0.1, s * 0.35, s * -0.12); head.add(e); const i = ball(1, skin(new THREE.Color(S.skin).multiplyScalar(0.8).getStyle()), 0.01, 0.026, 0.017, 14); i.position.set(s * 0.211, -0.018, -0.003); i.rotation.copy(e.rotation); head.add(i); }
  const pink = skin(new THREE.Color(S.skin).lerp(new THREE.Color("#d9695a"), 0.16).getStyle(), { rough: 0.55, rim: 0.3, grain: 0 }), nose = ball(1, pink, 0.023, 0.018, 0.022, 20); nose.position.set(0, -0.052, front(0, -0.052) + 0.004); head.add(nose);
  const bt = document.createElement("canvas"); bt.width = bt.height = 64; { const c = bt.getContext("2d")!, gr = c.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, "rgba(235,84,76,.62)"); gr.addColorStop(1, "rgba(232,90,80,0)"); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); }
  const blush = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(bt), transparent: true, depthWrite: false, roughness: 0.8, opacity: S.age && S.age > 0.5 ? 0.45 : 0.85 });
  for (const s of [-1, 1]) { const g2 = new THREE.PlaneGeometry(0.095, 0.075, 12, 10), p = g2.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = s * 0.103 + p.getX(i), y = -0.066 + p.getY(i); p.setXYZ(i, x, y, front(x, y) + 0.0025); } g2.computeVertexNormals(); const m = mesh(g2, blush, false, true); head.add(m); }
  if (S.age) { const wr = skin(new THREE.Color(S.skin).multiplyScalar(0.72).getStyle(), { rim: 0, grain: 0 }), crease = (pts: [number, number][], r: number) => { const l = new Loft(14, 6, wr); l.tube(pts.map(([x, y]) => new THREE.Vector3(x, y, front(x, y) - r * 0.35)), (k) => r * Math.sin(Math.PI * clamp(k, 0.02, 0.98)) + 0.0002); l.mesh.castShadow = false; head.add(l.mesh); }; const a = S.age;
    for (const s of [-1, 1]) { crease([[s * 0.036, -0.066], [s * 0.052, -0.088], [s * 0.06, -0.112]], 0.0022 * a); crease([[s * 0.044, -0.034], [s * 0.066, -0.045], [s * 0.09, -0.04]], 0.0019 * a); if (a > 0.7) for (const k of [0, 1]) crease([[s * 0.124, 0.004 - k * 0.012], [s * 0.138, 0.01 - k * 0.02]], 0.0016 * a); } if (a > 0.7) crease([[-0.05, 0.108], [0, 0.113], [0.05, 0.108]], 0.0017 * a); }
  const eyes = [-1, 1].map((s) => { const e = makeEye(sk); const x = s * 0.074, y = 0.004; e.g.position.set(x, y, front(x, y) - 0.0495); e.g.rotation.y = s * 0.16; head.add(e.g); return { e, s }; });
  const bm = skin(new THREE.Color(S.hairColor).lerp(new THREE.Color(S.skin), S.grey ? 0.25 : 0.1).getStyle(), { rough: 0.9, rim: 0.1 }); const brows = [-1, 1].map((s) => { const l = new Loft(14, 8, bm); l.tube([[-0.032, -0.004], [0, 0.006], [0.032, -0.003]].map(([x, y]) => { const X = s * 0.077 + x, Y = 0.072 + y; return new THREE.Vector3(x, y, front(X, Y) - front(s * 0.077, 0.072)); }), (k) => (S.hair === "bun" ? 0.0052 : 0.0068) * Math.sin(Math.PI * mix(0.14, 0.92, s > 0 ? 1 - k : k)) ** 0.6); const g = new THREE.Group(); g.add(l.mesh); l.mesh.castShadow = false; head.add(g); return { g, s }; });
  const mouth = makeMouth(new THREE.Color(S.skin).lerp(new THREE.Color("#8e2f2c"), 0.55).getStyle()); head.add(mouth.g); head.add(hair(S.hair, S.hairColor, S.grey ?? 0));
  const tearM = new THREE.MeshStandardMaterial({ color: "#eaf6ff", roughness: 0.02, transparent: true, opacity: 0.72, envMapIntensity: 2.4 }), tears = [-1, 1].map(() => { const m = ball(1, tearM, 0.0062, 0.0095, 0.004, 12); m.castShadow = false; head.add(m); const st = new Loft(12, 6, tearM); st.mesh.castShadow = false; head.add(st.mesh); return { m, st }; });
  const gold = new THREE.Group(); { const gm = new THREE.MeshStandardMaterial({ color: "#f0b93a", roughness: 0.22, metalness: 0.55, emissive: "#6a4208", emissiveIntensity: 0.55 }); for (const s of [-1, 1]) { const b = ball(0.0115, gm, 1, 1, 1, 18); b.position.set(s * 0.212, -0.06, 0.004); const h = mesh(new THREE.TorusGeometry(0.0135, 0.0036, 10, 24), gm); h.position.set(s * 0.214, -0.079, 0.004); h.rotation.y = Math.PI / 2 - s * 0.3; gold.add(b, h); } head.add(gold); }
  if (S.mustache) { const l = new Loft(18, 8, bm); l.tube([[-0.036, -0.092], [-0.018, -0.084], [0, -0.083], [0.018, -0.084], [0.036, -0.092]].map(([x, y]) => new THREE.Vector3(x, y, front(x, y) + 0.001)), (k) => 0.0056 * Math.sin(Math.PI * mix(0.1, 0.9, k)) ** 0.6); l.mesh.castShadow = false; head.add(l.mesh); }
  // chopsticks + backpack
  const sticks = [0, 1].map(() => { const m = mesh(new THREE.CylinderGeometry(0.0034, 0.0022, 1, 8), skin("#a86a3a", { rough: 0.5 })); root.add(m); return m; });
  let pack: THREE.Group | null = null; if (S.backpack) { pack = new THREE.Group(); const c = skin(S.backpack, { rough: 0.85, grain: 0.08 }), b = ball(1, c, 0.145, 0.19, 0.085, 30); pack.add(b); const pk = ball(1, skin(new THREE.Color(S.backpack).multiplyScalar(0.8).getStyle()), 0.1, 0.08, 0.05, 24); pk.position.set(0, -0.07, -0.06); pack.add(pk); root.add(pack); }
  const straps = S.backpack ? [-1, 1].map(() => { const l = new Loft(16, 8, skin(new THREE.Color(S.backpack!).multiplyScalar(0.7).getStyle())); root.add(l.mesh); return l; }) : [];
  const headAt = new THREE.Vector3();

  const ik = (a: THREE.Vector3, b: THREE.Vector3, L: number, pole: THREE.Vector3) => { const d = b.clone().sub(a), l = Math.min(d.length(), L * 1.995); d.normalize(); const e = a.clone().addScaledVector(d, l), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), h = Math.sqrt(Math.max(0, L * L - (l * l) / 4)); return { e, j: a.clone().addScaledVector(d, l / 2).addScaledVector(p, h) }; };
  const set = (P: Pose, t: number) => {
    const yaw = P.yaw ?? 0, fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)); // right = character's left hand side on screen when facing the camera
    const wk = P.walk, breath = Math.sin(t * 1.7) * 0.003, base = v(P.at); base.y += (P.hip ?? S.hip) + breath + (wk !== undefined ? Math.abs(Math.cos(wk)) * 0.018 : 0);
    const lean = (P.lean ?? 0) + (wk !== undefined ? 0.06 : 0), hun = P.hunch ?? 0.12, mid = base.clone().addScaledVector(UP, S.torso * 0.52).addScaledVector(fwd, S.torso * 0.5 * Math.sin(lean) - hun * 0.06), top = base.clone().addScaledVector(UP, S.torso * Math.cos(lean + hun * 0.25)).addScaledVector(fwd, S.torso * Math.sin(lean + hun * 0.25));
    const spine = new THREE.QuadraticBezierCurve3(base, mid.clone().multiplyScalar(2).sub(base.clone().add(top).multiplyScalar(0.5)), top), tw = P.twist ?? 0, G = S.girth;
    const rad: [number, number, number][] = [[-0.2, 0.178, 0.142], [0.1, 0.17, 0.138], [0.45, 0.156, 0.124], [0.72, 0.166, 0.122], [0.86, 0.158, 0.108], [0.95, 0.115, 0.085], [1.0, 0.066, 0.06], [1.02, 0.056, 0.054]], W = S.shoulder / 0.165;
    torso.set((_, k) => { const s = mix(-0.2, 1.02, k), sc = clamp(s), c = spine.getPoint(sc), T = spine.getTangent(Math.max(0.001, Math.min(0.999, sc))); if (s < 0) c.addScaledVector(T, s * S.torso); if (s > 1) c.addScaledVector(T, (s - 1) * S.torso); const y = tw * sc, a = right.clone().multiplyScalar(Math.cos(y)).addScaledVector(fwd, Math.sin(y)); a.addScaledVector(T, -a.dot(T)).normalize(); const b = new THREE.Vector3().crossVectors(a, T).normalize(); let i = 1; while (i < rad.length - 1 && s > rad[i][0]) i++; const q = clamp((s - rad[i - 1][0]) / (rad[i][0] - rad[i - 1][0])), wd = mix(1, W, clamp((s - 0.3) / 0.4)), fold = 1 + 0.02 * Math.sin(s * 17) * (s < 0.5 ? 1 : 0.3); return { c, a, b, ra: mix(rad[i - 1][1], rad[i][1], q) * G * wd * (s > 0.93 ? mix(1, 1 / W, (s - 0.93) / 0.07 > 1 ? 1 : (s - 0.93) / 0.07) : 1) * fold, rb: mix(rad[i - 1][2], rad[i][2], q) * G * fold }; });
    const sitting = P.sit ?? false, seatDir = sitting ? fwd : UP;
    seat.set((i, k) => ({ c: base.clone().addScaledVector(UP, mix(0.03, -0.11, k) * (S.leg / 0.34)).addScaledVector(fwd, sitting ? 0.03 : 0), a: right, b: fwd, ra: 0.165 * G * Math.sqrt(Math.max(0.01, 1 - Math.max(0, k * 1.35 - 0.36) ** 2)), rb: 0.13 * G * Math.sqrt(Math.max(0.01, 1 - Math.max(0, k * 1.35 - 0.36) ** 2)) })); void seatDir;
    // head
    const nb = spine.getPoint(1), hc = P.lie ? nb.clone().addScaledVector(fwd, -0.21 * headK).addScaledVector(UP, 0.05) : nb.clone().addScaledVector(UP, 0.2 * headK + 0.035).addScaledVector(fwd, 0.028 + Math.sin(lean) * 0.03); gold.visible = !!P.gold; headAt.copy(hc);
    let hy = 0, hx = 0.02; if (P.look) { const d = v(P.look).sub(hc); hy = Math.atan2(d.x, d.z) - yaw; hy = Math.atan2(Math.sin(hy), Math.cos(hy)); hx = -Math.atan2(d.y, Math.hypot(d.x, d.z)); }
    const gx0 = clamp(hy, -1.25, 1.25), HY = gx0 * 0.86, HX = clamp(hx, -0.6, 0.75) * 0.84; head.position.copy(hc); head.rotation.set(HX + (P.nod ?? 0), yaw + HY, P.headTilt ?? 0, "YXZ");
    neck.tube([nb.clone().addScaledVector(UP, -0.03), nb.clone().lerp(hc, 0.4), hc.clone().addScaledVector(UP, -0.1 * headK).addScaledVector(fwd, -0.02)], () => 0.05 * mix(0.8, 1, clamp((headK - 0.85) / 0.2)) * (S.shoulder > 0.18 ? 1.12 : 1) * (S.torso < 0.4 ? 0.85 : 1));
    const fc = typeof P.face === "object" ? P.face : FACES[P.face ?? "calm"], bl0 = (t * 0.29 + S.torso * 7) % 1, bl = P.blink ?? (bl0 < 0.035 ? Math.sin((bl0 / 0.035) * Math.PI) : 0), gz = P.gaze ?? [clamp(hy - HY, -0.4, 0.4), clamp(-(hx - HX) * 0.8, -0.35, 0.3)];
    for (const { e, s } of eyes) e.set(mix(fc.lid, 1.02, bl), mix(fc.low, 0.4, bl), s * fc.tilt * 0.42, gz[0], gz[1], fc.wet, fc.red);
    for (const { g, s } of brows) { const y = 0.072 + fc.brow - bl * 0.002, x = s * 0.077; g.position.set(x, y, front(x, y) + 0.001); g.rotation.z = s * fc.tilt * 0.75; }
    const ch = P.chew !== undefined ? Math.abs(Math.sin(P.chew * 7.5)) : 0; mouth.set(P.open ?? 0, fc.smile * (P.chew !== undefined ? 0.6 : 1), fc.wide * (1 - 0.14 * ch) - (P.open ?? 0) * 0.1); mouth.g.position.y = -0.004 * ch;
    tears.forEach(({ m, st }, i) => { const s = i ? 1 : -1, q = clamp((P.tear ?? 0) - i * 0.35), y = mix(-0.036, -0.14, q), x = s * (0.08 + 0.012 * Math.sin(q * 3)); m.visible = st.mesh.visible = q > 0.01; if (!m.visible) return; m.position.set(x, y, front(x, y) + 0.002); st.tube([0, 0.33, 0.66, 1].map((k) => { const Y = mix(-0.036, y, k), X = s * (0.08 + 0.012 * Math.sin(mix(0, q, k) * 3)); return new THREE.Vector3(X, Y, front(X, Y) - 0.0004); }), () => 0.0022); });
    // arms: index 0 = right hand (screen left when facing the camera)
    [-1, 1].forEach((s, i) => {
      const y = tw * 0.86, a = right.clone().multiplyScalar(Math.cos(y)).addScaledVector(fwd, Math.sin(y)), sh = spine.getPoint(0.84).addScaledVector(a, s * S.shoulder * 0.84 * (0.94 + 0.06 * G)); const given = i ? P.l : P.r;
      const sw = wk !== undefined ? Math.sin(wk) * s * 0.17 : 0, tg = given ? v(given) : sh.clone().addScaledVector(UP, -S.arm * 1.86).addScaledVector(a, s * 0.055).addScaledVector(fwd, 0.05 + sw), pole = a.clone().multiplyScalar(s * (P.elbow ?? 0.55)).addScaledVector(UP, -0.8).addScaledVector(fwd, -0.55), { e, j } = ik(sh, tg, S.arm, pole);
      const sl = S.sleeve, R0 = 0.062 * mix(0.72, 1, clamp((S.arm - 0.15) / 0.1)) * G, wr = 0.026 * mix(0.8, 1.1, clamp((S.arm - 0.15) / 0.1)), full = new THREE.CatmullRomCurve3([sh, sh.clone().lerp(j, 0.6), j.clone().lerp(sh, 0.06).lerp(e, 0.06), j.clone().lerp(e, 0.4), e], false, "centripetal"), part = (from: number, to: number, n: number) => Array.from({ length: n }, (_, k) => full.getPoint(mix(from, to, k / (n - 1))));
      const inn = sh.clone().addScaledVector(a, -s * 0.055).addScaledVector(UP, 0.002); arms[i].tube([inn, ...part(0, sl, 7)], (k) => (k < 0.16 ? Math.sqrt(Math.max(0.0004, 1 - (1 - k / 0.16) ** 2)) : 1) * mix(R0 * 0.9, sl > 0.8 ? wr * 1.55 : R0 * 0.92, k) * (1 + 0.025 * Math.sin(k * 21))); fore[i].tube(part(Math.max(0, sl - 0.12), 1, 7), (k) => mix(R0 * 0.62, wr, k));
      const dir = i ? P.lDir : P.rDir, fd = dir ? v(dir).normalize() : e.clone().sub(j).normalize(), h = hands[i]; h.g.position.copy(e); const m = new THREE.Matrix4(), up = Math.abs(fd.y) > 0.8 ? a.clone().multiplyScalar(s) : UP.clone(); const X = new THREE.Vector3().crossVectors(up, fd).normalize(), Y = new THREE.Vector3().crossVectors(fd, X); m.makeBasis(X, Y, fd); h.g.quaternion.setFromRotationMatrix(m); h.set(i ? P.gripL ?? 0.3 : P.grip ?? 0.3);
      if (!i) sticks.forEach((st, q) => { st.visible = !!P.sticks; if (!P.sticks) return; const tip = v(P.sticks), o = e.clone().addScaledVector(fd, 0.05).addScaledVector(UP, 0.012), side = new THREE.Vector3().crossVectors(tip.clone().sub(o), UP).normalize(), tp = tip.clone().addScaledVector(side, (q - 0.5) * (P.gap ?? 0.012)), dr = tp.clone().sub(o).normalize(), bk = o.clone().addScaledVector(dr, -0.07).addScaledVector(side, (q - 0.5) * 0.016); st.position.copy(bk).add(tp).multiplyScalar(0.5); st.scale.y = bk.distanceTo(tp); st.quaternion.setFromUnitVectors(UP, bk.clone().sub(tp).normalize()); });
    });
    // legs
    [-1, 1].forEach((s, i) => {
      const hp0 = base.clone().addScaledVector(right, s * 0.078 * G * (S.leg / 0.34) ** 0.4).addScaledVector(UP, -0.05 * (S.leg / 0.34)), ph = wk !== undefined ? wk + (s > 0 ? 0 : Math.PI) : 0, st = wk !== undefined ? Math.sin(ph) * 0.2 * (S.leg / 0.34) : 0, lift = wk !== undefined ? Math.max(0, Math.cos(ph)) * 0.07 : 0;
      const ft = v(P.at).addScaledVector(right, s * (sitting ? 0.1 : 0.075) * (S.leg / 0.34) ** 0.4).addScaledVector(fwd, sitting ? (P.feet ?? S.leg * 0.98) : st); const drop = sitting ? Math.max(0, (P.hip ?? S.hip) - S.leg * 1.12 - 0.05) : 0; ft.y += 0.055 + lift + drop;
      const { e, j } = ik(hp0, ft, S.leg, fwd.clone().addScaledVector(UP, sitting ? 0.7 : 0.05).addScaledVector(right, s * 0.08)), full = new THREE.CatmullRomCurve3([hp0, hp0.clone().lerp(j, 0.55), j, j.clone().lerp(e, 0.45), e], false, "centripetal"), K = (S.leg / 0.34) ** 0.55 * G, PL = S.pantLen ?? 0.94;
      legs[i].tube(Array.from({ length: 8 }, (_, k) => full.getPoint((k / 7) * PL)), (k) => mix(0.083, PL < 0.8 ? 0.066 : 0.052, k) * K * (1 + 0.02 * Math.sin(k * 26))); shins[i].tube([full.getPoint(PL - 0.08), full.getPoint((PL + 1) / 2), e.clone().addScaledVector(UP, -0.02)], (k) => mix(PL < 0.8 ? 0.042 : 0.034, 0.026, k) * K);
      const bare = !!P.lie || P.at[1] >= 0.3; feet[i].children[1].visible = feet[i].children[2].visible = !bare; // no sandals on the bed
      feet[i].position.copy(e).addScaledVector(UP, -0.055); feet[i].rotation.set(wk !== undefined ? Math.max(0, -Math.sin(ph)) * 0.4 * (lift > 0 ? 1 : 0.2) : 0, yaw + s * 0.12, 0, "YXZ");
    });
    if (pack) pack.visible = !!P.pack; straps.forEach((l) => (l.mesh.visible = !!P.pack)); if (pack && P.pack) { const c = spine.getPoint(0.62).addScaledVector(fwd, -0.175 * G); pack.position.copy(c); pack.rotation.set(lean, yaw, 0, "YXZ"); straps.forEach((l, i) => { const s = i ? 1 : -1, p = (k: number, f: number, w: number) => spine.getPoint(k).addScaledVector(fwd, f).addScaledVector(right, s * w); l.tube([p(0.86, -0.13, 0.085), p(0.97, -0.02, 0.09), p(0.84, 0.115, 0.1), p(0.6, 0.128, 0.125), p(0.38, 0.05, 0.168), p(0.36, -0.1, 0.13)], () => 0.0125); }); }
  };
  return { root, spec: S, set, headAt };
}

const ADULT = { hip: 0.72, torso: 0.45, arm: 0.245, leg: 0.315, head: 0.98 };
export const CAST = (tex: Record<"floral" | "floralOld" | "floralMid" | "stripe" | "dots" | "check", THREE.Texture>): Record<"mom" | "momOld" | "momMid" | "kid" | "son" | "sonOld" | "dad" | "sis" | "sisOld", Spec> => ({
  mom: { ...ADULT, leg: 0.3, hip: 0.69, torso: 0.43, arm: 0.232, skin: "#e2a981", hair: "bun", hairColor: "#2a1a14", shirt: "#c98", shirtTex: tex.floral, pants: "#b87", pantsTex: tex.floral, sleeve: 0.46, shoulder: 0.158, girth: 0.92, age: 0.35, head: 0.95 },
  momOld: { ...ADULT, leg: 0.293, hip: 0.675, torso: 0.42, arm: 0.23, skin: "#d59d78", hair: "bun", hairColor: "#4a3f3c", grey: 0.85, shirt: "#789", shirtTex: tex.floralOld, pants: "#789", pantsTex: tex.floralOld, sleeve: 0.5, shoulder: 0.152, girth: 0.92, age: 1, head: 0.95 },
  momMid: { ...ADULT, leg: 0.297, hip: 0.685, torso: 0.425, arm: 0.231, skin: "#dca47e", hair: "bun", hairColor: "#33231d", grey: 0.35, shirt: "#a88", shirtTex: tex.floralMid, pants: "#a88", pantsTex: tex.floralMid, sleeve: 0.48, shoulder: 0.156, girth: 0.93, age: 0.7, head: 0.95 },
  dad: { ...ADULT, hip: 0.75, torso: 0.47, arm: 0.26, leg: 0.33, skin: "#c48c64", hair: "short", hairColor: "#2a211d", grey: 0.45, shirt: "#8fa3b0", pants: "#4a443c", sleeve: 0.5, shoulder: 0.192, girth: 1.0, age: 0.95, head: 0.98, mustache: true },
  sonOld: { ...ADULT, hip: 0.76, torso: 0.475, arm: 0.262, leg: 0.335, skin: "#dca27a", hair: "youth", hairColor: "#1d1310", shirt: "#5f7f9c", shirtTex: tex.check, pants: "#3a3f4a", sleeve: 0.46, shoulder: 0.187, girth: 0.96, head: 0.97 },
  sis: { hip: 0.5, torso: 0.345, arm: 0.185, leg: 0.21, head: 0.93, skin: "#e6ad86", hair: "ponytail", hairColor: "#24150f", shirt: "#e6a3b0", shirtTex: tex.dots, pants: "#8a6a94", sleeve: 0.45, shoulder: 0.124, girth: 0.78 },
  sisOld: { ...ADULT, leg: 0.3, hip: 0.695, torso: 0.43, arm: 0.232, skin: "#e0a77f", hair: "ponytail", hairColor: "#24150f", shirt: "#e6a3b0", shirtTex: tex.dots, pants: "#5c6f86", sleeve: 0.48, shoulder: 0.156, girth: 0.9, head: 0.95 },
  kid: { hip: 0.43, torso: 0.315, arm: 0.165, leg: 0.18, head: 0.93, skin: "#e8b088", hair: "boy", hairColor: "#21140f", shirt: "#e9c24a", shirtTex: tex.stripe, pants: "#3f5f86", sleeve: 0.42, pantLen: 0.55, shoulder: 0.118, girth: 0.78 },
  son: { ...ADULT, hip: 0.76, torso: 0.475, arm: 0.262, leg: 0.335, skin: "#dca27a", hair: "youth", hairColor: "#1d1310", shirt: "#e8e6df", pants: "#38455c", sleeve: 0.44, shoulder: 0.185, girth: 0.94, head: 0.97, backpack: "#4a6a5a" },
});
