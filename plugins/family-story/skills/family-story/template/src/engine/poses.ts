// Ready-made poses that are known to look right in the three sets. Start from these, then override fields.
// World units are metres, y is up, yaw 0 looks at the camera side (+z). `t` is seconds inside the shot.
import { smooth } from "./mats";
import { L3, type World } from "./film";
import { FACES, type Pose, type V3 } from "./person";

/** Height of the kitchen table top. */
export const TOP = 0.6;
/** Chairs of the kitchen table: back left, back right, right side (looks to the left). */
export const CHAIR = { left: { at: [-0.2, 0, -0.56] as V3, yaw: 0.1 }, right: { at: [0.32, 0, -0.56] as V3, yaw: -0.1 }, side: { at: [0.92, 0, 0.02] as V3, yaw: -Math.PI / 2 } };
/** Pelvis height when sitting, by body size. */
export const hipOf = (who: string) => (/^(kid|sis)$/.test(who) ? 0.425 : /mom|sisOld/i.test(who) ? 0.45 : 0.465);

/** Dishes on the kitchen table. `pieces` = pieces of fish left (1-3). */
export const dinner = (W: World, pieces = 3) => { W.put("fish", [0.06, TOP, 0.04], 0.2); W.steaks(pieces); W.put("greens", [-0.34, TOP, 0.08]); W.put("cup", [0.47, TOP, 0.05]); W.steam([0.06, TOP + 0.02, 0.04]); };
/** Sits at the kitchen table, hands resting on it. */
export const sitAtTable = (W: World, who: string, chair: keyof typeof CHAIR, o: Partial<Pose> = {}) => {
  const c = CHAIR[chair], [x, , z] = c.at, side = chair === "side";
  return W.person(who, { at: c.at, hip: hipOf(who), sit: true, yaw: c.yaw, lean: 0.06, r: side ? [x - 0.3, TOP + 0.03, z - 0.14] : [x - 0.14, TOP + 0.03, z + 0.25], l: side ? [x - 0.3, TOP + 0.03, z + 0.18] : [x + 0.14, TOP + 0.03, z + 0.25], rDir: side ? [-1, 0, 0.2] : [0.5, 0, 0.6], lDir: side ? [-1, 0, -0.2] : [-0.5, 0, 0.6], ...o });
};
/** Right hand holding chopsticks whose tips are at `tip`. Spread it into a pose. */
export const reach = (tip: V3, dx = -0.07, dy = 0.12, dz = -0.13): Partial<Pose> => ({ r: [tip[0] + dx, tip[1] + dy, tip[2] + dz], rDir: [-dx, -dy * 0.9, -dz], sticks: tip, grip: 0.62 });
/** Eats from a bowl in the left hand with chopsticks. pace = speed; hold = freeze between 0 (at the bowl) and 1 (at the mouth). */
export const eatAtTable = (W: World, who: string, chair: keyof typeof CHAIR, bowl: "bowlA" | "bowlB" | "bowlC", t: number, o: Partial<Pose> & { drop?: number; pace?: number; hold?: number } = {}) => {
  const { drop = 0.26, pace = 2.2, hold, ...pose } = o, c = CHAIR[chair], base: Pose = { at: c.at, hip: hipOf(who), sit: true, yaw: c.yaw, face: "calm", ...pose };
  const q = W.person(who, base).headAt, y = base.yaw ?? 0, k = /^(kid|sis)$/.test(who) ? 0.85 : 1, fx = Math.sin(y), fz = Math.cos(y), b: V3 = [q.x + fx * 0.25 * k + fz * 0.03, q.y - drop * k, q.z + fz * 0.25 * k - fx * 0.03], m: V3 = [q.x + fx * 0.215 * k, q.y - 0.105 * k, q.z + fz * 0.215 * k], u = hold ?? 0.5 + 0.5 * Math.sin(t * pace), up = smooth(u * 1.5 - 0.25), tip = L3([b[0] - fz * 0.015, b[1] + 0.085, b[2] + fx * 0.015], m, up);
  W.put(bowl, b, 0.4, 0.12);
  return W.person(who, { ...base, r: [tip[0] - 0.105 * k * fz, tip[1] + 0.03, tip[2] + 0.06 * k + 0.105 * k * fx], rDir: [0.75, 0.12, -0.55], sticks: tip, grip: 0.6, l: [b[0] + fz * 0.062, b[1] + 0.004, b[2] - fx * 0.062 - 0.02], lDir: [-0.55, 0.35, 0.5], gripL: 0.42, open: up > 0.75 ? 0.45 : 0, chew: up < 0.5 ? t : undefined });
};

