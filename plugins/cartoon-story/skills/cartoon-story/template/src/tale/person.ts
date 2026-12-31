// One storybook person. Feet at 0,0; about 560 units tall; y goes up as negative. Everything a person can be is in `Person`, everything
// a person can do at one moment is in `Pose`; acts.ts turns the story into poses.
import { blob, box, canvas, clamp, curve, ell, lerp, line, lin, mix, paint, poly, reach, rgba, stroke, tube, type C, type V } from "./kit";
import { beardAgain, chinOf, hairBack, hairFar, hairFront, hairNear, hat, skull, wrapHead, type FaceShape } from "./head";
import { item, twoHanded, type Item } from "./items";

export type Face = { brow: number; tilt: number; lid: number; under: number; smile: number; open: number; wide: number; blush: number; look: V };
const F = (brow: number, tilt: number, lid: number, under: number, smile: number, open: number, wide: number, blush = 0.35): Face => ({ brow, tilt, lid, under, smile, open, wide, blush, look: [0, 0] });
export const FACES = {
  calm: F(0, 0, 0.88, 0, 0.25, 0, 0.8), happy: F(0.35, 0.1, 0.9, 0.35, 1, 0.35, 1, 0.6), smile: F(0.25, 0.1, 0.88, 0.25, 0.9, 0, 0.95, 0.5), sly: F(0.1, -0.35, 0.62, 0.3, 0.75, 0, 0.9), bored: F(0.25, 0.25, 0.42, 0, -0.55, 0, 0.75),
  angry: F(-0.7, -1, 0.75, 0.25, -0.8, 0.25, 0.95), furious: F(-0.9, -1.3, 1, 0.3, -0.7, 0.75, 1.15, 0.9), disgust: F(-0.35, -0.5, 0.45, 0.4, -0.9, 0.12, 0.8), shock: F(1.1, 0.2, 1.25, 0, -0.2, 1, 0.72), wow: F(1, 0.2, 1.18, 0, 0.7, 0.8, 0.85, 0.6),
  bliss: F(0.6, 0.35, 0.02, 0.2, 0.9, 0.15, 0.9, 0.9), sad: F(0.35, 0.95, 0.62, 0, -0.75, 0, 0.7), cry: F(0.5, 1.1, 0.12, 0.3, -0.9, 0.6, 0.95, 0.7), scared: F(0.9, 0.9, 1.2, 0, -0.6, 0.35, 0.9, 0.1), giggle: F(0.4, 0.3, 0.04, 0.5, 1, 0.3, 0.8, 0.9), laugh: F(0.6, 0.2, 0.04, 0.5, 1, 1, 1.12, 0.9),
  think: F(0.25, -0.3, 0.7, 0.1, -0.25, 0, 0.6), proud: F(0.5, 0, 0.5, 0.1, 0.7, 0, 0.8, 0.5), worry: F(0.3, 0.8, 0.95, 0, -0.45, 0, 0.7), tired: F(0.1, 0.5, 0.35, 0.1, -0.3, 0, 0.7), sleep: F(0.1, 0.2, 0, 0, 0.1, 0.05, 0.6),
} satisfies Record<string, Face>;
export type FaceId = keyof typeof FACES;
export function mixFace(a: Face, b: Face, t: number): Face { const m = (k: Exclude<keyof Face, "look">) => lerp(a[k], b[k], t); return { brow: m("brow"), tilt: m("tilt"), lid: m("lid"), under: m("under"), smile: m("smile"), open: m("open"), wide: m("wide"), blush: m("blush"), look: [lerp(a.look[0], b.look[0], t), lerp(a.look[1], b.look[1], t)] }; }

