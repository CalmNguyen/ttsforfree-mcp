// Paints one frame of a shot on the canvas: layers, actors, effects, camera, and the opening wheel.
import { CAST } from "./cast";
import { INK, clamp, ease, ell, glow, ink, lerp, light, out, poly, rad, rng, type C } from "./draw";
import { SCREEN, effect, screenFx } from "./fx";
import { horse } from "./horse";
import { blend, mirror, pose } from "./poses";
import { headAt, puppet } from "./puppet";
import { buildScene, drawLayer, fogOver } from "./scenes";
import { wordStarts } from "./timing";
import type { ActorDef, CameraDef, CharacterDef, DuelStory, Shot } from "./types";

const W = 1080, H = 1920;
export const castOf = (s: DuelStory): Record<string, CharacterDef> => ({ ...CAST, ...(s.cast ?? {}) });
type Built = ReturnType<typeof buildScene>;
const scenes = new Map<string, Built>();
function scene(shot: Shot): Built {
  const id = shot.scene ?? "void", look = shot.look ?? "night", seed = shot.seed ?? 1, key = `${id}-${look}-${seed}`;
  let s = scenes.get(key);
  if (!s) { if (scenes.size > 3) scenes.delete(scenes.keys().next().value!); s = buildScene(id, look, seed); scenes.set(key, s); }
  return s;
}
let buf: HTMLCanvasElement | null = null;

const at = <T,>(list: T[] | undefined, pick: (x: T) => number, starts: number[], t: number) => { let r: { x: T; from: number } | null = null; for (const x of list ?? []) { const f = starts[pick(x)] ?? 0; if (t >= f) r = { x, from: f }; } return r; };

