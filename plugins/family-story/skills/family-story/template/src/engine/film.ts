// Film model: spoken lines with measured timing + a list of cuts written as code. pose(frame) is a pure function.
import * as THREE from "three";
import { caps, clamp, mix, setMode, skin, smooth } from "./mats";
import { buildPerson, CAST, type Person, type Pose, type Spec, type V3 } from "./person";
import { kitchen, yard, type Kitchen, type Look, type Yard } from "./sets";
import { envLevel, setEnv, fishHead, fishSteak, glassCup, greens, lathe, plate, riceBowl, sticksFlat, stool, table } from "./props";
import { CLOTH } from "./tex";
import * as B from "./bedroom";
import type { Bedroom } from "./bedroom";
export const FPS = 24;
export type Line = { who: string; text: string; /** null = draft without a voice */ file: string | null; durationSec: number; tail: number; starts: number[]; mouth: number[] };
/** Changes to a built-in character, or a new one made from `base`: { "neighbour": { "base": "dad", "shirt": "#7a5a48", "mustache": false } } */
export type CastChange = Partial<Omit<Spec, "shirtTex" | "pantsTex">> & { base?: string };
export type FilmData = { id: string; shots: string; lang: string; title: string; hook?: string; end?: string; credit?: string; cast?: Record<string, CastChange>; lines: Line[]; music: string | null };
export type Cam = { from: V3; to?: V3; at: V3; atTo?: V3; fov?: number; dof?: number; roll?: number };
export type Ctx = { t: number; u: number; d: number; T: number; lang: string; /** 0..1 mouth of the speaking character */ open: number; /** seconds (inside this cut) at which a word of the line starts; nth = 0 is its first occurrence */ w: (word: string, nth?: number) => number };
export type Cut = { line: number; /** the cut starts on this word of the line ([word, 1] = its second occurrence) or after this many seconds; default = start of the line */ on?: string | [string, number] | number; set: "kitchen" | "yard" | "bedroom"; look: Look; cam: Cam | ((c: Ctx) => Cam); act: (c: Ctx, W: World) => void; lamp?: number; /** camera distance multiplier */ far?: number; /** moves the small point light (fridge...) */ light?: (p: THREE.PointLight, c: Ctx) => void; /** white veil: memory, camera flash */ veil?: (c: Ctx) => number };
const PROPS = (lang: "vi" | "en") => ({
  bowlA: () => riceBowl(1), bowlB: () => riceBowl(0.8), bowlC: () => riceBowl(0.9), bowlEmpty: () => riceBowl(0), held: () => fishSteak(1.35), greens, cup: glassCup, cup2: glassCup, sticks1: sticksFlat, sticks2: sticksFlat,
  headPlate: () => { const h = plate(0.115, true, 7), q = fishHead(); q.position.set(-0.012, 0.012, 0); q.rotation.y = 0.5; h.add(q); return h; },
  cover: () => { const c = riceBowl(0); c.rotation.x = Math.PI; c.scale.setScalar(1.75); const g = new THREE.Group(); g.add(c); c.position.y = 0.13; return g; },
  bike: () => { const m = B.motorbike(); m.g.userData.roll = m.roll; return m.g; }, phone: B.phone, notebook: B.notebook, bag: B.bag, award: () => B.award(lang), money: () => B.money(lang), shards: B.shards, tet: B.tet, stoolA: () => stool("#c2413a"), stoolB: () => stool("#3f74a6"), sideTable: () => { const t = table(0.62, 0.42, 0.42); return t; }, tea: () => { const g = new THREE.Group(); g.add(lathe([[0, 0], [0.045, 0], [0.066, 0.04], [0.05, 0.085], [0.02, 0.1], [0, 0.1]], skin("#7a4a35", { rough: 0.35 }), 28)); const s = caps(0.009, 0.05, skin("#7a4a35", { rough: 0.35 })); s.position.set(0.072, 0.055, 0); s.rotation.z = -0.8; g.add(s); return g; },
  testA: () => B.testPaper("3", 2), testB: () => B.testPaper("4", 5), testC: () => B.testPaper("3", 2, true), testD: () => B.testPaper("4", 5, true), testE: () => B.testPaper("2", 8, true), testF: () => B.testPaper("4", 11, true),
  fish: () => { const f = plate(0.155, true); for (const [i, [x, z, k, r]] of [[-0.055, 0.02, 1.0, 0.3], [0.05, -0.028, 1.35, -0.4], [0.045, 0.062, 0.95, 1.7]].entries()) { const s = fishSteak(k); s.position.set(x, 0.014, z); s.rotation.y = r; s.name = `steak${i}`; f.add(s); } return f; },
});
export type PropName = keyof ReturnType<typeof PROPS>;
export type World = { K: Kitchen; Y: Yard; R: Bedroom; person: (id: string, p: Pose) => Person; put: (n: PropName, at: V3, ry?: number, tilt?: number) => THREE.Object3D; steaks: (n: number) => void; steam: (at: V3 | null, k?: number) => void; };
export const S = (t: number, a: number, b: number) => smooth((t - a) / Math.max(0.001, b - a));
export const L3 = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

