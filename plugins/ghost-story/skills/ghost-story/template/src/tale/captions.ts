// Captions and big words, drawn on the same canvas as the picture.
import { clamp, out, type C } from "./kit";
import type { Size, Show } from "./actors";
import type { Cut, Timed } from "./timing";
export const FONT = "'Baloo 2', Inter, 'Noto Sans', sans-serif";
const EDGE = "#2a0e26", HOT = "#ffd84a";
const font = (c: C, size: number, w = 800) => { c.font = `${w} ${size}px ${FONT}`; };
function wrap(c: C, words: string[], max: number) { const full = c.measureText(words.join(" ")).width, n = Math.ceil(full / max), goal = Math.min(max, (full / n) * 1.14), l: string[][] = []; for (const w of words) { const q = l[l.length - 1]; if (q && (c.measureText([...q, w].join(" ")).width <= goal || (l.length === n && c.measureText([...q, w].join(" ")).width <= max))) q.push(w); else l.push([w]); } return l; }
/** phrases of a line that fit on one caption: cut at the end of sentences and at commas, never one word alone */
export function phrases(l: Timed, max: number) {
  const len = (p: number[]) => p.map((i) => l.words[i]).join(" ").length, parts: number[][] = [[]]; l.words.forEach((w, i) => { parts[parts.length - 1].push(i); if (/[.!?…:;,]["”']?$/.test(w)) parts.push([]); });
  const joined: number[][] = []; for (const p of parts.filter((x) => x.length)) { const q = joined[joined.length - 1]; if (q && /[,;]["”']?$/.test(l.words[q[q.length - 1]]) && len(q) + len(p) < max) q.push(...p); else joined.push([...p]); }
  return joined.flatMap((p) => { const n = Math.ceil(len(p) / max), goal = len(p) / n, o: number[][] = [[]]; for (const i of p) { const q = o[o.length - 1]; if (q.length && o.length < n && len([...q, i]) > goal + 3) o.push([i]); else q.push(i); } return o; }).map((q) => ({ words: q, from: l.starts[q[0]] ?? 0 }));
}
export function captions(c: C, s: Size, show: Show, cut: Cut, t: number) {
  const l = cut.lines.find((q, i) => t >= q.at - 0.02 && t < Math.min(q.end + 0.25, cut.lines[i + 1]?.at ?? 1e9)); if (!l || l.line.quiet) return; const tall = s.h > s.w, u = s.w / (tall ? 1080 : 1920), ph = phrases(l, tall ? 30 : 46).filter((p) => t - l.at >= p.from - 0.04).pop(); if (!ph) return;
  let hot = -1; for (const i of ph.words) if ((l.starts[i] ?? 0) <= t - l.at + 0.03) hot = i;
  const size = (tall ? 68 : 60) * u; font(c, size); const lines = wrap(c, ph.words.map((i) => l.words[i]), s.w * (tall ? 0.88 : 0.74)), sp = c.measureText(" ").width, lh = size * 1.12, y0 = tall ? s.h * 0.735 : s.h - 70 * u - lines.length * lh, k = 0.9 + 0.1 * out((t - l.at - ph.from + 0.04) / 0.12); let n = 0;
  c.save(); c.translate(s.w / 2, y0 + (lines.length * lh) / 2); c.scale(k, k); c.textAlign = "left"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
  lines.forEach((q, i) => { let x = -c.measureText(q.join(" ")).width / 2; const y = (i - lines.length / 2) * lh + size * 0.92; for (const w of q) { const id = ph.words[n++]; c.lineWidth = size * 0.26; c.strokeStyle = EDGE; c.strokeText(w, x, y); x += c.measureText(w).width + sp; void id; } });
  n = 0; lines.forEach((q, i) => { let x = -c.measureText(q.join(" ")).width / 2; const y = (i - lines.length / 2) * lh + size * 0.92; for (const w of q) { const id = ph.words[n++]; c.fillStyle = id === hot ? HOT : l.line.who === "narrator" ? "#ffffff" : "#fff3d6"; c.fillText(w, x, y); x += c.measureText(w).width + sp; } });
  c.restore(); void show;
}
/** the hook, a chapter name, "The end" */
export function titleCard(c: C, s: Size, text: string, sub: string, u: number, left: number) {
  const tall = s.h > s.w, unit = s.w / (tall ? 1080 : 1920), words = text.split(/\s+/); let size = (tall ? 150 : 138) * unit; font(c, size); let lines = wrap(c, words, s.w * 0.86); while ((lines.length > (tall ? 3 : 2) || lines.some((l) => c.measureText(l.join(" ")).width > s.w * 0.9)) && size > 40 * unit) { size *= 0.93; font(c, size); lines = wrap(c, words, s.w * 0.86); }
  const lh = size * 1.0, k = (0.7 + 0.3 * out(u / 0.16)) * (0.8 + 0.2 * clamp(left / 0.14)), y = s.h * (tall ? 0.13 : 0.06); c.save(); c.globalAlpha = clamp(u / 0.08) * clamp(left / 0.14); c.translate(s.w / 2, y + (lines.length * lh) / 2); c.scale(k, k); c.rotate(-0.012); c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
  lines.forEach((l, i) => { const q = l.join(" "), yy = (i - lines.length / 2) * lh + size * 0.86; c.lineWidth = size * 0.24; c.strokeStyle = EDGE; c.strokeText(q, 0, yy + size * 0.045); }); lines.forEach((l, i) => { const q = l.join(" "), yy = (i - lines.length / 2) * lh + size * 0.86, g = c.createLinearGradient(0, yy - size * 0.8, 0, yy); g.addColorStop(0, "#fff2b0"); g.addColorStop(1, "#ffb62e"); c.fillStyle = g; c.fillText(q, 0, yy); });
  if (sub) { font(c, size * 0.42); const yy = (lines.length / 2) * lh + size * 0.52; c.lineWidth = size * 0.13; c.strokeStyle = EDGE; c.strokeText(sub, 0, yy); c.fillStyle = "#ffffff"; c.fillText(sub, 0, yy); } c.restore();
}
