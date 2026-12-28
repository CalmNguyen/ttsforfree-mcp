// Block avatar: legs 0..2, torso 2..4, head 4.05..5.25 (studs). Joints: hips, shoulders, neck.
// The character faces +Z. "R" is the character's right hand (screen-left when it faces the camera): gestures use it.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { faceTexture } from "./faces";
import { shade, shirtTexture } from "./textures";
import type { Character, Expression, HandProp, Look } from "./types";

export type Avatar = {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  face: THREE.MeshLambertMaterial;
  handR: THREE.Group;
  glasses: boolean;
  setFace: (expr: Expression, open: number, blink: boolean, look: Look) => void;
  setProp: (prop: HandProp, color?: string) => void;
};

const geo = {
  head: new RoundedBoxGeometry(1.25, 1.2, 1.2, 4, 0.22),
  torso: new RoundedBoxGeometry(2, 2, 1, 2, 0.08),
  limb: new RoundedBoxGeometry(0.98, 2, 0.98, 2, 0.08),
  hand: new RoundedBoxGeometry(0.9, 0.45, 0.9, 2, 0.12),
  shoe: new RoundedBoxGeometry(1.0, 0.35, 1.08, 2, 0.1),
};

const mats = new Map<string, THREE.Material>();
export function plastic(color: string, opts: { emissive?: string; map?: THREE.Texture } = {}) {
  const key = `${color}|${opts.emissive ?? ""}|${opts.map?.uuid ?? ""}`;
  let m = mats.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color: opts.map ? "#ffffff" : color,
      map: opts.map ?? null,
      roughness: 0.62,
      metalness: 0.02,
      emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color("#000000"),
      emissiveIntensity: opts.emissive ? 0.9 : 0,
    });
    mats.set(key, m);
  }
  return m;
}

function mesh(g: THREE.BufferGeometry, m: THREE.Material, y = 0) {
  const x = new THREE.Mesh(g, m);
  x.position.y = y;
  x.castShadow = true;
  x.receiveShadow = true;
  return x;
}

function box(w: number, h: number, d: number, color: string, r = 0.06) {
  return mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), plastic(color));
}

function hair(group: THREE.Group, style: string, color: string) {
  const c = color;
  const add = (o: THREE.Object3D) => group.add(o);
  switch (style) {
    case "short": {
      const top = box(1.34, 0.34, 1.3, c, 0.14); top.position.set(0, 0.62, -0.02); add(top);
      const back = box(1.34, 0.9, 0.3, c, 0.1); back.position.set(0, 0.2, -0.52); add(back);
      const fringe = box(1.3, 0.22, 0.2, c, 0.08); fringe.position.set(0, 0.5, 0.58); fringe.rotation.x = 0.2; add(fringe);
      break;
    }
    case "spiky": {
      const top = box(1.32, 0.28, 1.28, c, 0.1); top.position.set(0, 0.6, 0); add(top);
      const cone = new THREE.ConeGeometry(0.2, 0.62, 4);
      for (let i = 0; i < 6; i++) {
        const s = mesh(cone, plastic(c)); s.position.set(-0.5 + (i % 3) * 0.5, 0.92, i < 3 ? 0.2 : -0.28); s.rotation.z = (i % 3 - 1) * 0.35; add(s);
      }
      break;
    }
    case "bun": {
      const top = box(1.34, 0.32, 1.3, c, 0.14); top.position.set(0, 0.6, -0.02); add(top);
      const bun = mesh(new THREE.SphereGeometry(0.34, 16, 12), plastic(c)); bun.position.set(0, 1.0, -0.2); add(bun);
      break;
    }
    case "long": {
      const top = box(1.36, 0.34, 1.32, c, 0.14); top.position.set(0, 0.62, -0.02); add(top);
      const back = box(1.4, 1.7, 0.34, c, 0.12); back.position.set(0, -0.15, -0.55); add(back);
      const sideL = box(0.18, 1.2, 1.0, c); sideL.position.set(0.68, 0.05, -0.08); add(sideL);
      const sideR = sideL.clone(); sideR.position.x = -0.68; add(sideR);
      break;
    }
    case "curly": {
      const ball = new THREE.SphereGeometry(0.3, 10, 8);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const s = mesh(ball, plastic(c)); s.position.set(Math.cos(a) * 0.48, 0.66 + (i % 2) * 0.1, Math.sin(a) * 0.46 - 0.05); add(s);
      }
      const cap = box(1.2, 0.3, 1.2, c, 0.14); cap.position.set(0, 0.7, -0.02); add(cap);
      break;
    }
    case "mohawk": {
      const m = box(0.3, 0.6, 1.2, c, 0.1); m.position.set(0, 0.85, -0.05); add(m);
      break;
    }
    case "pigtails": {
      const top = box(1.34, 0.32, 1.3, c, 0.14); top.position.set(0, 0.6, -0.02); add(top);
      for (const side of [-1, 1]) {
        const p = mesh(new THREE.SphereGeometry(0.28, 12, 10), plastic(c)); p.position.set(side * 0.82, 0.35, -0.2); p.scale.set(1, 1.4, 1); add(p);
      }
      break;
    }
  }
}