function drawActor(c: C, a: ActorDef, story: DuelStory, shot: Shot, t: number, dur: number, starts: number[], index: number, tint: { col: string; a: number; light: string }) {
  const d = castOf(story)[a.id]; if (!d) throw new Error(`Unknown character "${a.id}"`);
  const show = a.showOnWord !== undefined ? t - (starts[a.showOnWord] ?? 0) : 9, hide = a.hideOnWord !== undefined ? t - (starts[a.hideOnWord] ?? 0) : -1;
  if (show < 0 || hide > 0.18) return;
  const alpha = Math.min(clamp(show / 0.12), 1 - clamp(hide / 0.18));
  const mv0 = a.moveOnWord !== undefined ? starts[a.moveOnWord] ?? 0 : 0, face = a.face ?? 0, straight = a.clip === "run" || a.clip === "walk" || a.clip === "ride";
  const raw = clamp((t - mv0) / Math.max(0.2, a.moveOnWord !== undefined ? Math.min(0.45, dur - mv0) : dur)), k = a.to || a.scaleTo ? (straight ? raw : ease(raw)) : 0;
  const x = lerp(a.at[0], a.to?.[0] ?? a.at[0], k), y = lerp(a.at[1], a.to?.[1] ?? a.at[1], k);
  const cl = at(a.clips, (q) => q.word, starts, t), base = a.clip ?? "idle", ex = at(a.exprs, (q) => q.word, starts, t)?.x.expr ?? a.expr ?? "calm";
  const m = (p: ReturnType<typeof pose>) => (face < 0 ? mirror(p) : p);
  let p = m(pose(cl ? cl.x.clip : base, cl ? t - cl.from : t + 0.02, index));
  if (cl) { const before = [...(a.clips ?? [])].filter((q) => (starts[q.word] ?? 0) < cl.from).pop(); p = blend(m(pose(before?.clip ?? base, t, index)), p, ease((t - cl.from) / 0.12)); }
  const size = (a.scale ?? 1) * (d.scale ?? 1) * lerp(1, (a.scaleTo ?? a.scale ?? 1) / (a.scale ?? 1), k), talk = a.talk ? Math.abs(Math.sin(t * 15)) * (t < (shot.narration?.durationSec ?? dur) - 0.15 ? 1 : 0) : 0;
  buf ??= Object.assign(document.createElement("canvas"), { width: W, height: H });
  const b = buf.getContext("2d")!; b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, W, H);
  const M = c.getTransform(); b.setTransform(M);
  const fly = base === "fly" || y < -60;
  if (!fly) { c.save(); c.globalAlpha *= 0.4 * alpha; c.fillStyle = "#05030a"; c.fill(ell(x, y + 14, 150 * size, 26 * size)); c.restore(); }
  glow(c, x, y - 430 * size, 620 * size, d.aura, (d.side === "you" ? 0.1 : 0.26) * alpha);
  b.translate(x, y); if (a.rot) b.rotate(rad(a.rot)); b.scale(size, size);
  const q = { t, pose: p, expr: ex, face, back: a.back, hold: a.hold, talk, blink: (t + index * 0.7) % 3.1 > 2.98 ? 1 : 0 };
  if (a.mount) { const g = a.to ? 1 : 0.08, f = face < 0 ? -1 : 1; b.save(); b.scale(f * 1.1, 1.1); horse(b, t, { gallop: g }); b.restore(); b.save(); b.translate(-20 * f, -245 - Math.abs(Math.sin(t * 12)) * 26 * g); puppet(b, d, { ...q, mounted: true }); b.restore(); b.save(); b.scale(f * 1.1, 1.1); horse(b, t, { gallop: g, front: true }); b.restore(); }
  else puppet(b, d, q);
  // the light of the place falls on the figure
  b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = "source-atop"; b.globalAlpha = a.silhouette ? 0.96 : tint.a; b.fillStyle = a.silhouette ? "#07040e" : tint.col; b.fillRect(0, 0, W, H);
  if (!a.silhouette) { const g = b.createLinearGradient(0, 300, 0, 1700); g.addColorStop(0, tint.light + "38"); g.addColorStop(0.45, tint.light + "00"); g.addColorStop(1, "#04020c88"); b.globalAlpha = 1; b.fillStyle = g; b.fillRect(0, 0, W, H); }
  b.globalAlpha = 1; b.globalCompositeOperation = "source-over";
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = alpha; c.drawImage(buf, 0, 0); c.restore();
  if (a.silhouette) { const [hx, hy] = headAt(d), sx = x + ((face < 0 ? -hx : hx) + face * 24) * size, sy = y + (hy + (p.lift ?? 0)) * size, one = d.eyes.count === 1; if (d.eyes.count !== 0) for (const e of one ? [0] : [-1, 1]) { glow(c, sx + e * 36 * size, sy, (one ? 130 : 90) * size, d.eyes.color, 0.9 * alpha); glow(c, sx + e * 36 * size, sy, (one ? 38 : 24) * size, "#ffffff", alpha); } }
}

/** is this character beaten: seconds since it happened, or -1 */
export function outSince(story: DuelStory, id: string, index: number, t: number) {
  for (let i = 0; i <= index; i++) for (const o of story.shots[i].out ?? []) if (o.id === id) { if (i < index) return 99; const s = t - (o.word !== undefined ? wordStarts(story.shots[i])[o.word] ?? 0 : 0); if (s >= 0) return s; }
  return -1;
}
/** "@hunters" and "@guardians" become one actor per member who was still in the fight when the shot began */
function members(story: DuelStory, index: number): ActorDef[] {
  return (story.shots[index].actors ?? []).flatMap((a) => {
    if (a.id[0] !== "@") return [a];
    const ids = (a.id === "@hunters" ? story.team?.hunters : story.team?.guardians)?.filter((id) => index === 0 || outSince(story, id, index - 1, 1e6) < 0) ?? [], gap = a.gap ?? 300, mid = (ids.length - 1) / 2;
    // the ones in the middle stand a step closer
    const list = ids.map((id, i) => { const dx = (i - mid) * gap, near = 34 * (1 - Math.abs(i - mid) / Math.max(1, mid)), up = a.at[1] < -60 ? -Math.abs(i - mid) * 60 : 0; return { near, a: { ...a, id, at: [a.at[0] + dx, a.at[1] + near + up] as [number, number], to: a.to ? ([a.to[0] + dx, a.to[1] + near + up] as [number, number]) : undefined } }; });
    return list.sort((p, q) => p.near - q.near).map((q) => q.a);
  });
}

