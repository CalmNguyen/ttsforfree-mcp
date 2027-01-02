// The people of a shot: where they are, where they look, what they do with their hands and mouths. No places here: another stage can use it.
import { ACTS, blendPart, flip, settle, stepPart, type ActId, type Part } from "./acts";
import { BEASTS, isBeast, type BeastPose } from "./animals";
import { CAST } from "./cast";
import { isTwo, type Item } from "./items";
import { clamp, ease, lerp, out, type V } from "./kit";
import { FACES, REST, mixFace, sizeOf, type Face, type Person, type Pose } from "./person";
import { FPS, problems, say, when, type Cut } from "./timing";
import type { Actor, Do, Holding, Look, Stance, Story } from "./types";
export const W = 1920, H = 1080;
export type Size = { w: number; h: number };
export const tallFrame = (s: Size) => s.h > s.w;
/** a standing frame shows about 830 units of the world, so people stand closer together there */
export const squeeze = (x: number, s: Size) => (tallFrame(s) ? W / 2 + (x - W / 2) * 0.68 : x);
export const floorY = (d = 0) => 965 - d * 150;
export const scaleAt = (d = 0) => 1.12 - d * 0.26;

export const made = new WeakMap<Story, Record<string, Person>>();
export function castOf(story: Story): Record<string, Person> {
  let r = made.get(story); if (r) return r; r = { ...(CAST as Record<string, Person>) };
  for (const [id, x] of Object.entries(story.cast ?? {})) { const { like, ...rest } = x, b = r[like ?? id]; if (like && !b) problems.add(`cast "${id}": nobody is called "${like}"`); r[id] = { ...(b ?? CAST.worker), ...rest, top: { ...(b ?? CAST.worker).top, ...(rest.top ?? {}) } } as Person; }
  made.set(story, r); return r;
}

export type Ev = Omit<Do, "on"> & { t: number; until?: number };
/** all directions for one person in time order; a line's act lasts as long as the line, everything else stays until it is changed */
export function events(cut: Cut, a: Actor): Ev[] {
  const l: Ev[] = (cut.shot.do ?? []).filter((d) => d.who === a.id).map(({ on, ...d }) => ({ ...d, t: when(cut, on, 0) }));
  for (const x of cut.lines) if (x.line.who === a.id) l.push({ who: a.id, t: x.at - 0.05, until: x.end + 0.15, act: x.line.act, face: x.line.face, look: x.line.look });
  return l.sort((p, q) => p.t - q.t);
}
export const last = <K extends keyof Ev>(ev: Ev[], k: K, t: number) => { let r: { v: NonNullable<Ev[K]>; t: number; before?: NonNullable<Ev[K]> } | undefined; for (const e of ev) if (e.t <= t && e[k] !== undefined) r = { v: e[k] as NonNullable<Ev[K]>, t: e.t, before: r?.v }; return r; };

export type Spot = { x: number; d: number; moving: boolean; dir: number; ph: number; run: boolean };
export function spotOf(a: Actor, ev: Ev[], t: number, s: Size, k: number): Spot {
  let x = squeeze(a.at[0], s), d = a.at[1] ?? 0, ph = 0, res: Spot = { x, d, moving: false, dir: 0, ph: 0, run: false }; const mv = ev.filter((e) => e.to);
  mv.forEach((e, i) => { if (e.t > t) return; const tx = squeeze(e.to![0], s), td = e.to![1] ?? d, dist = Math.hypot(tx - x, (td - d) * 320), secs = Math.max(0.2, e.secs ?? dist / ((e.run ? 640 : 270) * k)), stop = Math.min(t, mv[i + 1]?.t ?? 1e9), u = clamp((stop - e.t) / secs), q = e.run ? u : ease(u) * 0.35 + u * 0.65, nx = lerp(x, tx, q), nd = lerp(d, td, q); ph += (dist * q) / ((e.run ? 250 : 155) * k); res = { x: nx, d: nd, moving: u < 1 && dist > 4, dir: Math.sign(tx - x) || 1, ph, run: !!e.run }; x = nx; d = nd; });
  return res;
}
export type Who = { a: Actor; ev: Ev[]; p?: Person; spot: Spot; k: number };
export function people(story: Story, cut: Cut, t: number, s: Size): Who[] {
  const cast = castOf(story); return (cut.shot.people ?? []).map((a) => { const id = a.as ?? a.id, p = isBeast(id) ? undefined : cast[id]; if (!p && !isBeast(id)) problems.add(`nobody is called "${id}"`); const ev = events(cut, a), k0 = (a.size ?? 1) * (p ? sizeOf(p) : isBeast(id) ? BEASTS[id].k : 1), sp = spotOf(a, ev, t, s, k0); return { a, ev, p: p ?? (isBeast(id) ? undefined : cast.worker), spot: sp, k: scaleAt(sp.d) * (a.size ?? 1) }; });
}
export const talker = (cut: Cut, t: number) => cut.lines.find((l) => t >= l.at - 0.05 && t < l.end + 0.1);
/** whoever speaks here looks at the person next to them; an animal only counts when nobody else is near */
export const nearest = (all: Who[], w: Who) => { const far = (o: Who) => Math.abs(o.spot.x - w.spot.x) * (o.p ? 1 : 3); return all.filter((o) => o.a.id !== w.a.id && !o.a.hidden).sort((p, q) => far(p) - far(q))[0]; };

