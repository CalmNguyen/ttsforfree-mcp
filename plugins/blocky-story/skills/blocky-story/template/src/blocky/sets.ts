// Procedural sets. Actors stand around the origin; the default camera looks along -Z, so each set extends to -Z.
// Returns the static scenery plus handles the shot needs (windows to light, lamp lights, animated props).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { plastic } from "./avatar";
import { brickTexture, cobbleTexture, grassTexture, plankTexture, plasterTexture, rng, sandTexture, shade, signTexture, tileTexture } from "./textures";
import { stairAt, stairColor } from "./stairs";
import type { SetId, SetProp } from "./types";

export type SetBuild = {
  group: THREE.Group;
  windowMats: THREE.MeshStandardMaterial[];
  lampSpots: THREE.Vector3[];
  animated: { prop: SetProp; pivot: THREE.Object3D; axis: "y" | "x"; max: number }[];
  /** storeys that rise in on a word, props that sway */
  growing: { prop: SetProp; obj: THREE.Object3D }[];
  swaying: { prop: SetProp; obj: THREE.Object3D }[];
  /** steps that pop in on a word, things that slide */
  popping: { prop: SetProp; obj: THREE.Object3D; delay: number }[];
  moving: { prop: SetProp; obj: THREE.Object3D }[];
  /** water surfaces that ripple */
  water?: THREE.Mesh;
  indoor: boolean;
};

const HOUSE_COLORS = ["#d9c7a7", "#c9b38f", "#b9cbd8", "#e1b8a0", "#c7d3b3", "#d6c2d9", "#e8dcc2", "#b7a58e"];
const ROOF_COLORS = ["#a84d3c", "#7b3f35", "#5b6f8a", "#8a5a3c", "#6d4b6b"];

function m(g: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, shadow = true) {
  const o = new THREE.Mesh(g, mat);
  o.position.set(x, y, z);
  o.castShadow = shadow;
  o.receiveShadow = true;
  return o;
}

function rbox(w: number, h: number, d: number, r = 0.08) {
  return new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
}

function ground(group: THREE.Group, tex: THREE.Texture, size = 260) {
  const g = m(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }), 0, 0, 0, false);
  g.rotation.x = -Math.PI / 2;
  group.add(g);
}

function windowMat(base = "#ffd98a") {
  return new THREE.MeshStandardMaterial({ color: "#3f5266", emissive: new THREE.Color(base), emissiveIntensity: 0.1, roughness: 0.3 });
}

function house(group: THREE.Group, r: () => number, x: number, z: number, facing: 1 | -1, windows: THREE.MeshStandardMaterial[]) {
  const w = 7 + r() * 2.5, h = 7 + r() * 5, d = 7;
  const color = HOUSE_COLORS[Math.floor(r() * HOUSE_COLORS.length)];
  const wall = new THREE.MeshStandardMaterial({ map: r() > 0.5 ? brickTexture(color, 2) : plasterTexture(color, 2), roughness: 0.9 });
  const body = m(new THREE.BoxGeometry(d, h, w), wall, x, h / 2, z);
  group.add(body);
  const roofColor = ROOF_COLORS[Math.floor(r() * ROOF_COLORS.length)];
  const roofGeo = new THREE.CylinderGeometry(0.01, (d / 2) * 1.5, 3.2, 4, 1);
  const roof = m(roofGeo, plastic(roofColor), x, h + 1.6, z);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1, 1, w / d);
  group.add(roof);
  // windows on the street side
  const win = windowMat();
  windows.push(win);
  const face = x - facing * (d / 2 + 0.05);
  const rows = Math.max(1, Math.floor((h - 2) / 3.2));
  for (let row = 0; row < rows; row++) {
    for (const off of [-w / 4, w / 4]) {
      const pane = m(new THREE.BoxGeometry(0.2, 1.6, 1.3), win, face, 3 + row * 3.2, z + off, false);
      group.add(pane);
      const frame = m(new THREE.BoxGeometry(0.3, 1.9, 1.6), plastic(shade(color, -0.3)), face + facing * 0.08, 3 + row * 3.2, z + off, false);
      group.add(frame);
    }
  }
  const door = m(rbox(0.3, 2.6, 1.5), plastic(shade(roofColor, -0.1)), face, 1.3, z);
  group.add(door);
}