export type FrameInfo = { whip: number };
export function drawShot(c: C, story: DuelStory, index: number, local: number, count: number): FrameInfo {
  const shot = story.shots[index], t = local / 30, dur = count / 30, starts = wordStarts(shot);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.fillStyle = "#05040a"; c.fillRect(0, 0, W, H);
  if (shot.spin) { (story.team ? reels : wheel)(c, story, shot, index, t, dur); return { whip: 0 }; }
  if (shot.versus) { versus(c, story, shot.versus, t, dur); return { whip: 0 }; }
  const S = scene(shot), cut = at(shot.cuts, (q) => q.word, starts, t), cam: CameraDef = cut?.x.cam ?? shot.cam ?? {}, t0 = cut?.from ?? 0, u = clamp((t - t0) / Math.max(0.4, dur - t0)), e = ease(u);
  const z0 = cam.zoom ?? 1, z = lerp(z0, cam.zoomTo ?? z0 * 1.07, e) * (1 + 0.05 * (1 - out((t - t0) / 0.18))), p0 = cam.at ?? [0, -480], p1 = cam.to ?? p0;
  // hits shake the camera by themselves
  let shake = cam.shake ?? 0; for (const f of shot.fx ?? []) { const s = t - (f.word !== undefined ? starts[f.word] ?? 0 : 0); if (s >= 0 && (f.type === "hit" || f.type === "quake" || f.type === "bolt" || f.type === "door")) shake = Math.max(shake, (f.type === "quake" ? 1.2 : 1) * (1 - clamp(s / (f.type === "quake" ? 0.9 : 0.45)))); }
  const cx = lerp(p0[0], p1[0], e) + Math.sin(t * 91) * 22 * shake, cy = lerp(p0[1], p1[1], e) + Math.cos(t * 77) * 26 * shake, whip = cam.whip ? 1 - out((t - t0) / 0.2) : 0;
  const view = (par: number) => { const q = 1 + (z - 1) * lerp(0.55, 1, Math.min(1, par)) * (par > 1 ? par : 1); c.setTransform(1, 0, 0, 1, 0, 0); c.translate(W / 2 + (cam.whip === "left" ? -1 : 1) * whip * 900, H * 0.45); c.rotate(rad((cam.rot ?? 0) + Math.sin(t * 60) * shake * 0.8)); c.scale(q, q); c.translate(-cx * par, -cy * par - 480 * (1 - par) * -1); };
  for (const l of S.layers) if (l.par <= 1) { view(l.par); drawLayer(c, l, t); }
  c.setTransform(1, 0, 0, 1, 0, 0); if (shot.scene !== "void" && shot.scene !== "room" && shot.scene !== "mirror") fogOver(c, S.fog, 0.8);
  const run = (front: boolean) => { for (const [i, f] of (shot.fx ?? []).entries()) { const s = t - (f.word !== undefined ? starts[f.word] ?? 0 : 0), end = f.until !== undefined ? starts[f.until] ?? dur : dur; if (t > end || f.back || !!f.front !== front || SCREEN.has(f.type)) continue; if (s < 0 && f.type !== "door") continue; view(1); c.save(); effect(c, f, { t: f.word === -1 ? 9 : f.type === "door" && f.word === undefined ? -9 : s, dur: Math.max(0.3, end - (t - s)), seed: index * 13 + i }); c.restore(); } };
  const back = (shot.fx ?? []).filter((f) => f.back); for (const [i, f] of back.entries()) { const s = t - (f.word !== undefined ? starts[f.word] ?? 0 : 0), end = f.until !== undefined ? starts[f.until] ?? dur : dur; if (s < 0 && f.word !== -1) continue; if (t > end) continue; view(1); c.save(); effect(c, f, { t: f.word === -1 ? 9 : s, dur: Math.max(0.3, end - (t - s)), seed: index * 13 + i }); c.restore(); }
  if (shot.scene === "room" && !(shot.fx ?? []).some((f) => f.type === "door")) { view(1); effect(c, { type: "door" }, { t: -9, dur, seed: 1 }); }
  const tint = { col: S.look.tint, a: S.look.shade, light: S.look.light }, all = [...members(story, index).entries()];
  for (const [i, a] of all) if (!a.front) { view(1); drawActor(c, a, story, shot, t, dur, starts, i, tint); if (i === 0 && all.length > 1) run(false); }
  if (all.length < 2 || all[0][1].front) run(false);
  for (const [i, a] of all) if (a.front) { view(1); drawActor(c, a, story, shot, t, dur, starts, i, tint); }
  run(true);
  // plants in front of the camera would hide the outer members of a team
  if (!story.team && !shot.clear && !shot.fx?.some((f) => f.type === "gate")) for (const l of S.layers) if (l.par > 1) { view(l.par); drawLayer(c, l, t); }
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (const [i, f] of (shot.fx ?? []).entries()) if (SCREEN.has(f.type)) { const s = t - (f.word !== undefined ? starts[f.word] ?? 0 : 0); if (s >= 0 && !(f.until !== undefined && t > (starts[f.until] ?? dur))) screenFx(c, f, { t: s, dur, seed: index * 17 + i }); }
  vignette(c);
  return { whip };
}
function vignette(c: C) { const g = c.createRadialGradient(540, 860, 620, 540, 900, 1330); g.addColorStop(0, "#00000000"); g.addColorStop(1, "#000000cc"); c.fillStyle = g; c.fillRect(0, 0, W, H); }

