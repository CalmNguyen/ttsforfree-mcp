// Draws one frame of a story: works out where everybody is and what they do, points the camera, paints from back to front.
import { ACTS, blendPart, flip, settle, stepPart, type ActId, type Part } from "./acts";
import { BEASTS, beast, beastHead, isBeast, type BeastPose } from "./animals";
import { captions, titleCard } from "./captions";
import { CAST } from "./cast";
import { headFx, isHeadFx, worldFx } from "./fx";
import { isTwo, type Item } from "./items";
import { clamp, ease, ell, lerp, out, type C, type V } from "./kit";
import { FACES, REST, headOf, lit, mixFace, person, sizeOf, type Face, type Person, type Pose } from "./person";
import { placeOf, words } from "./places";
import { H, W, grade, layer, type Cam as View } from "./sets";
import { THINGS } from "./things";
import { FPS, problems, say, when, type Cut } from "./timing";
import type { Actor, Cam, Do, Holding, Look, Stance, Story } from "./types";

export type Size = { w: number; h: number };
const tallFrame = (s: Size) => s.h > s.w;
/** a standing frame shows about 830 units of the world, so people stand closer together there */
const squeeze = (x: number, s: Size) => (tallFrame(s) ? W / 2 + (x - W / 2) * 0.68 : x);
export const floorY = (d = 0) => 965 - d * 150;
export const scaleAt = (d = 0) => 1.12 - d * 0.26;

const made = new WeakMap<Story, Record<string, Person>>();
export function castOf(story: Story): Record<string, Person> {
  let r = made.get(story); if (r) return r; r = { ...(CAST as Record<string, Person>) };
  for (const [id, x] of Object.entries(story.cast ?? {})) { const { like, ...rest } = x, b = r[like ?? id]; if (like && !b) problems.add(`cast "${id}": nobody is called "${like}"`); r[id] = { ...(b ?? CAST.worker), ...rest, top: { ...(b ?? CAST.worker).top, ...(rest.top ?? {}) } } as Person; }
  made.set(story, r); return r;
}

type Ev = Omit<Do, "on"> & { t: number; until?: number };
/** all directions for one person in time order; a line's act lasts as long as the line, everything else stays until it is changed */
function events(cut: Cut, a: Actor): Ev[] {
  const l: Ev[] = (cut.shot.do ?? []).filter((d) => d.who === a.id).map(({ on, ...d }) => ({ ...d, t: when(cut, on, 0) }));
  for (const x of cut.lines) if (x.line.who === a.id) l.push({ who: a.id, t: x.at - 0.05, until: x.end + 0.15, act: x.line.act, face: x.line.face, look: x.line.look });
  return l.sort((p, q) => p.t - q.t);
}
const last = <K extends keyof Ev>(ev: Ev[], k: K, t: number) => { let r: { v: NonNullable<Ev[K]>; t: number; before?: NonNullable<Ev[K]> } | undefined; for (const e of ev) if (e.t <= t && e[k] !== undefined) r = { v: e[k] as NonNullable<Ev[K]>, t: e.t, before: r?.v }; return r; };