/** where somebody looks: turn of the head and body, and the eyes */
export function gaze(cut: Cut, all: Who[], w: Who, t: number): { turn: number; look: V } {
  const at = (l: Look): { turn: number; look: V } | undefined => { if (l === "left") return { turn: -0.62, look: [-0.5, 0] }; if (l === "right") return { turn: 0.62, look: [0.5, 0] }; if (l === "us") return { turn: 0.1, look: [0, 0] }; const base = at0(); if (l === "up") return { turn: base * 0.6, look: [0.2 * Math.sign(base), -1] }; if (l === "down") return { turn: base * 0.7, look: [0.2 * Math.sign(base), 1] }; const o = all.find((q) => q.a.id === l); if (!o) { problems.add(`${w.a.id} looks at "${l}", who is not in the shot`); return undefined; } const dx = o.spot.x - w.spot.x; return { turn: Math.sign(dx || 1) * clamp(0.35 + Math.abs(dx) / 1500, 0.4, 0.68), look: [Math.sign(dx || 1) * 0.55, 0] }; };
  const at0 = () => Math.sign((nearest(all, w)?.spot.x ?? W / 2) - w.spot.x || 1) * 0.5;
  if (w.spot.moving) return { turn: w.spot.dir * 0.8, look: [w.spot.dir * 0.4, 0] };
  const l = last(w.ev, "look", t)?.v ?? w.a.look; if (l) { const g = at(l); if (g) return g; }
  const sp = talker(cut, t); if (sp && sp.line.who !== w.a.id && all.some((o) => o.a.id === sp.line.who)) return at(sp.line.who)!;
  return { turn: at0(), look: [Math.sign(at0()) * 0.35, 0] };
}
export const noise = (id: string) => [...id].reduce((h, q) => (h * 31 + q.charCodeAt(0)) >>> 0, 7);
export const blinkOf = (n: number, t: number) => { const per = 2.6 + (n % 13) * 0.13, u = (t + (n % 97) * 0.07) % per; return Math.max(0, 1 - Math.abs(u - per + 0.09) / 0.08); };
export function mouth(cut: Cut, id: string, t: number) {
  const l = cut.lines.find((q) => q.line.who === id && t >= q.at && t < q.end); if (!l) return { talk: 0, round: 0 };
  const u = t - l.at, m = l.clip?.mouth; let wi = 0; l.starts.forEach((s, i) => { if (s <= u) wi = i; }); const w = (l.words[wi] ?? "").toLowerCase(), round = /[ouôơưóòọỏõúùụủũốồộổỗớờợởỡứừựửữ]/.test(w) ? 0.7 : 0;
  if (m) { const f = u * FPS, g = (i: number) => Number(m[clamp(Math.floor(i), 0, m.length - 1)] ?? 0) / 9; return { talk: clamp((g(f - 1) + g(f) * 2 + g(f + 1)) / 4), round }; }
  return { talk: (0.25 + 0.75 * Math.abs(Math.sin(u * 13))) * 0.8, round };
}
export const twoOf = (h?: Holding): Item | undefined => (typeof h === "string" && h !== "none" && isTwo(h) ? h : undefined);
export function handsOf(h: Holding | undefined, s: number): Pick<Pose, "il" | "ir" | "both"> { if (!h || h === "none") return {}; if (Array.isArray(h)) return { il: h[0] === "none" ? undefined : h[0], ir: h[1] === "none" ? undefined : h[1] }; if (isTwo(h)) return { both: h }; return s > 0 ? { ir: h } : { il: h }; }

