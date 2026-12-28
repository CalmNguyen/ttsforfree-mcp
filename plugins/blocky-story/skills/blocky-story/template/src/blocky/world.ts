// Builds one shot's 3D stage (set, light, actors, crowd, effects) and poses it for any local frame.
import * as THREE from "three";
import { buildAvatar, type Avatar } from "./avatar";
import { evalCamera } from "./camera";
import { clipPose, mixPose, type Pose } from "./clips";
import { LOOKS } from "./looks";
import { addSky, buildSet, type SetBuild } from "./sets";
import { rng, skyTexture } from "./textures";
import { stairAt } from "./stairs";
import { FPS, wordAt, wordTimes } from "./timing";
import type { ActorDef, BlockyStory, CameraDef, Character, Clip, Expression, Shot } from "./types";
import { buildVfx, type Vfx } from "./vfx";

type LiveActor = { def: ActorDef; av: Avatar; seed: number; scale: number };
type CrowdMember = { av: Avatar; base: THREE.Vector3; yaw: number; seed: number; clip: Clip; face: Expression; walk: number };

export type Stage = {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  pose: (local: number) => { whip: number; flash: number };
  dispose: () => void;
};

const CROWD_SHIRTS = ["#d64545", "#3b7dd8", "#f2b134", "#3fae6a", "#8e5bd6", "#f07c3a", "#2fb5b5", "#e85d9c", "#5c6b7a", "#ffffff"];
const CROWD_PANTS = ["#24324d", "#3a3a3a", "#5a4632", "#2d4a3a", "#4a3a5a"];
const SKINS = ["#f1c9a5", "#e0ac83", "#c68a62", "#8d5a3b", "#f6d7b8", "#a8724c"];
const HAIRS = ["#2b1d14", "#5a3a22", "#d9b25f", "#1a1a1a", "#8a3b1e"];

function randomCharacter(r: () => number): Character {
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const styles = ["short", "spiky", "bun", "long", "curly", "none", "pigtails"] as const;
  return {
    skin: pick(SKINS),
    shirt: pick(CROWD_SHIRTS),
    shirt2: pick(CROWD_SHIRTS),
    pattern: pick(["plain", "plain", "stripes", "hoodie", "plaid", "jacket"] as const),
    pants: pick(CROWD_PANTS),
    hair: { style: pick([...styles]), color: pick(HAIRS) },
    hat: r() > 0.8 ? { style: pick(["cap", "beanie"] as const), color: pick(CROWD_SHIRTS) } : undefined,
    scale: 0.8 + r() * 0.25,
  };
}

const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

