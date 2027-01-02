// The sound director. The rule of fear: a full night first (insects, water), then the night goes quiet, then the thing comes, then the night
// returns. Most of it follows from the pictures; `sfx` in a shot adds or switches off ({ "name": "creak", "volume": 0 }).
import { PLACES } from "./places";
import type { Shot, Story } from "./types";
import { problems, when, type Cut } from "../tale/timing";
export const BEDS: Record<string, number> = { crickets: 0.2, frogs: 0.3, lapping: 0.26, wind: 0.34, under: 0.5, rain: 0.2, dread: 0.33, strings: 0.16, box: 0.26, ru: 0.3 };
export const HITS: Record<string, number> = { boom: 0.62, rise: 0.4, scream: 0.62, whisper: 0.5, creak: 0.42, blow: 0.6, call: 0.6, heart: 0.75, drop: 0.45, splash: 0.7, coucal: 0.42, dog: 0.28, bigdrum: 0.6, funeral: 0.4, bell: 0.5, baby: 0.5, steps: 0.4, dig: 0.4 };
const LEN: Record<string, number> = { bell: 8.4, bigdrum: 7.4, call: 7.8, dog: 7.8, funeral: 10, boom: 6, coucal: 6, heart: 5.9, whisper: 6, steps: 7, dig: 6, baby: 7 };
/** curve: [seconds from its start, volume] */
export type Play = { name: string; from: number; seconds: number; curve: [number, number][]; loop?: boolean };
export function soundsOf(story: Story, cuts: Cut[]): Play[] {
  const out: Play[] = [], end = cuts.length ? cuts[cuts.length - 1].from + cuts[cuts.length - 1].seconds : 0, scares: number[] = []; let quiet = 1e9;
  const hit = (name: string, t: number, v = 1) => { const a = Math.max(0, t); out.push({ name, from: a, seconds: Math.max(0.1, Math.min(LEN[name] ?? 5, end + 0.01 - a)), curve: [[0, HITS[name] * v]] }); };
  cuts.forEach((cut) => {
    const sh = cut.shot as unknown as Shot, own = new Map((sh.sfx ?? []).map((q) => [q.name, q])), auto = (n: string, t: number, v = 1) => { if (!own.has(n)) hit(n, cut.from + t, v); };
    for (const q of sh.sfx ?? []) { if (HITS[q.name] === undefined && BEDS[q.name] === undefined) { problems.add(`unknown sound "${q.name}"`); continue; } if (q.volume === 0) continue; const t = cut.from + (q.on === "end" ? cut.seconds - 0.06 : when(cut, q.on, 0)); if (HITS[q.name] !== undefined) { hit(q.name, t, (q.volume ?? HITS[q.name]) / HITS[q.name]); if (q.name === "scream" || q.name === "splash") scares.push(t); } else out.push({ name: q.name, from: t, seconds: cut.from + cut.seconds - t, curve: [[0, 0], [0.5, q.volume ?? BEDS[q.name]], [cut.from + cut.seconds - t - 0.5, q.volume ?? BEDS[q.name]], [cut.from + cut.seconds - t, 0]], loop: true }); }
    for (const f of sh.fx ?? []) { const t = when(cut, "on" in f ? f.on : 0, 0); if (f.id === "splash") auto("splash", t); if (f.id === "black") quiet = cut.from + t; if (f.id === "shadow") auto("heart", Math.max(0, t - 1)); }
    for (const l of sh.lamps ?? []) if (l.off !== undefined) auto("blow", when(cut, l.off, 0)); if ((sh.place === "bridge" || sh.place === "room") && (sh.people ?? []).some((p) => p.to)) auto("creak", cut.seconds * 0.45, 0.6);
  });
  // how loud the night may be: it thins out before a scare and goes under in the black
  const night = (t: number) => { let v = t >= quiet ? 0 : 1; for (const s of scares) { if (t > s - 2.2 && t < s) v = Math.min(v, 1 - 0.94 * Math.min(1, (t - (s - 2.2)) / 0.9)); else if (t >= s && t < s + 3.5) v = Math.min(v, 0.06 + 0.94 * Math.max(0, (t - s - 1.2) / 2.3)); } return v; };
  const bed = (name: string, a: number, z: number, v: (t: number) => number, soft = 0.5) => { const c: [number, number][] = []; for (let t = a; t < z; t += 0.1) c.push([t - a, BEDS[name] * v(t) * Math.min(1, (t - a) / soft + (a === 0 ? 1 : 0), (z - t) / soft)]); c.push([z - a, 0]); out.push({ name, from: a, seconds: z - a, curve: c, loop: true }); };
  for (let i = 0; i < cuts.length; ) { const set = (c: Cut) => ((c.shot as unknown as Shot).fx?.some((f) => f.id === "rain") ? ["rain", "lapping"] : (c.shot as unknown as Shot).hour === "dawn" ? ["wind", "lapping"] : PLACES[c.shot.place]?.sound ?? []).join(), s = set(cuts[i]); let j = i; while (j + 1 < cuts.length && set(cuts[j + 1]) === s) j++; const a = Math.max(0, cuts[i].from - 0.3), z = Math.min(end, cuts[j].from + cuts[j].seconds + 0.3); for (const n of s.split(",")) if (n) bed(n, a, z, (t) => { const c = cuts.find((q) => t < q.from + q.seconds) ?? cuts[j]; return night(t) * (PLACES[c.shot.place]?.indoors ? 0.45 : 1); }); i = j + 1; }
  const fearOf = (c?: Cut) => (c?.shot as unknown as Shot | undefined)?.fear ?? 1, fear = (t: number) => { let v = 0; for (let k = -4; k <= 4; k++) v += fearOf(cuts.find((q) => t + k * 0.35 < q.from + q.seconds) ?? cuts[cuts.length - 1]) / 9; return v; };
  // dread: grows from the first shot to the last, and is what is left when the night is silent
  bed("dread", 0, end, (t) => (t >= quiet ? 0 : 0.45 + 0.55 * (t / end) + 0.35 * (1 - night(t))) * fear(t), 0.2);
  for (const m of story.music ?? []) { if (BEDS[m.name] === undefined) { problems.add(`unknown music "${m.name}"`); continue; } const z = cuts[(m.to ?? cuts.length) - 1] ?? cuts[cuts.length - 1]; bed(m.name, cuts[(m.from ?? 1) - 1]?.from ?? 0, z.from + z.seconds, (t) => ((m.volume ?? BEDS[m.name]) / BEDS[m.name]) * (0.1 + 0.9 * night(t)), 1); }
  return out;
}
export const volumeAt = (p: Play, t: number) => { const c = p.curve; if (t <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (t < c[i][0]) { const [a, x] = c[i - 1], [b, y] = c[i]; return x + ((y - x) * (t - a)) / Math.max(1e-6, b - a); } return c[c.length - 1][1]; };