export type Spot = { x: number; d: number; moving: boolean; dir: number; ph: number; run: boolean };
function spotOf(a: Actor, ev: Ev[], t: number, s: Size, k: number): Spot {
  let x = squeeze(a.at[0], s), d = a.at[1] ?? 0, ph = 0, res: Spot = { x, d, moving: false, dir: 0, ph: 0, run: false }; const mv = ev.filter((e) => e.to);
  mv.forEach((e, i) => { if (e.t > t) return; const tx = squeeze(e.to![0], s), td = e.to![1] ?? d, dist = Math.hypot(tx - x, (td - d) * 320), secs = Math.max(0.2, e.secs ?? dist / ((e.run ? 640 : 270) * k)), stop = Math.min(t, mv[i + 1]?.t ?? 1e9), u = clamp((stop - e.t) / secs), q = e.run ? u : ease(u) * 0.35 + u * 0.65, nx = lerp(x, tx, q), nd = lerp(d, td, q); ph += (dist * q) / ((e.run ? 250 : 155) * k); res = { x: nx, d: nd, moving: u < 1 && dist > 4, dir: Math.sign(tx - x) || 1, ph, run: !!e.run }; x = nx; d = nd; });
  return res;
}
type Who = { a: Actor; ev: Ev[]; p?: Person; spot: Spot; k: number };
function people(story: Story, cut: Cut, t: number, s: Size): Who[] {
  const cast = castOf(story); return (cut.shot.people ?? []).map((a) => { const id = a.as ?? a.id, p = isBeast(id) ? undefined : cast[id]; if (!p && !isBeast(id)) problems.add(`nobody is called "${id}"`); const ev = events(cut, a), k0 = (a.size ?? 1) * (p ? sizeOf(p) : isBeast(id) ? BEASTS[id].k : 1), sp = spotOf(a, ev, t, s, k0); return { a, ev, p: p ?? (isBeast(id) ? undefined : cast.worker), spot: sp, k: scaleAt(sp.d) * (a.size ?? 1) }; });
}
const talker = (cut: Cut, t: number) => cut.lines.find((l) => t >= l.at - 0.05 && t < l.end + 0.1);
/** whoever speaks here looks at the person next to them; an animal only counts when nobody else is near */
const nearest = (all: Who[], w: Who) => { const far = (o: Who) => Math.abs(o.spot.x - w.spot.x) * (o.p ? 1 : 3); return all.filter((o) => o.a.id !== w.a.id && !o.a.hidden).sort((p, q) => far(p) - far(q))[0]; };

/** where somebody looks: turn of the head and body, and the eyes */
function gaze(cut: Cut, all: Who[], w: Who, t: number): { turn: number; look: V } {
  const at = (l: Look): { turn: number; look: V } | undefined => { if (l === "left") return { turn: -0.62, look: [-0.5, 0] }; if (l === "right") return { turn: 0.62, look: [0.5, 0] }; if (l === "us") return { turn: 0.1, look: [0, 0] }; const base = at0(); if (l === "up") return { turn: base * 0.6, look: [0.2 * Math.sign(base), -1] }; if (l === "down") return { turn: base * 0.7, look: [0.2 * Math.sign(base), 1] }; const o = all.find((q) => q.a.id === l); if (!o) { problems.add(`${w.a.id} looks at "${l}", who is not in the shot`); return undefined; } const dx = o.spot.x - w.spot.x; return { turn: Math.sign(dx || 1) * clamp(0.35 + Math.abs(dx) / 1500, 0.4, 0.68), look: [Math.sign(dx || 1) * 0.55, 0] }; };
  const at0 = () => Math.sign((nearest(all, w)?.spot.x ?? W / 2) - w.spot.x || 1) * 0.5;
  if (w.spot.moving) return { turn: w.spot.dir * 0.8, look: [w.spot.dir * 0.4, 0] };
  const l = last(w.ev, "look", t)?.v ?? w.a.look; if (l) { const g = at(l); if (g) return g; }
  const sp = talker(cut, t); if (sp && sp.line.who !== w.a.id && all.some((o) => o.a.id === sp.line.who)) return at(sp.line.who)!;
  return { turn: at0(), look: [Math.sign(at0()) * 0.35, 0] };
}
const noise = (id: string) => [...id].reduce((h, q) => (h * 31 + q.charCodeAt(0)) >>> 0, 7);
const blinkOf = (n: number, t: number) => { const per = 2.6 + (n % 13) * 0.13, u = (t + (n % 97) * 0.07) % per; return Math.max(0, 1 - Math.abs(u - per + 0.09) / 0.08); };
function mouth(cut: Cut, id: string, t: number) {
  const l = cut.lines.find((q) => q.line.who === id && t >= q.at && t < q.end); if (!l) return { talk: 0, round: 0 };
  const u = t - l.at, m = l.clip?.mouth; let wi = 0; l.starts.forEach((s, i) => { if (s <= u) wi = i; }); const w = (l.words[wi] ?? "").toLowerCase(), round = /[ouôơưóòọỏõúùụủũốồộổỗớờợởỡứừựửữ]/.test(w) ? 0.7 : 0;
  if (m) { const f = u * FPS, g = (i: number) => Number(m[clamp(Math.floor(i), 0, m.length - 1)] ?? 0) / 9; return { talk: clamp((g(f - 1) + g(f) * 2 + g(f + 1)) / 4), round }; }
  return { talk: (0.25 + 0.75 * Math.abs(Math.sin(u * 13))) * 0.8, round };
}
const twoOf = (h?: Holding): Item | undefined => (typeof h === "string" && h !== "none" && isTwo(h) ? h : undefined);
function handsOf(h: Holding | undefined, s: number): Pick<Pose, "il" | "ir" | "both"> { if (!h || h === "none") return {}; if (Array.isArray(h)) return { il: h[0] === "none" ? undefined : h[0], ir: h[1] === "none" ? undefined : h[1] }; if (isTwo(h)) return { both: h }; return s > 0 ? { ir: h } : { il: h }; }