/** Things on the porch (yard set): stool, side table, tea. phone = a phone lies on the table. */
export const porchProps = (W: World, phone = true) => { W.put("stoolB", [0.12, 0.12, 0.95]); W.put("sideTable", [0.72, 0.12, 1.15]); W.put("tea", [0.82, 0.54, 1.05], 0.6); W.put("cup", [0.62, 0.54, 1.02]); if (phone) W.put("phone", [0.64, 0.54, 1.22], 0.35).userData.on(false); };
/** The pose of somebody sitting on that stool, for onPhone or your own changes. */
export const porchPose = (who: string, o: Partial<Pose> = {}): Pose => ({ at: [0.12, 0.12, 0.95], hip: hipOf(who), sit: true, yaw: 0.05, lean: 0.12, hunch: 0.4, face: "calm", r: [-0.06, 0.62, 1.35], l: [0.3, 0.62, 1.35], rDir: [0.4, -0.3, 0.6], lDir: [-0.4, -0.3, 0.6], ...o });
/** Sits on the porch. cover 0..1 = hands over the face. */
export const porch = (W: World, who: string, o: Partial<Pose> & { cover?: number; phone?: boolean } = {}) => {
  const { cover = 0, phone = true, ...pose } = o, p = porchPose(who, pose); porchProps(W, phone);
  if (cover) { const h = W.person(who, p).headAt; p.r = L3(p.r!, [h.x - 0.085, h.y - 0.09, h.z + 0.235], cover); p.l = L3(p.l!, [h.x + 0.095, h.y - 0.09, h.z + 0.235], cover); }
  return W.person(who, p);
};
/** Crying into both hands, shoulders shaking: porch(W, "dad", weep(t)). */
export const weep = (t: number, k = 1): Partial<Pose> & { cover: number } => { const j = (Math.sin(t * 19) * 0.6 + Math.sin(t * 27 + 1) * 0.4) * 0.006 * k * (0.55 + 0.45 * Math.sin(t * 1.9)); return { cover: 1, lean: 0.3 + j * 1.5, hunch: 0.85, nod: 0.42, look: [0.13, 1.0, 3], face: { ...FACES.hurt, lid: 1, low: 0.3 }, blink: 1, rDir: [0.2, 0.86, -0.7], lDir: [-0.2, 0.86, -0.7], grip: 0.06, gripL: 0.06, elbow: 0.9 }; };

/** Motorbike in the yard. Returns a function from bike space (x right, y up, z forward) to world space. */
export const bike = (W: World, x: number, z: number, yaw: number, roll = 0) => { W.put("bike", [x, 0, z], yaw).userData.roll(roll); return (lx: number, ly: number, lz: number): V3 => [x + lx * Math.cos(yaw) + lz * Math.sin(yaw), ly, z - lx * Math.sin(yaw) + lz * Math.cos(yaw)]; };
/** Rides (or sits on) the motorbike. roll = wheel turn; add about 4 per metre travelled. */
export const ride = (W: World, who: string, x: number, z: number, yaw: number, o: Partial<Pose> = {}, roll = 0) => { const p = bike(W, x, z, yaw, roll), d: V3 = [Math.sin(yaw), 0, Math.cos(yaw)]; return W.person(who, { at: p(0, 0, -0.26), hip: 0.8, sit: true, yaw, feet: 0.3, r: p(-0.29, 1.02, 0.1), l: p(0.29, 1.02, 0.1), rDir: d, lDir: d, grip: 0.8, gripL: 0.8, ...o }); };