function lampPost(group: THREE.Group, x: number, z: number, spots: THREE.Vector3[]) {
  group.add(m(rbox(0.3, 5.5, 0.3), plastic("#2d2f36"), x, 2.75, z));
  const head = m(rbox(0.8, 0.8, 0.8, 0.12), new THREE.MeshStandardMaterial({ color: "#fff3c4", emissive: new THREE.Color("#ffcf6a"), emissiveIntensity: 0.2 }), x, 5.8, z, false);
  head.userData.lamp = true;
  group.add(head);
  spots.push(new THREE.Vector3(x, 5.6, z));
}

function tree(group: THREE.Group, r: () => number, x: number, z: number, scale = 1) {
  const t = new THREE.Group();
  t.add(m(rbox(0.8, 3.2, 0.8), plastic("#6b4a2f"), 0, 1.6, 0));
  const leaf = ["#4f9a46", "#5aa84c", "#3f8a3d", "#6bb35a"][Math.floor(r() * 4)];
  t.add(m(rbox(3.4, 2.6, 3.4, 0.4), plastic(leaf), 0, 4.2, 0));
  t.add(m(rbox(2.4, 1.8, 2.4, 0.35), plastic(shade(leaf, 0.06)), 0.2, 5.8, 0.1));
  t.position.set(x, 0, z);
  t.scale.setScalar(scale);
  t.rotation.y = r() * Math.PI;
  group.add(t);
}

function stars(group: THREE.Group) {
  const r = rng(99);
  const pos: number[] = [];
  for (let i = 0; i < 700; i++) {
    const a = r() * Math.PI * 2, e = 0.12 + r() * 1.2;
    pos.push(Math.cos(a) * Math.cos(e) * 230, Math.sin(e) * 230, Math.sin(a) * Math.cos(e) * 230);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: "#ffffff", size: 1.4, sizeAttenuation: false, fog: false }));
  group.add(p);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: "#f3f0dc", fog: false }));
  moon.position.set(-60, 120, -190);
  group.add(moon);
}

export function addSky(group: THREE.Group, withStars: boolean, sunDisc?: string) {
  if (withStars) stars(group);
  if (sunDisc) {
    const sun = new THREE.Mesh(new THREE.SphereGeometry(16, 24, 16), new THREE.MeshBasicMaterial({ color: sunDisc, fog: false }));
    sun.position.set(150, 30, -170);
    group.add(sun);
  }
}

