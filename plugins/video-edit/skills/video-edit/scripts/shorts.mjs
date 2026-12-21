// Cuts one or more vertical Shorts / TikToks / Reels (1080×1920) out of a long video, with big burned-in captions.
//   node scripts/shorts.mjs video.mp4 --from 3:10 --to 3:58 [--srt video.srt] [--mode crop|blur] [--x 0.5] [--out out/short.mp4]
//   node scripts/shorts.mjs video.mp4 --list work/shorts.json [--srt video.srt]
// work/shorts.json: [{ "from": "3:10", "to": "3:58", "title": "why most diets fail", "mode": "crop", "x": 0.5 }]
// crop: fills the frame, keeping the horizontal position --x (0 = left, 0.5 = centre, 1 = right) — best for one talking head.
// blur: the whole 16:9 picture in the middle over a blurred copy — best for screen recordings, slides or two people.
import fs from "node:fs";
import path from "node:path";
import { AUDIO_ENCODE, VIDEO_ENCODE, buildAss, clock, ffmpeg, filterPath, parseArgs, parseTime, probe, readSrt, splitCues, windowCues, SUBTITLE_STYLES } from "./lib.mjs";

const W = 1080;
const H = 1920;
const { positional, flags } = parseArgs(process.argv.slice(2));
const input = positional[0];
if (!input || (!flags.list && !(flags.from && flags.to))) {
  throw new Error("Usage: node scripts/shorts.mjs <video> --from 3:10 --to 3:58 [--srt file.srt] [--mode crop|blur] | --list work/shorts.json");
}
const info = probe(input);
if (!info.hasVideo) throw new Error(`${input} has no video track`);
const cues = flags.srt ? readSrt(flags.srt) : [];

const clips = flags.list
  ? JSON.parse(fs.readFileSync(flags.list, "utf8"))
  : [{ from: flags.from, to: flags.to, mode: flags.mode, x: flags.x, out: flags.out }];

clips.forEach((clip, i) => {
  const from = parseTime(clip.from);
  const to = parseTime(clip.to);
  if (!(to > from)) throw new Error(`Clip ${i + 1}: "to" must be after "from"`);
  if (to - from > 180) console.warn(`⚠ Clip ${i + 1} is ${(to - from).toFixed(0)}s: YouTube Shorts allow up to 3 minutes, most perform best under 60s.`);
  const mode = clip.mode ?? flags.mode ?? "crop";
  const x = Math.min(1, Math.max(0, Number(clip.x ?? flags.x ?? 0.5)));
  const slug = (clip.title ?? `short-${i + 1}`).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);
  const out = clip.out ?? path.join("out", "shorts", `${String(i + 1).padStart(2, "0")}-${slug || "short"}.mp4`);

  let frame;
  if (info.width / info.height <= W / H + 0.01) {
    // Already vertical (or narrower): just fit to 1080×1920.
    frame = `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H}`;
  } else if (mode === "blur") {
    frame = `split[bgsrc][fgsrc];[bgsrc]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},boxblur=24:2,eq=brightness=-0.08[bg];[fgsrc]scale=${W}:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2`;
  } else {
    frame = `scale=-2:${H},crop=${W}:${H}:(iw-${W})*${x.toFixed(3)}:0`;
  }

  let filter = `[0:v]${frame},setsar=1`;
  if (cues.length) {
    const local = splitCues(windowCues(cues, from, to), SUBTITLE_STYLES.shorts.maxChars);
    fs.mkdirSync("work", { recursive: true });
    const assFile = path.join("work", `${path.basename(out, ".mp4")}.ass`);
    fs.writeFileSync(assFile, buildAss(local, { width: W, height: H, style: "shorts", font: flags.font ?? "Arial" }));
    filter += `,ass='${filterPath(assFile)}'`;
  }
  filter += "[v]";

  fs.mkdirSync(path.dirname(out), { recursive: true });
  ffmpeg([
    "-ss", from.toFixed(3), "-to", to.toFixed(3), "-i", input,
    "-filter_complex", filter, "-map", "[v]", ...(info.hasAudio ? ["-map", "0:a", ...AUDIO_ENCODE] : []),
    ...VIDEO_ENCODE, "-r", String(Math.min(60, Math.round(info.fps)) || 30), "-movflags", "+faststart", out,
  ]);
  console.log(`Short ${i + 1}: ${clock(from)}–${clock(to)} (${(to - from).toFixed(1)}s, ${mode}) -> ${out}`);
});