export type HairStyle = "short" | "crew" | "parted" | "messy" | "spiky" | "curly" | "topknot" | "bun" | "bob" | "bangs" | "long" | "pony" | "pigtails" | "braid" | "horseshoe" | "none";
export type Hat = "none" | "turban" | "sultan" | "lord" | "official" | "wrap" | "nonla" | "straw" | "cowboy" | "tophat" | "crown" | "tiara" | "wizard" | "cap" | "police" | "helmet" | "horned" | "kabuto" | "scarf" | "hood" | "chef" | "beret" | "headband" | "flower" | "bow" | "nemes";
export type Top = {
  color: string; trim: string; inner?: string;
  collar: "cross" | "round" | "open" | "shirt" | "tee" | "suit" | "vneck" | "high";
  pat?: "none" | "cloud" | "dots" | "stripes" | "check" | "flowers" | "patches" | "mail";
  sleeve: "wide" | "slim" | "short" | "none";
  /** robe to the ankles */ long?: boolean; /** skirt below the waist, in this colour */ skirt?: string; /** dress slit at the sides over trousers, like an ao dai */ slit?: boolean;
  sash?: string; belt?: string; apron?: string; cape?: string; /** knotted scarf at the neck */ scarf?: string; tie?: string; /** white coat, jacket or waistcoat worn open over the top */ coat?: string; buttons?: string; straps?: string; plate?: string;
};
export type Person = {
  name?: { en: string; vi: string }; skin: string; hair: string; age?: number; fem?: boolean; /** child: bigger head and eyes, shorter body */ kid?: boolean; /** 0..1.2 */ belly?: number; /** shoulder width, 1 = normal */ broad?: number; tall?: number; head?: number;
  face?: FaceShape; nose?: "small" | "button" | "big" | "hook" | "flat"; eye?: number; iris?: string; lips?: string; brows?: number; mark?: "stubble" | "freckles" | "scar" | "mole" | "patch" | "paint"; glasses?: "round" | "square" | "dark"; earring?: string; /** a missing tooth */ gap?: boolean;
  style?: HairStyle; ribbon?: string; hat?: Hat; hatColor?: string; hatTrim?: string; beard?: "goatee" | "lord" | "full" | "long" | "moustache" | "handlebar"; beardColor?: string;
  top: Top; pants: string; shoes: string; boots?: boolean;
};
export type HandShape = "rest" | "open" | "fist" | "point" | "hold";
export type Pose = {
  /** -1 looks left, 0 at us, 1 right */ turn: number; lean: number; nod: number; roll: number; bob: number; crouch: number;
  /** hand goals in the person's own units */ L: V; R: V; hl: HandShape; hr: HandShape; al?: number; ar?: number; /** which way the elbow bends: 1, -1, or 9 = away from the body */ el?: number; er?: number;
  fl: V; fr: V; face: Face; /** how far the mouth is open, 0..1 */ talk: number; /** 1 = lips pushed forward (o, u) */ round?: number; blink: number; legs: boolean; front?: "L" | "R" | "both" | "none"; cheek?: number; /** closes one eye */ wink?: number;
  /** 0 stands, 1 sits */ sit?: number; /** 1 = on the knees */ kneel?: number; /** hair, cape and hem lag behind */ sway?: number; /** seconds of crying */ tears?: number;
  /** a thing in the hand, or in both */ il?: Item; ir?: Item; both?: Item; label?: string[];
};
export const REST: Pose = { turn: 0.5, lean: 0, nod: 0, roll: 0, bob: 0, crouch: 0, L: [-84, -172], R: [84, -172], hl: "rest", hr: "rest", fl: [-34, 0], fr: [34, 0], face: FACES.calm, talk: 0, blink: 0, legs: true };
const UP = 92, LOW = 88, SH = -352, HIP = -178;

export function hand(c: C, at: V, ang: number, shape: HandShape, skin: string, flip: number) {
  c.save(); c.translate(...at); c.rotate(ang); c.scale(1, flip);
  const f = (x: number, y: number, r: number, l: number, w = 11) => { c.save(); c.translate(x, y); c.rotate(r); paint(c, box(0, -w / 2, l, w, w / 2), skin, { lw: 2.4, shade: 0.18, dx: 0, dy: -4 }); c.restore(); };
  if (shape === "open") { f(14, -13, -0.42, 27); f(20, -5, -0.13, 31); f(20, 4, 0.12, 30); f(15, 12, 0.36, 25); }
  if (shape === "point") f(14, -9, -0.04, 38);
  if (shape === "rest") { f(14, -8, 0.16, 22); f(16, 0, 0.26, 21); f(13, 8, 0.38, 18); }
  paint(c, blob([-10, -12], [8, -17], [23, -10], [25, 7], [10, 17], [-10, 12]), skin, { lw: 2.6, shade: 0.2, dx: 4, dy: -5 });
  if (shape === "fist" || shape === "hold" || shape === "point") for (const y of [-7, 1, 9]) stroke(c, curve([13, y - 3], [24, y]), line(skin), 2, 0.75);
  if (shape === "open") f(2, -12, -1.15, 23, 12); else f(4, -11, -0.35, 21, 12);
  c.restore();
}

function clouds(c: C, col: string, a: number) { // round brocade medals with a curl, and small dots between them
  for (let j = 0; j < 6; j++) for (let i = -2; i < 4; i++) { const x = i * 78 + (j % 2) * 39 - 26, y = -340 + j * 66; stroke(c, ell(x, y, 17), col, 3, a); const s = new Path2D(); for (let u = 0; u <= 22; u++) { const g = u * 0.42 + i, r = 11.5 - u * 0.48; u ? s.lineTo(x + Math.cos(g) * r, y + Math.sin(g) * r) : s.moveTo(x + Math.cos(g) * r, y + Math.sin(g) * r); } stroke(c, s, col, 2.8, a); c.fillStyle = rgba(col, a); for (const [u, v] of [[39, 0], [0, 33]]) c.fill(ell(x + u, y + v, 3)); } }