function hat(group: THREE.Group, style: string, color: string) {
  const add = (o: THREE.Object3D) => group.add(o);
  switch (style) {
    case "cap": {
      const crown = box(1.36, 0.42, 1.32, color, 0.16); crown.position.set(0, 0.7, 0); add(crown);
      const brim = box(1.2, 0.08, 0.6, shade(color, -0.1), 0.03); brim.position.set(0, 0.52, 0.85); add(brim);
      break;
    }
    case "beanie": {
      const b = box(1.38, 0.55, 1.34, color, 0.2); b.position.set(0, 0.68, 0); add(b);
      const fold = box(1.42, 0.2, 1.38, shade(color, -0.12), 0.08); fold.position.set(0, 0.44, 0); add(fold);
      const pom = mesh(new THREE.SphereGeometry(0.2, 10, 8), plastic("#f4f4f4")); pom.position.set(0, 1.04, 0); add(pom);
      break;
    }
    case "crown": {
      const band = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.32, 8, 1, true), plastic(color, { emissive: shade(color, -0.3) }));
      (band.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
      band.position.set(0, 0.78, 0); add(band);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const s = mesh(new THREE.ConeGeometry(0.12, 0.3, 4), plastic(color)); s.position.set(Math.cos(a) * 0.55, 1.05, Math.sin(a) * 0.55); add(s);
      }
      break;
    }
    case "wizard": {
      const brim = mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.08, 20), plastic(color)); brim.position.set(0, 0.62, 0); add(brim);
      const cone = mesh(new THREE.ConeGeometry(0.62, 1.5, 20), plastic(color)); cone.position.set(0, 1.4, -0.05); cone.rotation.x = -0.15; add(cone);
      break;
    }
    case "nonla": {
      const cone = mesh(new THREE.ConeGeometry(1.32, 0.86, 40), plastic(color)); cone.position.set(0, 0.98, 0); add(cone);
      for (const [r, y] of [[1.3, 0.57], [0.98, 0.78], [0.62, 1.01]] as const) { const ring = mesh(new THREE.TorusGeometry(r, 0.022, 6, 40), plastic(shade(color, -0.16))); ring.rotation.x = Math.PI / 2; ring.position.set(0, y, 0); add(ring); }
      const strap = mesh(new THREE.TorusGeometry(0.72, 0.035, 6, 30, Math.PI), plastic("#d6457a")); strap.rotation.z = Math.PI; strap.position.set(0, 0.35, 0.1); add(strap);
      break;
    }
    case "headband": {
      const b = box(1.32, 0.16, 1.28, color, 0.05); b.position.set(0, 0.38, 0); add(b);
      break;
    }
    case "chef": {
      const b = mesh(new THREE.CylinderGeometry(0.62, 0.58, 0.5, 18), plastic("#ffffff")); b.position.set(0, 0.84, 0); add(b);
      const puff = mesh(new THREE.SphereGeometry(0.72, 16, 10), plastic("#ffffff")); puff.position.set(0, 1.2, 0); puff.scale.y = 0.6; add(puff);
      break;
    }
    case "helmet": {
      const h = mesh(new THREE.SphereGeometry(0.82, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), plastic(color)); h.position.set(0, 0.3, 0); add(h);
      break;
    }
  }
}

