// Packs everything for finishing the edit in CapCut (Desktop or Web): CapCut has no official API, so instead of
// touching its project files we hand over files it imports natively.
//   node scripts/capcut.mjs video.mp4 --cuts work/cuts.json [--srt video.srt] [--audio work/voice.mp3 ...] [--edited out/edited.mp4] [--out out/capcut]
// Writes to out/capcut/:
//   cut-list.md / cut-list.csv   what to delete, in the ORIGINAL video's time, listed from the END backwards
//                                (deleting from the end never shifts the timestamps still to do)
//   subtitles-after-cuts.srt     import after the cuts (Captions > Add captions > Import file)
//   subtitles-original.srt       import before cutting if you prefer to cut captions together with the clip
//   the edited video and voice-over files when given, plus README.md with the steps
import fs from "node:fs";
import path from "node:path";
import { clock, formatSrt, loadPlan, parseArgs, probe, readSrt, retimeCues } from "./lib.mjs";

const { positional, flags, } = parseArgs(process.argv.slice(2));
const input = positional[0];
if (!input || !flags.cuts) throw new Error("Usage: node scripts/capcut.mjs <video> --cuts work/cuts.json [--srt video.srt] [--audio a.mp3] [--edited out/edited.mp4]");
const outDir = flags.out ?? "out/capcut";
const info = probe(input);
const { removes, keep } = loadPlan(flags.cuts, info.duration);
fs.mkdirSync(outDir, { recursive: true });

// Removed ranges = gaps between kept ranges (merged, so overlapping reasons are combined).
const gaps = [];
let cursor = 0;
for (const [a, b] of keep) {
  if (a - cursor > 0.001) gaps.push([cursor, a]);
  cursor = b;
}
if (info.duration - cursor > 0.001) gaps.push([cursor, info.duration]);
const reasonFor = ([a, b]) => {
  const named = removes.filter((r) => r.why !== "pause" && r.from < b && r.to > a).map((r) => r.why);
  return named.length ? [...new Set(named)].join("; ") : "pause";
};
const rows = gaps.map((g, i) => ({ n: i + 1, from: g[0], to: g[1], why: reasonFor(g) })).reverse();

const md = [
  `# Cut list for ${path.basename(input)}`,
  "",
  `Original ${clock(info.duration)} -> edited ${clock(keep.reduce((n, [a, b]) => n + b - a, 0))}. Delete from the bottom of the video upwards (this list is already in that order):`,
  "",
  "| # | From | To | Length | Why |",
  "|---|---|---|---|---|",
  ...rows.map((r) => `| ${r.n} | ${clock(r.from)} | ${clock(r.to)} | ${(r.to - r.from).toFixed(1)}s | ${r.why} |`),
  "",
].join("\n");
fs.writeFileSync(path.join(outDir, "cut-list.md"), md);
fs.writeFileSync(
  path.join(outDir, "cut-list.csv"),
  ["order,from,to,seconds,why", ...rows.map((r, i) => `${i + 1},${clock(r.from)},${clock(r.to)},${(r.to - r.from).toFixed(2)},"${r.why.replace(/"/g, "'")}"`)].join("\n") + "\n"
);

const files = ["cut-list.md", "cut-list.csv"];
if (flags.srt) {
  const cues = readSrt(flags.srt);
  fs.writeFileSync(path.join(outDir, "subtitles-original.srt"), formatSrt(cues));
  fs.writeFileSync(path.join(outDir, "subtitles-after-cuts.srt"), formatSrt(retimeCues(cues, keep)));
  files.push("subtitles-original.srt", "subtitles-after-cuts.srt");
}
const extra = [flags.edited, ...(Array.isArray(flags.audio) ? flags.audio : flags.audio ? [flags.audio] : []), ...positional.slice(1)].filter((f) => typeof f === "string");
for (const file of extra) {
  fs.copyFileSync(file, path.join(outDir, path.basename(file)));
  files.push(path.basename(file));
}

const readme = [
  "# Finish in CapCut",
  "",
  flags.edited
    ? `**Easiest:** import \`${path.basename(flags.edited)}\` (already cut) and \`subtitles-after-cuts.srt\`, then add music, effects and transitions in CapCut.`
    : "**Easiest:** ask Claude to render the cut video with scripts/cut.mjs (needs Node + ffmpeg) and import that instead of cutting by hand.",
  "",
  "**Cutting by hand:**",
  `1. CapCut Desktop or Web: import \`${path.basename(input)}\` and drop it on the timeline.`,
  `2. Work through \`cut-list.md\` from top to bottom (${rows.length} cuts, from the end of the video backwards): put the playhead on "From", Split (Ctrl/Cmd+B), move to "To", Split, select the piece and Delete.`,
  "3. Captions > Add captions > Import file > `subtitles-after-cuts.srt` (CapCut Desktop and Web; the phone app cannot import SRT).",
  "4. Voice-over MP3s: drag them onto an audio track; mute the original clip if the voice replaces yours.",
  "5. Export.",
  "",
  `Files: ${files.join(", ")}`,
  "",
].join("\n");
fs.writeFileSync(path.join(outDir, "README.md"), readme);
console.log(`CapCut pack: ${outDir}/ (${rows.length} cuts; ${files.length} files + README.md)`);