export function buildStage(story: BlockyStory, shot: Shot, shotIndex: number, frames: number, aspect: number): Stage {
  const look = LOOKS[shot.look] ?? LOOKS.day;
  const scene = new THREE.Scene();
  const seed = shot.seed ?? 1;
  const set: SetBuild = buildSet(shot.set, seed, shot.props);
  scene.add(set.group);

  // sky dome (moves with the camera direction, so whip pans read)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), new THREE.MeshBasicMaterial({ map: skyTexture(...look.sky), side: THREE.BackSide, fog: false, depthWrite: false }));
  scene.add(sky);
  const tower = shot.props?.find((p) => p.kind === "stairs");
  const first = shot.actors.find((a) => a.stair !== undefined);
  // above the clouds the sun sits in front of whoever stands on the staircase
  const sunYaw = shot.look === "cloudtop" && tower && first ? stairAt(tower, first.stair!).out + 0.12 : undefined;
  const skyGroup = new THREE.Group();
  if (!set.indoor) {
    addSky(skyGroup, !!look.stars, sunYaw === undefined ? look.sunDisc : undefined);
    if (sunYaw !== undefined) {
      const disc = new THREE.Mesh(new THREE.SphereGeometry(24, 32, 24), new THREE.MeshBasicMaterial({ color: "#fffbe6", fog: false, toneMapped: false }));
      disc.position.set(Math.sin(sunYaw) * 230, 34, Math.cos(sunYaw) * 230);
      const halo = buildVfx({ type: "glow", at: [disc.position.x * 0.98, 34, disc.position.z * 0.98], color: "#ff9d3c", size: 150 }, 1, new THREE.Vector3())!;
      (halo.object as THREE.Sprite).material.fog = false; (halo.object as THREE.Sprite).material.toneMapped = false; (halo.object as THREE.Sprite).material.opacity = 0.75; halo.update(0);
      skyGroup.add(disc, halo.object);
    }
    scene.add(skyGroup);
  }
  scene.fog = new THREE.FogExp2(look.fog.color, set.indoor ? look.fog.density * 0.4 : look.fog.density);

  scene.add(new THREE.HemisphereLight(look.hemi.sky, look.hemi.ground, look.hemi.intensity * (set.indoor ? 1.1 : 1)));
  const sun = new THREE.DirectionalLight(look.sun.color, look.sun.intensity);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  const sc = sun.shadow.camera;
  sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 160;
  scene.add(sun, sun.target);

  for (const w of set.windowMats) w.emissiveIntensity = look.windows;
  set.group.traverse((o) => {
    if ((o as THREE.Mesh).userData?.lamp) ((o as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity = look.lamps ? 2.2 : 0.1;
  });

  // actors
  const actors: LiveActor[] = shot.actors.map((def, i) => {
    const ch = story.cast[def.id];
    if (!ch) throw new Error(`shot ${shotIndex + 1}: unknown character "${def.id}"`);
    const av = buildAvatar(ch);
    av.setProp(def.prop ?? "none", def.propColor);
    scene.add(av.root);
    return { def, av, seed: i * 13 + shotIndex * 7 + 1, scale: ch.scale ?? 1 };
  });

  // point lights from the nearest lamps (no shadows: cheap)
  const focus = actors[0] ? new THREE.Vector3(actors[0].def.pos[0], 0, actors[0].def.pos[1]) : new THREE.Vector3();
  if (look.lamps) {
    const near = [...set.lampSpots].sort((a, b) => a.distanceTo(focus) - b.distanceTo(focus)).slice(0, set.indoor ? 1 : 4);
    for (const p of near) {
      const l = new THREE.PointLight(set.indoor ? "#ffe2b0" : "#ffc46b", set.indoor ? 60 : 45, set.indoor ? 40 : 22, 1.6);
      l.position.copy(p);
      scene.add(l);
    }
  }

  // crowd
  const crowd: CrowdMember[] = [];
  if (shot.crowd) {
    const r = rng((shot.crowd.seed ?? 5) + shotIndex);
    const [x0, z0, x1, z1] = shot.crowd.area;
    const mood = shot.crowd.mood ?? "calm";
    for (let i = 0; i < Math.min(60, shot.crowd.count); i++) {
      const av = buildAvatar(randomCharacter(r));
      const base = new THREE.Vector3(x0 + r() * (x1 - x0), 0, z0 + r() * (z1 - z0));
      const yaw = Math.atan2(focus.x - base.x, focus.z - base.z) + (r() - 0.5) * 0.6;
      const clip: Clip = mood === "cheer" ? (r() > 0.4 ? "cheer" : "jump") : mood === "panic" ? (r() > 0.5 ? "scared" : "shock") : mood === "worried" ? (r() > 0.6 ? "think" : "idle") : r() > 0.85 ? "talk" : "idle";
      const face: Expression = mood === "cheer" ? (r() > 0.5 ? "grin" : "happy") : mood === "panic" ? "shock" : mood === "worried" ? "worried" : r() > 0.6 ? "happy" : "neutral";
      crowd.push({ av, base, yaw, seed: i * 3.7, clip: shot.crowd.walk && r() > 0.4 ? "walk" : clip, face, walk: shot.crowd.walk ? (r() > 0.5 ? 1 : -1) * (0.04 + r() * 0.04) : 0 });
      scene.add(av.root);
    }
  }

  // effects
  const vfx: Vfx[] = [];
  let flashWord: number | undefined;
  for (const def of shot.vfx ?? []) {
    if (def.type === "flash") { flashWord = def.word ?? 0; continue; }
    const v = buildVfx(def, seed + vfx.length, focus);
    if (v) { scene.add(v.object); vfx.push(v); }
  }

  const camera = new THREE.PerspectiveCamera(44, aspect, 0.1, 900);
  const { starts } = wordTimes(shot);
  const cuts: { word: number; camera: CameraDef }[] = [{ word: 0, camera: shot.camera }, ...(shot.cuts ?? [])];
  const totalSec = frames / FPS;

  const stairOf = (a: LiveActor, t: number) => a.def.stair! + ((a.def.toStair ?? a.def.stair!) - a.def.stair!) * Math.min(1, t / totalSec);
  const actorAt = (a: LiveActor, t: number) => {
    if (a.def.stair !== undefined && tower) return stairAt(tower, stairOf(a, t)).pos;
    const from = new THREE.Vector3(a.def.pos[0], 0, a.def.pos[1]);
    if (!a.def.to) return from;
    const to = new THREE.Vector3(a.def.to[0], 0, a.def.to[1]);
    return from.lerp(to, easeInOut(Math.min(1, t / totalSec)));
  };

  const applyPose = (av: Avatar, p: Pose) => {
    av.armR.rotation.set(p.rX, 0, p.rZ);
    av.armL.rotation.set(p.lX, 0, p.lZ);
    av.legR.rotation.x = p.legR;
    av.legL.rotation.x = p.legL;
    av.head.rotation.set(p.headX, p.headY, p.headZ);
    av.body.position.y = p.bob;
    av.body.rotation.x = p.lean;
  };

  const pose = (local: number) => {
    const t = local / FPS;
    const wi = wordAt(starts, t);
    // actors
    for (const a of actors) {
      const p = actorAt(a, t);
      a.av.root.position.copy(p);
      let yaw = ((a.def.yaw ?? 0) * Math.PI) / 180;
      if (a.def.to && a.def.yaw === undefined) yaw = Math.atan2(a.def.to[0] - a.def.pos[0], a.def.to[1] - a.def.pos[1]);
      if (a.def.stair !== undefined && tower) {
        const st = stairAt(tower, stairOf(a, t));
        yaw = a.def.toStair !== undefined && a.def.yaw === undefined ? st.along : st.out + yaw;
      }
      a.av.root.rotation.y = yaw;
      // clip with a short blend from the previous one
      const seq = [{ word: -1, clip: a.def.clip ?? "idle" }, ...(a.def.clips ?? [])];
      let cur = seq[0], prev = seq[0];
      for (const c of seq) if (c.word < 0 || (c.word <= wi && wi >= 0)) { prev = cur; cur = c; }
      const since = cur.word < 0 ? t : t - (starts[cur.word] ?? 0);
      let pz = clipPose(cur.clip as Clip, since, a.seed);
      if (cur !== prev && since < 0.22) pz = mixPose(clipPose(prev.clip as Clip, t, a.seed), pz, since / 0.22);
      applyPose(a.av, pz);
      // face
      let face: Expression = a.def.face ?? "neutral";
      for (const f of a.def.faces ?? []) if (f.word <= wi) face = f.face;
      let open = 0;
      if (a.def.talk && wi >= 0) {
        const ws = starts[wi], we = starts[wi + 1] ?? starts[wi] + 0.35;
        const into = t - ws;
        if (into < we - ws - 0.04) open = [1, 2, 2, 1, 0, 1][Math.floor(into * FPS / 2) % 6];
      }
      const blinkCycle = (local + a.seed * 11) % 97;
      a.av.setFace(face, open, blinkCycle < 4, a.def.look ?? "center");
    }
    // crowd
    for (const c of crowd) {
      const pz = clipPose(c.clip, t + c.seed, c.seed);
      applyPose(c.av, pz);
      c.av.root.position.copy(c.base);
      c.av.root.rotation.y = c.yaw;
      if (c.walk) { c.av.root.position.x += c.walk * local; c.av.root.rotation.y = c.walk > 0 ? Math.PI / 2 : -Math.PI / 2; }
      c.av.setFace(c.face, 0, (local + Math.floor(c.seed * 10)) % 89 < 4, "center");
    }
    // props that open on a word
    for (const an of set.animated) {
      let amt = an.prop.open ?? 0;
      if (an.prop.openOnWord !== undefined) {
        const ts = starts[an.prop.openOnWord] ?? 0;
        amt = Math.max(amt, Math.min(1, Math.max(0, (t - ts) / 0.7)));
        amt = 1 - Math.pow(1 - amt, 3);
      }
      an.pivot.rotation[an.axis] = an.max * amt;
    }
    for (const g of set.growing) {
      const ts = starts[g.prop.growOnWord ?? 0] ?? 0;
      const x = Math.min(1, Math.max(0, (t - ts) / 0.5));
      const e = x === 0 ? 0 : 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2); // ease out back
      const base = g.obj.userData.baseY as number;
      // the new storey rises from inside the house; the roof is pushed up by it
      if (g.obj.children.length > 1) { g.obj.position.y = base - 3.4 + 3.4 * e; g.obj.visible = x > 0; }
      else g.obj.position.y = base + 3.4 * e;
    }
    for (const s of set.swaying) {
      const amt = s.prop.sway ?? 0;
      s.obj.rotation.z = Math.sin(t * 2.6 + s.prop.pos[0]) * 0.05 * amt;
      s.obj.rotation.x = Math.sin(t * 1.9 + s.prop.pos[1]) * 0.03 * amt;
    }
    for (const q of set.popping) {
      const x = Math.min(1, Math.max(0, (t - (starts[q.prop.growOnWord ?? 0] ?? 0) - q.delay) / 0.42));
      const e = x === 0 ? 0.001 : 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2);
      q.obj.visible = x > 0; q.obj.scale.setScalar(Math.max(0.001, e));
    }
    for (const q of set.moving) {
      const u = Math.min(1, t / totalSec), e = 1 - (1 - u) * (1 - u);
      q.obj.position.x = q.prop.pos[0] + (q.prop.to![0] - q.prop.pos[0]) * e; q.obj.position.z = q.prop.pos[1] + (q.prop.to![1] - q.prop.pos[1]) * e;
      q.obj.children[0].rotation.set(e * 14, 0, e * 6);
    }
    if (set.water) (set.water.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.25 + Math.sin(t * 2) * 0.05;
    for (const v of vfx) v.update(t);

    // camera segment by word
    let seg = cuts[0], segStart = 0, segEnd = totalSec;
    for (let i = 0; i < cuts.length; i++) {
      const s = i === 0 ? 0 : starts[cuts[i].word] ?? 0;
      if (t >= s) { seg = cuts[i]; segStart = s; segEnd = i + 1 < cuts.length ? starts[cuts[i + 1].word] ?? totalSec : totalSec; }
    }
    const segT = t - segStart, u = Math.min(1, segT / Math.max(0.3, segEnd - segStart));
    const where = (id: string) => {
      if (id.startsWith("stair:") && tower) { const st = stairAt(tower, Number(id.slice(6))); return { pos: st.pos, scale: 0.45, az: st.out }; }
      const a = actors.find((x) => x.def.id === id);
      return a ? { pos: actorAt(a, t), scale: a.scale, az: a.def.stair !== undefined && tower ? stairAt(tower, stairOf(a, t)).out : 0 } : undefined;
    };
    const cam = evalCamera(seg.camera, u, segT, where, actors[0]?.def.id, actors[1]?.def.id);
    camera.fov = cam.fov;
    camera.position.copy(cam.pos);
    camera.lookAt(cam.target);
    camera.rotateZ(cam.roll);
    camera.updateProjectionMatrix();
    sky.position.copy(camera.position);
    skyGroup.position.y = Math.max(0, camera.position.y - 6);

    // shadow box follows the framed area
    const sdir = sunYaw === undefined ? new THREE.Vector3(...look.sun.dir).normalize() : new THREE.Vector3(Math.sin(sunYaw), 0.42, Math.cos(sunYaw)).normalize();
    sun.target.position.copy(cam.target).setY(cam.target.y > 14 ? cam.target.y - 4 : 0);
    sun.position.copy(sun.target.position).add(sdir.multiplyScalar(70));

    let flash = 0;
    if (flashWord !== undefined) {
      const ft = t - (starts[flashWord] ?? 0);
      if (ft >= 0) flash = Math.max(0, 1 - ft / 0.35);
    }
    return { whip: Math.abs(cam.whip), flash };
  };

  return {
    scene,
    camera,
    pose,
    dispose: () => {
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
      });
    },
  };
}