type Ready = { pose: Pose; rot: number; hidden: boolean };
function poseOf(story: Story, lang: string, cut: Cut, all: Who[], w: Who, t: number, abs: number): Ready {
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
let sizeNow: Size = { w: W, h: H };

const LAND = { wide: 1, full: 1.24, medium: 1.62, close: 2.2, face: 2.9 }, TALL = { wide: 1, full: 1.12, medium: 1.4, close: 1.85, face: 2.35 };
function headY(w: Who) { const lift = last(w.ev, "stance", 1e9)?.v ?? w.a.stance; const y = floorY(w.spot.d); if (!w.p) return y - 230 * w.k * (BEASTS[(w.a.as ?? w.a.id) as "dog"]?.k ?? 0.6); const low = lift === "sit" ? 92 : lift === "kneel" ? 104 : lift === "lie" ? 380 : 0; return y - (444 - low) * w.k * sizeOf(w.p); }
/** the camera at a moment: which framing counts, and the glide or cut into it */
function view(cut: Cut, all: Who[], t: number, s: Size): View & { shake: number } {
  const tall = tallFrame(s), list: { t: number; c: Cam }[] = [{ t: 0, c: cut.shot.cam ?? { size: "wide" } }]; for (const l of cut.lines) if (l.line.cam) list.push({ t: Math.max(0, l.at - 0.08), c: l.line.cam }); for (const { at, ...c } of cut.shot.cams ?? []) list.push({ t: when(cut, at, 0), c });
  // nothing directed: show everybody first, then cut to whoever speaks
  if (list.length === 1 && !cut.shot.cam && cut.lines.length > 1) cut.lines.forEach((l, i) => { if (i && all.some((w) => w.a.id === l.line.who) && l.line.who !== cut.lines[i - 1].line.who) list.push({ t: l.at - 0.08, c: { on: l.line.who, size: i % 3 === 2 ? "full" : "medium" } }); });
  list.sort((a, b) => a.t - b.t); let i = 0; list.forEach((q, k) => { if (q.t <= t) i = k; });
  const one = (k: number): View => {
    const { c, t: t0 } = list[k], t1 = list[k + 1]?.t ?? cut.seconds, u = clamp((t - t0) / Math.max(0.5, t1 - t0)), size = c.size ?? (c.on ? "medium" : "wide"), base = tall ? 1.3 : 1, on = c.on, pt = Array.isArray(on) && typeof on[0] === "number" ? (on as [number, number]) : undefined, ids = pt ? [] : typeof on === "string" ? [on] : ((on as string[] | undefined) ?? []), group = ids.length ? all.filter((w) => ids.includes(w.a.id)) : all.filter((w) => !w.a.hidden);
    for (const id of ids) if (!all.some((w) => w.a.id === id)) problems.add(`camera looks for "${id}", who is not in the shot`);
    const signs = (cut.shot.fx ?? []).some((f) => isHeadFx(f.id) && f.who && group.some((w) => w.a.id === f.who) && when(cut, f.on, 0) >= t0 - 0.3 && when(cut, f.on, 0) < t1); let z = (tall ? TALL : LAND)[size], x = W / 2, y = H / 2; const vw = () => s.w / ((s.w / (tall ? 1080 : 1920)) * base * z), vh = () => vw() * (s.h / s.w);
    if (pt) { x = squeeze(pt[0], s); y = pt[1]; } else if (group.length && size !== "wide") {
      const xs = group.map((w) => w.spot.x), a = Math.min(...xs), b = Math.max(...xs), need = b - a + (tall ? 330 : 460); if (group.length > 1) z = Math.max(1, Math.min(z, (z * vw()) / need)); x = (a + b) / 2; const hs = group.map(headY), top = Math.min(...hs), hy = top + (Math.max(...hs) - top) * 0.3, f = { wide: 0, full: 0.15, medium: 0.12, close: 0.07, face: 0.03 }[size]; y = hy + (f - (signs ? (tall ? 0.03 : { wide: 0, full: 0.03, medium: 0.07, close: 0.12, face: 0.1 }[size]) : 0) - (cut.shot.title && cut.shot.title.from === undefined ? (tall ? 0.04 : 0.1) : 0)) * vh();
      if (group.length === 1) { const w = group[0], g = gaze(cut, all, w, t); x += Math.sign(g.turn) * vw() * (tall ? 0.03 : 0.07) * (Math.abs(g.turn) > 0.2 ? 1 : 0); }
    } else if (tall && group.length) { const xs = group.map((w) => w.spot.x); x = (Math.min(...xs) + Math.max(...xs)) / 2; }
    const mv = c.move ?? "in"; if (mv === "in") z *= 1 + 0.06 * u; else if (mv === "out") z *= 1.07 - 0.07 * u; else if (mv === "left" || mv === "right") { z *= 1.06; x += (mv === "left" ? -1 : 1) * (u - 0.5) * 130; }
    // never look past the painted area
    const hw = vw() / 2, hh = vh() / 2; return { x: clamp(x, -236 + hw, W + 236 - hw), y: clamp(y, -236 + hh, H + 236 - hh), z: z * base };
  };
  const cur = one(i), gl = list[i].c.glide ?? 0; let v = cur; if (i && gl && t - list[i].t < gl) { const p = one(i - 1), k = ease((t - list[i].t) / gl); v = { x: lerp(p.x, cur.x, k), y: lerp(p.y, cur.y, k), z: lerp(p.z, cur.z, k) }; }
  const sh = list[i].c.shake ? (list[i].c.shake as number) * Math.max(0, 1 - (t - list[i].t) / 0.5) : 0; return { ...v, shake: sh };
}

export type Show = { story: Story; lang: string; cuts: Cut[] };
export function drawFrame(c: C, s: Size, show: Show, frame: number, opt: { captions?: boolean } = {}) {
  const abs = frame / FPS; let i = show.cuts.findIndex((q) => abs < q.from + q.seconds - 1e-6); if (i < 0) i = show.cuts.length - 1; const cut = show.cuts[i], t = Math.min(abs - cut.from, cut.seconds), sh = cut.shot;
  sizeNow = s; words.lang = show.lang; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s.w, s.h); const all = people(show.story, cut, t, s), v = view(cut, all, t, s), hour = sh.hour ?? "day", place = placeOf(sh.place); if (!place) throw new Error(`Unknown place "${sh.place}"`);
  const unit = s.w / (tallFrame(s) ? 1080 : 1920), base = tallFrame(s) ? 1.3 : 1, S = unit * base, cam: View = { x: v.x + Math.sin(t * 61) * v.shake, y: v.y + Math.cos(t * 53) * v.shake, z: v.z / base }; c.setTransform(S, 0, 0, S, s.w / 2 - S * (W / 2), s.h / 2 - S * (H / 2));
  place.back(c, cam, hour, abs); const li = place.light(hour);
  layer(c, cam, 1, () => {
    const jobs: { y: number; f: () => void }[] = [], heads: Record<string, { x: number; y: number; k: number; side: number }> = {};
    for (const q of sh.things ?? []) {
      const T = THINGS[q.id]; if (!T) { problems.add(`unknown thing "${q.id}"`); continue; } const a = when(cut, q.from, 0), b = when(cut, q.until, 1e9); if (t < a || t > b) continue; const mv = q.to ? ease(t / cut.seconds) : 0, d = lerp(q.at[1] ?? 0, q.to?.[1] ?? q.at[1] ?? 0, mv), x = squeeze(lerp(q.at[0], q.to?.[0] ?? q.at[0], mv), s), y = floorY(d), k = scaleAt(d) * (q.size ?? 1), pop = q.from !== undefined ? 0.7 + 0.3 * out((t - a) / 0.18) : 1, o = { t: abs, on: q.on, label: q.label === undefined ? undefined : say(q.label, show.lang).split("|") };
      jobs.push({ y: y - 0.5, f: () => { if (T.flat) { c.save(); c.translate(x, y); c.scale(k * pop * (q.flip ? -1 : 1), k * pop); T.draw(c, o); c.restore(); } else lit(c, { x, y, k: k * pop, wide: T.w, tall: T.h + 130 }, { ...li, rimW: 3.4, amount: (li.amount ?? 0.5) * 0.7 }, (g) => { if (q.flip) g.scale(-1, 1); T.draw(g, o); }); } });
    }
    for (const w of all) {
      const r = poseOf(show.story, show.lang, cut, all, w, t, abs), y = floorY(w.spot.d), id = w.a.as ?? w.a.id; if (r.hidden) continue; const side = r.pose.turn < 0 ? -1 : 1;
      if (isBeast(id)) {
        const act = last(w.ev, "act", t)?.v ?? w.a.act ?? "idle", st = last(w.ev, "stance", t)?.v ?? w.a.stance, q: BeastPose = { step: w.spot.moving ? w.spot.ph * 0.9 : undefined, gait: w.spot.run ? 1 : 0, face: r.pose.face, talk: Math.max(r.pose.talk, act === "talk" || act === "sing" ? Math.abs(Math.sin(t * 9)) : 0), blink: act === "doze" ? 1 : r.pose.blink, nod: r.pose.nod * 0.6, bob: w.spot.moving ? -Math.abs(Math.sin(w.spot.ph * 6)) * 6 : act === "jump" || act === "cheer" ? -Math.abs(Math.sin(t * 7)) * 40 : 0, t: abs, sit: st === "sit" ? 1 : 0, down: act === "eat" || act === "doze" || act === "gobble" ? 1 : 0, fly: w.spot.run && BEASTS[id].kind === "bird" ? 1 : 0, wag: r.pose.face.smile > 0.5 ? 1 : 0.2 }, h = beastHead(id, q), k = w.k * BEASTS[id].k, up = q.fly ? 150 : 0;
        heads[w.a.id] = { x: w.spot.x + h[0] * k * side, y: y + (h[1] - up) * k, k: k * 0.8, side }; jobs.push({ y, f: () => lit(c, { x: w.spot.x, y: y - up * k, k, wide: 1000, tall: 900 }, li, (g) => { g.scale(side, 1); beast(g, id, q); }) });
      } else { const p = w.p!, k = w.k, h = headOf(p, r.pose), kk = k * sizeOf(p), rr = (r.rot * Math.PI) / 180, hx = h[0] * Math.cos(rr) - h[1] * Math.sin(rr), hy = h[0] * Math.sin(rr) + h[1] * Math.cos(rr); const lx = w.spot.x - Math.sin(rr) * 250 * kk; heads[w.a.id] = { x: lx + hx * kk, y: y + hy * kk, k: kk * (p.head ?? (p.kid ? 1.3 : 1)), side }; jobs.push({ y, f: () => person(c, p, r.pose, { x: lx, y: y - Math.abs(r.rot) * 0.5 * k, k, rot: r.rot || undefined }, li) }); }
    }
    jobs.sort((a, b) => a.y - b.y).forEach((j) => j.f());
    for (const f of sh.fx ?? []) { const a = when(cut, f.on, 0), b = when(cut, f.until, isHeadFx(f.id) ? Math.min(cut.seconds, a + (f.id === "idea" || f.id === "exclaim" || f.id === "gleam" ? 1.1 : 2.4)) : cut.seconds); if (t < a || t > b) continue; const h = f.who ? heads[f.who] : undefined; if (f.who && !h) { problems.add(`fx "${f.id}": "${f.who}" is not in the shot`); continue; }
      if (isHeadFx(f.id)) { if (h) { c.save(); c.translate(h.x, h.y); c.scale(h.k * (f.size ?? 1), h.k * (f.size ?? 1)); headFx(c, f.id, t - a, b - t, h.side); c.restore(); } } else worldFx(c, f.id, h ? h.x : squeeze(f.at?.[0] ?? W / 2, s), h ? h.y : f.at?.[1] ?? 700, f.size ?? 1, t - a, b - t, abs); }
  });
  place.front?.(c, cam, hour, abs);
  c.setTransform(1, 0, 0, 1, 0, 0); grade(c, s.w, s.h, frame, place.vig, hour === "night" ? 0.68 : 0.5); enter(c, s, show, i, t);
  if (sh.title) { const a = when(cut, sh.title.from, 0), b = when(cut, sh.title.until, cut.seconds); if (t >= a && t <= b) titleCard(c, s, say(sh.title.text, show.lang), say(sh.title.sub, show.lang), t - a, b - t); }
  if (opt.captions !== false) captions(c, s, show, cut, t);
}
function enter(c: C, s: Size, show: Show, i: number, t: number) {
  const inn = show.cuts[i].shot.enter, next = show.cuts[i + 1]?.shot.enter, left = show.cuts[i].seconds - t, ink = "#1a0a1c"; const hole = (r: number) => { const p = new Path2D(); p.rect(0, 0, s.w, s.h); p.addPath(ell(s.w / 2, s.h * 0.46, Math.max(0.1, r))); c.fillStyle = ink; c.fill(p, "evenodd"); }, R = Math.hypot(s.w, s.h) * 0.56, bar = (a: number, b: number) => { c.fillStyle = ink; const k = s.h * 0.22; c.beginPath(); c.moveTo(a * (s.w + k) - k, 0); c.lineTo(b * (s.w + k) - k, 0); c.lineTo(b * (s.w + k), s.h); c.lineTo(a * (s.w + k), s.h); c.closePath(); c.fill(); };
  if (inn === "fade" && t < 0.3) { c.fillStyle = `rgba(26,10,28,${1 - ease(t / 0.3)})`; c.fillRect(0, 0, s.w, s.h); } if (next === "fade" && left < 0.25) { c.fillStyle = `rgba(26,10,28,${1 - ease(left / 0.25)})`; c.fillRect(0, 0, s.w, s.h); }
  if (inn === "iris" && t < 0.4) hole(R * ease(t / 0.4)); if (next === "iris" && left < 0.35) hole(R * ease(left / 0.35)); if (inn === "swipe" && t < 0.22) bar(ease(t / 0.22), 1.3); if (next === "swipe" && left < 0.2) bar(-0.3, 1 - ease(left / 0.2));
}
