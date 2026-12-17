// Particle effects as pure functions of time: positions are recomputed from (seed, t) every frame,
// so any frame can be rendered on its own (parallel render tabs).
import * as THREE from "three";
import { rng } from "./textures";
import type { VfxDef } from "./types";

export type Vfx = { object: THREE.Object3D; update: (t: number) => void };

function points(n: number, color: string, size: number, additive = true, opacity = 1) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  const mat = new THREE.PointsMaterial({
    color, size, transparent: true, opacity, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    map: dotTexture(),
  });
  return new THREE.Points(g, mat);
}

let dot: THREE.Texture | null = null;
function dotTexture() {
  if (dot) return dot;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.8)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  dot = new THREE.CanvasTexture(c);
  return dot;
}

export function buildVfx(def: VfxDef, seed: number, centre: THREE.Vector3): Vfx | null {
  const r = rng(seed + 31);
  switch (def.type) {
    case "rain":
    case "snow": {
      const snow = def.type === "snow";
      const n = snow ? 900 : def.heavy ? 2200 : 1200;
      const p = points(n, snow ? "#ffffff" : "#bcd3ff", snow ? 0.35 : 0.18, false, snow ? 0.95 : 0.7);
      const base = Array.from({ length: n }, () => [r() * 60 - 30, r() * 30, r() * 60 - 45, 0.6 + r() * 0.8]);
      const arr = (p.geometry.getAttribute("position") as THREE.BufferAttribute).array as Float32Array;
      return {
        object: p,
        update: (t) => {
          for (let i = 0; i < n; i++) {
            const [x, y, z, sp] = base[i];
            const fall = snow ? 2.2 * sp : 28 * sp;
            arr[i * 3] = centre.x + x + (snow ? Math.sin(t * 1.3 + i) * 0.6 : t * 2);
            arr[i * 3 + 1] = ((((y - t * fall) % 30) + 30) % 30);
            arr[i * 3 + 2] = centre.z + z;
          }
          p.geometry.getAttribute("position").needsUpdate = true;
        },
      };
    }
    case "embers":
    case "fireflies": {
      const fire = def.type === "embers";
      const n = fire ? 260 : 120;
      const p = points(n, fire ? "#ff9a3c" : "#e6ff7a", fire ? 0.28 : 0.4);
      const base = Array.from({ length: n }, () => [r() * 40 - 20, r() * 14, r() * 40 - 30, r() * 10]);
      const arr = (p.geometry.getAttribute("position") as THREE.BufferAttribute).array as Float32Array;
      return {
        object: p,
        update: (t) => {
          for (let i = 0; i < n; i++) {
            const [x, y, z, ph] = base[i];
            arr[i * 3] = centre.x + x + Math.sin(t * 0.7 + ph) * 1.2;
            arr[i * 3 + 1] = fire ? ((y + t * 2.2) % 14) + 0.3 : 1 + y * 0.4 + Math.sin(t * 1.1 + ph) * 0.8;
            arr[i * 3 + 2] = centre.z + z + Math.cos(t * 0.6 + ph) * 1.2;
          }
          p.geometry.getAttribute("position").needsUpdate = true;
          (p.material as THREE.PointsMaterial).opacity = fire ? 0.9 : 0.55 + Math.sin(t * 3) * 0.3;
        },
      };
    }
    case "sparkle":
    case "dust": {
      const at = new THREE.Vector3(...(def.at ?? [centre.x, 3, centre.z]));
      const n = def.type === "sparkle" ? def.count ?? 70 : 60;
      const color = def.type === "sparkle" ? def.color ?? "#fff0a0" : "#d9c9a8";
      const p = points(n, color, def.type === "sparkle" ? 0.45 : 0.6, def.type === "sparkle", def.type === "sparkle" ? 1 : 0.6);
      const dirs = Array.from({ length: n }, () => new THREE.Vector3(r() - 0.5, r() * 0.8 + (def.type === "dust" ? -0.3 : 0), r() - 0.5).normalize().multiplyScalar(1 + r() * 3));
      const arr = (p.geometry.getAttribute("position") as THREE.BufferAttribute).array as Float32Array;
      return {
        object: p,
        update: (t) => {
          const k = 1 - Math.exp(-t * 2.5);
          for (let i = 0; i < n; i++) {
            const d = dirs[i];
            arr[i * 3] = at.x + d.x * k * 1.4;
            arr[i * 3 + 1] = at.y + d.y * k * 1.4 + Math.sin(t * 4 + i) * 0.05;
            arr[i * 3 + 2] = at.z + d.z * k * 1.4;
          }
          p.geometry.getAttribute("position").needsUpdate = true;
          (p.material as THREE.PointsMaterial).opacity = def.type === "sparkle" ? 0.6 + Math.sin(t * 9) * 0.4 : Math.max(0, 0.7 - t * 0.4);
        },
      };
    }
    case "confetti": {
      const n = 380;
      const cols = ["#ff4d6d", "#ffd23f", "#3bceac", "#5b8cff", "#ff8c42"];
      const group = new THREE.Group();
      const geo = new THREE.PlaneGeometry(0.22, 0.12);
      const pieces = Array.from({ length: n }, (_, i) => {
        const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide }));
        group.add(mesh);
        return { mesh, x: r() * 30 - 15, y: 10 + r() * 12, z: r() * 20 - 12, sp: 1 + r() * 1.5, ph: r() * 6 };
      });
      return {
        object: group,
        update: (t) => {
          for (const q of pieces) {
            q.mesh.position.set(centre.x + q.x + Math.sin(t * 2 + q.ph) * 0.8, Math.max(0.05, q.y - t * 3 * q.sp), centre.z + q.z);
            q.mesh.rotation.set(t * 5 + q.ph, t * 3 + q.ph, 0);
          }
        },
      };
    }
    case "glow": {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), color: def.color ?? "#ffd76a", blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      s.position.set(...def.at);
      const size = def.size ?? 4;
      return { object: s, update: (t) => { const k = size * (1 + Math.sin(t * 3) * 0.08); s.scale.set(k, k, 1); } };
    }
    default:
      return null; // "flash" is drawn by the React layer
  }
}