// ---------- the opening: two wheels of cards ----------
const cards = new Map<string, HTMLCanvasElement>();
const CW = 292, CH = 392;
export function card(story: DuelStory, id: string) {
  let m = cards.get(id);
  if (!m) {
    const d = castOf(story)[id]; m = Object.assign(document.createElement("canvas"), { width: CW, height: CH }); const c = m.getContext("2d")!;
    const g = c.createLinearGradient(0, 0, 0, CH), hot = d.side === "hunter"; g.addColorStop(0, hot ? "#4a0d1c" : "#4a3410"); g.addColorStop(1, hot ? "#12040c" : "#140e08"); c.fillStyle = g; c.fillRect(0, 0, CW, CH); glow(c, CW / 2, 190, 230, d.aura, 0.55);
    const sh = d.head?.shape, tallHat = ["winged", "feathers", "spire", "plumes", "kabuto", "tophat", "sombrero", "crest"].includes(d.hat?.style ?? "") || sh === "jackal" || sh === "elephant" || sh === "none" || !!d.horns || d.form === "wisp", s = (tallHat ? 0.72 : d.form === "beast" && d.beast?.mane ? 0.74 : 0.92) / (d.head?.h ?? 1), [hx, hy] = headAt(d);
    c.save(); c.translate(CW / 2 - (d.form === "beast" ? hx * s * (hot ? 1 : -1) : 0), (tallHat ? 226 : 200) - hy * s); c.scale(s, s); puppet(c, d, { t: 0.4, pose: pose("idle", 0.4), expr: hot ? "snarl" : "angry", face: hot ? 0.35 : -0.35, hold: "none" }); c.restore();
    if (d.land) { const f = c.createLinearGradient(0, CH - 110, 0, CH); f.addColorStop(0, "#07040c00"); f.addColorStop(0.55, "#07040cdd"); c.fillStyle = f; c.fillRect(0, CH - 110, CW, 110); const n = d.land[story.lang === "vi" ? "vi" : "en"]; c.textAlign = "center"; c.font = "800 34px Inter, Arial, sans-serif"; const w = c.measureText(n).width; c.font = `800 ${Math.round(Math.min(34, (34 * (CW - 36)) / w))}px Inter, Arial, sans-serif`; c.fillStyle = "#fff"; c.fillText(n, CW / 2, CH - 26); }
    cards.set(id, m);
  }
  return m;
}
export const wheelIds = (story: DuelStory, side: "hunter" | "guardian") => (side === "hunter" ? story.wheel?.hunters : story.wheel?.guardians) ?? Object.entries(castOf(story)).filter(([, d]) => d.side === side).map(([k]) => k);

