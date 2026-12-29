// Captions, titles and the "what was tried" board, drawn on the same canvas as the picture. As HTML on top of the canvas they were
// a layer of their own, and the renderer sometimes took the frame before the browser had painted the words.
import { clamp, ease, out, rad, type C } from "./draw";
import { card, castOf, outSince } from "./stage";
import { FPS, chunks, wordStarts } from "./timing";
import type { DuelStory } from "./types";

const GOLD = "#ffd23a", W = 1080;
const font = (c: C, size: number, weight = 900, spacing = 0) => { c.font = `${weight} ${size}px Inter, Arial, sans-serif`; (c as unknown as { letterSpacing: string }).letterSpacing = `${spacing}px`; };
const box = (c: C, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
/** split into lines that fit, with lines of about the same length */
function wrap(c: C, text: string, max: number) {
  const full = c.measureText(text).width; if (full <= max) return [text];
  const n = Math.ceil(full / max), goal = Math.min(max, (full / n) * 1.12), lines: string[] = [];
  for (const w of text.split(" ")) { const last = lines[lines.length - 1]; if (last !== undefined && (c.measureText(`${last} ${w}`).width <= goal || (lines.length === n && c.measureText(`${last} ${w}`).width <= max))) lines[lines.length - 1] = `${last} ${w}`; else lines.push(w); }
  return lines;
}
function outlined(c: C, text: string, x: number, y: number, col: string, line: number) { c.lineJoin = "round"; c.lineWidth = line; c.strokeStyle = "#000"; c.strokeText(text, x, y); c.fillStyle = col; c.fillText(text, x, y); }

function caption(c: C, story: DuelStory, index: number, local: number) {
  const s = story.shots[index], t = local / FPS, x = chunks(s).filter((q) => t >= q.from).pop(); if (!x) return;
  const hot = (w: string) => !!s.spin || (s.highlight ?? []).some((q) => q.toLowerCase() === w.replace(/[^\p{L}\p{N}'’]/gu, "").toLowerCase());
  const size = Math.min(74, 1560 / Math.max(14, x.text.length));
  font(c, size, 900, -0.01 * size); const lines = wrap(c, x.text, 900), space = c.measureText(" ").width, wide = Math.max(...lines.map((l) => c.measureText(l).width));
  font(c, 32, 700); const sub = s.sub ? wrap(c, s.sub, 880) : [], w = Math.max(wide, ...sub.map((l) => c.measureText(l).width)) + 68;
  const lh = size * 1.14, h = 36 + lines.length * lh + (sub.length ? 6 + sub.length * 39 : 0), top = s.spin ? 878 : 1350, k = 0.86 + 0.14 * out((t - x.from) / 0.12);
  c.save(); c.translate(W / 2, top + h / 2); c.scale(k, k); c.translate(0, -h / 2);
  box(c, -w / 2, 0, w, h, 26); c.fillStyle = "rgba(8,6,16,.8)"; c.fill();
  font(c, size, 900, -0.01 * size); c.textAlign = "left";
  lines.forEach((l, i) => { let at = -c.measureText(l).width / 2; for (const q of l.split(" ")) { c.fillStyle = hot(q) ? GOLD : "#fff"; c.fillText(q, at, 16 + lh * (i + 0.5) + size * 0.36); at += c.measureText(q).width + space; } });
  font(c, 32, 700); c.textAlign = "center"; c.fillStyle = "#b9c0d6"; sub.forEach((l, i) => c.fillText(l, 0, 16 + lines.length * lh + 6 + 39 * i + 30));
  c.restore();
}

/** what has been tried against the hunter so far: each card gets a cross or a tick on the word where it is decided */
function board(c: C, story: DuelStory, index: number, local: number, frames: number) {
  const b = story.board; if (!b || index < b.from || index > b.to) return;
  const cast = castOf(story), lang = story.lang === "vi" ? "vi" : "en", y = 112 + (index === b.from ? -260 * (1 - out(local / 9)) : index === b.to ? -260 * ease((local - frames + 7) / 7) : 0);
  const since = (shot: number, word = 0) => (index > shot ? 99 : index < shot ? -1 : local / FPS - (wordStarts(story.shots[shot])[word] ?? 0));
  const name = [cast[story.hunter].name[lang], "vs", cast[story.guardian].name[lang]], gap = 20, w = (W - 100 - gap * (b.tries.length - 1)) / b.tries.length;
  c.save(); font(c, 38); c.textAlign = "left"; const space = c.measureText(" ").width, total = name.reduce((a, q) => a + c.measureText(q).width, space * 2), fit = Math.min(1, 980 / total);
  c.save(); c.translate(W / 2, y + 36); c.scale(fit, fit); let at = -total / 2; name.forEach((q, i) => { outlined(c, q, at, 0, i === 1 ? GOLD : "#fff", 8); at += c.measureText(q).width + space; }); c.restore();
  let big = 48; for (const q of b.tries) { font(c, 48); big = Math.min(big, (48 * (w - 110)) / c.measureText(q.label).width); } big = Math.min(38, big);
  b.tries.forEach((q, i) => {
    const seen = since(q.show ?? b.from, 0) >= 0, t = since(q.shot, q.word), done = t >= 0, col = q.ok ? "#2fd06a" : "#ff3b4e";
    c.save(); c.translate(50 + i * (w + gap) + w / 2, y + 60 + 48); if (done && t < 0.25) c.rotate(rad(Math.sin(t * 60) * 2.5));
    box(c, -w / 2 + 3, -45, w - 6, 90, 20); c.fillStyle = done ? (q.ok ? "#0f3a22" : "#3a0f18") : "#14101f"; c.fill(); c.lineWidth = 6; c.strokeStyle = done ? col : seen ? GOLD : "#4a4460"; c.stroke();
    const size = seen ? big : 48; font(c, size); c.textAlign = "center"; const label = seen ? q.label : "?", tw = c.measureText(label).width, off = done ? -31 : 0;
    c.globalAlpha = done && !q.ok ? 0.62 : 1; c.fillStyle = seen ? "#fff" : "#6a6484"; c.fillText(label, off, size * 0.36); c.globalAlpha = 1;
    if (done) { const k = 1 + 0.9 * (1 - out(t / 0.18)), p = new Path2D(q.ok ? "M-18 2 L-5 15 L18 -14" : "M-15 -15 L15 15 M15 -15 L-15 15"); c.translate(tw / 2 + off + 38, 0); c.scale(k, k); c.lineCap = c.lineJoin = "round"; for (const [lw, cc] of [[17, "#000"], [10, col]] as const) { c.lineWidth = lw; c.strokeStyle = cc; c.stroke(p); } }
    c.restore();
  });
  c.restore();
}

/** team stories: everybody on both sides; the beaten ones are crossed out, the two who fight now are lit */
function lineup(c: C, story: DuelStory, index: number, local: number) {
  const T = story.team; if (!T || index < (T.from ?? 2) || index > (T.to ?? story.shots.length - 1) || story.shots[index].versus) return;
  const pair = story.shots[index].pair, n = Math.max(T.hunters.length, T.guardians.length), size = Math.min(136, (446 - 14 * (n - 1)) / n), step = size + 14, slide = index === (T.from ?? 2) ? -260 * (1 - out(local / 9)) : 0;
  const side = (ids: string[], k: number, col: string) => ids.forEach((id, i) => {
    const x = W / 2 + k * (70 + size / 2 + (k < 0 ? ids.length - 1 - i : i) * step), on = pair?.includes(id), gone = outSince(story, id, index, local / FPS), s = on ? 1.08 : 1, r = size / 2;
    c.save(); c.translate(x, 170 + slide); if (gone >= 0 && gone < 0.25) c.rotate(rad(Math.sin(gone * 60) * 5)); c.scale(s, s); c.globalAlpha = gone >= 0 ? 0.55 : pair && !on ? 0.6 : 1;
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = "#14101f"; c.fill(); c.save(); c.clip(); if (gone >= 0) c.filter = "grayscale(1) brightness(.6)"; c.drawImage(card(story, id), 26, 62, 240, 240, -r, -r, size, size); c.restore();
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.lineWidth = 13; c.strokeStyle = "#000"; c.stroke(); c.lineWidth = 7; c.strokeStyle = gone >= 0 ? "#6a6484" : on ? "#fff" : col; c.stroke(); c.globalAlpha = 1;
    if (gone >= 0) { const z = (1 + 0.9 * (1 - out(clamp(gone / 0.18)))) * (size / 110), p = new Path2D("M-28 -28 L28 28 M28 -28 L-28 28"); c.scale(z, z); c.lineCap = "round"; for (const [lw, cc] of [[24, "#000"], [14, "#ff3b4e"]] as const) { c.lineWidth = lw; c.strokeStyle = cc; c.stroke(p); } }
    c.restore();
  });
  side(T.hunters, -1, "#e0283c"); side(T.guardians, 1, "#ffb92e"); font(c, 50); c.textAlign = "center"; outlined(c, "VS", W / 2, 188 + slide, "#fff", 12);
}

function tag(c: C, text: string, y: number, col: string) { font(c, 40); c.textAlign = "center"; const w = c.measureText(text).width + 78; box(c, (W - w) / 2, y, w, 70, 35); c.fillStyle = "#0c0814"; c.fill(); c.lineWidth = 5; c.strokeStyle = col; c.stroke(); c.fillStyle = "#fff"; c.fillText(text, W / 2, y + 49); }

/** everything written over the picture; `ending` = the few frames after the last shot */
export function overlay(c: C, story: DuelStory, index: number, local: number, frames: number, ending: boolean) {
  const s = story.shots[index]; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.textBaseline = "alphabetic"; c.textAlign = "center";
  if (s.spin) {
    const text = s.title ?? story.hookText ?? story.labels.top; let size = s.title || story.hookText ? 98 : 72; font(c, size); size = Math.min(size, (size * 980) / c.measureText(text).width); font(c, size); outlined(c, text, W / 2, 118 + size * 0.95, GOLD, 18);
    tag(c, story.labels.hunter, 256, "#e0283c"); tag(c, story.labels.guardian, 1624, "#ffb92e");
  }
  if (story.team) lineup(c, story, index, local); else board(c, story, index, local, frames);
  if (s.title && !s.spin) { let size = 150; font(c, size); size = Math.min(150, (size * 940) / c.measureText(s.title).width); font(c, size); const k = 1.5 - 0.5 * out(local / 5); c.save(); c.translate(W / 2, 410); c.rotate(rad(-3)); c.scale(k, k); outlined(c, s.title, 0, size * 0.36, GOLD, 20); c.restore(); }
  if (!ending) caption(c, story, index, local);
  if (story.handle) { font(c, 30, 700); c.textAlign = "center"; c.fillStyle = "rgba(255,255,255,.5)"; c.fillText(story.handle, W / 2, 1732); }
  font(c, 30); c.restore();
}
