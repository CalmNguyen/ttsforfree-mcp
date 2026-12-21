// Narrates a silent video: the voice drives the edit. Each beat's footage is sped up (keeping the END of the scene,
// where the result shows) or its last frame is held, so the picture lasts exactly as long as its voice line.
//   node scripts/narrate.mjs video.mp4 --beats work/beats.json [--out out/narrated.mp4] [--max-speed 1.6] [--gap 0.25]
//        [--subtitles box|youtube|shorts|none] [--font "Noto Sans"]   (default: box for 16:9, shorts for 9:16)
// work/beats.json, in order (one beat = one scene or a few merged scenes = one voice clip):
//   [{"start": 0, "end": 22.8, "text": "Open your profile and copy your API key.", "audio": "https://...mp3 or work/b1.mp3"}]
// Writes the video, a .srt timed to the voice and a .voice.m4a track (for YouTube dubbing or a re-mix).
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { AUDIO_ENCODE, SUBTITLE_STYLES, buildAss, ffmpeg, filterPath, formatSrt, parseArgs, parseTime, probe } from "./lib.mjs";

const { positional, flags } = parseArgs(process.argv.slice(2));
const input = positional[0];
if (!input || !flags.beats) throw new Error("Usage: node scripts/narrate.mjs <video> --beats work/beats.json [--out out/narrated.mp4]");
const out = flags.out ?? "out/narrated.mp4";
const maxSpeed = Number(flags["max-speed"] ?? 1.6);
const gap = Number(flags.gap ?? 0.25);
const tail = Number(flags.tail ?? 0.8);
const info = probe(input);
const style = flags.subtitles ?? (info.height > info.width ? "shorts" : "box");
if (style !== "none" && !SUBTITLE_STYLES[style]) throw new Error(`Unknown --subtitles ${style} (box | youtube | shorts | none)`);
const beats = JSON.parse(fs.readFileSync(flags.beats, "utf8"));
const fps = Math.round(info.fps) || 30;
const work = fs.mkdtempSync(path.join(os.tmpdir(), "narrate-"));
const trim =
  "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse," +
  "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse";