/** Height of the desk top in the bedroom. */
export const DESK_TOP = 0.742;
/** Sits at the bedroom desk, back to the room, writing. Film the face from behind the desk: camera around [1.3, 1.2, -1.58]. */
export const desk = (W: World, who: string, t: number, o: Partial<Pose> = {}) => { W.put("notebook", [1.06, DESK_TOP, -1.26], 0.04); return W.person(who, { at: [1.05, 0.04, -0.74], hip: 0.425, sit: true, yaw: Math.PI, lean: 0.16, hunch: 0.5, look: [1.05, 0.75, -1.3], r: [1.22 + 0.008 * Math.sin(t * 8), DESK_TOP + 0.05, -1.13 + 0.01 * Math.sin(t * 11)], l: [0.87, DESK_TOP + 0.03, -1.14], rDir: [-0.5, 0, -0.8], lDir: [0.5, 0, -0.8], grip: 0.7, ...o }); };
/** Sits on the edge of the bed, facing the room. Two people fit: "left" and "right" as seen by the camera. */
export const onBed = (W: World, who: string, side: "left" | "right", o: Partial<Pose> = {}) => { const x = side === "left" ? -0.7 : -0.12, y = side === "left" ? 0.1 : -0.25; return W.person(who, { at: [x, 0, -0.84], hip: 0.468, sit: true, yaw: y, hunch: 0.4, lean: 0.08, r: [x - 0.1, 0.6, -0.52], l: [x + 0.1, 0.6, -0.52], rDir: [0.5, -0.35, 0.5], lDir: [-0.5, -0.35, 0.5], ...o }); };
/** Two children sitting under the blanket (bedroom set), holding hands. fear shakes them. */
export const underBlanket = (W: World, a: string, b: string, t: number, o: { a?: Partial<Pose>; b?: Partial<Pose>; fear?: number } = {}) => {
  const f = o.fear ?? 1, j = (Math.sin(t * 21) * 0.004 + Math.sin(t * 33 + 1) * 0.002) * f, H: V3 = [-0.745, 0.79, -0.93]; W.R.tent.visible = true; W.R.tent.position.x = j * 0.6;
  W.person(a, { at: [-0.93 + j, 0.44, -1.2], hip: 0.09, sit: true, feet: 0.2, yaw: 0.05, hunch: 0.5, lean: 0.06, look: [-1.5, 0.9, 0.9], face: "sad", l: H, lDir: [0.9, 0, 0.3], gripL: 0.7, r: [-1.0, 0.76, -0.93], rDir: [0.9, 0, 0.2], ...o.a });
  W.person(b, { at: [-0.57 - j, 0.44, -1.2], hip: 0.1, sit: true, feet: 0.23, yaw: -0.08, hunch: 0.45, lean: 0.06, look: [-1.6, 0.9, 0.9], face: "sad", r: [H[0] + 0.035, H[1] + 0.02, H[2] + 0.005], rDir: [-0.9, 0, 0.3], grip: 0.7, l: [-0.5, 0.8, -0.92], lDir: [-0.9, 0, 0.2], ...o.b });
};
/** Holds the phone to the right ear: onPhone(W, "dad", porchPose("dad")). Works for sitting and standing poses. */
export const onPhone = (W: World, who: string, p: Pose) => {
  const h = W.person(who, p).headAt, y = p.yaw ?? 0, near = (out: number, up: number, fwd: number): V3 => [h.x - Math.cos(y) * out + Math.sin(y) * fwd, h.y + up, h.z + Math.sin(y) * out + Math.cos(y) * fwd];
  W.put("phone", near(0.222, -0.06, 0.045), y - Math.PI / 2, -Math.PI / 2).userData.on(false);
  return W.person(who, { ...p, r: near(0.25, -0.15, 0.06), rDir: [0.12 * Math.cos(y), 1, -0.12 * Math.sin(y)], grip: 0.35, elbow: 0.75 });
};
