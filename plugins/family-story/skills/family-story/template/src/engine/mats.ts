// Shared materials: soft clay/felt look = standard material + coloured fresnel rim + tiny procedural grain.
import * as THREE from "three";

export type RenderMode = "final" | "clay" | "wire";
let MODE: RenderMode = "final";
export const setMode = (m: RenderMode) => { MODE = m; };
export const getMode = () => MODE;
/** Fine procedural grain costs a lot of fill rate on a software renderer; the family films switch it off. */
let GRAIN = true;
export const setGrain = (on: boolean) => { GRAIN = on; };

export function skin(color: string, opt: { rough?: number; rim?: number; grain?: number; metal?: number; emissive?: string; ei?: number } = {}) {
  const c = new THREE.Color(MODE === "final" ? color : "#cfc8c0");
  const m = new THREE.MeshStandardMaterial({ color: c, roughness: opt.rough ?? 0.72, metalness: MODE === "final" ? opt.metal ?? 0 : 0, envMapIntensity: 0.55 });
  if (opt.emissive && MODE === "final") { m.emissive = new THREE.Color(opt.emissive); m.emissiveIntensity = opt.ei ?? 1; }
  if (MODE === "wire") { m.wireframe = true; m.color.set("#7fe3ff"); m.emissive.set("#2b8fb8"); m.emissiveIntensity = 0.9; return m; }
  const noise = GRAIN, rim = opt.rim ?? 0.35, grain = opt.grain ?? 0.05;
  if (rim > 0 || grain > 0) {
    m.onBeforeCompile = (s) => {
      s.uniforms.uRim = { value: rim };
      s.uniforms.uGrain = { value: grain };
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vObj;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvObj = position;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>
varying vec3 vObj; uniform float uRim; uniform float uGrain;
float h31(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n31(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
        .replace("#include <color_fragment>", !noise ? "#include <color_fragment>" : `#include <color_fragment>
diffuseColor.rgb *= 1.0 + uGrain*(n31(vObj*70.0)-.5)*2.0 + uGrain*.8*(n31(vObj*9.0)-.5)*2.0;`)
        .replace("#include <opaque_fragment>", `float fr = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 2.6);
outgoingLight += uRim * fr * (diffuseColor.rgb*.75+.25) * (.35 + .65*saturate(normal.y*.6+.5));
#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => (noise ? "toon-skin" : "toon-skin-plain");
  }
  return m;
}

export const flat = (color: string, k = 1) => {
  if (MODE === "wire") return new THREE.MeshBasicMaterial({ color: "#7fe3ff", wireframe: true });
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(MODE === "final" ? color : "#8d867f").multiplyScalar(k) });
  return m;
};

export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, cast = true, receive = true) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}
export const ball = (r: number, mat: THREE.Material, sx = 1, sy = 1, sz = 1, seg = 40) => {
  const m = mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), mat);
  m.scale.set(sx, sy, sz);
  return m;
};
export const caps = (r: number, len: number, mat: THREE.Material) => mesh(new THREE.CapsuleGeometry(r, len, 10, 22), mat);

/** Box with rounded edges. */
export function rbox(w: number, h: number, d: number, r: number, mat: THREE.Material) {
  const s = new THREE.Shape(); const x = w / 2 - r, y = h / 2 - r;
  s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, 1.5 * Math.PI); s.absarc(x, -y, r, 1.5 * Math.PI, 2 * Math.PI);
  const b = Math.min(r * 0.6, d * 0.45);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 10 });
  g.translate(0, 0, -(d - 2 * b) / 2); g.scale(w / (w + 2 * b), h / (h + 2 * b), 1);
  return mesh(g, mat);
}
export function rng(seed: number) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