function frameBox(c: C, x: number, y: number, w: number, h: number, col: string, hot: boolean) { const p = new Path2D(); p.roundRect(x - w / 2, y - h / 2, w, h, 20); c.strokeStyle = INK; c.lineWidth = 24; c.stroke(p); c.strokeStyle = col; c.lineWidth = 13; c.stroke(p); c.strokeStyle = light(col, 0.5); c.lineWidth = 4; c.stroke(p); if (hot) for (const k of [-1, 1]) for (const v of [-1, 1]) ink(c, poly([[x + k * (w / 2 + 14), y + v * (h / 2 - 20)], [x + k * (w / 2 + 14), y + v * (h / 2 + 14)], [x + k * (w / 2 - 20), y + v * (h / 2 + 14)], [x + k * (w / 2 + 34), y + v * (h / 2 + 34)]]), col, { lw: 5, shade: 0 }); }

function wheel(c: C, story: DuelStory, shot: Shot, index: number, t: number, dur: number) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#1d0613"); g.addColorStop(0.45, "#090613"); g.addColorStop(1, "#1a1206"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const first = shot.spin === "hunter", clock = t + (first ? 0 : 3), r = rng(9);
  for (let i = 0; i < 40; i++) { const ph = (clock * (0.1 + r() * 0.15) + r()) % 1; glow(c, r() * W, H - ph * H, 5 + r() * 9, i % 2 ? "#ff5a4a" : "#ffc24a", Math.sin(ph * 3.14)); }
  const late = index > 1, slide = late ? 1 - out(t / 0.32) : 0, done = !first, row = (side: "hunter" | "guardian", y: number) => {
    const ids = wheelIds(story, side), target = ids.indexOf(side === "hunter" ? story.hunter : story.guardian), mine = shot.spin === side, col = side === "hunter" ? "#e0283c" : "#ffb92e", stop = Math.min(1.05, dur * 0.36);
    if (target < 0) throw new Error(`"${side === "hunter" ? story.hunter : story.guardian}" is not on the ${side} wheel`);
    const settled = side === "hunter" && done, u = mine ? clamp(t / stop) : settled ? 1 : 0, spins = Math.min(28, ids.length * 2), pos = settled ? target : mine ? target - spins * (1 - out(u)) * 0.9 : target - spins * 0.9 + clock * 1.6, land = mine ? t - stop : settled ? 9 : -1, fast = mine && u < 0.75;
    c.save(); c.translate((side === "hunter" ? -1 : 1) * W * slide, 0); c.globalAlpha = mine || !settled ? 1 : 0.82; c.fillStyle = side === "hunter" ? "#2a0a14" : "#241a08"; c.fillRect(0, y - CH / 2 - 26, W, CH + 52); c.fillStyle = col; c.fillRect(0, y - CH / 2 - 32, W, 6); c.fillRect(0, y + CH / 2 + 26, W, 6);
    for (let k = -3; k <= 3; k++) { const i = Math.round(pos) + k, x = 540 + (i - pos) * (CW + 34), id = ids[((i % ids.length) + ids.length) % ids.length]; if (land >= 0 && i !== Math.round(pos)) c.globalAlpha = 0.34; else c.globalAlpha = 1; if (fast) { c.globalAlpha *= 0.42; for (const o of [-44, 0, 44]) c.drawImage(card(story, id), x - CW / 2 + o, y - CH / 2); } else c.drawImage(card(story, id), x - CW / 2, y - CH / 2); c.globalAlpha = land >= 0 && i !== Math.round(pos) ? 0.4 : 1; frameBox(c, x, y, CW, CH, side === "hunter" ? "#7d1a2a" : "#8a6420", false); }
    c.globalAlpha = 1;
    if (land < 0) { frameBox(c, 540, y, CW + 16, CH + 16, col, true); glow(c, 540, y, 420, col, 0.16 + 0.08 * Math.sin(clock * 20)); }
    // the wheel comes later in the film: the guardian's half stays dark until somebody is needed
    if (late && first && !mine) { c.fillStyle = "rgba(8,5,14,.86)"; c.fillRect(-W, y - CH / 2 - 26, W * 3, CH + 52); }
    c.restore(); return { land, col, y };
  };
  const a = row("hunter", 560), b = row("guardian", 1360), act = first ? a : b;
  if (act.land >= 0) {
    const l = act.land, d = castOf(story)[first ? story.hunter : story.guardian], k = out(l / 0.28);
    c.save(); c.beginPath(); c.rect(0, first ? 0 : 830, W, first ? 1120 : H - 830); c.clip();
    screenFx(c, { type: "rays", at: [540, act.y], color: d.aura }, { t: l + 0.3, dur, seed: 1 }); glow(c, 540, act.y, 760, d.aura, 0.55 + 0.4 * (1 - clamp(l / 0.4)));
    c.translate(540, act.y + 330 + (first ? 10 : 20)); const s = lerp(0.5, 0.86, k) * (1 + 0.03 * ease(l / dur)); c.scale(s, s); c.translate(0, 190); puppet(c, d, { t, pose: pose(first ? "claws" : "raise", l + 0.05), expr: first ? "snarl" : "shout", face: first ? 0.4 : -0.4 }); c.restore();
    effect(c, { type: "ring", at: [540, act.y], color: act.col }, { t: l, dur, seed: 2 }); if (l < 0.5) effect(c, { type: "sparkle", at: [540, act.y], size: 1.6, count: 40 }, { t: l, dur, seed: 4 });
    screenFx(c, { type: "flash", color: "#fff6e0" }, { t: l + 0.06, dur, seed: 1 });
  }
}