const vParts = [];
const aParts = [];
const cues = [];
const plan = [];
let t = 0;
for (const [i, beat] of beats.entries()) {
  const id = String(i).padStart(3, "0");
  const src = await fetchAudio(beat.audio, path.join(work, `src_${id}.mp3`));
  const clip = path.join(work, `voice_${id}.wav`);
  ffmpeg(["-i", src, "-af", trim, "-ar", "48000", "-ac", "2", clip]);
  const voice = probe(clip).duration;
  const target = voice + (i < beats.length - 1 ? gap : tail);
  const end = parseTime(beat.end);
  let start = parseTime(beat.start);
  const length = end - start;
  let speed = length / target;
  let hold = 0;
  if (speed > maxSpeed) {
    start = end - target * maxSpeed; // too much footage: keep the end of the scene
    speed = maxSpeed;
  } else if (speed < 1) {
    hold = target - length; // too little footage: play at 1x and hold the last frame
    speed = 1;
  }
  const part = path.join(work, `v_${id}.mp4`);
  let vf = `setpts=(PTS-STARTPTS)/${speed.toFixed(5)},fps=${fps}`;
  if (hold > 0) vf += `,tpad=stop_mode=clone:stop_duration=${hold.toFixed(3)}`;
  ffmpeg(["-ss", start.toFixed(3), "-to", end.toFixed(3), "-i", input, "-an", "-vf", vf, "-t", target.toFixed(3),
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", part]);
  vParts.push(part);
  const padded = path.join(work, `a_${id}.wav`);
  ffmpeg(["-i", clip, "-af", `apad=whole_dur=${target.toFixed(3)}`, "-t", target.toFixed(3), padded]);
  aParts.push(padded);
  const maxChars = style === "none" ? 42 : SUBTITLE_STYLES[style].maxChars;
  const chunks = balancedChunks(beat.text.trim(), maxChars);
  const total = chunks.reduce((n, c) => n + c.length, 0) || 1;
  let ct = t;
  for (const chunk of chunks) {
    const d = (voice * chunk.length) / total;
    cues.push({ start: ct, end: ct + d, text: chunk });
    ct += d;
  }
  plan.push(`#${i + 1}  voice ${voice.toFixed(1)} s  scene ${length.toFixed(1)} s  ->  ${speed.toFixed(2)}x${hold ? `, hold ${hold.toFixed(1)} s` : ""}`);
  t += target;
}

const concat = (parts, file, extra) => {
  const list = path.join(work, `${path.basename(file)}.txt`);
  fs.writeFileSync(list, parts.map((p) => `file '${p}'\n`).join(""));
  ffmpeg(["-f", "concat", "-safe", "0", "-i", list, ...extra, file]);
};
const videoOnly = path.join(work, "video.mp4");
concat(vParts, videoOnly, ["-c", "copy"]);
const voiceWav = path.join(work, "voice.wav");
concat(aParts, voiceWav, ["-c", "copy"]);

fs.mkdirSync(path.dirname(out), { recursive: true });
const base = out.replace(/\.[^.]+$/, "");
const voiceTrack = `${base}.voice.m4a`;
ffmpeg(["-i", voiceWav, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", ...AUDIO_ENCODE, voiceTrack]);
const srt = `${base}.srt`;
fs.writeFileSync(srt, formatSrt(cues));
if (style === "none") {
  ffmpeg(["-i", videoOnly, "-i", voiceTrack, "-map", "0:v:0", "-map", "1:a:0", "-c", "copy", "-shortest", "-movflags", "+faststart", out]);
} else {
  const ass = path.join(work, "captions.ass");
  fs.writeFileSync(ass, buildAss(cues, { width: info.width, height: info.height, style, font: flags.font ?? "Arial" }));
  ffmpeg(["-i", videoOnly, "-i", voiceTrack, "-map", "0:v:0", "-map", "1:a:0", "-vf", `ass='${filterPath(ass)}'`,
    "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "copy", "-shortest", "-movflags", "+faststart", out]);
}
fs.rmSync(work, { recursive: true, force: true });

console.log(plan.join("\n"));
console.log(`\nNarrated video: ${out} (${probe(out).duration.toFixed(1)} s, was ${info.duration.toFixed(1)} s)`);
console.log(`Captions: ${srt}   Voice track: ${voiceTrack}`);

async function fetchAudio(src, dst) {
  if (!/^https?:\/\//.test(src)) return src;
  const res = await fetch(src, { headers: { "User-Agent": "video-edit-skill/1.0" } });
  if (!res.ok) throw new Error(`Download failed (${res.status}): ${src}`);
  fs.writeFileSync(dst, Buffer.from(await res.arrayBuffer()));
  return dst;
}

/** Caption chunks of similar length, no one-word orphan at the end. Text without spaces is cut by characters. */
function balancedChunks(text, maxChars) {
  const sentences = text.split(/(?<=[.?!;:,])\s+/).filter(Boolean);
  if (sentences.length > 1) {
    // keep sentences (and clauses) whole when they fit, so a caption never ends mid-thought
    const out = [];
    for (const s of sentences) {
      const last = out.at(-1);
      if (last && `${last} ${s}`.length <= maxChars) out[out.length - 1] = `${last} ${s}`;
      else out.push(...(s.length > maxChars * 1.2 ? splitBalanced(s, maxChars) : [s]));
    }
    return out;
  }
  return splitBalanced(text, maxChars);
}

function splitBalanced(text, maxChars) {
  if (text.length <= maxChars * 1.2) return [text];
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length <= 1) {
    const parts = [];
    for (let i = 0; i < text.length; i += maxChars) parts.push(text.slice(i, i + maxChars));
    return parts.length ? parts : [text];
  }
  const n = Math.max(1, Math.ceil(text.length / maxChars));
  const target = text.length / n;
  const chunks = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (current && next.length > target * 1.15 && chunks.length < n - 1) {
      chunks.push(current);
      current = word;
    } else current = next;
  }
  chunks.push(current);
  if (chunks.length > 1 && !chunks.at(-1).includes(" ")) chunks[chunks.length - 2] += ` ${chunks.pop()}`;
  return chunks;
}