export type Ready = { pose: Pose; rot: number; hidden: boolean };
export function poseOf(story: Story, lang: string, cut: Cut, all: Who[], w: Who, t: number, abs: number): Ready {
  const n = noise(w.a.id), m = mouth(cut, w.a.id, t), speaking = !!cut.lines.find((l) => l.line.who === w.a.id && t >= l.at && t < l.end), held = last(w.ev, "hold", t)?.v ?? w.a.hold;
  // turning is smoothed over the last quarter of a second
  let turn = 0; const g = gaze(cut, all, w, t); for (let i = 0; i < 6; i++) { const u = Math.max(0, t - i * 0.045); turn += (i ? gaze(cut, all, { ...w, spot: u === t ? w.spot : spotOf(w.a, w.ev, u, sizeNow, w.k) }, u) : g).turn / 6; }
  const s = turn < 0 ? -1 : 1;
  /** the act that counts at a moment, and since when */
  const actAt = (u: number): { id: ActId; t: number } => {
    let r: { id: ActId; t: number } = { id: w.a.act ?? "idle", t: 0 }; for (const e of w.ev) if (e.act && e.t <= u && (e.until === undefined || u < e.until)) r = { id: e.act, t: e.t }; else if (e.act && e.until !== undefined && u >= e.until && r.id === e.act) r = { id: w.a.act ?? "idle", t: e.until };
    if (r.id === "idle") { const l = cut.lines.find((q) => q.line.who === w.a.id && u >= q.at && u < q.end); if (twoOf(held)) return { id: "carry", t: 0 }; if (held && held !== "none") return { id: "hold", t: 0 }; if (l) return { id: "talk", t: l.at }; } return r;
  };
  const part = (u: number): Part => { const a = actAt(u); return ACTS[a.id](u - a.t, n); }, now = actAt(t), start = now.id === "talk" ? now.t + Math.floor((t - now.t) / 1.25) * 1.25 : now.t;
  let q = part(t); const d = t - start; if (d < 0.3 && start > 0.01) q = blendPart(part(Math.max(0, start - 0.001)), q, settle(d, 0.3));
  const stance = (v: Stance) => ({ sit: v === "sit" ? 1 : 0, kneel: v === "kneel" ? 1 : 0, lie: v === "lie" ? 1 : 0 }), st = last(w.ev, "stance", t), a0 = stance(st?.before ?? w.a.stance ?? "stand"), a1 = stance(st?.v ?? w.a.stance ?? "stand"), sk = st ? ease((t - st.t) / 0.42) : 1, sit = lerp(a0.sit, a1.sit, sk), kneel = lerp(a0.kneel, a1.kneel, sk), lie = lerp(a0.lie, a1.lie, st ? out((t - st.t) / 0.5) : 1);
  const free = now.id === "idle" && !held, wk = w.spot.moving ? stepPart(w.spot.ph, w.spot.run ? 1 : 0, free) : undefined; if (sit > 0.5 && now.id === "idle" && !held) q = { ...q, R: [58, -186], L: [-46, -188] };
  if (wk) q = { ...q, ...wk, lean: (wk.lean ?? 0) + (now.id === "idle" ? 0 : (q.lean ?? 0) * 0.4) }; if (s < 0) q = flip(q); for (const k of Object.keys(q) as (keyof Part)[]) if (q[k] === undefined) delete q[k];
  const fe = last(w.ev, "face", t), f0: Face = FACES[fe?.before ?? w.a.face ?? "calm"], f1: Face = FACES[fe?.v ?? w.a.face ?? "calm"], face = mixFace(f0, f1, fe ? settle(t - fe.t, 0.2) : 1), br = Math.sin(abs * 2.1 + (n % 10));
  if (speaking) { face.open *= 0.35; face.brow += Math.max(0, Math.sin(t * 2.7 + n)) * 0.25; }
  const label = last(w.ev, "label", t)?.v ?? w.a.label;
  const pose: Pose = { ...REST, ...q, turn, face: { ...face, look: g.look }, nod: (q.nod ?? 0) + (speaking ? Math.sin(t * 5.3 + n) * 2.6 : br * 0.8), roll: (q.roll ?? 0) + (speaking ? Math.sin(t * 2.9 + n) * 2 : 0), bob: (q.bob ?? 0) + (wk ? 0 : br * 1.8), lean: (q.lean ?? 0) + (speaking ? Math.sin(t * 1.9 + n) * 1.5 : 0), crouch: q.crouch ?? 0, talk: m.talk, round: m.round * clamp(m.talk * 2), blink: blinkOf(n, abs), legs: true, sit, kneel, sway: w.spot.moving ? -w.spot.dir * (w.spot.run ? 26 : 13) + Math.sin(w.spot.ph * 12) * 4 : br * 1.5, ...handsOf(held, s), label: say(label, lang).split("|") } as Pose;
  return { pose, rot: lie * -84 * s, hidden: last(w.ev, "hidden", t)?.v ?? w.a.hidden ?? false };
}
export let sizeNow: Size = { w: W, h: H };
export const setSize = (s: Size) => { sizeNow = s; };

/** the people of a shot with their poses at a moment, for another stage that draws its own light and places */
export function actorsAt(story: Story, lang: string, cut: Cut, t: number, abs: number) { const keep = sizeNow; sizeNow = { w: W, h: H }; const all = people(story, cut, t, sizeNow), r = all.filter((w) => w.p).map((w) => ({ id: w.a.id, x: w.spot.x, p: w.p!, k: w.a.size ?? 1, alpha: 1, ...poseOf(story, lang, cut, all, w, t, abs) })).filter((q) => !q.hidden); sizeNow = keep; return r; }
export type Show = { story: Story; lang: string; cuts: Cut[] };