// ---------- team stories: three reels on each side ----------
function reels(c: C, story: DuelStory, shot: Shot, index: number, t: number, dur: number) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#1d0613"); g.addColorStop(0.45, "#090613"); g.addColorStop(1, "#1a1206"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const first = shot.spin === "hunter", clock = t + (first ? 0 : 3), r = rng(9), cast = castOf(story);
  for (let i = 0; i < 40; i++) { const ph = (clock * (0.1 + r() * 0.15) + r()) % 1; glow(c, r() * W, H - ph * H, 5 + r() * 9, i % 2 ? "#ff5a4a" : "#ffc24a", Math.sin(ph * 3.14)); }
  for (const side of ["hunter", "guardian"] as const) {
    const y = side === "hunter" ? 560 : 1360, col = side === "hunter" ? "#e0283c" : "#ffb92e", team = side === "hunter" ? story.team!.hunters : story.team!.guardians, all = wheelIds(story, side), n = team.length;
    const mine = shot.spin === side, settled = side === "hunter" && !first, gap = 26, s = Math.min(1.12, (W - 60 - gap * (n - 1)) / n / CW), w = CW * s, h = CH * s;
    c.fillStyle = side === "hunter" ? "#2a0a14" : "#241a08"; c.fillRect(0, y - CH / 2 - 40, W, CH + 80); c.fillStyle = col; c.fillRect(0, y - CH / 2 - 46, W, 6); c.fillRect(0, y + CH / 2 + 40, W, 6);
    team.forEach((id, i) => {
      if (!cast[id]) throw new Error(`Unknown character "${id}"`);
      const x = W / 2 + (i - (n - 1) / 2) * (w + gap), stop = Math.min(1.2, dur * 0.42) * (0.55 + (0.45 * (i + 1)) / n), since = settled ? 9 : mine ? t - stop : -1, d = cast[id];
      c.save(); c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 18); c.clip();
      if (since < 0) { const pos = clock * 9 + i * 2.7, k0 = Math.floor(pos), f = pos - k0; for (const k of [-1, 0, 1]) { const q = all[(((k0 + k) % all.length) + all.length) % all.length]; c.globalAlpha = 0.5; for (const o of [-26, 26]) c.drawImage(card(story, q), x - w / 2, y - h / 2 + (f - k) * h + o, w, h); } c.globalAlpha = 1; }
      else {
        const b = c.createLinearGradient(0, y - h / 2, 0, y + h / 2); b.addColorStop(0, side === "hunter" ? "#5a1022" : "#5a4012"); b.addColorStop(1, "#0c0610"); c.fillStyle = b; c.fillRect(x - w / 2, y - h / 2, w, h); glow(c, x, y, 260 * s, d.aura, 0.6 + 0.4 * (1 - clamp(since / 0.4)));
        c.drawImage(card(story, id), x - w / 2, y - h / 2 + 30 * (1 - out(since / 0.16)), w, h);
        if (since < 0.22) { c.fillStyle = `rgba(255,246,224,${0.85 * (1 - since / 0.22)})`; c.fillRect(x - w / 2, y - h / 2, w, h); }
      }
      c.restore(); frameBox(c, x, y, w, h, since >= 0 ? col : side === "hunter" ? "#7d1a2a" : "#8a6420", since >= 0);
      if (since >= 0 && since < 1) effect(c, { type: "ring", at: [x, y], color: col, size: 0.7 }, { t: since, dur, seed: i + 2 });
    });
  }
}