function cloth(c: C, T: Top) {
  if (T.pat === "cloud") clouds(c, T.trim, 0.55);
  if (T.pat === "dots") for (let j = 0; j < 12; j++) for (let i = -5; i < 6; i++) { c.fillStyle = rgba(T.trim, 0.8); c.fill(ell(i * 30 + (j % 2) * 15, -360 + j * 30, 3.8)); }
  if (T.pat === "stripes") for (let j = 0; j < 14; j++) stroke(c, curve([-140, -356 + j * 25], [0, -348 + j * 25], [140, -356 + j * 25]), T.trim, 9, 0.85);
  if (T.pat === "check") { for (let j = 0; j < 14; j++) stroke(c, curve([-150, -360 + j * 27], [150, -360 + j * 27]), T.trim, 8, 0.4); for (let i = -5; i < 6; i++) stroke(c, curve([i * 27, -380], [i * 27, 0]), T.trim, 8, 0.4); }
  if (T.pat === "flowers") for (let j = 0; j < 6; j++) for (let i = -2; i < 3; i++) { const x = i * 58 + (j % 2) * 29, y = -330 + j * 52; c.fillStyle = rgba(T.trim, 0.95); for (let k = 0; k < 5; k++) c.fill(ell(x + Math.cos(k * 1.257) * 6.4, y + Math.sin(k * 1.257) * 6.4, 5)); c.fillStyle = "#ffe08a"; c.fill(ell(x, y, 3.6)); }
  if (T.pat === "patches") for (const [x, y, r, col] of [[-34, -262, 0.1, 0.35], [30, -196, -0.12, 0.6], [-20, -120, 0.08, 0.2], [44, -300, 0.2, 0.5]]) { c.save(); c.translate(x, y); c.rotate(r); paint(c, box(-17, -17, 34, 34, 3), mix(T.color, T.trim, col), { lw: 0, shade: 0 }); const st = box(-17, -17, 34, 34, 3); c.setLineDash([6, 5]); stroke(c, st, line(T.color), 2.4, 0.8); c.setLineDash([]); c.restore(); }
  if (T.pat === "mail") for (let j = 0; j < 22; j++) for (let i = -9; i < 10; i++) stroke(c, curve([i * 16 + (j % 2) * 8 - 7, -370 + j * 13], [i * 16 + (j % 2) * 8, -363 + j * 13], [i * 16 + (j % 2) * 8 + 7, -370 + j * 13]), T.trim, 2.6, 0.55);
}

/** everything that was out of reach or bent badly in the last drawing, for the check tool */
export const faults: string[] = [];

export type Extra = { behind?: (c: C) => void; /** in front of the body, behind the near hands: something long in the fist */ mid?: (c: C) => void; /** in front of the sleeves, with the fingers on top: a jar, a tray, a bowl */ held?: (c: C) => void; front?: (c: C) => void };
/** middle of the head in the person's own units, for marks above it */
export function headOf(p: Person, q: Pose): V { const r = (q.lean * Math.PI) / 180, hd = p.head ?? (p.kid ? 1.3 : 1), y0 = q.bob + q.crouch + (q.sit ?? 0) * 92 + (q.kneel ?? 0) * 104, x = q.turn * 14, y = SH - 92 - HIP - (hd - 1) * chinOf(p); return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r) + HIP + y0]; }

