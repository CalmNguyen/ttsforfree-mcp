// Gesture clips: pure functions of time (seconds since the clip started) -> joint angles (radians).
// Arms hang along -Y; rotation.x < 0 swings a hand forward (+Z), rotation.z swings it sideways.
// R = character's right arm (at -X): sideways-out is -z. L arm (at +X): out is +z.
import type { Clip } from "./types";

export type Pose = {
  rX: number; rZ: number; lX: number; lZ: number;
  legR: number; legL: number;
  headX: number; headY: number; headZ: number;
  bob: number; lean: number; twist: number;
};

const P = (): Pose => ({ rX: 0, rZ: -0.06, lX: 0, lZ: 0.06, legR: 0, legL: 0, headX: 0, headY: 0, headZ: 0, bob: 0, lean: 0, twist: 0 });
const s = Math.sin;
const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
/** rises 0 -> 1 over `d` seconds */
const rise = (t: number, d = 0.25) => easeOut(t / d);

export function clipPose(clip: Clip, t: number, seed: number): Pose {
  const p = P();
  const breathe = s(t * 2.2 + seed) * 0.02;
  p.bob = breathe * 0.4;
  p.rZ += s(t * 1.7 + seed) * 0.02;
  p.lZ -= s(t * 1.9 + seed * 2) * 0.02;
  const k = rise(t);
  switch (clip) {
    case "idle":
      p.headY = s(t * 0.8 + seed) * 0.05;
      break;
    case "talk":
      p.rX = (-0.35 + s(t * 5 + seed) * 0.12) * k;
      p.rZ = -0.2 * k;
      p.headX = s(t * 6) * 0.03;
      p.headY = s(t * 1.3 + seed) * 0.08;
      break;
    case "walk":
    case "run": {
      const run = clip === "run";
      const f = run ? 11 : 7.5, a = run ? 0.9 : 0.55;
      const w = s(t * f + seed);
      p.legR = w * a;
      p.legL = -w * a;
      p.rX = -w * a * 0.9;
      p.lX = w * a * 0.9;
      p.bob = Math.abs(s(t * f + seed)) * (run ? 0.28 : 0.12);
      p.lean = run ? 0.18 : 0.04;
      break;
    }
    case "wave":
      p.rZ = -2.6 * k;
      p.rX = -0.25 * k;
      p.rZ += s(t * 12) * 0.28 * k;
      p.headZ = 0.06 * k;
      break;
    case "point":
      p.rX = -1.55 * k;
      p.rZ = -0.15 * k;
      p.lean = 0.04 * k;
      break;
    case "cheer": {
      const j = Math.abs(s(t * 7));
      p.rZ = -2.7 * k; p.lZ = 2.7 * k;
      p.rZ += s(t * 9) * 0.15; p.lZ -= s(t * 9) * 0.15;
      p.bob = j * 0.5 * k;
      p.headX = -0.15 * k;
      break;
    }
    case "shock": {
      const jolt = t < 0.25 ? s((t / 0.25) * Math.PI) * 0.45 : 0;
      p.rZ = -1.9 * k; p.lZ = 1.9 * k;
      p.rX = -0.4 * k; p.lX = -0.4 * k;
      p.lean = -0.12 * k;
      p.bob = jolt;
      p.headX = -0.12 * k;
      break;
    }
    case "scared":
      p.rX = -1.9 * k; p.lX = -1.9 * k;
      p.rZ = 0.35 * k; p.lZ = -0.35 * k;
      p.lean = -0.1 * k;
      p.bob = s(t * 40) * 0.03;
      p.headX = 0.12 * k;
      break;
    case "think":
      p.rX = -2.0 * k; p.rZ = 0.5 * k;
      p.lX = -0.7 * k; p.lZ = -0.35 * k;
      p.headZ = 0.12 * k;
      p.headX = -0.08 * k;
      break;
    case "sad":
      p.headX = 0.35 * k;
      p.rZ = 0.05; p.lZ = -0.05;
      p.lean = 0.08 * k;
      p.bob = -0.08 * k;
      break;
    case "shrug": {
      const up = s(Math.min(1, t / 0.6) * Math.PI);
      p.rZ = -0.7 * k; p.lZ = 0.7 * k;
      p.rX = -0.9 * k; p.lX = -0.9 * k;
      p.bob = up * 0.12;
      p.headZ = 0.15 * k;
      break;
    }
    case "jump": {
      const ph = (t % 0.9) / 0.9;
      p.bob = Math.max(0, s(ph * Math.PI)) * 1.6;
      p.rZ = -2.4 * k; p.lZ = 2.4 * k;
      p.legR = -0.3 * s(ph * Math.PI); p.legL = 0.3 * s(ph * Math.PI);
      break;
    }
    case "hold":
      p.rX = -1.25 * k; p.rZ = 0.1 * k;
      p.headX = 0.1 * k;
      break;
    case "facepalm":
      p.rX = -2.35 * k; p.rZ = 0.55 * k;
      p.headX = 0.25 * k;
      break;
    case "cross":
      p.rX = -1.3 * k; p.lX = -1.3 * k;
      p.rZ = 0.95 * k; p.lZ = -0.95 * k;
      p.lean = -0.04 * k;
      p.headY = 0.1 * k;
      break;
    case "bow":
      p.lean = 0.45 * k;
      p.headX = 0.2 * k;
      break;
    case "sing": {
      const w = s(t * 3.4);
      p.rX = (-1.9 + w * 0.25) * k; p.rZ = (-0.75 - w * 0.15) * k;
      p.lX = -1.35 * k; p.lZ = -0.55 * k;
      p.headX = (-0.28 + s(t * 7) * 0.07) * k; p.headZ = w * 0.12 * k;
      p.lean = -0.1 * k; p.bob = Math.abs(w) * 0.1;
      break;
    }
    case "laugh":
      p.lean = -0.1 * k + s(t * 18) * 0.03;
      p.bob = Math.abs(s(t * 18)) * 0.06;
      p.rX = -0.6 * k; p.lX = -0.6 * k;
      p.rZ = 0.4 * k; p.lZ = -0.4 * k;
      p.headX = -0.2 * k;
      break;
  }
  return p;
}

/** Blend from pose a to pose b by x (0..1). */
export function mixPose(a: Pose, b: Pose, x: number): Pose {
  const o = { ...a };
  for (const key of Object.keys(a) as (keyof Pose)[]) o[key] = a[key] + (b[key] - a[key]) * x;
  return o;
}