function buildProp(group: THREE.Group, p: SetProp, out: SetBuild) {
  const o = new THREE.Group();
  o.position.set(p.pos[0], 0, p.pos[1]);
  o.rotation.y = ((p.yaw ?? 0) * Math.PI) / 180;
  o.scale.setScalar(p.scale ?? 1);
  const color = p.color ?? "#8a5a3c";
  const glow = p.glow ? { emissive: p.glow } : {};
  const anim = (pivot: THREE.Object3D, axis: "y" | "x", max: number) => {
    out.animated.push({ prop: p, pivot, axis, max });
  };
  if (p.sway) out.swaying.push({ prop: p, obj: o });
  switch (p.kind) {
    case "house": {
      // stacked storeys, 3.4 studs each, with a door, windows and a roof that sits on the top storey
      const n = Math.max(1, Math.min(60, p.floors ?? 1));
      const wall = new THREE.MeshStandardMaterial({ map: plasterTexture(color, 1), roughness: 0.9 });
      const win = windowMat();
      out.windowMats.push(win);
      const storey = (y: number, first: boolean) => {
        const g = new THREE.Group();
        g.position.y = y;
        g.add(m(new THREE.BoxGeometry(6.4, 3.4, 6), wall, 0, 1.7, 0));
        g.add(m(new THREE.BoxGeometry(6.6, 0.25, 6.2), plastic(shade(color, -0.2)), 0, 3.35, 0, false));
        if (first) {
          g.add(m(new THREE.BoxGeometry(1.5, 2.6, 0.2), plastic("#6b4a2f"), 0, 1.3, 3.02, false));
          for (const x of [-2.2, 2.2]) g.add(m(new THREE.BoxGeometry(1.2, 1.2, 0.2), win, x, 1.9, 3.02, false));
        } else for (const x of [-1.8, 0, 1.8]) g.add(m(new THREE.BoxGeometry(1.1, 1.3, 0.2), win, x, 1.8, 3.02, false));
        return g;
      };
      for (let i = 0; i < n; i++) o.add(storey(i * 3.4, i === 0));
      const roof = new THREE.Group();
      const rm = m(new THREE.CylinderGeometry(0.01, 4.9, 2.8, 4, 1), plastic(p.glow ? "#e3b23c" : "#a84d3c", glow), 0, 1.4, 0);
      rm.rotation.y = Math.PI / 4;
      roof.add(rm);
      roof.position.y = n * 3.4;
      o.add(roof);
      if (p.growOnWord !== undefined) {
        const extra = storey(n * 3.4, false);
        extra.userData.baseY = n * 3.4;
        roof.userData.baseY = n * 3.4;
        o.add(extra);
        out.growing.push({ prop: p, obj: extra }, { prop: p, obj: roof });
      }
      break;
    }
    case "door": {
      o.add(m(rbox(4.2, 6.6, 0.8), plastic(shade(color, -0.25)), 0, 3.3, -0.1));
      const hinge = new THREE.Group();
      hinge.position.set(-1.6, 0, 0.35);
      hinge.add(m(rbox(3.2, 5.8, 0.3), plastic(color, glow), 1.6, 2.9, 0));
      hinge.add(m(new THREE.SphereGeometry(0.18, 10, 8), plastic("#e3b23c"), 2.8, 2.9, 0.2));
      o.add(hinge);
      // what is behind the door: a glowing back panel
      o.add(m(new THREE.PlaneGeometry(3.2, 5.8), new THREE.MeshBasicMaterial({ color: p.glow ?? "#1d1d24" }), 0, 2.9, -0.05, false));
      anim(hinge, "y", -1.7);
      break;
    }
    case "gate": {
      o.add(m(rbox(2, 12, 2), plastic("#8d8a84"), -6, 6, 0));
      o.add(m(rbox(2, 12, 2), plastic("#8d8a84"), 6, 6, 0));
      o.add(m(rbox(14, 2.4, 2.2), plastic("#7c7972"), 0, 12.6, 0));
      for (const side of [-1, 1]) {
        const hinge = new THREE.Group();
        hinge.position.set(side * 5, 0, 0.4);
        hinge.add(m(rbox(5, 10.6, 0.5), plastic(color, glow), -side * 2.5, 5.3, 0));
        o.add(hinge);
        anim(hinge, "y", side * 1.5);
      }
      o.add(m(new THREE.PlaneGeometry(10, 10.6), new THREE.MeshBasicMaterial({ color: p.glow ?? "#fff1c1" }), 0, 5.3, -0.3, false));
      break;
    }
    case "chest": {
      o.add(m(rbox(2.2, 1.3, 1.4), plastic(color), 0, 0.65, 0));
      const hinge = new THREE.Group();
      hinge.position.set(0, 1.3, -0.7);
      hinge.add(m(rbox(2.3, 0.5, 1.5), plastic(shade(color, -0.08)), 0, 0.25, 0.72));
      o.add(hinge);
      o.add(m(rbox(0.4, 0.4, 0.15), plastic("#e3b23c"), 0, 1.1, 0.72));
      if (p.glow) o.add(m(new THREE.SphereGeometry(0.6, 12, 10), new THREE.MeshBasicMaterial({ color: p.glow, transparent: true, opacity: 0.7 }), 0, 1.4, 0, false));
      anim(hinge, "x", -1.6);
      break;
    }
    case "sign": {
      o.add(m(rbox(0.3, 4, 0.3), plastic("#6b4a2f"), 0, 2, 0));
      const board = m(new THREE.BoxGeometry(3.6, 1.8, 0.2), new THREE.MeshStandardMaterial({ map: signTexture(p.label ?? "", color), roughness: 0.8 }), 0, 4.1, 0.1);
      o.add(board);
      break;
    }
    case "tree":
      tree(o, rng(Math.round(p.pos[0] * 7 + p.pos[1] * 13)), 0, 0, 1);
      break;
    case "lamp":
      lampPost(o, 0, 0, out.lampSpots);
      out.lampSpots[out.lampSpots.length - 1].set(p.pos[0], 5.6, p.pos[1]);
      break;
    case "crate":
    case "box":
      o.add(m(rbox(1.6, 1.6, 1.6, 0.06), new THREE.MeshStandardMaterial({ map: plankTexture(p.color ?? "#b58a55", 1), roughness: 0.85 }), 0, 0.8, 0));
      break;
    case "table":
      o.add(m(rbox(5, 0.3, 2.6), new THREE.MeshStandardMaterial({ map: plankTexture(p.color ?? "#9c6b41", 1) }), 0, 2.4, 0));
      for (const [x, z] of [[-2.2, -1], [2.2, -1], [-2.2, 1], [2.2, 1]]) o.add(m(rbox(0.3, 2.3, 0.3), plastic(shade(p.color ?? "#9c6b41", -0.15)), x, 1.15, z));
      break;
    case "bench":
      o.add(m(rbox(4, 0.3, 1.2), plastic(color), 0, 1.3, 0));
      o.add(m(rbox(4, 1.2, 0.25), plastic(color), 0, 2.2, -0.5));
      for (const x of [-1.7, 1.7]) o.add(m(rbox(0.25, 1.3, 1), plastic("#3a3a3a"), x, 0.65, 0));
      break;
    case "well":
      o.add(m(new THREE.CylinderGeometry(1.8, 1.8, 1.6, 16), new THREE.MeshStandardMaterial({ map: brickTexture("#9a948a", 1) }), 0, 0.8, 0));
      o.add(m(new THREE.CylinderGeometry(1.5, 1.5, 0.1, 16), new THREE.MeshStandardMaterial({ color: "#1d3a5a", emissive: new THREE.Color(p.glow ?? "#000"), emissiveIntensity: p.glow ? 1 : 0 }), 0, 1.5, 0, false));
      o.add(m(rbox(0.25, 3.5, 0.25), plastic("#6b4a2f"), -1.6, 2.4, 0));
      o.add(m(rbox(0.25, 3.5, 0.25), plastic("#6b4a2f"), 1.6, 2.4, 0));
      o.add(m(new THREE.CylinderGeometry(0.01, 2.6, 1.4, 4), plastic("#8a4b3a"), 0, 4.6, 0));
      break;
    case "tower":
      o.add(m(new THREE.CylinderGeometry(3, 3.4, 22, 12), new THREE.MeshStandardMaterial({ map: brickTexture(p.color ?? "#a49a8a", 3) }), 0, 11, 0));
      o.add(m(new THREE.ConeGeometry(4.2, 6, 12), plastic("#5b6f8a"), 0, 25, 0));
      o.add(m(new THREE.CylinderGeometry(1.6, 1.6, 0.3, 24), new THREE.MeshStandardMaterial({ color: "#f7f1de", emissive: new THREE.Color(p.glow ?? "#000"), emissiveIntensity: p.glow ? 0.8 : 0 }), 0, 17, 3.2, false).rotateX(Math.PI / 2));
      break;
    case "fountain":
      o.add(m(new THREE.CylinderGeometry(4, 4.2, 1, 24), plastic("#bfb8ab"), 0, 0.5, 0));
      o.add(m(new THREE.CylinderGeometry(3.6, 3.6, 0.1, 24), new THREE.MeshStandardMaterial({ color: "#4d8fc7", emissive: new THREE.Color("#1d4f7a"), emissiveIntensity: 0.3, roughness: 0.2 }), 0, 0.95, 0, false));
      o.add(m(new THREE.CylinderGeometry(0.5, 0.7, 3, 12), plastic("#bfb8ab"), 0, 2, 0));
      o.add(m(new THREE.CylinderGeometry(1.6, 1.2, 0.5, 16), plastic("#bfb8ab"), 0, 3.6, 0));
      break;
    case "key": {
      const mat = plastic(p.color ?? "#ffd34d", { emissive: p.glow ?? "#c88f10" });
      const k = new THREE.Group();
      k.add(m(new THREE.TorusGeometry(0.9, 0.28, 10, 24), mat, 0, 4.5, 0));
      k.add(m(rbox(0.4, 2.8, 0.4), mat, 0, 2.3, 0));
      k.add(m(rbox(0.9, 0.4, 0.4), mat, 0.45, 1.2, 0));
      k.add(m(rbox(0.7, 0.4, 0.4), mat, 0.35, 1.8, 0));
      o.add(k);
      break;
    }
    case "cart": {
      // street-food cart: glass box with bread, umbrella, name board, little loudspeaker
      const body = p.color ?? "#d8392f", steel = plastic("#c9d2dc"), bread = plastic("#d99a45"), crust = plastic("#b87430");
      o.add(m(rbox(4.6, 1.9, 2), plastic(body), 0, 1.75, 0));
      o.add(m(rbox(4.8, 0.16, 2.2), steel, 0, 2.78, 0));
      const board = m(new THREE.PlaneGeometry(4.2, 1.5), new THREE.MeshStandardMaterial({ map: signTexture(p.label ?? "BÁNH MÌ", "#1f6b45"), roughness: 0.7 }), 0, 1.78, 1.02, false);
      (board.material as THREE.MeshStandardMaterial).map!.repeat.set(1, 0.5); (board.material as THREE.MeshStandardMaterial).map!.offset.set(0, 0.5);
      o.add(board);
      for (const x of [-2.2, 2.2]) for (const z of [-0.95, 0.95]) o.add(m(rbox(0.1, 1.5, 0.1), steel, x, 3.6, z));
      o.add(m(rbox(4.6, 0.12, 2.1), steel, 0, 4.36, 0));
      const glass = new THREE.MeshStandardMaterial({ color: "#d6ecf5", transparent: true, opacity: 0.18, roughness: 0.1 });
      o.add(m(new THREE.BoxGeometry(4.4, 1.45, 0.04), glass, 0, 3.58, 0.98, false));
      for (let i = 0; i < 11; i++) { const b = m(new THREE.CapsuleGeometry(0.24, 0.85, 6, 14), i % 2 ? bread : crust, -1.75 + (i % 6) * 0.68 + (i > 5 ? 0.3 : 0), 3.1 + (i > 5 ? 0.42 : 0), 0.1 + (i % 3) * 0.16); b.rotation.set(1.25, 0, 0.18 * ((i % 3) - 1)); o.add(b); }
      for (const x of [-1.6, 1.6]) for (const z of [-1.05, 1.05]) { const w = m(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 24), plastic("#26272d"), x, 0.62, z); w.rotation.x = Math.PI / 2; o.add(w); }
      o.add(m(rbox(0.12, 3.2, 0.12), steel, -1.9, 5.7, -0.7));
      for (let i = 0; i < 8; i++) { const u = m(new THREE.CylinderGeometry(0.05, 2.7, 0.95, 5, 1, false, (i * Math.PI) / 4, Math.PI / 4), plastic(i % 2 ? "#ffffff" : body), -1.9, 7.4, -0.7); o.add(u); }
      const horn = m(new THREE.CylinderGeometry(0.42, 0.12, 0.62, 20), plastic("#9aa4ae"), 1.7, 4.8, 0.55); horn.rotation.x = Math.PI / 2; o.add(horn);
      break;
    }
    case "speaker": {
      // neighbourhood loudspeakers on a concrete pole
      const pole = plastic("#a9a59c"), grey = plastic("#8f9aa6");
      o.add(m(new THREE.CylinderGeometry(0.2, 0.28, 9.4, 14), pole, 0, 4.7, 0));
      o.add(m(rbox(2.6, 0.16, 0.16), plastic("#6b7078"), 0, 8.3, 0.1));
      for (const s of [-1, 1]) { const h = new THREE.Group(), cone = m(new THREE.CylinderGeometry(0.98, 0.2, 1.35, 28, 1, true), grey); (cone.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; cone.rotation.x = Math.PI / 2; cone.position.z = 0.6; h.add(cone); h.add(m(new THREE.SphereGeometry(0.24, 16, 12), plastic("#5c646d"), 0, 0, 0.45)); const back = m(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 18), plastic("#5c646d"), 0, 0, -0.25); back.rotation.x = Math.PI / 2; h.add(back); h.position.set(s * 1.05, 8.3, 0.35); h.rotation.set(0.32, s * 0.42, 0); o.add(h); }
      break;
    }
    case "radio": {
      const wood = plastic(p.color ?? "#8a4b26"), gold = plastic("#e3b23c"), y = 2.55;
      o.add(m(rbox(2.7, 1.6, 0.9, 0.14), wood, 0, y + 0.8, 0));
      o.add(m(new THREE.CylinderGeometry(0.56, 0.56, 0.08, 30), plastic("#e9d8b4"), -0.62, y + 0.82, 0.45).rotateX(Math.PI / 2));
      for (let i = 0; i < 5; i++) o.add(m(rbox(0.85, 0.05, 0.04), plastic("#8a6a48"), -0.62, y + 0.5 + i * 0.16, 0.51, false));
      o.add(m(rbox(1.0, 0.42, 0.06), new THREE.MeshStandardMaterial({ color: "#ffe6a3", emissive: new THREE.Color("#ffb83d"), emissiveIntensity: 0.7 }), 0.68, y + 1.08, 0.46, false));
      for (const x of [0.4, 0.95]) o.add(m(new THREE.CylinderGeometry(0.15, 0.15, 0.14, 20), gold, x, y + 0.5, 0.5).rotateX(Math.PI / 2));
      const ant = m(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 8), plastic("#c9d2dc"), 1.45, y + 2.4, -0.2); ant.rotation.z = -0.4; o.add(ant);
      break;
    }
    case "stairs": {
      o.position.set(0, 0, 0);
      const n = Math.max(0, p.floors ?? 0), geo = rbox(3.1, 0.42, 1.75, 0.12), mat = new THREE.MeshStandardMaterial({ roughness: 0.7 });
      const inst = new THREE.InstancedMesh(geo, mat, Math.max(1, n)), d = new THREE.Object3D();
      inst.count = n;
      for (let i = 0; i < n; i++) { const s = stairAt(p, i); d.position.copy(s.pos).y -= 0.21; d.rotation.y = -s.a; d.updateMatrix(); inst.setMatrixAt(i, d.matrix); inst.setColorAt(i, stairColor(i)); }
      inst.castShadow = inst.receiveShadow = true; inst.frustumCulled = false;
      o.add(inst);
      if (p.growOnWord !== undefined) for (let k = 0; k < (p.add ?? 1); k++) {
        const s = stairAt(p, n + k), c = stairColor(n + k), st = m(geo, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.6 }));
        st.position.copy(s.pos).y -= 0.21; st.rotation.y = -s.a; o.add(st);
        out.popping.push({ prop: p, obj: st, delay: k * 0.24 });
      }
      break;
    }
    case "ball": {
      const b = new THREE.Group(); b.position.y = 0.75;
      b.add(m(new THREE.SphereGeometry(0.75, 24, 18), plastic("#f7f7f7"), 0, 0, 0));
      for (const v of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0.6, 0.6, 0.55], [-0.6, 0.6, 0.55], [0.6, -0.6, 0.55], [-0.6, -0.6, 0.55]]) { const q = m(new THREE.SphereGeometry(0.22, 10, 8), plastic("#23262e"), 0, 0, 0, false); q.position.set(v[0], v[1], v[2]).normalize().multiplyScalar(0.6); b.add(q); }
      o.add(b);
      if (p.to) out.moving.push({ prop: p, obj: o });
      break;
    }
    case "cloudsea": {
      const r = rng(77), n = 1300, mat = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: new THREE.Color("#ffd9ae"), emissiveIntensity: 0.22, roughness: 1 });
      const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), mat, n), d = new THREE.Object3D(), y = p.y ?? 0;
      for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, R = 3 + Math.pow(r(), 0.7) * 260, sc = 3 + r() * 5 + R * 0.05; d.position.set(Math.cos(a) * R, y - sc * 0.55 + r() * 1.6, Math.sin(a) * R); d.scale.set(sc * 1.5, sc * 0.62, sc * 1.3); d.rotation.y = r() * 3; d.updateMatrix(); inst.setMatrixAt(i, d.matrix); }
      inst.frustumCulled = false; inst.receiveShadow = true; o.position.set(0, 0, 0); o.add(inst);
      const base = m(new THREE.CircleGeometry(500, 48), new THREE.MeshStandardMaterial({ color: "#fff1df", roughness: 1 }), 0, y - 3.4, 0, false); base.rotation.x = -Math.PI / 2; o.add(base);
      break;
    }
    case "rock":
      o.add(m(new THREE.DodecahedronGeometry(1.4, 0), plastic(p.color ?? "#8b8b8b"), 0, 0.9, 0));
      break;
    case "cloud": {
      const mat = plastic(p.color ?? "#e8edf4");
      for (const [x, y, s] of [[0, 0, 1.4], [1.3, -0.2, 1.0], [-1.3, -0.1, 1.1], [0.4, 0.6, 1.0]]) o.add(m(new THREE.SphereGeometry(s, 14, 10), mat, x, 9 + y, 0));
      break;
    }
  }
  group.add(o);
}

