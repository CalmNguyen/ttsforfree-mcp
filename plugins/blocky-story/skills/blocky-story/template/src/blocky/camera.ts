// Camera recipes: Claude names a shot type and a target; the engine works out position, push-in, drift, whip, shake.
import * as THREE from "three";
import type { CameraDef, ShotType } from "./types";

type Recipe = { dist: number; height: number; lookY: number; fov: number };
const RECIPES: Record<ShotType, Recipe> = {
  wide: { dist: 19, height: 6.2, lookY: 3.2, fov: 46 },
  // 9:16 framing: the look point sits below the face so heads land in the upper third, clear of the captions
  medium: { dist: 10, height: 4.5, lookY: 3.3, fov: 44 },
  close: { dist: 5.6, height: 4.8, lookY: 4.0, fov: 42 },
  extreme: { dist: 3.5, height: 4.8, lookY: 4.3, fov: 40 },
  low: { dist: 7.5, height: 1.1, lookY: 4.2, fov: 48 },
  high: { dist: 10, height: 13, lookY: 2.2, fov: 46 },
  aerial: { dist: 26, height: 30, lookY: 0, fov: 50 },
  two: { dist: 11, height: 4.6, lookY: 3.3, fov: 44 },
  ots: { dist: 0, height: 0, lookY: 4.4, fov: 44 },
};

const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export type CamResult = { pos: THREE.Vector3; target: THREE.Vector3; fov: number; whip: number; roll: number };

function hash(n: number) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x) - 0.5;
}

/**
 * @param u progress 0..1 through the camera segment
 * @param t seconds since the segment started
 * @param where actor positions (feet) and scales
 */
export function evalCamera(def: CameraDef, u: number, t: number, where: (id: string) => { pos: THREE.Vector3; scale: number; az?: number } | undefined, firstActor?: string, secondActor?: string): CamResult {
  const r = RECIPES[def.type] ?? RECIPES.medium;
  const fov = def.fov ?? r.fov;
  const push = def.push ?? 0.18;
  const k = 1 - push * easeOut(Math.min(1, u * 1.1));
  const angle0 = ((def.angle ?? 0) * Math.PI) / 180;
  const drift = (((def.orbit ?? 0) * Math.PI) / 180) * easeInOut(u);
  let whip = 0;
  if (def.whip) {
    const w = Math.max(0, 1 - t / 0.28);
    whip = easeOut(w) * (def.whip === "left" ? -1 : 1);
  }
  const az = angle0 + drift + whip * 0.75;

  const focusOf = (id?: string) => {
    if (!id) return { p: new THREE.Vector3(0, 0, 0), s: 1, az: 0 };
    const w = where(id);
    return w ? { p: w.pos.clone(), s: w.scale, az: w.az ?? 0 } : { p: new THREE.Vector3(0, 0, 0), s: 1, az: 0 };
  };

  let pos: THREE.Vector3, target: THREE.Vector3;
  const targetId = typeof def.target === "string" ? def.target : undefined;
  if (Array.isArray(def.target)) {
    target = new THREE.Vector3(...def.target);
    const d = (def.dist ?? r.dist) * k;
    pos = target.clone().add(new THREE.Vector3(Math.sin(az) * d, r.height - r.lookY, Math.cos(az) * d));
    // a low shot stays near the ground and looks up at the point (towers, giants)
    if (def.height !== undefined) pos.y = def.height;
    else if (def.type === "low") pos.y = r.height;
  } else if (def.type === "ots") {
    const a = focusOf(def.over ?? secondActor), b = focusOf(targetId ?? firstActor);
    const dir = b.p.clone().sub(a.p).setY(0).normalize();
    const side = new THREE.Vector3(dir.z, 0, -dir.x);
    pos = a.p.clone().add(dir.clone().multiplyScalar(-3.2 * k)).add(side.multiplyScalar(1.7)).setY(5.2 * a.s + 0.2);
    target = b.p.clone().setY(r.lookY * b.s);
  } else if (def.type === "two") {
    const a = focusOf(targetId ?? firstActor), b = focusOf(def.over ?? secondActor);
    const mid = a.p.clone().add(b.p).multiplyScalar(0.5);
    const sep = a.p.distanceTo(b.p);
    const d = Math.max(def.dist ?? r.dist, sep * 1.6 + 5) * k;
    const s = (a.s + b.s) / 2;
    const az2 = az + a.az;
    target = mid.clone().add(new THREE.Vector3(0, r.lookY * s, 0));
    pos = mid.clone().add(new THREE.Vector3(Math.sin(az2) * d, def.height ?? r.height * s, Math.cos(az2) * d));
  } else {
    const f = focusOf(targetId ?? firstActor);
    const s = f.s;
    const d = (def.dist ?? r.dist) * k * (0.55 + 0.45 * s);
    const az2 = az + f.az;
    target = f.p.clone().add(new THREE.Vector3(0, r.lookY * s, 0));
    pos = f.p.clone().add(new THREE.Vector3(Math.sin(az2) * d, def.height ?? r.height * (def.type === "high" || def.type === "aerial" ? 1 : s), Math.cos(az2) * d));
  }

  let roll = 0;
  if (def.shake) {
    const f = Math.floor(t * 30);
    const amp = def.shake * 0.22;
    pos.x += hash(f) * amp;
    pos.y += hash(f + 17) * amp;
    target.x += hash(f + 33) * amp * 0.6;
    roll = hash(f + 51) * def.shake * 0.025;
  }
  return { pos, target, fov, whip, roll };
}
