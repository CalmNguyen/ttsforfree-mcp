// Everything is timed by the voice: a shot is as long as its lines, and a mark is the moment its word is said.
import type { Clip, Line, Shot, Story, Text, Voices, When } from "./types";
export const FPS = 30;
export const say = (t: Text | undefined, lang: string): string => (t === undefined ? "" : typeof t === "string" ? t : t[lang] ?? t.en ?? Object.values(t)[0] ?? "");
export const plain = (s: string) => s.replace(/\{[^}]*\}\s*|\[[^\]]*\]\s*/g, "").replace(/\s+/g, " ").trim();
export const wordsOf = (s: string) => plain(s).split(" ").filter(Boolean);
const guess = (s: string) => Math.max(0.8, plain(s).length / 15.5 + 0.3);
export const lineKey = (shot: number, line: number) => `${shot + 1}.${line + 1}`;
export type Timed = { line: Line; text: string; words: string[]; at: number; end: number; starts: number[]; marks: Record<string, number>; clip?: Clip };
export type Cut = { shot: Shot; from: number; seconds: number; lines: Timed[] };

/** start of every word: each sentence is spread over its own stretch of the voice, by the length of the words */
export function wordStarts(words: string[], seconds: number, breaks: number[] = []) {
  const groups: number[][] = [[]]; words.forEach((x, i) => { groups[groups.length - 1].push(i); if (breaks.length && i < words.length - 1 && /[.!?…:]+["”']?$/.test(x)) groups.push([]); });
  const ok = groups.length === breaks.length + 1, sets = ok ? groups : [words.map((_, i) => i)], from = [0.03, ...(ok ? breaks : [])], out: number[] = [];
  sets.forEach((g, k) => { const a = from[k], b = k + 1 < sets.length ? from[k + 1] - 0.2 : seconds - 0.08, w = g.map((i) => words[i].replace(/[^\p{L}\p{N}]/gu, "").length + 2 + (/[,;:]$/.test(words[i]) ? 4 : 0)), sum = w.reduce((x, y) => x + y, 0) || 1; let acc = 0; g.forEach((i, q) => { out[i] = a + ((b - a) * acc) / sum; acc += w[q]; }); });
  return out;
}
export function cutList(story: Story, lang: string, voices: Voices = {}): Cut[] {
  let from = 0;
  return story.shots.map((shot, si) => {
    let t = 0; const lines = (shot.lines ?? []).map((line, li): Timed => {
      const raw = say(line.text, lang), words = wordsOf(raw), clip = voices[lineKey(si, li)], sec = clip?.seconds ?? guess(raw), at = t + (line.gap ?? (li ? 0.12 : 0.04)), starts = wordStarts(words, sec, clip?.breaks), marks: Record<string, number> = {};
      const bits = raw.split(/(\{[^}]*\})/); let n = 0; for (const b of bits) { if (/^\{.*\}$/.test(b)) marks[b.slice(1, -1).trim()] = at + (starts[Math.min(n, starts.length - 1)] ?? 0); else n += b.split(/\s+/).filter(Boolean).length; }
      t = at + sec; return { line, text: plain(raw), words, at, end: t, starts, marks, clip };
    });
    const seconds = Math.max(lines.length ? t + (shot.hold ?? 0.3) : shot.hold ?? 2, 0.4), frames = Math.round(seconds * FPS), cut = { shot, from, seconds: frames / FPS, lines }; from += frames / FPS; return cut;
  });
}
export const totalSeconds = (cuts: Cut[]) => cuts.reduce((a, c) => a + c.seconds, 0);
export const problems = new Set<string>();
/** a moment inside a shot, in seconds from its start */
export function when(cut: Cut, w: When | undefined, other: number): number {
  if (w === undefined) return other; if (typeof w === "number") return w; if (w === "end") return cut.seconds; if (w === "start") return 0;
  const m = /^L(\d+)(\.end)?$/.exec(w); if (m) { const l = cut.lines[Number(m[1]) - 1]; if (l) return m[2] ? l.end : l.at; }
  for (const l of cut.lines) if (l.marks[w] !== undefined) return l.marks[w];
  problems.add(`no mark {${w}} in the lines "${cut.lines.map((l) => l.text).join(" ").slice(0, 60)}"`); return other;
}
