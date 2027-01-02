// Subtitles and the big words of the opening: a book face, quiet, one word warmer than the rest.
import { clamp, ease, type C } from "./kit";
import { phrases } from "../tale/captions";
import type { Cut } from "../tale/timing";
type Size = { w: number; h: number };
export const FONT = "'Noto Serif', 'Playfair Display', Georgia, serif";
const rows = (c: C, words: string[], max: number) => { const l: string[][] = [[]]; for (const w of words) { const q = l[l.length - 1]; if (q.length && c.measureText([...q, w].join(" ")).width > max) l.push([w]); else q.push(w); } return l; };
export function captions(c: C, s: Size, cut: Cut, t: number) {
  const l = cut.lines.find((q, i) => t >= q.at - 0.02 && t < Math.min(q.end + 0.5, cut.lines[i + 1]?.at ?? 1e9)); if (!l || l.line.quiet) return; const tall = s.h > s.w, u = s.w / (tall ? 1080 : 1920), ph = phrases(l, tall ? 28 : 48).filter((p) => t - l.at >= p.from - 0.05).pop(); if (!ph) return;
  const size = (tall ? 60 : 50) * u, age = t - l.at - ph.from; c.save(); c.font = `600 ${size}px ${FONT}`; c.textBaseline = "alphabetic"; const L = rows(c, ph.words.map((i) => l.words[i]), s.w * (tall ? 0.86 : 0.72)), lh = size * 1.3, y0 = tall ? s.h * 0.74 : s.h - 84 * u - (L.length - 1) * lh, sp = c.measureText(" ").width; let n = 0; c.globalAlpha = clamp((age + 0.05) / 0.22) * clamp((l.end + 0.5 - t) / 0.3); c.shadowColor = "rgba(0,0,0,.95)"; c.shadowBlur = 16 * u; c.shadowOffsetY = 2 * u;
  L.forEach((q, i) => { let x = s.w / 2 - c.measureText(q.join(" ")).width / 2; for (const w of q) { const id = ph.words[n++], k = clamp((t - l.at - (l.starts[id] ?? 0) + 0.06) / 0.22); c.fillStyle = l.line.who !== "narrator" ? `rgba(${Math.round(176 + 79 * k)},${Math.round(150 + 62 * k)},${Math.round(96 + 14 * k)},1)` : `rgba(${Math.round(150 + 88 * k)},${Math.round(152 + 76 * k)},${Math.round(146 + 58 * k)},1)`; c.fillText(w, x, y0 + i * lh); c.fillText(w, x, y0 + i * lh); x += c.measureText(w).width + sp; } }); c.restore();
}
export function bigWords(c: C, s: Size, text: string, u: number, left: number) {
  if (u < 0 || left < 0) return; const tall = s.h > s.w, k = s.w / (tall ? 1080 : 1920); let size = (tall ? 128 : 132) * k; c.save(); c.textAlign = "center"; c.font = `800 ${size}px ${FONT}`; let L = rows(c, text.split(" "), s.w * 0.84); while (L.some((q) => c.measureText(q.join(" ")).width > s.w * 0.86)) { size *= 0.94; c.font = `800 ${size}px ${FONT}`; L = rows(c, text.split(" "), s.w * 0.84); } c.globalAlpha = ease(u / 0.35) * clamp(left / 0.35) * (Math.sin(u * 23) > 0.93 ? 0.55 : 1); c.shadowColor = "rgba(0,0,0,.95)"; c.shadowBlur = 40 * k;
  L.forEach((q, i) => { const y = s.h * (tall ? 0.16 : 0.2) + i * size * 1.12; c.fillStyle = "#e9e0c8"; c.fillText(q.join(" "), s.w / 2, y); c.shadowBlur = 0; c.fillText(q.join(" "), s.w / 2, y); }); c.restore();
}