function propMesh(prop: HandProp, color = "#e3b23c") {
  const g = new THREE.Group();
  const add = (o: THREE.Object3D) => g.add(o);
  switch (prop) {
    case "key": {
      const ring = mesh(new THREE.TorusGeometry(0.22, 0.07, 8, 18), plastic(color, { emissive: shade(color, -0.25) })); ring.position.set(0, 0.25, 0); add(ring);
      const shaft = box(0.1, 0.7, 0.1, color, 0.03); shaft.position.set(0, -0.25, 0); add(shaft);
      const tooth = box(0.22, 0.1, 0.1, color, 0.02); tooth.position.set(0.12, -0.5, 0); add(tooth);
      g.rotation.z = 0.3;
      break;
    }
    case "lantern": {
      const body = mesh(new THREE.BoxGeometry(0.5, 0.6, 0.5), plastic("#fff3c4", { emissive: "#ffcf5a" })); add(body);
      const top = box(0.6, 0.12, 0.6, "#3b3b3b"); top.position.y = 0.36; add(top);
      const bottom = top.clone(); bottom.position.y = -0.36; add(bottom);
      g.position.y = -0.5;
      break;
    }
    case "book": {
      const b = box(0.8, 1.0, 0.22, color, 0.04); add(b);
      const pages = box(0.72, 0.92, 0.18, "#f6f1e2", 0.02); pages.position.x = 0.06; add(pages);
      break;
    }
    case "phone": {
      add(box(0.5, 0.9, 0.08, "#1f2330", 0.06));
      const screen = mesh(new THREE.PlaneGeometry(0.42, 0.8), plastic("#7fd3ff", { emissive: "#3b9bd6" })); screen.position.z = 0.05; add(screen);
      break;
    }
    case "flag": {
      const pole = box(0.08, 2.6, 0.08, "#6b4a2b", 0.03); pole.position.y = 0.8; add(pole);
      const cloth = mesh(new THREE.PlaneGeometry(1.0, 0.65), plastic(color)); (cloth.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
      cloth.position.set(0.52, 1.75, 0); add(cloth);
      break;
    }
    case "sword": {
      const blade = box(0.14, 1.6, 0.06, "#d7dde4", 0.02); blade.position.y = 0.95; add(blade);
      const guard = box(0.6, 0.1, 0.14, color, 0.03); guard.position.y = 0.15; add(guard);
      break;
    }
    case "cup":
      add(mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.45, 14), plastic(color)));
      break;
    case "flower": {
      const stem = box(0.06, 0.8, 0.06, "#3d8b3d", 0.02); stem.position.y = 0.3; add(stem);
      const bloom = mesh(new THREE.SphereGeometry(0.2, 10, 8), plastic(color)); bloom.position.y = 0.75; add(bloom);
      break;
    }
    case "bag":
      add(box(0.7, 0.8, 0.4, color, 0.12));
      g.position.y = -0.4;
      break;
    case "wand": {
      const stick = box(0.07, 1.1, 0.07, "#3a2a1e", 0.03); stick.position.y = 0.4; add(stick);
      const star = mesh(new THREE.OctahedronGeometry(0.16), plastic(color, { emissive: color })); star.position.y = 1.0; add(star);
      break;
    }
    case "broom": {
      const stick = box(0.08, 2.4, 0.08, "#7a5532", 0.03); stick.position.y = 0.2; add(stick);
      const bristle = mesh(new THREE.ConeGeometry(0.32, 0.8, 8), plastic("#d9b55f")); bristle.position.y = -1.3; bristle.rotation.x = Math.PI; add(bristle);
      break;
    }
  }
  return g;
}

export function buildAvatar(ch: Character): Avatar {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const shirtMat = plastic(ch.shirt, { map: shirtTexture(ch.pattern ?? "plain", ch.shirt, ch.shirt2 ?? shade(ch.shirt, -0.2)) });
  const torso = mesh(geo.torso, shirtMat, 3);
  body.add(torso);

  const pantsColor = ch.pattern === "dress" ? ch.shirt : ch.pants;
  const mkLeg = (x: number) => {
    const hip = new THREE.Group();
    hip.position.set(x, 2, 0);
    const leg = mesh(geo.limb, plastic(pantsColor), -1);
    hip.add(leg);
    const shoe = mesh(geo.shoe, plastic(ch.shoes ?? "#2b2b2b"), -1.88);
    shoe.position.z = 0.05;
    hip.add(shoe);
    body.add(hip);
    return hip;
  };
  const legL = mkLeg(0.5);
  const legR = mkLeg(-0.5);

  const handR = new THREE.Group();
  const mkArm = (x: number, hand?: THREE.Group) => {
    const sh = new THREE.Group();
    sh.position.set(x, 3.85, 0);
    const arm = mesh(geo.limb, plastic(ch.pattern === "dress" ? ch.skin : ch.shirt), -0.85);
    arm.scale.set(0.98, 0.82, 0.98);
    sh.add(arm);
    const h = mesh(geo.hand, plastic(ch.skin), -1.78);
    sh.add(h);
    if (hand) { hand.position.set(0, -1.9, 0.2); sh.add(hand); }
    body.add(sh);
    return sh;
  };
  const armL = mkArm(1.5);
  const armR = mkArm(-1.5, handR);

  const head = new THREE.Group();
  head.position.set(0, 4.05, 0);
  const skull = mesh(geo.head, plastic(ch.skin), 0.6);
  head.add(skull);
  const face = new THREE.MeshLambertMaterial({ transparent: true, alphaTest: 0.02, map: faceTexture("neutral", 0, false, "center", !!ch.glasses), depthWrite: false });
  const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.08), face);
  facePlane.position.set(0, 0.6, 0.605);
  head.add(facePlane);
  const top = new THREE.Group();
  if (ch.hair && ch.hair.style !== "none") hair(top, ch.hair.style, ch.hair.color);
  if (ch.hat && ch.hat.style !== "none") hat(top, ch.hat.style, ch.hat.color);
  top.position.y = 0.6; // hair / hat coordinates are relative to the skull centre
  head.add(top);
  body.add(head);

  const s = ch.scale ?? 1;
  root.scale.setScalar(s);

  let currentProp = "";
  return {
    root, body, head, armL, armR, legL, legR, face, handR, glasses: !!ch.glasses,
    setFace(expr, open, blink, look) {
      const tex = faceTexture(expr, open, blink, look, !!ch.glasses);
      if (face.map !== tex) { face.map = tex; face.needsUpdate = true; }
    },
    setProp(prop, color) {
      const key = `${prop}|${color ?? ""}`;
      if (key === currentProp) return;
      currentProp = key;
      handR.clear();
      if (prop && prop !== "none") handR.add(propMesh(prop, color));
    },
  };
}
