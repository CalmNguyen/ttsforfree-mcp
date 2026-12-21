// Evens out the volume to the level YouTube / TikTok play at (default -14 LUFS, peaks limited to about -1 dBFS),
// with an optional light noise reduction for room hiss.
//   node scripts/loudness.mjs out/edited.mp4 [--target -14] [--denoise] [--out out/edited.loud.mp4]
// Speech is gently compressed, then measured, raised and peak-limited; the gain is corrected until the
// result is within 0.5 LU of the target (ffmpeg's one-pass loudnorm tends to stay 1–3 LU short on speech).
import { AUDIO_ENCODE, ffmpeg, parseArgs, probe } from "./lib.mjs";

const { positional, flags } = parseArgs(process.argv.slice(2));
const input = positional[0];
if (!input) throw new Error("Usage: node scripts/loudness.mjs <video|audio> [--target -14] [--denoise] [--out file]");
const target = Number(flags.target ?? -14);
const out = flags.out ?? input.replace(/(\.[^.]+)$/, ".loud$1");
const info = probe(input);
if (!info.hasAudio) throw new Error(`${input} has no audio track`);

const base = `${flags.denoise ? "highpass=f=70,afftdn=nf=-25," : ""}acompressor=threshold=-24dB:ratio=3:attack=5:release=120:knee=4`;
const limiter = "alimiter=limit=0.84:attack=5:release=60:level=false"; // 0.84 ≈ -1.5 dBFS (headroom for AAC)

const loudness = (file, filter) => {
  const log = ffmpeg(["-i", file, "-vn", "-af", `${filter ? `${filter},` : ""}ebur128=framelog=quiet`, "-f", "null", "-"]);
  const m = /I:\s+(-?[\d.]+) LUFS/.exec(log.slice(log.lastIndexOf("Summary:")));
  if (!m) throw new Error("Could not measure loudness");
  return Number(m[1]);
};

const before = loudness(input);
let gain = target - loudness(input, base);
let result = before;
for (let pass = 0; pass < 3; pass++) {
  result = loudness(input, `${base},volume=${gain.toFixed(2)}dB,${limiter}`);
  if (Math.abs(target - result) <= 0.5) break;
  gain += target - result;
}
console.log(`Loudness ${before.toFixed(1)} -> ${result.toFixed(1)} LUFS (target ${target}, gain ${gain >= 0 ? "+" : ""}${gain.toFixed(1)} dB)`);

// Video is copied, not re-encoded.
ffmpeg([
  "-i", input, ...(info.hasVideo ? ["-map", "0:v", "-c:v", "copy"] : []), "-map", "0:a",
  "-af", `${base},volume=${gain.toFixed(2)}dB,${limiter}`, "-ar", "48000", ...AUDIO_ENCODE, "-movflags", "+faststart", out,
]);
console.log(`Normalized: ${out}`);