/** one hunter against one guardian on a split screen */
function versus(c: C, story: DuelStory, ids: [string, string], t: number, dur: number) {
  const cast = castOf(story), open = out(t / 0.22), lang = story.lang === "vi" ? "vi" : "en";
  ids.forEach((id, i) => {
    const d = cast[id]; if (!d) throw new Error(`Unknown character "${id}"`); const k = i ? 1 : -1, col = i ? "#ffb92e" : "#e0283c", [hx, hy] = headAt(d), low = d.form === "beast" || d.form === "head" || d.form === "wisp", s = (d.form === "beast" ? 1.15 : 1.3) / Math.max(1, (d.head?.h ?? 1) * 0.85);
    c.save(); c.translate(k * W * (1 - open), 0); c.beginPath(); if (i) { c.moveTo(0, 1100); c.lineTo(W, 780); c.lineTo(W, H); c.lineTo(0, H); } else { c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, 760); c.lineTo(0, 1080); } c.closePath(); c.clip();
    const g = c.createLinearGradient(0, i ? 780 : 0, 0, i ? H : 1080); g.addColorStop(0, i ? "#6a4a12" : "#5a0c1e"); g.addColorStop(1, "#0a0610"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const px = W / 2 - k * 150 + k * 40 * (t / dur), py = i ? 1330 : 520; screenFx(c, { type: "rays", at: [px, py], color: d.aura }, { t: t + 0.6, dur, seed: 1 }); glow(c, px, py, 720, d.aura, 0.6);
    c.translate(px - (low ? hx * s * -k : 0), py - hy * s); c.scale(s, s); puppet(c, d, { t, pose: i ? mirror(pose("raise", t + 0.1)) : pose("claws", t + 0.1), expr: i ? "shout" : "snarl", face: -k * 0.4 }); c.restore();
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.translate(i ? 60 : W - 60, i ? 1640 : 330); c.textAlign = i ? "left" : "right"; const name = d.name[lang].toUpperCase(); c.font = "900 92px Inter, Arial, sans-serif"; const fit = Math.min(1, 720 / c.measureText(name).width) * open; c.scale(fit, fit); c.lineJoin = "round"; c.lineWidth = 20; c.strokeStyle = "#000"; c.strokeText(name, 0, 0); c.fillStyle = i ? "#ffd23a" : "#ff6a78"; c.fillText(name, 0, 0); c.restore();
    c.strokeStyle = "#fff6e0"; c.lineWidth = 14; c.beginPath(); c.moveTo(0, 1090); c.lineTo(W, 770); c.stroke(); void col;
  });
  const p = out((t - 0.14) / 0.18); if (p > 0) { c.save(); c.translate(W / 2, 930); c.rotate(rad(-8)); const s = 2 - p; c.scale(s, s); c.globalAlpha = clamp(p * 2); c.font = "900 190px Inter, Arial, sans-serif"; c.textAlign = "center"; c.lineJoin = "round"; c.lineWidth = 34; c.strokeStyle = "#000"; c.strokeText("VS", 0, 66); c.fillStyle = "#fff"; c.fillText("VS", 0, 66); c.restore(); }
  screenFx(c, { type: "flash", color: "#fff6e0" }, { t: Math.max(0, t - 0.14) + (t < 0.14 ? 9 : 0.04), dur, seed: 1 }); vignette(c);
}
