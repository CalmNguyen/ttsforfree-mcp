// What people do. An act is a function of time that gives hands, lean, nod and so on for somebody who looks RIGHT:
// R is the hand on the side they look to, L the other one. The stage mirrors it for people who look left and blends between acts.
import { clamp, ease, key, lerp, mixV, out, type V } from "./kit";
import type { HandShape, Pose } from "./person";

export type Part = Partial<Omit<Pose, "face" | "turn">> & { turn?: number };
const S = Math.sin, rest: Part = { L: [-84, -172], R: [84, -172], hl: "rest", hr: "rest" };
const h = (R: V, hr: HandShape, L: V = [-84, -172], hl: HandShape = "rest", o: Part = {}): Part => ({ R, hr, L, hl, ...o });
const hop = (t: number, f: number, a: number) => -Math.abs(S(t * f)) * a;
/** gestures of somebody who talks: a new one about every second */
const TALK: Part[] = [h([116, -272], "open"), h([128, -322], "open", [-58, -236], "rest", { front: "both" }), h([104, -286], "open", [-104, -262], "open", { front: "both" }), h([40, -282], "rest", [-84, -172], "rest", { front: "both" }), h([92, -236], "open", [-72, -214]), h([112, -346], "point", [-70, -214])];
export const ACTS = {
  idle: () => rest,
  talk: (t, n) => TALK[(Math.floor(t / 1.25) * 3 + n) % TALK.length],
  explain: (t) => h([112 + S(t * 3) * 14, -282 + S(t * 6) * 9], "open", [-104 - S(t * 3 + 1) * 12, -270 + S(t * 6 + 1) * 8], "open", { front: "both" }),
  point: (t) => h([200, -340 + S(t * 7) * 2], "point", [-70, -214], "rest", { lean: 3 }),
  pointup: (t) => h([112, -470 - out(t / 0.25) * 8], "point", [-60, -216], "rest", { front: "both" }),
  pointself: () => h([30, -292], "point", [-84, -190], "rest", { ar: 0.4, front: "both" }),
  scold: (t) => h([140 + S(t * 13) * 13, -392], "point", [-80, -232], "fist", { el: 9, lean: 6, front: "both" }),
  wave: (t) => h([128 + S(t * 11) * 22, -462], "open", [-84, -178]),
  call: (t) => h([64 + S(t * 9) * 6, -424], "open", [-40, -410], "open", { front: "both", lean: 5 }),
  refuse: (t) => h([128 + S(t * 14) * 22, -318], "open", [-20 + S(t * 14) * 18, -296], "open", { lean: -5, roll: S(t * 7) * 4, front: "both" }),
  stop: () => h([176, -346], "open", [-70, -214], "rest", { ar: -1.2, lean: -3 }),
  offer: (t) => h([168, -276 + S(t * 3) * 3], "open", [-70, -214], "rest", { ar: 0.3, lean: 6 }),
  greet: (t) => h([44, -296], "open", [22, -292], "open", { front: "both", nod: 8 * out(t / 0.4), ar: -0.9, al: -0.6 }),
  listen: (t) => h([150, -96 + S(t * 2) * 2], "open", [96, -84], "open", { lean: 52 * Math.min(1, t / 1.1), nod: 16, roll: 22 * Math.min(1, t / 1.1) }),
  bow: (t) => { const k = key(t, [[0, 0], [0.5, 1], [1.1, 1], [1.7, 0.3]]); return h([44 + k * 40, -276 + k * 30], "rest", [18 + k * 40, -272 + k * 30], "rest", { front: "both", lean: 30 * k, nod: 16 * k }); },
  think: (t) => h([58, -384], "rest", [34, -262], "rest", { front: "both", roll: 5 + S(t * 1.3) * 2, nod: 2, ar: -0.3 }),
  scratch: (t) => h([84 + S(t * 16) * 6, -486 + S(t * 16) * 5], "rest", [-78, -206], "rest", { roll: -5, front: "both" }),
  laugh: (t) => h([66, -262], "rest", [-2, -232], "rest", { front: "both", bob: hop(t, 13, 9), lean: -7 + S(t * 13) * 2.4, nod: -9 }),
  giggle: (t) => h([36, -400], "rest", [-40, -218], "rest", { front: "both", bob: hop(t, 14, 5), roll: 5, nod: 4 }),
  cry: (t) => h([40, -420], "fist", [-12, -424], "fist", { front: "both", bob: hop(t, 9, 4), nod: 9, lean: 5, tears: t }),
  gasp: (t) => { const k = out(t / 0.18); return h([96, -290 - k * 96], "open", [-96, -290 - k * 96], "open", { lean: -8 * k, bob: -12 * k * (1 - out((t - 0.18) / 0.25)), front: "both" }); },
  facepalm: (t) => h([44, -434], "open", [-78, -190], "rest", { front: "both", nod: 9, lean: 3, ar: -1.4, roll: S(t * 5) * 2 }),
  cover: () => h([42, -392], "open", [-60, -220], "rest", { front: "both", ar: -1.2 }),
  whisper: () => h([74, -408], "open", [-60, -220], "rest", { front: "both", ar: -1, lean: 11, nod: 4 }),
  hips: () => h([80, -232], "fist", [-80, -232], "fist", { el: 9, er: 9, front: "both", nod: -3 }),
  cross: () => h([-44, -276], "rest", [50, -290], "rest", { front: "both", nod: -2 }),
  shrug: (t) => { const k = Math.sin(clamp(t / 1.3) * Math.PI) ** 0.5 || 0; return h([lerp(84, 138, k), lerp(-172, -300, k)], "open", [lerp(-84, -138, k), lerp(-172, -300, k)], "open", { front: "both", bob: -8 * k, roll: 7 * k, ar: -0.7, al: 0.7 }); },
  cheer: (t) => h([112 + S(t * 9) * 8, -484], "fist", [-112 + S(t * 9 + 1) * 8, -484], "fist", { front: "both", bob: hop(t, 9, 26) }),
  clap: (t) => { const k = Math.abs(S(t * 13)); return h([46 + k * 34, -306], "open", [26 - k * 34, -304], "open", { front: "both", ar: -0.9, al: -0.6, bob: hop(t, 6.5, 4) }); },
  shake: (t) => h([124, -430 + S(t * 17) * 16], "fist", [-80, -232], "fist", { el: 9, lean: 7, front: "both" }),
  stomp: (t) => h([74, -226], "fist", [-74, -226], "fist", { el: 9, er: 9, fr: [40, -Math.max(0, S(t * 9)) * 34], bob: S(t * 9) * 3, lean: 4, front: "both" }),
  tremble: (t) => h([44 + S(t * 47) * 3, -322], "fist", [6 + S(t * 43) * 3, -318], "fist", { front: "both", lean: -5 + S(t * 51) * 1.4, crouch: 10, nod: 5, roll: S(t * 44) * 1.6 }),
  pray: (t) => h([40, -330], "open", [16, -326], "open", { front: "both", ar: -0.9, al: -0.6, nod: 8 + S(t * 2) * 3 }),
  hug: () => h([62, -300], "rest", [-40, -286], "rest", { front: "both", lean: 6, nod: 7 }),
  salute: () => h([76, -470], "open", [-84, -176], "rest", { front: "both", ar: 0.5, nod: -3 }),
  yawn: (t) => h([44, -392], "open", [-116, -446 - S(t * 2) * 8], "fist", { front: "both", nod: -9, lean: -5, ar: -1.2 }),
  doze: (t) => h([44, -196], "rest", [-40, -196], "rest", { nod: 12 + S(t * 1.6) * 7, lean: 5 + S(t * 1.6) * 3, front: "both" }),
  dance: (t) => h([112, -400 - S(t * 7) * 60], "open", [-112, -400 + S(t * 7) * 60], "open", { front: "both", lean: S(t * 7) * 8, roll: S(t * 7) * -7, bob: hop(t, 7, 16), fr: [38 + S(t * 7) * 12, -Math.max(0, S(t * 7)) * 24], fl: [-38 + S(t * 7) * 12, -Math.max(0, -S(t * 7)) * 24] }),
  jump: (t) => { const u = clamp(t / 0.7), a = Math.sin(u * Math.PI); return h([104, -220 - a * 240], "open", [-104, -220 - a * 240], "open", { front: "both", bob: -a * 120, fl: [-40, -a * 96], fr: [40, -a * 110] }); },
  push: (t) => h([166, -300], "open", [128, -262], "open", { front: "both", lean: 15 + S(t * 6) * 2, ar: -1, al: -1 }),
  pull: (t) => h([150 - S(t * 5) * 12, -262], "fist", [96 - S(t * 5) * 12, -250], "fist", { front: "both", lean: -13 + S(t * 5) * 4 }),
  // ---- work, food, things in the hand ----
  hold: (t) => h([92, -236 + S(t * 2) * 2], "fist", [-84, -176]),
  show: (t) => h([146, -366 + S(t * 3) * 4], "fist", [-70, -214], "rest", { front: "both" }),
  carry: (t) => h([112, -238 + S(t * 2.2) * 2], "hold", [20, -232 + S(t * 2.2) * 2], "hold", { front: "both", ar: 0.6, al: -0.3 }),
  serve: (t) => h([152, -270 + S(t * 2.2) * 2], "hold", [70, -264 + S(t * 2.2) * 2], "hold", { front: "both", ar: 0.5, al: -0.2, lean: 9 }),
  lift: (t) => h([118, -352 + S(t * 3) * 3], "hold", [18, -346 + S(t * 3) * 3], "hold", { front: "both", ar: 0.6, al: -0.3, lean: -3 }),
  eat: (t) => { const b = (S(t * 11) + 1) / 2; return h([70 + b * 20, -386 + b * 50], "fist", [2, -326 + b * 3], "hold", { front: "both", nod: 5 - b * 7, cheek: 1, bob: b * 3, al: 0.3 }); },
  gobble: (t) => { const b = (S(t * 17) + 1) / 2; return h([58 + b * 30, -392 + b * 58], "fist", [-4, -340 + b * 6], "hold", { front: "both", nod: 9 - b * 13, cheek: 1, bob: b * 6, roll: S(t * 8) * 4, al: 0.3 }); },
  drink: (t) => { const k = key(t, [[0, 0], [0.4, 1], [1.4, 1], [1.8, 0]]); return h([lerp(94, 62, k), lerp(-250, -372, k)], "fist", [-70, -206], "rest", { front: "both", nod: -11 * k, lean: -4 * k }); },
  stir: (t) => h([112 + Math.cos(t * 5) * 26, -258 + S(t * 5) * 9], "fist", [-66, -224], "fist", { lean: 7, nod: 8, front: "both" }),
  chop: (t) => h([104, -260 - Math.abs(S(t * 9)) * 48], "fist", [26, -228], "rest", { front: "both", lean: 9, nod: 9 }),
  sweep: (t) => h([84 + S(t * 4.4) * 40, -262], "fist", [28 + S(t * 4.4) * 30, -300], "fist", { front: "both", lean: 9 + S(t * 4.4) * 5, nod: 8 }),
  dig: (t) => { const k = (S(t * 5) + 1) / 2; return h([104 - k * 10, -250 - k * 190], "fist", [44, -230 - k * 130], "fist", { front: "both", lean: 20 - k * 26, nod: 9 - k * 8 }); },
  swing: (t) => { const k = key(t % 1.1, [[0, 0], [0.32, 1], [0.44, -0.6], [1.1, 0]]); return h([110 + (k < 0 ? 40 : 0), -300 - k * 150], "fist", [60, -270 - k * 110], "fist", { front: "both", lean: -k * 13 }); },
  write: (t) => h([92 + S(t * 9) * 9, -238 + S(t * 13) * 4], "fist", [12, -224], "rest", { front: "both", lean: 9, nod: 11 }),
  read: (t) => h([92, -278], "hold", [-4, -274], "hold", { front: "both", nod: 9 + S(t * 1.6) * 2 }),
  type: (t) => h([112, -232 - Math.abs(S(t * 15)) * 8], "rest", [36, -232 - Math.abs(S(t * 13 + 1)) * 8], "rest", { front: "both", lean: 6, nod: 6 }),
  phone: (t) => h([74, -404], "fist", [-70, -206], "rest", { front: "both", roll: 6 + S(t * 1.4) * 2, ar: 0.3 }),
  selfie: () => h([162, -430], "fist", [-60, -376], "open", { front: "both", lean: -4, roll: 5 }),
  fan: (t) => h([84 + S(t * 8) * 15, -352], "fist", [-70, -206], "rest", { front: "both" }),
  knock: (t) => h([150 + Math.max(0, S(t * 14)) * 18, -352], "fist", [-78, -190], "rest", { lean: 4 }),
  sing: (t) => h([66, -350], "fist", [-104, -330 + S(t * 3) * 24], "open", { front: "both", nod: -7, roll: S(t * 3) * 5 }),
  steer: (t) => h([128, -276 + S(t * 9) * 2], "fist", [70, -272 + S(t * 9) * 2], "fist", { front: "both", lean: 9 }),
  sneak: (t) => h([92, -346 + S(t * 5) * 8], "rest", [52, -338 - S(t * 5) * 8], "rest", { front: "both", lean: 15, crouch: 12, nod: 4 }),
  limp: (t) => h([84, -190], "rest", [-30, -196], "rest", { lean: 9, front: "both", bob: Math.max(0, S(t * 6)) * 9 }),
} satisfies Record<string, (t: number, n: number) => Part>;
export type ActId = keyof typeof ACTS;

