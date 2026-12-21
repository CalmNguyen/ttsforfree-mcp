// Finds pauses in the audio with ffmpeg silencedetect and writes them as JSON ([start, end, seconds]).
//   node scripts/silences.mjs video.mp4 [--min 0.7] [--noise -35] [--out work/silences.json]
// --noise is the silence threshold in dB: raise it (e.g. -30) for noisy rooms, lower it (-40) for a quiet studio.
import fs from "node:fs";
import path from "node:path";
import { clock, ffmpeg, parseArgs, probe } from "./lib.mjs";

const { positional, flags } = parseArgs(process.argv.slice(2));
const input = positional[0];
if (!input) throw new Error("Usage: node scripts/silences.mjs <video> [--min 0.7] [--noise -35] [--out work/silences.json]");
const min = Number(flags.min ?? 0.7);
const noise = Number(flags.noise ?? -35);
const out = flags.out ?? "work/silences.json";

const { duration, hasAudio } = probe(input);
if (!hasAudio) throw new Error(`${input} has no audio track`);
const log = ffmpeg(["-i", input, "-vn", "-af", `silencedetect=noise=${noise}dB:d=${min}`, "-f", "null", "-"]);

const silences = [];
let start = null;
for (const line of log.split("\n")) {
  const s = /silence_start: (-?[\d.]+)/.exec(line);
  const e = /silence_end: ([\d.]+)/.exec(line);
  if (s) start = Math.max(0, Number(s[1]));
  if (e && start !== null) {
    silences.push([round(start), round(Number(e[1]))]);
    start = null;
  }
}
if (start !== null) silences.push([round(start), round(duration)]);

const total = silences.reduce((n, [a, b]) => n + (b - a), 0);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(silences.map(([a, b]) => [a, b, round(b - a)]), null, 1) + "\n");
console.log(`${silences.length} pauses ≥ ${min}s (${total.toFixed(1)}s of ${duration.toFixed(1)}s) -> ${out}`);
for (const [a, b] of silences.slice(0, 40)) console.log(`  ${clock(a)}–${clock(b)}  ${(b - a).toFixed(1)}s`);
if (silences.length > 40) console.log(`  … ${silences.length - 40} more in ${out}`);

function round(n) {
  return Math.round(n * 1000) / 1000;
}
