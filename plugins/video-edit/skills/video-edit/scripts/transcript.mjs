// Prints an SRT as a compact, numbered transcript with timestamps and the pauses between lines,
// so you can spot retakes, fumbles and filler in one read.
//   node scripts/transcript.mjs video.srt [--gap 0.8]
import { clock, parseArgs, readSrt } from "./lib.mjs";

const { positional, flags } = parseArgs(process.argv.slice(2));
if (!positional[0]) throw new Error("Usage: node scripts/transcript.mjs <file.srt> [--gap 0.8]");
const gap = Number(flags.gap ?? 0.8);
const cues = readSrt(positional[0]);

let previousEnd = 0;
cues.forEach((cue, i) => {
  const pause = cue.start - previousEnd;
  if (pause >= gap) console.log(`        ⏸ ${pause.toFixed(1)}s pause`);
  console.log(`#${String(i + 1).padStart(3, " ")} [${clock(cue.start)}–${clock(cue.end)}] ${cue.text.replace(/\n/g, " ")}`);
  previousEnd = cue.end;
});
const words = cues.reduce((n, c) => n + c.text.split(/\s+/).filter(Boolean).length, 0);
console.log(`\n${cues.length} lines, ${words} words, ${clock(cues.at(-1)?.end ?? 0)} long`);