function body(c: C, p: Person, q: Pose, extra: Extra = {}) {
  const again: (() => void)[] = [];
  const t = q.turn, s = Math.sign(t) || 1, a = Math.abs(t), B = p.belly ?? 0, T = p.top, sit = q.sit ?? 0, kn = q.kneel ?? 0, y0 = q.bob + q.crouch + sit * 92 + kn * 104, shw = (p.fem ? 50 : 58) * (p.broad ?? 1) * (1 - a * 0.14) + B * 8, sway = q.sway ?? 0;
  const lean = (v: V): V => { const r = (q.lean * Math.PI) / 180, x = v[0], y = v[1] - HIP; return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r) + HIP + y0]; };
  const S = { L: lean([-shw + 7 + t * 4, SH + 25]), R: lean([shw - 7 + t * 4, SH + 25]) }, nk = lean([t * 8, SH - 6]), hd = p.head ?? (p.kid ? 1.3 : 1), hc = headOf(p, q); hc[1] += q.nod * 0.5;
  const face = (f: () => void) => { c.save(); c.translate(...hc); c.rotate(((q.roll + q.lean * 0.35) * Math.PI) / 180); c.scale(hd, hd); c.translate(0, q.nod * 0.25); f(); c.restore(); };
  if (T.cape) { const w = sway * 1.4, b = -30; paint(c, blob([...lean([-shw + 4, SH + 6])], [...lean([shw - 4, SH + 6])], [shw + 26 - s * a * 26 + w * 0.5, -210 + y0], [shw + 44 - s * a * 40 + w, b], [0 - s * a * 30 + w, b + 12], [-shw - 44 - s * a * 40 + w, b], [-shw - 26 - s * a * 26 + w * 0.5, -210 + y0]), T.cape, { shade: 0.35 }); }
  face(() => hairFar(c, p, q));
  // legs
  const skirt = T.skirt ?? (T.long ? T.color : undefined), bare = p.pants === p.skin;
  if (q.legs) for (const k of (s > 0 ? ["fr", "fl"] : ["fl", "fr"]) as ("fl" | "fr")[]) {
    const f = q[k], side = k === "fl" ? -1 : 1, hp: V = [side * 24 * (1 - sit * 0.4), HIP + 6 + y0], seat: V = [s * (72 + side * s * 10), f[1]], back: V = [-s * (58 - side * 8), -2], g: V = [lerp(lerp(f[0], seat[0], sit), back[0], kn), lerp(f[1], back[1], kn)], r = reach(hp, [g[0], g[1] - 20], 79, 78, -s); if (r.miss > 34) faults.push(`${k} foot out of reach by ${Math.round(r.miss)}`);
    tube(c, hp, r.j, r.e, p.fem ? [52, 42, 34] : [58, 50, 44], p.pants, { flat: true }); const e = r.e, z = p.shoes, tip = kn > 0.5 ? -0.5 : 0;
    if (p.boots) tube(c, [lerp(r.j[0], e[0], 0.35), lerp(r.j[1], e[1], 0.35)], [lerp(r.j[0], e[0], 0.7), lerp(r.j[1], e[1], 0.7)], [e[0], e[1] + 4], [54, 50, 46], z, { flat: true });
    c.save(); c.translate(...e); c.rotate(s * tip * -1.6); paint(c, blob([-s * 18, -6], [s * 10, -7], [s * 34, 8], [s * 38, 19], [-s * 18, 20]), z, { shade: 0.3 }); if (z !== p.skin && !p.boots && bare) stroke(c, curve([-s * 4, -6], [s * 10, 6]), line(z), 3, 0.5); c.restore();
  }
  const sleeveW: [number, number, number] = T.sleeve === "wide" ? [52, 58, 74] : T.sleeve === "slim" ? [48, 42, 34] : [40, 34, 27], outer = T.coat ?? T.color, trimS = T.coat ? line(T.coat) : T.trim;
  const arm = (k: "L" | "R") => {
    const goal: V = [q[k][0], q[k][1] + y0], auto = [1, -1].map((x) => reach(S[k], goal, UP, LOW, x)), hang = goal[1] > S[k][1] + 120, pick = hang ? ((k === "L") === auto[0].j[0] < auto[1].j[0] ? 0 : 1) : auto[0].j[1] > auto[1].j[1] ? 0 : 1, own = k === "L" ? q.el : q.er, r = own === 9 ? auto[(k === "R") === auto[0].j[0] > auto[1].j[0] ? 0 : 1] : own ? reach(S[k], goal, UP, LOW, own) : auto[pick], w = sleeveW; if (r.miss > 8) faults.push(`${k} hand out of reach by ${Math.round(r.miss)}`);
    const dir = Math.atan2(r.e[1] - r.j[1], r.e[0] - r.j[0]), ang = dir + ((k === "L" ? q.al : q.ar) ?? 0), wr: V = [r.e[0] - Math.cos(dir) * 16, r.e[1] - Math.sin(dir) * 16], sh = k === "L" ? q.hl : q.hr, flip = Math.cos(ang) < 0 ? -1 : 1, th = k === "L" ? q.il : q.ir;
    const draw = () => { if (th) item(c, th, r.e, ang, s, q.label); hand(c, r.e, ang, th && sh === "rest" ? "fist" : sh, p.skin, flip); };
    if (T.sleeve === "wide") { c.fillStyle = mix(T.inner ?? T.color, "#2a1020", 0.45); c.save(); c.translate(...wr); c.rotate(dir); c.fill(ell(2, 0, 11, 36)); c.restore(); }
    again.push(() => hand(c, r.e, ang, sh === "rest" ? "hold" : sh, p.skin, flip)); draw();
    const pat = T.pat && T.pat !== "none" && T.pat !== "patches" && !T.coat ? (x: C) => { x.save(); x.translate(S[k][0], S[k][1] + 300); cloth(x, T); x.restore(); } : undefined;
    if (T.sleeve === "short" || T.sleeve === "none") { tube(c, S[k], r.j, wr, w, p.skin, { open: true, shade: 0.26 }); if (T.sleeve === "short") { const m: V = [lerp(S[k][0], r.j[0], 0.72), lerp(S[k][1], r.j[1], 0.72)]; tube(c, S[k], [lerp(S[k][0], m[0], 0.5), lerp(S[k][1], m[1], 0.5)], m, [50, 50, 50], outer, { flat: true, open: true, shade: 0.3, pat }); } return; }
    tube(c, S[k], r.j, wr, w, outer, { flat: true, open: true, shade: 0.32, pat });
    c.save(); c.translate(...wr); c.rotate(dir); paint(c, box(-11, -w[2] / 2 - 1, 13, w[2] + 2, 5), trimS, { shade: 0.25 }); c.restore();
  };
  const near = s > 0 ? "L" : "R", farK = s > 0 ? "R" : "L", fr = q.front ?? "L"; const inFront = (k: "L" | "R") => fr === "both" || fr === k || (q.front === undefined && k === near);
  for (const k of [farK, near] as ("L" | "R")[]) if (!inFront(k)) arm(k);
  // body: a robe to the ankles, or a short top with a skirt or trousers. Local y runs with the hip, so the hem has to come back to the floor
  c.save(); c.translate(0, y0); const wb = (60 + B * 34) * (T.long || !p.fem ? 1 : 0.94), sw = (q.fl[0] + q.fr[0]) * 0.35, L = (v: V): V => { const w = lean(v); return [w[0], w[1] - y0]; }, tx = t * 4;
  const floor = (y: number) => y - y0 * clamp(sit + kn + (q.crouch > 0 ? 1 : 0), 0, 1), b1 = L([-wb + t * B * 10, -232]), b2 = L([wb + t * B * 14, -232]);
  /** outline from the waist (or the shoulders) down to a hem; sitting pushes the front of it over the knees */
  const shape = (hem: number, hw: number, from: "neck" | "waist", close = 0) => {
    /* a shirt ends at the hip; only a robe or a skirt lies over the knees */ const low = hem > -100, lap = low ? Math.max(sit, kn * 0.55) : 0, h = low && kn > 0.5 ? floor(-6) : hem < -100 ? hem : floor(hem), fx = lerp(hw, 116, lap), bx = lerp(hw, kn > 0.5 ? 104 : 66, low ? Math.max(lap, kn) : 0), h1: V = [(s > 0 ? -bx : -fx) + sw + sway * 0.6 + close, h], h2: V = [(s > 0 ? fx : bx) + sw + sway * 0.6 - close, h], o = new Path2D(), knee = (e: V, b: V, front: boolean): [V, V] => (front ? [[b[0] + s * (2 + 66 * lap), b[1] + 50 - lap * 8], [e[0] + s * (8 * lap) - s * 8 * (1 - lap), h - lerp(60, 104, lap)]] : [[b[0] - s * 2, b[1] + 50], [e[0] + s * 8, h - 60]]);
    const [r1, r2] = knee(h2, b2, s > 0), [l1, l2] = knee(h1, b1, s < 0), mid = low && kn > 0.5 ? 6 : 16;
    if (from === "neck") { const a1 = L([-shw + tx - 6, SH + 4]), a2 = L([shw + tx + 6, SH + 4]); o.moveTo(...a1); o.quadraticCurveTo(...L([tx, SH - 20]), ...a2); o.bezierCurveTo(...L([shw + 14, SH + 50]), b2[0] + 6, b2[1] - 40, ...b2); } else { o.moveTo(b1[0], b1[1]); o.quadraticCurveTo(0, -240, ...b2); }
    if (hem < -190) o.quadraticCurveTo(...h2, ...h2); else o.bezierCurveTo(...r1, ...r2, ...h2); o.quadraticCurveTo((h1[0] + h2[0]) / 2, h + mid, ...h1); if (hem < -190) o.quadraticCurveTo(...b1, ...b1); else o.bezierCurveTo(...l2, ...l1, ...b1); if (from === "neck") o.bezierCurveTo(b1[0] - 6, b1[1] - 40, ...L([-shw - 14, SH + 50]), ...L([-shw + tx - 6, SH + 4])); o.closePath(); return { o, h1, h2, h };
  };
  const folds = (x: C, h1: V, h2: V, col: string) => { for (const u of [0.18, 0.55, 0.85]) stroke(x, curve([lerp(b1[0], b2[0], u) * 0.8, -196], [lerp(lerp(b1[0], h1[0], 0.5), lerp(b2[0], h2[0], 0.5), u), (h1[1] - 200) / 2], [lerp(h1[0], h2[0], u), h1[1] + 10]), line(col), 3, 0.32); };
  if (T.skirt) { const k = shape(T.long ? -34 : -62, 78, "waist"); paint(c, k.o, T.skirt, { dx: -t * 20 - 5, dy: -8, shade: 0.34, pat: (x) => { folds(x, k.h1, k.h2, T.skirt!); stroke(x, curve(k.h1, [(k.h1[0] + k.h2[0]) / 2, k.h + 8], k.h2), T.trim, 16); } }); }
  const m = T.skirt ? shape(-204, 62 + B * 28, "neck") : T.slit ? shape(-40, 58, "neck", 4) : shape(T.long ? -34 : -132, T.long ? 84 + B * 20 : 68 + B * 22, "neck"), robe = m.o, h1 = m.h1, h2 = m.h2;
  paint(c, robe, T.color, { dx: -t * 20 - 5, dy: -8, shade: 0.34, pat: (x) => { cloth(x, T); if (!T.skirt) folds(x, h1, h2, T.color); if (T.long || T.slit || T.collar === "cross") stroke(x, curve(h1, [(h1[0] + h2[0]) / 2, m.h + 8], h2), T.trim, T.slit ? 8 : 20); } });
  if (T.slit) for (const u of [0.1, 0.9]) stroke(c, curve([lerp(b1[0], b2[0], u), -214], [lerp(h1[0], h2[0], u), m.h]), line(T.color), 2.6, 0.4);
  // neck line
  c.save(); c.clip(robe); const cx = t * 22, n0 = L([cx - 30, SH - 6]), n1 = L([cx + 30, SH - 6]), under = mix(p.skin, "#a04030", 0.14);
  switch (T.collar) {
    case "cross": { paint(c, poly(n0, n1, L([cx + 4, SH + 48])), T.inner ?? "#f7efe0", { shade: 0.15, lw: 2 }); const b = (p0: V, p1: V) => { stroke(c, curve(p0, p1), line(T.trim), 23); stroke(c, curve(p0, p1), T.trim, 17); }; b(L([cx - 34, SH - 12]), L([cx + 4, SH + 62])); b(L([cx + 35, SH - 12]), L([-wb * 0.72 + cx, -218])); break; }
    case "round": case "high": { if (T.collar === "high") paint(c, blob(L([cx - 30, SH - 34]), L([cx + 30, SH - 34]), L([cx + 34, SH + 4]), L([cx, SH + 14]), L([cx - 34, SH + 4])), T.trim, { shade: 0.2 }); else paint(c, blob(L([cx - 34, SH - 12]), L([cx, SH + 6]), L([cx + 34, SH - 12]), L([cx + 31, SH + 6]), L([cx, SH + 20]), L([cx - 31, SH + 6])), T.trim, { shade: 0.2 }); const b0 = L([cx + 2, SH + 18]), b1x = L([cx + s * 42, SH + 58]), b2x = L([cx + s * 50, -190]); stroke(c, curve(b0, b1x, b2x), line(T.color), 3.4, 0.8); for (const u of [0.1, 0.55]) paint(c, ell(lerp(b0[0], b1x[0], u), lerp(b0[1], b1x[1], u), 5.4), T.buttons ?? "#e9b64a", { lw: 2 }); break; }
    case "open": paint(c, poly(L([cx - 34, SH - 8]), L([cx + 34, SH - 8]), L([cx + 16, -236]), L([cx - 16, -236])), T.inner ?? "#b8402c", { shade: 0.2 }); for (const k of [-1, 1]) stroke(c, curve(L([cx + k * 35, SH - 6]), L([cx + k * 24, SH + 60]), L([cx + k * 16, -236])), T.trim, 9); break;
    case "tee": paint(c, blob(L([cx - 36, SH - 14]), L([cx, SH + 2]), L([cx + 36, SH - 14]), L([cx + 32, SH + 8]), L([cx, SH + 22]), L([cx - 32, SH + 8])), T.trim, { shade: 0.2, lw: 2.4 }); paint(c, blob(L([cx - 30, SH - 30]), L([cx + 30, SH - 30]), L([cx + 26, SH + 1]), L([cx, SH + 12]), L([cx - 26, SH + 1])), under, { shade: 0.1, lw: 0 }); break;
    case "vneck": paint(c, poly(L([cx - 36, SH - 12]), L([cx + 36, SH - 12]), L([cx, SH + 52])), under, { shade: 0.12, lw: 0 }); for (const k of [-1, 1]) stroke(c, curve(L([cx + k * 37, SH - 10]), L([cx, SH + 54])), T.trim, 9); break;
    case "shirt": case "suit": {
      const suit = T.collar === "suit", v = suit ? L([cx + 2, SH + 96]) : L([cx, SH + 26]); if (suit) paint(c, poly(L([cx - 38, SH - 12]), L([cx + 38, SH - 12]), v), T.inner ?? "#fbf7ee", { shade: 0.14, lw: 2 }); else paint(c, poly(L([cx - 22, SH - 14]), L([cx + 22, SH - 14]), L([cx, SH + 20])), under, { shade: 0.1, lw: 0 });
      if (T.tie) paint(c, poly(L([cx - 9, SH + 8]), L([cx + 9, SH + 8]), L([cx + 6, SH + 22]), L([cx + 13, SH + (suit ? 88 : 104)]), L([cx + 1, SH + (suit ? 100 : 118)]), L([cx - 11, SH + (suit ? 88 : 104)]), L([cx - 6, SH + 22])), T.tie, { shade: 0.2, lw: 2.4 });
      for (const k of [-1, 1]) paint(c, suit ? poly(L([cx + k * 28, SH - 14]), L([cx + k * 48, SH + 26]), L([cx + k * 36, SH + 34]), L([cx + 2, SH + 98]), L([cx + k * 12, SH + 34])) : poly(L([cx + k * 26, SH - 16]), L([cx + k * 34, SH + 12]), L([cx + k * 14, SH + 28]), L([cx, SH + 12])), suit ? mix(T.color, "#ffffff", 0.08) : T.trim, { shade: 0.22, lw: 2.6 });
      const x0 = suit ? L([cx + 2, SH + 100]) : L([cx, SH + 26]); if (!T.tie || suit) { stroke(c, curve(x0, L([cx + 2, -140])), line(T.color), 2.8, 0.7); for (const u of suit ? [0.2, 0.7] : [0.08, 0.38, 0.68, 0.95]) { const z = L([cx + 2 + (suit ? 6 : 0), lerp(SH + (suit ? 104 : 30), -150, u)]); c.fillStyle = T.buttons ?? line(T.color); c.fill(ell(z[0], z[1], 3.8)); } } break;
    }
  }
  if (T.plate) { paint(c, blob(L([cx - 50, SH + 22]), L([cx, SH + 32]), L([cx + 50, SH + 22]), L([cx + 54, -262]), L([cx, -236]), L([cx - 54, -262])), T.plate, { shade: 0.4, dx: -t * 16, dy: -10 }); stroke(c, curve(L([cx, SH + 34]), L([cx, -240])), line(T.plate), 3, 0.6); stroke(c, curve(L([cx - 34, SH + 36]), L([cx - 38, -276])), "#ffffff", 7, 0.4); }
  if (T.coat) for (const k of [-1, 1]) paint(c, poly(L([cx + k * 20, SH - 16]), L([cx + k * 140, SH - 20]), [k * 170, m.h + 30], [cx * 0.6 + k * 30 + sw, m.h + 30], L([cx + k * 26, SH + 90])), T.coat, { shade: 0.24, dx: -t * 14, dy: -6 });
  if (T.straps) for (const k of [-1, 1]) stroke(c, curve(L([cx + k * 34, SH - 10]), L([cx + k * 36, -230]), [cx * 0.6 + k * 34, -130]), T.straps, 13);
  if (T.apron) { paint(c, poly(L([cx - 30, SH + 58]), L([cx + 30, SH + 58]), L([cx + 40, -226]), L([cx - 40, -226])), T.apron, { shade: 0.2, lw: 2.6 }); paint(c, blob([cx * 0.6 - 48, -226], [cx * 0.6 + 48, -226], [cx * 0.6 + 54 + sw, floor(-104)], [cx * 0.6 + sw, floor(-92)], [cx * 0.6 - 54 + sw, floor(-104)]), T.apron, { shade: 0.22, lw: 2.6 }); for (const k of [-1, 1]) stroke(c, curve(L([cx + k * 28, SH + 60]), L([cx + k * 34, SH - 10])), T.apron, 9); }
  c.restore();
  const band = (col: string, h0: number, h: number) => { const m1 = L([-wb - 2 + t * B * 10, -224]), m2 = L([wb + 2 + t * B * 14, -224]); paint(c, poly([m1[0], m1[1] - h0], [m2[0], m2[1] - h0], [m2[0] + 1, m2[1] + h], [m1[0] - 1, m1[1] + h]), col, { shade: 0.3, dy: -5 }); return (m1[0] + m2[0]) / 2 + t * 26; };
  if (T.sash) { const kx = band(T.sash, 15, 13); paint(c, curve([kx - 8, -214], [kx - 16 + sway * 0.4, -160], [kx - 6 + sway * 0.7, -122], [kx + 8 + sway * 0.7, -124], [kx + 6 + sway * 0.4, -170], [kx + 8, -214]), T.sash, { shade: 0.2 }); paint(c, ell(kx, -221, 13, 11), T.sash, { shade: 0.25 }); }
  if (T.belt) { const kx = band(T.belt, 11, 9); paint(c, box(kx - 14, -238, 27, 26, 5), "#e9b64a", { lw: 2.6 }); paint(c, box(kx - 7, -231, 13, 12, 2), T.belt, { lw: 2 }); }
  if (T.scarf) { const v = L([cx, SH + 10]); paint(c, blob(L([cx - 44, SH - 16]), L([cx, SH + 2]), L([cx + 44, SH - 16]), L([cx + 40, SH + 12]), L([cx, SH + 26]), L([cx - 40, SH + 12])), T.scarf, { shade: 0.25 }); for (const k of [-1, 1]) paint(c, blob([v[0], v[1] + 8], [v[0] + k * 14, v[1] + 20], [v[0] + k * 24, v[1] + 66], [v[0] + k * 6, v[1] + 62]), T.scarf, { shade: 0.2 }); paint(c, ell(v[0], v[1] + 14, 11, 9), T.scarf, { lw: 2.6 }); }
  c.restore(); void skirt;
  // neck, head
  tube(c, [nk[0], nk[1] + 10], [(nk[0] + hc[0]) / 2, nk[1] - 14], [hc[0], nk[1] - 34], [42, 40, 40].map((x) => x * (p.fem ? 0.86 : 1) * (p.kid ? 0.9 : 1)) as [number, number, number], under, { flat: true, shade: 0 });
  face(() => { hairBack(c, p, q); skull(c, p, q); if (p.hat !== "scarf") hairFront(c, p, q); wrapHead(c, p, q); if (p.hat !== "scarf") hat(c, p, q); hairNear(c, p, q); });
  extra.mid?.(c);
  for (const k of [farK, near] as ("L" | "R")[]) if (inFront(k)) arm(k);
  if (p.beard === "long" && q.L[1] > -270 && q.R[1] > -270) face(() => beardAgain(c, p, q));
  const two = q.both; if (two || extra.held) { if (two) twoHanded(c, two, [(q.L[0] + q.R[0]) / 2, (q.L[1] + q.R[1]) / 2 + y0], Math.abs(q.R[0] - q.L[0]), q.label); extra.held?.(c); again.forEach((f) => f()); }
}

