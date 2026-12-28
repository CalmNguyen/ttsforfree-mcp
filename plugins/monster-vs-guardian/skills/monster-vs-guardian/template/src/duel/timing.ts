// A shot lasts as long as its sentence. Words are spread over the voice by length: close enough for captions and cues.
import type { DuelStory, Shot } from "./types";
export const FPS = 30;
const TAIL = 0.1;
export const words = (s: string) => s.split(/\s+/).filter(Boolean);
export const seconds = (s: Shot) => (s.narration?.durationSec ? s.narration.durationSec + TAIL + (s.narration.pause ?? 0) : s.durationSec ?? Math.max(1.3, words(s.text).join(" ").length / 15.5 + 0.35));
export const counts = (story: DuelStory) => story.shots.map((s) => Math.max(10, Math.round(seconds(s) * FPS)));
export const duelFrames = (story: DuelStory) => counts(story).reduce((a, b) => a + b, 0) + 24;
export function wordStarts(s: Shot) {
  const ws = words(s.text), total = s.narration?.durationSec ?? seconds(s), br = s.narration?.breaks ?? [], groups: number[][] = [[]];
  // with known sentence starts each sentence is spread over its own stretch of voice
  ws.forEach((x, i) => { groups[groups.length - 1].push(i); if (br.length && i < ws.length - 1 && /[.!?…:]+["”']?$/.test(x)) groups.push([]); });
  const ok = groups.length === br.length + 1, sets = ok ? groups : [ws.map((_, i) => i)], from = [0.04, ...(ok ? br : [])], out: number[] = [];
  sets.forEach((g, k) => {
    const a = from[k], b = k + 1 < sets.length ? from[k + 1] - 0.22 : total - 0.12;
    const w = g.map((i) => ws[i].replace(/[^\p{L}\p{N}]/gu, "").length + 2 + (/[,;:]$/.test(ws[i]) ? 4 : 0)), sum = w.reduce((x, y) => x + y, 0) || 1;
    let acc = 0; g.forEach((i, q) => { out[i] = a + ((b - a) * acc) / sum; acc += w[q]; });
  });
  return out;
}
export function locate(n: number[], frame: number) { let f = frame; for (let i = 0; i < n.length; i++) { if (f < n[i]) return { index: i, local: f }; f -= n[i]; } return { index: n.length - 1, local: n[n.length - 1] + f }; }
/** Caption chunks: one per phrase, long phrases split into even parts so no word is left alone on a line. */
export function chunks(s: Shot) {
  const ws = words(s.text), st = wordStarts(s), phrases: number[][] = [[]];
  ws.forEach((w, i) => { phrases[phrases.length - 1].push(i); if (/[.!?…:]["”']?$/.test(w) || /[,;]$/.test(w)) phrases.push([]); });
  const len = (p: number[]) => p.map((i) => ws[i]).join(" ").length, joined: number[][] = [];
  for (const p of phrases.filter((x) => x.length)) { const last = joined[joined.length - 1]; if (last && /[,;]$/.test(ws[last[last.length - 1]]) && len(last) + len(p) < 27) last.push(...p); else joined.push([...p]); }
  return joined.flatMap((p) => {
    const n = Math.ceil(len(p) / 27), goal = len(p) / n, out: number[][] = [[]];
    for (const i of p) { const cur = out[out.length - 1]; if (cur.length && out.length < n && len([...cur, i]) > goal + 3) out.push([i]); else cur.push(i); }
    return out.map((q) => ({ text: q.map((i) => ws[i]).join(" "), from: st[q[0]] }));
  });
}