export function buildSet(id: SetId, seed: number, props: SetProp[] = []): SetBuild {
  const group = new THREE.Group();
  const out: SetBuild = { group, windowMats: [], lampSpots: [], animated: [], growing: [], swaying: [], popping: [], moving: [], indoor: id === "room" || id === "school" };
  const r = rng(seed + 1);
  switch (id) {
    case "street": {
      ground(group, cobbleTexture("#b7a690", 60));
      // pavements
      for (const side of [-1, 1]) {
        const pave = m(new THREE.BoxGeometry(4, 0.25, 240), new THREE.MeshStandardMaterial({ map: tileTexture("#c9c1b4", 1), roughness: 0.9 }), side * 9.5, 0.12, -80, false);
        (pave.material as THREE.MeshStandardMaterial).map!.repeat.set(2, 120);
        group.add(pave);
        for (let z = 18; z > -170; z -= 9 + r() * 1.5) house(group, r, side * 15, z, side as 1 | -1, out.windowMats);
        for (let z = 10; z > -150; z -= 14) lampPost(group, side * 8, z + (side > 0 ? 7 : 0), out.lampSpots);
      }
      break;
    }
    case "studio": {
      const floor = m(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6 }), 0, 0, 0, false);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      group.add(floor);
      const grid = new THREE.GridHelper(200, 80, "#cfd3e0", "#dfe2ec");
      grid.position.y = 0.02;
      group.add(grid);
      break;
    }
    case "plaza": {
      ground(group, tileTexture("#cfc6b6", 40));
      for (let i = 0; i < 16; i++) {
        const a = Math.PI * 0.55 + (i / 15) * Math.PI * 1.9;
        const R = 34 + r() * 6;
        house(group, r, Math.cos(a) * R, Math.sin(a) * R - 12, Math.cos(a) > 0 ? 1 : -1, out.windowMats);
      }
      if (!props.some((p) => p.kind === "fountain")) buildProp(group, { kind: "fountain", pos: [0, -16] }, out);
      for (const x of [-10, 10]) lampPost(group, x, -6, out.lampSpots);
      break;
    }
    case "park": {
      ground(group, grassTexture("#6aa851", 50));
      const path = m(new THREE.PlaneGeometry(5, 220), new THREE.MeshStandardMaterial({ map: sandTexture("#d8c39a", 1), roughness: 1 }), 0, 0.02, -90, false);
      path.rotation.x = -Math.PI / 2;
      group.add(path);
      for (let i = 0; i < 46; i++) {
        const x = (r() > 0.5 ? 1 : -1) * (8 + r() * 40), z = 10 - r() * 120;
        tree(group, r, x, z, 0.9 + r() * 0.6);
      }
      for (let i = 0; i < 5; i++) {
        const hill = m(new THREE.SphereGeometry(40 + r() * 30, 24, 12), plastic(shade("#5f9b4d", -0.05 + r() * 0.08)), -140 + i * 70, -18, -170 - r() * 20, false);
        hill.scale.y = 0.45;
        group.add(hill);
      }
      for (let z = 6; z > -60; z -= 16) lampPost(group, 4, z, out.lampSpots);
      break;
    }
    case "beach": {
      ground(group, sandTexture("#e6d1a3", 40));
      const sea = m(new THREE.PlaneGeometry(400, 240), new THREE.MeshStandardMaterial({ color: "#3d9ad1", roughness: 0.15, metalness: 0.1, emissive: new THREE.Color("#0f4f7a"), emissiveIntensity: 0.25 }), 0, 0.08, -140, false);
      sea.rotation.x = -Math.PI / 2;
      group.add(sea);
      out.water = sea;
      for (let i = 0; i < 10; i++) {
        const x = (r() > 0.5 ? 1 : -1) * (10 + r() * 30), z = 8 - r() * 16;
        const palm = new THREE.Group();
        palm.add(m(rbox(0.7, 7, 0.7), plastic("#8b6a43"), 0, 3.5, 0));
        for (let k = 0; k < 5; k++) {
          const leaf = m(rbox(4.2, 0.2, 1.1), plastic("#4e9a43"), 2, 7, 0);
          const piv = new THREE.Group(); piv.add(leaf); piv.rotation.y = (k / 5) * Math.PI * 2; piv.rotation.z = -0.3; piv.position.y = 0;
          palm.add(piv);
        }
        palm.position.set(x, 0, z);
        group.add(palm);
      }
      break;
    }
    case "room":
    case "school": {
      const floor = m(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: plankTexture("#a87a4e", 6), roughness: 0.8 }), 0, 0, -6, false);
      floor.rotation.x = -Math.PI / 2;
      group.add(floor);
      const wallColor = id === "school" ? "#d7e2d0" : ["#e5d6bd", "#cfdbe6", "#e3c9c0"][Math.floor(r() * 3)];
      const wallMat = new THREE.MeshStandardMaterial({ map: id === "room" && r() > 0.5 ? brickTexture(shade(wallColor, -0.1), 3) : plasterTexture(wallColor, 3), roughness: 0.95 });
      group.add(m(new THREE.BoxGeometry(40, 16, 0.6), wallMat, 0, 8, -14));
      for (const side of [-1, 1]) {
        const w = m(new THREE.BoxGeometry(0.6, 16, 40), wallMat, side * 14, 8, -6);
        group.add(w);
      }
      // baseboard
      group.add(m(new THREE.BoxGeometry(40, 0.8, 0.2), plastic(shade(wallColor, -0.35)), 0, 0.4, -13.6, false));
      // windows on the back wall: bright panes = sky
      const win = windowMat("#cfe6ff");
      out.windowMats.push(win);
      for (const x of id === "school" ? [-9, 9] : [-7]) {
        group.add(m(new THREE.BoxGeometry(4.6, 5.2, 0.3), plastic("#f4efe6"), x, 7.5, -13.6, false));
        group.add(m(new THREE.BoxGeometry(4, 4.6, 0.32), win, x, 7.5, -13.55, false));
        group.add(m(new THREE.BoxGeometry(0.25, 4.6, 0.34), plastic("#f4efe6"), x, 7.5, -13.5, false));
      }
      if (id === "school") {
        group.add(m(new THREE.BoxGeometry(12, 5.5, 0.2), new THREE.MeshStandardMaterial({ color: "#2f4f3e", roughness: 0.9 }), 0, 7.5, -13.6, false));
        group.add(m(new THREE.BoxGeometry(12.6, 0.3, 0.6), plastic("#8a6a48"), 0, 4.6, -13.4, false));
        for (let row = 0; row < 3; row++) for (const x of [-7, -2.5, 2.5, 7]) {
          const desk = new THREE.Group();
          desk.add(m(rbox(3, 0.25, 1.8), plastic("#c49a68"), 0, 2.2, 0));
          desk.add(m(rbox(0.25, 2.1, 0.25), plastic("#5c5c66"), -1.2, 1.05, 0));
          desk.add(m(rbox(0.25, 2.1, 0.25), plastic("#5c5c66"), 1.2, 1.05, 0));
          desk.position.set(x, 0, -9 + row * 5.5);
          if (Math.abs(x) > 3 || row === 0) group.add(desk);
        }
      } else {
        // shelf + picture + rug
        const shelf = new THREE.Group();
        shelf.add(m(rbox(5, 7, 1.4), plastic("#8a5a3c"), 0, 3.5, 0));
        for (let k = 0; k < 3; k++) for (let b = 0; b < 5; b++) shelf.add(m(rbox(0.6, 1.4 + r() * 0.4, 1), plastic(["#c44d4d", "#3f7fbf", "#e3b23c", "#5a9e5a", "#8a6bbf"][b]), -1.8 + b * 0.85, 1.5 + k * 2.2, 0.25));
        shelf.position.set(8, 0, -12.8);
        group.add(shelf);
        group.add(m(new THREE.BoxGeometry(3.6, 2.6, 0.2), plastic("#6b4a2f"), 1, 9, -13.6, false));
        group.add(m(new THREE.BoxGeometry(3.1, 2.1, 0.22), plastic("#f0b36b"), 1, 9, -13.5, false));
        const rug = m(new THREE.CylinderGeometry(5, 5, 0.06, 32), plastic("#b84a4a"), 0, 0.03, -3, false);
        group.add(rug);
      }
      out.lampSpots.push(new THREE.Vector3(0, 13, -4));
      break;
    }
  }
  const tower = props.find((p) => p.kind === "stairs");
  for (const def of props) {
    // cloud tops sit a little below the last step unless the story gives a height
    const p = def.kind === "cloudsea" && def.y === undefined && tower ? { ...def, y: ((tower.floors ?? 0) + 1) * 0.5 - 8 } : def;
    buildProp(group, p, out);
    if (p.stair !== undefined && tower) { const s = stairAt(tower, p.stair, p.kind === "sign" ? 1.05 : -0.75), o = group.children[group.children.length - 1]; o.position.copy(s.pos); o.rotation.y = s.out + ((p.yaw ?? 0) * Math.PI) / 180; }
  }
  return out;
}