export type Light = { from: V; warm: string; cool: string; rim: string; rimW?: number; amount?: number };
let tmp: HTMLCanvasElement[] = [];
/** draws anything that stands on 0,0 with one light: warm on the lit side, cool on the other, a thin bright rim and a shadow on the floor */
export function lit(c: C, at: { x: number; y: number; k: number; rot?: number; shadow?: boolean; wide?: number; tall?: number; alpha?: number }, li: Light, draw: (g: C) => void) {
  const m = c.getTransform(), k = Math.hypot(m.a, m.b) * at.k, fullW = (at.wide ?? 760) * k, fullH = (at.tall ?? 860) * k; let ox = fullW / 2, oy = fullH - 120 * k, W = fullW, H = fullH; if (!tmp.length) tmp = [canvas(8, 8), canvas(8, 8)];
  // only the part inside the frame is painted: in a close shot that is a fraction of the body
  if (!at.rot && !m.b) { const pad = 24, sx = m.a * at.x + m.e, sy = m.d * at.y + m.f, x0 = Math.floor(Math.max(0, ox - sx - pad)), y0 = Math.floor(Math.max(0, oy - sy - pad)); W = Math.min(fullW, ox - sx + c.canvas.width + pad) - x0; H = Math.min(fullH, oy - sy + c.canvas.height + pad) - y0; ox -= x0; oy -= y0; if (W < 2 || H < 2) return; }
  W = Math.ceil(W); H = Math.ceil(H); const [A, R] = tmp; for (const e of tmp) { e.width = W; e.height = H; } const g = A.getContext("2d")!, r = R.getContext("2d")!;
  g.save(); g.setTransform(k, 0, 0, k, ox, oy); draw(g); g.restore();
  // light painted over the drawing only
  const rt = -(at.rot ?? 0) * (Math.PI / 180), am = li.amount ?? 0.5, lx = li.from[0] * Math.cos(rt) - li.from[1] * Math.sin(rt), ly = li.from[0] * Math.sin(rt) + li.from[1] * Math.cos(rt), cx = ox, cy = oy - 300 * k, d = 330 * k; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-atop"; g.globalAlpha = 1;
  g.fillStyle = lin(g, cx + lx * d, cy + ly * d, cx - lx * d, cy - ly * d, [0, rgba(li.warm, 0.34 * am)], [0.45, rgba(li.warm, 0)], [0.55, rgba(li.cool, 0)], [1, rgba(li.cool, 0.85 * am)]); g.fillRect(0, 0, W, H);
  r.drawImage(A, 0, 0); r.globalCompositeOperation = "source-in"; r.fillStyle = li.rim; r.fillRect(0, 0, W, H); r.globalCompositeOperation = "destination-out"; const rw = (li.rimW ?? 5) * k; r.drawImage(A, -lx * rw, -ly * rw);
  c.save(); c.globalAlpha *= at.alpha ?? 1; if (at.shadow !== false) { const rx = ((at.rot ? 250 : 118) * ((at.wide ?? 760) / 760) + 12) * at.k, ry = 27 * at.k, g0 = c.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [u, v] of [[0, 1], [0.45, 0.92], [0.72, 0.45], [0.88, 0.12], [1, 0]]) g0.addColorStop(u, `rgba(40,14,40,${0.42 * v})`); c.save(); c.translate(at.x + (at.rot ? 0 : -li.from[0] * 60 * at.k), at.y + 2); c.scale(rx, ry); c.fillStyle = g0; c.fill(ell(0, 0, 1)); c.restore(); }
  const f = at.k / k; c.translate(at.x, at.y); if (at.rot) c.rotate((at.rot * Math.PI) / 180); c.scale(f, f); c.drawImage(A, 0, 0, W, H, -ox, -oy, W, H); c.globalCompositeOperation = "screen"; c.globalAlpha *= 0.85; c.drawImage(R, 0, 0, W, H, -ox, -oy, W, H); c.restore();
}
export const sizeOf = (p: Person) => (p.tall ?? 1) * (p.kid ? 0.72 : 1);
export function person(c: C, p: Person, q: Pose, at: { x: number; y: number; k: number; rot?: number; shadow?: boolean; alpha?: number }, li: Light, extra: Extra = {}) {
  lit(c, { ...at, k: at.k * sizeOf(p) }, li, (g) => { extra.behind?.(g); body(g, p, q, extra); extra.front?.(g); });
}
