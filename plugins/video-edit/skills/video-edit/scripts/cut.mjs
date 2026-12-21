// Cuts a video by a cut list and re-times its subtitles to the edited video.
//   node scripts/cut.mjs video.mp4 --cuts work/cuts.json [--srt video.srt] [--out out/edited.mp4] [--dry-run]
//
// work/cuts.json:
//   {
//     "remove": [ { "from": "0:12.4", "to": "0:15.0", "why": "retake of line #4" } ],
//     "silences": { "file": "work/silences.json", "keep": 0.3 }   // optional: shorten every pause to 0.3 s
//   }
// Times are in the ORIGINAL video ("m:ss.s", "h:mm:ss,mmm" or seconds). --dry-run only prints the cut list
// (show it to the user before rendering). Writes the edited video, <out>.srt (when --srt is given) and
// work/keep.json (kept ranges, used by other scripts).
import fs from "node:fs";
import path from "node:path";
import { AUDIO_ENCODE, VIDEO_ENCODE, clock, ffmpeg, formatSrt, loadPlan, parseArgs, probe, readSrt, retimeCues } from "./lib.mjs";

const { positional, flags } = parseArgs(process.argv.slice(2));
const input = positional[0];
if (!input || !flags.cuts) throw new Error("Usage: node scripts/cut.mjs <video> --cuts work/cuts.json [--srt video.srt] [--out out/edited.mp4] [--dry-run]");
const out = flags.out ?? "out/edited.mp4";
const info = probe(input);
const { removes, keep } = loadPlan(flags.cuts, info.duration);
if (keep.length === 0) throw new Error("The cut list removes the whole video");
const newDuration = keep.reduce((n, [a, b]) => n + (b - a), 0);

console.log(`Cut list for ${path.basename(input)} (${clock(info.duration)} -> ${clock(newDuration)}, -${clock(info.duration - newDuration)}):`);
const named = removes.filter((r) => r.why !== "pause").sort((a, b) => a.from - b.from);
for (const r of named) console.log(`  ✂ ${clock(r.from)}–${clock(r.to)}  ${(r.to - r.from).toFixed(1)}s  ${r.why}`);
const pauses = removes.filter((r) => r.why === "pause");
if (pauses.length) console.log(`  ✂ ${pauses.length} pauses shortened (${pauses.reduce((n, r) => n + r.to - r.from, 0).toFixed(1)}s)`);
console.log(`  ${keep.length} kept ranges`);

fs.mkdirSync("work", { recursive: true });
fs.writeFileSync("work/keep.json", JSON.stringify(keep.map(([a, b]) => [round(a), round(b)])) + "\n");
if (flags["dry-run"]) process.exit(0);

// trim/atrim + concat keeps each range's own timestamps (safe for variable-frame-rate phone videos).
const parts = [];
const labels = [];
keep.forEach(([a, b], i) => {
  if (info.hasVideo) parts.push(`[0:v]trim=start=${a.toFixed(3)}:end=${b.toFixed(3)},setpts=PTS-STARTPTS[v${i}]`);
  if (info.hasAudio) parts.push(`[0:a]atrim=start=${a.toFixed(3)}:end=${b.toFixed(3)},asetpts=PTS-STARTPTS[a${i}]`);
  labels.push(`${info.hasVideo ? `[v${i}]` : ""}${info.hasAudio ? `[a${i}]` : ""}`);
});
const outs = `${info.hasVideo ? "[v]" : ""}${info.hasAudio ? "[a]" : ""}`;
parts.push(`${labels.join("")}concat=n=${keep.length}:v=${info.hasVideo ? 1 : 0}:a=${info.hasAudio ? 1 : 0}${outs}`);

fs.mkdirSync(path.dirname(out), { recursive: true });
ffmpeg([
  "-i", input,
  "-filter_complex", parts.join(";"),
  ...(info.hasVideo ? ["-map", "[v]", ...VIDEO_ENCODE] : []),
  ...(info.hasAudio ? ["-map", "[a]", ...AUDIO_ENCODE] : []),
  "-movflags", "+faststart",
  out,
]);
console.log(`Edited ${info.hasVideo ? "video" : "audio"}: ${out} (${clock(probe(out).duration)})`);

if (flags.srt) {
  const cues = retimeCues(readSrt(flags.srt), keep);
  const srtOut = out.replace(/\.[^.]+$/, ".srt");
  fs.writeFileSync(srtOut, formatSrt(cues));
  console.log(`Subtitles re-timed: ${srtOut} (${cues.length} lines)`);
}

function round(n) {
  return Math.round(n * 1000) / 1000;
}
