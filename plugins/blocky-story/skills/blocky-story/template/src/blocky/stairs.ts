// Floating spiral staircase around a house: step i sits at a fixed place, so actors, props and cameras can all refer to "step 412".
import * as THREE from "three";
import type { SetProp } from "./types";

const RISE = 0.5, STEP_A = (Math.PI * 2) / 26, RADIUS = 6.6, A0 = Math.PI / 2 + 0.55;

/** Top of step i (fractions allowed while climbing), yaw facing outward, yaw along the climb. */
export function stairAt(p: SetProp, i: number, dr = 0) {
  const a = A0 + i * STEP_A, r = RADIUS + dr;
  const k = Math.floor(i), f = i - k, up = f < 0.5 ? 0 : (f - 0.5) * 2;
  return {
    pos: new THREE.Vector3(p.pos[0] + Math.cos(a) * r, (k + 1 + up) * RISE, p.pos[1] + Math.sin(a) * r),
    out: Math.atan2(Math.cos(a), Math.sin(a)),
    along: Math.atan2(-Math.sin(a), Math.cos(a)),
    a,
  };
}

export function stairColor(i: number) {
  return new THREE.Color().setHSL((0.06 + i / 110) % 1, 0.62, 0.6);
}