/** the same thing for somebody who looks left */
export function flip(p: Part): Part { const v = (x?: V): V | undefined => x && [-x[0], x[1]], n = (x?: number) => (x === undefined ? undefined : -x), e = (x?: number) => (x === undefined || x === 9 ? x : -x); const q: Part = { ...p, L: v(p.R), R: v(p.L), hl: p.hr, hr: p.hl, al: n(p.ar), ar: n(p.al), el: e(p.er), er: e(p.el), lean: n(p.lean), roll: n(p.roll), front: p.front === "L" ? "R" : p.front === "R" ? "L" : p.front }; if (p.fl || p.fr) { q.fl = v(p.fr); q.fr = v(p.fl); } return q; }
const NUM = ["lean", "nod", "roll", "bob", "crouch", "al", "ar"] as const;
export function blendPart(a: Part, b: Part, k: number): Part {
  if (k >= 1) return b; const o: Part = { ...b }; for (const n of NUM) o[n] = lerp(a[n] ?? 0, b[n] ?? 0, k);
  o.L = mixV(a.L!, b.L!, k); o.R = mixV(a.R!, b.R!, k); if (a.fl || b.fl) { o.fl = mixV(a.fl ?? [-34, 0], b.fl ?? [-34, 0], k); o.fr = mixV(a.fr ?? [34, 0], b.fr ?? [34, 0], k); } if (k < 0.45) { o.hl = a.hl; o.hr = a.hr; o.el = a.el; o.er = a.er; } o.front = a.front === "both" || b.front === "both" ? "both" : b.front; return o;
}
/** legs (and arms, when they are free) of somebody who walks to the right; ph in turns, gait 0 = walk, 1 = run */
export function stepPart(ph: number, gait: number, free: boolean): Part {
  const a = ph * Math.PI * 2, st = lerp(38, 58, gait), foot = (o: number): V => { const c = Math.cos(a + o), s = Math.sin(a + o); return [s * st + 4, -Math.max(0, c) * lerp(22, 58, gait)]; }, sw = Math.sin(a) * lerp(44, 74, gait), up = gait * 72;
  const o: Part = { fl: foot(0), fr: foot(Math.PI), bob: -Math.abs(Math.cos(a)) * lerp(6, 17, gait) + lerp(5, 12, gait), lean: lerp(3, 13, gait) };
  if (free) { o.R = [54 + sw, -176 - up - Math.max(0, sw) * 0.4]; o.L = [-40 - sw, -176 - up + Math.min(0, sw) * 0.4]; o.hl = o.hr = gait > 0.5 ? "fist" : "rest"; }
  return o;
}
export const settle = (t: number, d = 0.28) => ease(clamp(t / d));
