// Joint angles of the paper-puppet body. Degrees, 0 = hanging down, positive = to the right of the picture.
// Every clip is written for a character looking right; facing left mirrors it.
import type { Clip } from "./types";
import { clamp, ease, lerp, out } from "./draw";

export type Pose = {
  lift: number; lean: number; head: number;
  aL: [number, number]; aR: [number, number]; lL: [number, number]; lR: [number, number];
  /** 0..1 how far the cape spreads */
  cape: number; squash: number; dx: number;
};
const rest = (): Pose => ({ lift: 0, lean: 0, head: 0, aL: [-13, -5], aR: [13, 5], lL: [-6, -3], lR: [6, 3], cape: 0.1, squash: 0, dx: 0 });

export function pose(clip: Clip, t: number, seed = 0): Pose {
  const p = rest(), s = Math.sin, b = s(t * 2.2 + seed);
  p.lift = b * 3; p.squash = b * 0.008; p.aL[0] -= b * 1.5; p.aR[0] += b * 1.5;
  const k = (d: number, from = 0) => ease((t - from) / d);
  switch (clip) {
    case "walk": { const w = s(t * 7); p.lL = [w * 24, w * 24 - Math.max(0, -Math.cos(t * 7)) * 26]; p.lR = [-w * 24, -w * 24 - Math.max(0, Math.cos(t * 7)) * 26]; p.aL = [-w * 22 - 6, -w * 22 + 8]; p.aR = [w * 22 + 6, w * 22 + 18]; p.lift = Math.abs(s(t * 7)) * -8; p.lean = 3; p.cape = 0.3; break; }
    case "run": { const w = s(t * 13), v = Math.cos(t * 13); p.lL = [w * 48, w * 48 - Math.max(0, -v) * 70]; p.lR = [-w * 48, -w * 48 - Math.max(0, v) * 70]; p.aL = [-w * 50, -w * 50 + 70]; p.aR = [w * 50, w * 50 + 70]; p.lift = -Math.abs(v) * 26; p.lean = 13; p.cape = 0.9; break; }
    case "point": { const e = out(t / 0.25); p.aR = [lerp(13, 92, e), lerp(5, 92, e)]; p.lean = 4 * e; break; }
    case "raise": { const e = out(t / 0.3); p.aR = [lerp(13, 168, e), lerp(5, 172, e)]; p.aL = [-26, 20]; p.lL[0] = -13; p.lR[0] = 13; p.head = -5 * e; p.cape = 0.5; break; }
    case "arms": { const e = out(t / 0.35); p.aL = [lerp(-13, -140, e), lerp(-5, -160, e)]; p.aR = [lerp(13, 140, e), lerp(5, 160, e)]; p.cape = 0.3 + e * 0.7; p.lL[0] = -14; p.lR[0] = 14; break; }
    case "claws": { const e = out(t / 0.3), q = s(t * 9) * 2; p.aL = [lerp(-13, -62, e) + q, lerp(-5, -152, e)]; p.aR = [lerp(13, 62, e) - q, lerp(5, 152, e)]; p.lean = 3; p.head = 3; p.cape = 0.3 + e * 0.5; break; }
    case "swing": { const u = clamp(t / 0.22), v = out((t - 0.22) / 0.16); p.aR = [lerp(lerp(13, 175, ease(u)), 58, v), lerp(lerp(5, 205, ease(u)), 66, v)]; p.aL = [lerp(-20, 40, v), lerp(30, 70, v)]; p.lean = lerp(-9 * u, 17, v); p.lL = [-22, -10]; p.lR = [24, 4]; p.cape = 0.8; p.dx = v * 40; break; }
    case "throw": { const u = clamp(t / 0.3), v = out((t - 0.3) / 0.14); p.aR = [lerp(lerp(13, 200, ease(u)), 88, v), lerp(lerp(5, 170, ease(u)), 92, v)]; p.aL = [lerp(60 * u, -40, v), lerp(80 * u, -20, v)]; p.lean = lerp(-15 * u, 18, v); p.lL = [-26, -14]; p.lR = [28, 6]; p.cape = 0.9; break; }
    case "guard": { p.aR = [58, 150]; p.aL = [40, 128]; p.lean = -5; p.lL = [-20, -8]; p.lR = [20, 2]; break; }
    case "hurt": { const e = out(t / 0.15) * (1 - 0.5 * k(0.6, 0.3)); p.lean = -20 * e; p.head = -14 * e; p.aL = [-60 * e, -90 * e]; p.aR = [50 * e, 80 * e]; p.dx = -50 * e; p.cape = 0.7; break; }
    case "fall": { const e = k(0.5); p.lean = -84 * e; p.lift = 130 * e; p.aL = [-120 * e, -140 * e]; p.aR = [60 * e, 30 * e]; p.lL = [40 * e, 60 * e]; p.lR = [70 * e, 84 * e]; break; }
    case "sit": case "eat": { p.lift = 205; p.lL = [-78, 58]; p.lR = [78, -58]; p.aL = [-32, 38]; p.aR = [32, -38]; if (clip === "eat") { const q = (s(t * 8) + 1) / 2; p.aR = [lerp(34, 60, q), lerp(-30, -172, q)]; p.head = 4 - q * 5; } break; }
    case "scared": { const q = s(t * 38) * 2; p.aL = [-34, 148 + q]; p.aR = [34, -148 + q]; p.lift = 14; p.lL = [6, -8]; p.lR = [-6, 8]; p.dx = q; p.head = q * 0.6; break; }
    case "laugh": { const q = Math.abs(s(t * 11)); p.head = -9; p.lean = -5; p.lift = -q * 9; p.aL = [-34, 34]; p.aR = [34, -34]; p.cape = 0.4; break; }
    case "fly": { const q = s(t * 5); p.lift = -40 + q * 16; p.lean = 24; p.head = -14; p.aL = [-96 + q * 12, -122 + q * 20]; p.aR = [96 - q * 12, 122 - q * 20]; p.lL = [-22, -40]; p.lR = [-10, -30]; p.cape = 1; break; }
    case "pull": { const e = ease(t / 0.9), q = s(t * 30) * (1 - e) * 2; p.lift = lerp(60, 0, e); p.aL = [lerp(38, -150, e) + q, lerp(24, -170, e)]; p.aR = [lerp(-8, 150, e) + q, lerp(4, 170, e)]; p.lean = lerp(22, -4, e); p.lL = [-22, -6]; p.lR = [24, 4]; p.cape = 0.6; break; }
    case "stiff": { p.aL = [88, 90]; p.aR = [92, 92]; p.lift = 0; break; }
    case "hop": { const u = (t % 0.56) / 0.56, j = u < 0.7 ? 4 * (u / 0.7) * (1 - u / 0.7) : 0; p.aL = [86 - j * 8, 88]; p.aR = [92 - j * 8, 92]; p.lift = -170 * j; p.lL = [-3, -6 - j * 22]; p.lR = [3, -2 - j * 22]; p.squash = u > 0.7 ? 0.05 : 0; p.cape = 0.3; break; }
    case "bow": { const e = k(0.5); p.lean = 26 * e; p.head = 12 * e; p.aR = [30 * e, -40 * e]; break; }
    case "ride": { p.lL = [58, 0]; p.lR = [58, 4]; p.aL = [40, 88]; p.aR = [150 + s(t * 6) * 6, 165]; p.lift = s(t * 13) * 10; p.lean = 8; p.cape = 1; break; }
  }
  return p;
}

const neg = (a: [number, number]): [number, number] => [-a[0], -a[1]];
export function mirror(p: Pose): Pose { return { ...p, lean: -p.lean, head: -p.head, dx: -p.dx, aL: neg(p.aR), aR: neg(p.aL), lL: neg(p.lR), lR: neg(p.lL) }; }
export function blend(a: Pose, b: Pose, t: number): Pose {
  const m = (x: [number, number], y: [number, number]): [number, number] => [lerp(x[0], y[0], t), lerp(x[1], y[1], t)];
  return { lift: lerp(a.lift, b.lift, t), lean: lerp(a.lean, b.lean, t), head: lerp(a.head, b.head, t), aL: m(a.aL, b.aL), aR: m(a.aR, b.aR), lL: m(a.lL, b.lL), lR: m(a.lR, b.lR), cape: lerp(a.cape, b.cape, t), squash: lerp(a.squash, b.squash, t), dx: lerp(a.dx, b.dx, t) };
}
