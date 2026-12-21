// Splits a video into scenes (ffmpeg scene detection), saves one still per scene and a contact sheet to look at.
//   node scripts/scenes.mjs video.mp4 [--threshold 0.3] [--min-len 2] [--out work/scenes]
// Too many tiny scenes: raise --min-len. A long take with no hard cut: lower --threshold (0.15) or split it by hand.
import fs from "node:fs";
import path from "node:path";
import { clock, ffmpeg, parseArgs, probe } from "./lib.mjs";

const { positional, flags } = parseArgs(process.argv.slice(2));
const input = positional[0];
if (!input) throw new Error("Usage: node scripts/scenes.mjs <video> [--threshold 0.3] [--min-len 2] [--out work/scenes]");
const threshold = Number(flags.threshold ?? 0.3);
const minLen = Number(flags["min-len"] ?? 2);
const outDir = flags.out ?? "work/scenes";

const { duration } = probe(input);
const log = ffmpeg(["-i", input, "-an", "-filter:v", `select='gt(scene,${threshold})',showinfo`, "-f", "null", "-"]);
const cuts = [...log.matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1]));
const bounds = [0];
for (const c of cuts) if (c - bounds.at(-1) >= minLen && duration - c >= minLen) bounds.push(c);
bounds.push(duration);

fs.mkdirSync(outDir, { recursive: true });
const scenes = [];
for (let i = 0; i < bounds.length - 1; i++) {
  const start = round(bounds[i]);
  const end = round(bounds[i + 1]);
  const still = path.join(outDir, `scene_${String(i + 1).padStart(3, "0")}.jpg`);
  ffmpeg(["-ss", (start + (end - start) * 0.6).toFixed(2), "-i", input, "-frames:v", "1", "-vf", "scale=640:-2", still]);
  scenes.push({ i: i + 1, start, end, still });
}
const cols = Math.min(4, scenes.length);
const rows = Math.ceil(scenes.length / cols);
const sheet = path.join(outDir, "sheet.jpg");
ffmpeg(["-framerate", "1", "-i", path.join(outDir, "scene_%03d.jpg"), "-vf", `scale=480:-2,tile=${cols}x${rows}:padding=6:color=white`, "-frames:v", "1", sheet]);
fs.writeFileSync(path.join(outDir, "scenes.json"), JSON.stringify(scenes, null, 1));

for (const s of scenes) console.log(`#${s.i}  ${clock(s.start)} - ${clock(s.end)}  (${(s.end - s.start).toFixed(1)} s)  ${s.still}`);
console.log(`\n${scenes.length} scenes, ${duration.toFixed(1)} s. Contact sheet (left to right, top to bottom): ${sheet}`);

function round(n) {
  return Math.round(n * 100) / 100;
}
