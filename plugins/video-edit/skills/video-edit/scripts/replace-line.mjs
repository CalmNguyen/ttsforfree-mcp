// Replaces one spoken line (a wrong number, a mispronounced name…) with a new recording or a TTSForFree voice clip,
// without re-shooting. The picture is untouched; only the audio between --from and --to changes.
//   node scripts/replace-line.mjs video.mp4 --from 1:02.4 --to 1:05.1 --audio work/fix.mp3 [--out out/fixed.mp4] [--max-speed 1.25]
// The new clip is sped up (up to --max-speed) if it is longer than the gap, and padded with silence if shorter.
// For a natural match use the user's own cloned voice, or the same AI voice the rest of the video uses.
import path from "node:path";
import fs from "node:fs";
import { AUDIO_ENCODE, clock, ffmpeg, parseArgs, parseTime, probe } from "./lib.mjs";

const { positional, flags } = parseArgs(process.argv.slice(2));
const input = positional[0];
if (!input || !flags.from || !flags.to || !flags.audio) {
  throw new Error("Usage: node scripts/replace-line.mjs <video> --from 1:02.4 --to 1:05.1 --audio fix.mp3 [--out out/fixed.mp4]");
}
const from = parseTime(flags.from);
const to = parseTime(flags.to);
const window = to - from;
if (!(window > 0.1)) throw new Error("--to must be after --from");
const out = flags.out ?? input.replace(/(\.[^.]+)$/, ".fixed$1");
const maxSpeed = Number(flags["max-speed"] ?? 1.25);
const info = probe(input);
const clip = probe(flags.audio).duration;

let speed = 1;
if (clip > window) {
  speed = Math.min(maxSpeed, clip / window);
  if (clip / speed > window + 0.05) {
    console.warn(`⚠ The new line (${clip.toFixed(2)}s) is longer than the gap (${window.toFixed(2)}s) even at ${maxSpeed}x: its end is cut. Shorten the text or widen --to.`);
  }
}
const ms = Math.round(from * 1000);
const fit = `atempo=${speed.toFixed(4)},atrim=end=${window.toFixed(3)},apad=whole_dur=${window.toFixed(3)}`;
const filter =
  `[0:a]volume=enable='between(t,${from.toFixed(3)},${to.toFixed(3)})':volume=0[base];` +
  `[1:a]aresample=48000,${fit},adelay=${ms}|${ms}[line];` +
  `[base][line]amix=inputs=2:normalize=0:duration=first[a]`;

fs.mkdirSync(path.dirname(out), { recursive: true });
ffmpeg(["-i", input, "-i", flags.audio, "-filter_complex", filter, ...(info.hasVideo ? ["-map", "0:v", "-c:v", "copy"] : []), "-map", "[a]", ...AUDIO_ENCODE, "-movflags", "+faststart", out]);
console.log(`Replaced ${clock(from)}–${clock(to)} with ${path.basename(flags.audio)} (${clip.toFixed(2)}s${speed > 1 ? ` at ${speed.toFixed(2)}x` : ""}): ${out}`);
