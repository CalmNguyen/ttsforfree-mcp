// Burns subtitles into a video (sized from the video height, so they look the same at any resolution).
//   node scripts/subtitles.mjs out/edited.mp4 out/edited.srt [--style youtube|shorts|box] [--max-chars 42] [--font Arial] [--out out/final.mp4]
// youtube: bottom, white with a black outline. shorts: short chunks of big bold words in the lower third.
// Use a font that has your language's characters (e.g. "Noto Sans" for Vietnamese, "Noto Sans CJK SC" for Chinese).
import fs from "node:fs";
import path from "node:path";
import { AUDIO_ENCODE, SUBTITLE_STYLES, VIDEO_ENCODE, buildAss, ffmpeg, filterPath, parseArgs, probe, readSrt, splitCues } from "./lib.mjs";

const { positional, flags } = parseArgs(process.argv.slice(2));
const [input, srt] = positional;
if (!input || !srt) throw new Error("Usage: node scripts/subtitles.mjs <video> <file.srt> [--style youtube|shorts|box] [--out out/final.mp4]");
const style = flags.style ?? "youtube";
if (!SUBTITLE_STYLES[style]) throw new Error(`Unknown style ${style} (youtube | shorts | box)`);
const out = flags.out ?? input.replace(/(\.[^.]+)$/, ".subtitled$1");
const info = probe(input);

const maxChars = Number(flags["max-chars"] ?? SUBTITLE_STYLES[style].maxChars);
const cues = splitCues(readSrt(srt), maxChars);
fs.mkdirSync("work", { recursive: true });
const assFile = path.join("work", `${path.basename(out).replace(/\.[^.]+$/, "")}.ass`);
fs.writeFileSync(assFile, buildAss(cues, { width: info.width, height: info.height, style, font: flags.font ?? "Arial" }));

fs.mkdirSync(path.dirname(out), { recursive: true });
ffmpeg(["-i", input, "-vf", `ass='${filterPath(assFile)}'`, ...VIDEO_ENCODE, ...(info.hasAudio ? AUDIO_ENCODE : []), "-movflags", "+faststart", out]);
console.log(`Subtitled video: ${out} (${cues.length} captions, style ${style})`);
