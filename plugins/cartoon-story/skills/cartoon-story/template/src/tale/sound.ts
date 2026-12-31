// Which sounds a film plays and when. Most of them follow from the story: feet when somebody walks, the place around them, the signs above the
// heads. `sfx` in a shot adds more, or switches one off: { "name": "steps", "volume": 0 }.
import { isBeast } from "./animals";
import type { FxId } from "./fx";
import { placeOf } from "./places";
import { problems, when, type Cut } from "./timing";
import type { Story } from "./types";

/** loops first (they run as long as the thing they belong to), then the short ones, each with the volume that sits well under a voice */
export const LOOPS = { steps: 0.5, run: 0.55, birds: 0.13, night: 0.12, water: 0.2, fire: 0.3, crowd: 0.2, street: 0.2, wind: 0.2, rain: 0.2 };
export const MUSIC = { playful: 0.17, tense: 0.17, warm: 0.19, sad: 0.17, royal: 0.16, mystery: 0.3, action: 0.15 };
export const SOUNDS = {
  pop: 0.35, idea: 0.32, question: 0.3, ding: 0.3, whoosh: 0.3, swish: 0.3, boing: 0.3, magic: 0.32, trombone: 0.35, tada: 0.4, drum: 0.5, roll: 0.35, gong: 0.35, gasp: 0.4, munch: 0.55, gulp: 0.35, growl: 0.42, snore: 0.5, clap: 0.5, heart: 0.5, knock: 0.45, door: 0.35, thud: 0.4, crash: 0.4, clink: 0.35, coins: 0.4, splash: 0.45, sizzle: 0.4, slash: 0.4, clang: 0.4, punch: 0.42, thunder: 0.5, phone: 0.3, typing: 0.5, sweepbroom: 0.4, poof: 0.4, bubble: 0.4,
  bark: 0.4, meow: 0.35, moo: 0.35, rooster: 0.3, roar: 0.4, caw: 0.35, quack: 0.35, neigh: 0.35,
};
const OF_FX: Partial<Record<FxId, keyof typeof SOUNDS>> = { idea: "idea", question: "question", exclaim: "pop", gleam: "ding", sweat: "gulp", hearts: "heart", sparkle: "magic", splash: "splash", confetti: "tada", flash: "thud", lightning: "thunder", impact: "punch", coins: "coins", smoke: "poof", anger: "drum" };
export type Play = { name: string; from: number; seconds: number; volume: number; loop?: boolean; fade?: boolean };

export function soundsOf(story: Story, cuts: Cut[]): Play[] {
  const out: Play[] = [], known = { ...SOUNDS, ...LOOPS } as Record<string, number>;
  cuts.forEach((cut, i) => {
    const sh = cut.shot, own = new Map((sh.sfx ?? []).map((q) => [q.name, q])), add = (name: string, t: number, k = 1) => { if (!own.has(name)) out.push({ name, from: cut.from + t, seconds: 3.5, volume: known[name] * k }); };
    for (const q of sh.sfx ?? []) { if (known[q.name] === undefined) { problems.add(`unknown sound "${q.name}"`); continue; } if (q.volume === 0) continue; const t = when(cut, q.on, 0), loop = q.name in LOOPS; out.push({ name: q.name, from: cut.from + t, seconds: loop ? cut.seconds - t : 3.5, volume: q.volume ?? known[q.name], loop, fade: loop }); }
    if (sh.enter === "swipe" || sh.enter === "iris") add("whoosh", -0.12, 0.7);
    if (sh.title && i) add("pop", when(cut, sh.title.from, 0));
    for (const f of sh.fx ?? []) { const n = OF_FX[f.id]; if (n) add(n, when(cut, f.on, 0)); if (f.id === "rain" && !own.has("rain")) out.push({ name: "rain", from: cut.from, seconds: cut.seconds, volume: LOOPS.rain, loop: true, fade: true }); }
    // feet: one pair is heard at a time, the first who walks
    if (!own.has("steps")) { let busy = -1; for (const d of [...(sh.do ?? [])].filter((x) => x.to).sort((a, b) => when(cut, a.on, 0) - when(cut, b.on, 0))) { const a = (sh.people ?? []).find((p) => p.id === d.who); if (!a || isBeast(a.as ?? a.id)) continue; const t = when(cut, d.on, 0), secs = Math.min(cut.seconds - t, d.secs ?? Math.hypot(d.to![0] - a.at[0], ((d.to![1] ?? 0) - (a.at[1] ?? 0)) * 320) / (d.run ? 640 : 270)); if (t < busy || secs < 0.2) continue; busy = t + secs; out.push({ name: d.run ? "run" : "steps", from: cut.from + t, seconds: secs, volume: d.run ? LOOPS.run : LOOPS.steps, loop: true }); } }
  });
  // the sound of a place runs on through all shots in the same place
  for (let i = 0; i < cuts.length; ) { const place = placeOf(cuts[i].shot.place), night = cuts[i].shot.hour === "night", key = (c: Cut) => c.shot.place + (c.shot.hour === "night"); let j = i; while (j + 1 < cuts.length && key(cuts[j + 1]) === key(cuts[i])) j++; const n = place?.sound === "birds" && night ? "night" : place?.sound; if (n && n in LOOPS) out.push({ name: n, from: cuts[i].from, seconds: cuts[j].from + cuts[j].seconds - cuts[i].from, volume: LOOPS[n as "fire"], loop: true, fade: true }); i = j + 1; }
  for (const m of story.music ?? []) { if (!(m.name in MUSIC)) { problems.add(`unknown music "${m.name}"`); continue; } const a = cuts[(m.from ?? 1) - 1]?.from ?? 0, z = cuts[(m.to ?? cuts.length) - 1] ?? cuts[cuts.length - 1]; out.push({ name: m.name, from: a, seconds: z.from + z.seconds - a, volume: m.volume ?? MUSIC[m.name as "warm"], loop: true, fade: true }); }
  return out.map((p) => (p.from < 0 ? { ...p, from: 0 } : p));
}