const lineFrames = (l: Line) => Math.round((l.durationSec + l.tail) * FPS);
export const filmFrames = (d: FilmData) => d.lines.reduce((a, l) => a + lineFrames(l), 0);
export const lineStarts = (d: FilmData) => { let a = 0; return d.lines.map((l) => { const s = a; a += lineFrames(l); return s; }); };
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}']/gu, "").replace(/^'+|'+$/g, "");
export const wordAt = (d: FilmData, line: number, word: string, nth = 0) => {
  const ws = d.lines[line].text.split(/\s+/).map(norm), k = norm(word); let i = -1;
  for (let n = 0; n <= nth; n++) { i = ws.indexOf(k, i + 1); if (i < 0) throw new Error(`"${word}" (occurrence ${nth}) is not a word of line ${line}: ${d.lines[line].text}`); }
  return d.lines[line].starts[i];
};

type Rig = { spotAt?: [V3, V3]; key: [string, number, V3]; spot: [string, number]; hemi: [string, string, number]; rim: [string, number, V3]; pt: [string, number, V3]; exp: number; env: number; bg: string; tint: string };
const LOOK: Record<Look, Rig> = {
  porch: { key: ["#7f97d8", 0.75, [-4, 6, 7]], spot: ["#ffc27a", 9], spotAt: [[0.1, 2.3, 1.35], [0.2, 0, 1.6]], hemi: ["#4a5f98", "#2c2a30", 0.5], rim: ["#8fa6e8", 0.55, [5, 3, 6]], pt: ["#ffbf80", 0.6, [0.3, 1.0, 3.0]], exp: 1.05, env: 0.1, bg: "#101a30", tint: "rgba(40,60,130,.10)" },
  dark: { key: ["#8099d6", 0.85, [2.6, 3.2, -0.6]], spot: ["#ffb066", 0], hemi: ["#5268a4", "#2c2830", 0.55], rim: ["#7f97dd", 0.35, [3, 2.4, 1.5]], pt: ["#ffb066", 1.3, [-1.35, 0.35, 1.0]], exp: 1.08, env: 0.12, bg: "#0c1120", tint: "rgba(40,60,130,.10)" },
  lamp: { key: ["#8ea2d4", 0.4, [-1.5, 3, 4]], spot: ["#ffcb8c", 6.5], spotAt: [[0.95, 1.95, -0.75], [0.75, 0.3, -1.0]], hemi: ["#6f78a0", "#4a382e", 0.5], rim: ["#8298d8", 0.5, [-3, 3, -0.5]], pt: ["#ffc286", 0.7, [0.75, 1.0, -0.3]], exp: 1.02, env: 0.16, bg: "#1a1c26", tint: "rgba(255,160,80,.05)" },
  day: { key: ["#fff1d6", 1.7, [-0.6, 3.2, 3.8]], spot: ["#fff0d2", 3.2], spotAt: [[0.9, 2.45, -1.2], [0.7, 0, 0.4]], hemi: ["#e6eefc", "#b89c7c", 0.85], rim: ["#ffe9c8", 0.7, [3, 3, -1]], pt: ["#ffe9c8", 0.4, [0.4, 1.2, 0.8]], exp: 1.0, env: 0.3, bg: "#d9dccb", tint: "rgba(255,230,170,.10)" },
  dawn: { key: ["#b9c2f0", 0.9, [2.6, 3.2, -0.6]], spot: ["#ffcfa0", 2.4], spotAt: [[1.0, 2.4, -1.4], [-1.0, 0.4, -1.0]], hemi: ["#9aa4d0", "#5a4a48", 0.7], rim: ["#ffc49a", 0.5, [3, 2.4, 1.5]], pt: ["#ffb98a", 0.25, [-0.6, 1.4, 0.2]], exp: 1.04, env: 0.18, bg: "#3a3f5c", tint: "rgba(255,170,130,.10)" },
  memory: { key: ["#fff0cf", 1.6, [2.6, 3.0, 4.4]], spot: ["#fff0d6", 4], hemi: ["#fff4de", "#c9b49a", 0.95], rim: ["#fff0d0", 0.8, [-3, 3, -2]], pt: ["#ffffff", 0.3, [0, 0.95, 0.9]], exp: 1.12, env: 0.35, bg: "#e9e0c8", tint: "rgba(255,245,215,.35)" },
  dinner: { key: ["#ffb47a", 1.5, [2.6, 3.0, 4.4]], spot: ["#ffcf94", 7], hemi: ["#ffe3c0", "#b58561", 0.62], rim: ["#ffc79a", 0.9, [-3, 3, -2]], pt: ["#ffb070", 0.5, [0, 0.95, 0.9]], exp: 1.02, env: 0.3, bg: "#c9b48f", tint: "rgba(255,170,90,.10)" },
  late: { key: ["#93a6d2", 0.5, [3, 3.2, 4]], spot: ["#ffc684", 7.5], hemi: ["#6f7ba6", "#4c3a30", 0.42], rim: ["#7f9be0", 0.6, [-3, 3, -2]], pt: ["#ffb070", 0.45, [0, 0.95, 0.9]], exp: 1.0, env: 0.16, bg: "#1a1c26", tint: "rgba(255,160,80,.05)" },
  night: { key: ["#7089c8", 0.42, [3, 3.2, 4]], spot: ["#ffc88a", 8], hemi: ["#3f5288", "#2a2220", 0.3], rim: ["#6f90e8", 0.55, [-3, 3, -2]], pt: ["#ffb880", 0.75, [0, 0.92, 0.75]], exp: 1.0, env: 0.09, bg: "#0d111c", tint: "rgba(40,60,130,.10)" },
  hall: { key: ["#5674c0", 0.3, [6, 3, 1.5]], spot: ["#ffbd74", 9], hemi: ["#3a4f8a", "#1c1a20", 0.34], rim: ["#6f90e8", 0.4, [6, 3, 0]], pt: ["#ffd3a4", 1.7, [1.25, 1.5, 0.8]], exp: 1.05, env: 0.07, bg: "#0a0e18", tint: "rgba(40,60,130,.12)" },
  morning: { key: ["#fff0cf", 2.9, [-5, 5.5, 8]], spot: ["#ffffff", 0], hemi: ["#d6e8ff", "#c2a878", 0.95], rim: ["#ffe9c2", 0.9, [-4, 4, 9]], pt: ["#ffffff", 0, [0, 1, 1]], exp: 0.98, env: 0.35, bg: "#bcd9e6", tint: "rgba(255,230,170,.10)" },
  evening: { key: ["#ffb068", 2.9, [5.5, 3.2, 8]], spot: ["#ffffff", 0], hemi: ["#f2c0b8", "#a87f5c", 0.8], rim: ["#ff9f7a", 0.7, [-5, 3, 5]], pt: ["#ffbb6a", 1.4, [0, 1.6, 0.5]], exp: 1.0, env: 0.3, bg: "#e0a07a", tint: "rgba(255,130,70,.14)" },
  dusk: { key: ["#7f95d0", 0.7, [5, 5, 7]], spot: ["#ffffff", 0], hemi: ["#54689c", "#3a3230", 0.55], rim: ["#8fa6e0", 0.5, [-5, 3, 5]], pt: ["#ffbb6a", 3.0, [0, 1.7, 0.6]], exp: 1.05, env: 0.12, bg: "#26365a", tint: "rgba(40,60,130,.12)" },
};

export type Film = { scene: THREE.Scene; camera: THREE.PerspectiveCamera; far: THREE.Object3D[]; near: THREE.Object3D[]; pose: (f: number) => { veil: number; dof: number; exposure: number; tint: string; cut: number } };
export function buildFilm(d: FilmData, cuts: Cut[], aspect: number, env: THREE.Texture): Film {
  setMode("final"); const scene = new THREE.Scene(); setEnv(env); const camera = new THREE.PerspectiveCamera(30, aspect, 0.05, 90);
  const used = new Set(cuts.map((c) => c.set)), K = kitchen(), Y = used.has("yard") ? yard() : ({ g: new THREE.Group(), near: new THREE.Group(), sky: () => {} } as unknown as Yard), R = used.has("bedroom") ? B.bedroom(d.lang === "vi" ? "vi" : "en") : ({ g: new THREE.Group(), near: new THREE.Group(), sky: () => {} } as unknown as Bedroom), lang: "vi" | "en" = d.lang === "vi" ? "vi" : "en", makers = PROPS(lang), props = new THREE.Group(), folk = new THREE.Group(); scene.add(K.g, Y.g, R.g, props, folk);
  const specs: Record<string, Spec> = CAST(CLOTH()), people = new Map<string, Person>();
  for (const [id, { base, ...c }] of Object.entries(d.cast ?? {})) { const from = specs[base ?? id]; if (!from) throw new Error(`cast "${id}": unknown base "${base ?? id}"`); specs[id] = { ...from, ...(c.shirt ? { shirtTex: undefined } : {}), ...(c.pants ? { pantsTex: undefined } : {}), ...c }; }
  let level = 0.2; const P = new Map<PropName, THREE.Object3D>(), get = (n: PropName) => { let o = P.get(n); if (!o) { o = makers[n](); P.set(n, o); props.add(o); setEnv(env); envLevel(level); } return o; };
  // lights: always the same set, so shaders never recompile at a cut
  const key = new THREE.DirectionalLight(), spot = new THREE.SpotLight("#fff", 1, 7, 1.12, 0.75, 1.25), hemi = new THREE.HemisphereLight(), fill = new THREE.AmbientLight("#eef0ff"), rim = new THREE.DirectionalLight(), pt = new THREE.PointLight("#fff", 1, 6, 1.6);
  key.castShadow = spot.castShadow = true; key.shadow.mapSize.set(1536, 1536); key.shadow.radius = 5; key.shadow.normalBias = 0.02; key.shadow.bias = -0.0003; spot.shadow.mapSize.set(1536, 1536); spot.shadow.radius = 6; spot.shadow.normalBias = 0.015; spot.shadow.bias = -0.0006; spot.shadow.camera.near = 0.12; spot.shadow.camera.far = 7; spot.position.set(0, 1.87, -0.12); spot.target.position.set(0, 0, -0.12); scene.add(fill, key, key.target, spot, spot.target, hemi, rim, pt);
  const starts = lineStarts(d), total = filmFrames(d), at = cuts.map((c) => starts[c.line] + (c.on === undefined ? 0 : typeof c.on === "number" ? Math.round(c.on * FPS) : Math.max(0, Math.round((typeof c.on === "string" ? wordAt(d, c.line, c.on) : wordAt(d, c.line, ...c.on)) * FPS) - 2)));
  for (let i = 1; i < at.length; i++) if (at[i] <= at[i - 1]) throw new Error(`shot ${i} (line ${cuts[i].line}) does not start after shot ${i - 1}`);
  console.log("SHOTS " + JSON.stringify(at)); // read by scripts/look.mjs
  const steamAt = { v: null as V3 | null, k: 1 };
  const W: World = { K, Y, R, person: (id, p) => { let q = people.get(id); if (!q) { if (!specs[id]) throw new Error(`unknown character "${id}"`); q = buildPerson(specs[id]); people.set(id, q); folk.add(q.root); } q.root.visible = true; q.set(p, now); return q; }, put: (n, a, ry = 0, tilt = 0) => { const o = get(n); o.visible = true; o.position.set(...a); o.rotation.set(tilt, ry, 0, "YXZ"); return o; }, steaks: (n) => get("fish").children.forEach((s) => { if (s.name.startsWith("steak")) s.visible = n === 3 || (n === 2 && s.name !== "steak1"); }), steam: (a, k = 1) => { steamAt.v = a; steamAt.k = k; } };
  let now = 0;
  const pose = (f: number) => {
    let i = 0; while (i + 1 < cuts.length && at[i + 1] <= f) i++; const c = cuts[i], end = i + 1 < cuts.length ? at[i + 1] : total, ln = d.lines[c.line], t = (f - at[i]) / FPS, D = (end - at[i]) / FPS, lf = f - starts[c.line]; now = f / FPS;
    const mf = Math.round((lf / FPS) * 30), open = mf < ln.mouth.length ? ln.mouth[mf] / 100 : 0, ctx: Ctx = { t, u: clamp(t / D), d: D, T: now, lang: d.lang, open, w: (word, n) => wordAt(d, c.line, word, n) - (at[i] - starts[c.line]) / FPS };
    people.forEach((p) => (p.root.visible = false)); P.forEach((o) => (o.visible = false)); if (P.has("fish")) W.steaks(3); steamAt.v = null; K.fridge.open(0); K.g.visible = c.set === "kitchen"; Y.g.visible = c.set === "yard"; R.g.visible = c.set === "bedroom"; (c.set === "kitchen" ? K : c.set === "yard" ? Y : R).sky(c.look); if (c.set === "bedroom") { R.tent.visible = R.quilt.visible = R.quiltDay.visible = false; R.shadows.forEach((q) => (q.visible = false)); R.drawer(0); R.inDrawer.visible = false; R.door(0); R.lamp(c.look === "lamp"); } spot.shadow.autoUpdate = LOOK[c.look].spot[1] > 0 && (c.lamp ?? 1) > 0;
    const Q = LOOK[c.look], lamp = c.lamp ?? 1; key.color.set(Q.key[0]); key.intensity = Q.key[1]; key.position.set(...Q.key[2]); const sz = c.set === "yard" ? 6 : 2.7; if (key.shadow.camera.right !== sz) { Object.assign(key.shadow.camera, { left: -sz, right: sz, top: sz, bottom: -sz, near: 0.5, far: 24 }); key.shadow.camera.updateProjectionMatrix(); } key.target.position.set(0, 0.6, c.set === "yard" ? 3 : 0); if (c.set === "yard") key.position.z += 3;
    { const [sp, st] = Q.spotAt ?? [[0, 1.87, -0.12], [0, 0, -0.12]]; spot.position.set(...sp); spot.target.position.set(...st); } spot.color.set(Q.spot[0]); spot.intensity = Q.spot[1] * lamp; (K.bulb as THREE.Mesh).visible = true; ((K.bulb as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set("#ffe9b8").multiplyScalar(lamp > 0 ? 1.7 : 0.25); hemi.color.set(Q.hemi[0]); hemi.groundColor.set(Q.hemi[1]); hemi.intensity = Q.hemi[2]; rim.color.set(Q.rim[0]); rim.intensity = Q.rim[1]; rim.position.set(...Q.rim[2]); pt.color.set(Q.pt[0]); pt.intensity = Q.pt[1] * (c.set === "kitchen" ? lamp : 1); pt.position.set(...Q.pt[2]); fill.intensity = Q.env * 2.1; envLevel((level = Q.env)); scene.background = new THREE.Color(Q.bg);
    c.light?.(pt, ctx); c.act(ctx, W);
    K.steam.children.forEach((s, k) => { const q = steamAt.v; s.visible = !!q && c.set === "kitchen"; if (!q) return; const a = (now * 0.32 + k / 10) % 1, sp = s as THREE.Sprite; sp.position.set(q[0] + Math.sin(k * 2.3 + now * 0.7) * 0.03 * (0.4 + a), q[1] + 0.03 + a * 0.24, q[2] + Math.cos(k * 1.7) * 0.03); sp.scale.setScalar(0.05 + a * 0.12); sp.material.opacity = Math.sin(a * Math.PI) * 0.16 * steamAt.k; });
    const cam = typeof c.cam === "function" ? c.cam(ctx) : c.cam, k = ctx.u * 0.65 + smooth(ctx.u) * 0.35, a = L3(cam.at, cam.atTo ?? cam.at, k), p = L3(a, L3(cam.from, cam.to ?? cam.from, k), c.far ?? 1); camera.position.set(p[0] + Math.sin(now * 0.8) * 0.004, p[1] + Math.sin(now * 1.1 + 1) * 0.004, p[2]); camera.fov = cam.fov ?? 30; camera.up.set(cam.roll ?? 0, 1, 0); camera.lookAt(...a); camera.updateProjectionMatrix();
    return { dof: cam.dof ?? 0, exposure: Q.exp, tint: Q.tint, cut: i, veil: c.veil?.(ctx) ?? 0 };
  };
  return { scene, camera, far: [...R.g.children.filter((o) => o !== R.near), ...K.g.children.filter((o) => o !== K.near), ...Y.g.children.filter((o) => o !== Y.near)], near: [R.near, K.near, Y.near, props, folk], pose };
}
