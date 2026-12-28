#!/usr/bin/env node
// Fetch one narration clip per shot for a blocky story, trim silence, normalise loudness and write
// narration.file + narration.durationSec back into the story JSON.
//   node scripts/audio.mjs story.json [urls.txt]
// urls.txt: one audio URL per shot, in order (from TTSForFree get_job_detail of a multi_voice_to_speech job
// with one segment per shot and pause_after_ms 0). Without it, each shot's narration.url is used
// (scripts/voice.mjs fills those). Needs curl, ffmpeg and ffprobe.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [storyPath, urlsPath] = process.argv.slice(2);
if (!storyPath) { console.error("usage: blocky-audio.mjs <story.json> [urls.txt]"); process.exit(1); }
const story = JSON.parse(readFileSync(storyPath, "utf8"));
const urls = urlsPath ? readFileSync(urlsPath, "utf8").split(/\s+/).filter(Boolean) : story.shots.map((s) => s.narration?.url);
if (urls.some((u) => !u)) { console.error("a shot has no narration.url: pass urls.txt or run voice.mjs"); process.exit(1); }
if (urls.length !== story.shots.length) { console.error(`${urls.length} urls for ${story.shots.length} shots`); process.exit(1); }
const dir = process.env.BLOCKY_AUDIO_DIR ?? "audio";
mkdirSync(join("public", dir), { recursive: true });
// optional: cap pauses inside the line (narration.pause, s) and speed the voice up (narration.tempo)
const fit = (n) => `${n?.pause ? `silenceremove=stop_periods=-1:stop_duration=${n.pause}:stop_threshold=-38dB:stop_silence=${n.pause},` : ""}${n?.tempo ? `atempo=${n.tempo},` : ""}`;
const run = (cmd, args) => execFileSync(cmd, args, { stdio: ["ignore", "pipe", "pipe"] }).toString().trim();
for (let i = 0; i < urls.length; i++) {
  if (story.shots[i].narration?.effect === "radio") console.log("old loudspeaker effect:", i + 1);
  const n = String(i + 1).padStart(2, "0");
  const raw = join(tmpdir(), `blocky-${story.id}-${n}.mp3`);
  run("curl", ["-sS", "--fail", "--retry", "3", "-o", raw, urls[i]]); // curl honours HTTPS_PROXY, Node fetch does not
  const out = join("public", dir, `${n}.mp3`);
  // find speech bounds with silencedetect, then cut with atrim (silenceremove can stall on some files)
  const len = Number(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", raw]));
  const det = (() => { try { return execFileSync("sh", ["-c", `ffmpeg -nostdin -hide_banner -i "${raw}" -af silencedetect=n=-45dB:d=0.05 -f null - 2>&1`]).toString(); } catch (e) { return String(e.stdout ?? ""); } })();
  const starts = [...det.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...det.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  let a = 0, b = len;
  if (starts.length && starts[0] < 0.01 && ends.length) a = Math.max(0, ends[0] - 0.05);
  const lastStart = starts[starts.length - 1];
  if (lastStart !== undefined && lastStart > a + 0.3 && (ends.length < starts.length || ends[ends.length - 1] >= len - 0.02)) b = Math.min(len, lastStart + 0.08);
  run("ffmpeg", ["-nostdin", "-y", "-loglevel", "error", "-i", raw, "-af", `atrim=${a.toFixed(3)}:${b.toFixed(3)},asetpts=N/SR/TB,${fit(story.shots[i].narration)}${story.shots[i].narration?.effect === "radio" ? "highpass=f=480,lowpass=f=3100,volume=10dB,alimiter=limit=0.5,aecho=0.8:0.55:70|130:0.22|0.12," : ""}loudnorm=I=-16:TP=-1.5`,
    "-ar", "44100", "-b:a", "160k", out]);
  const dur = Number(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out]));
  story.shots[i].narration = { ...(story.shots[i].narration ?? {}), url: urls[i], file: `${dir}/${n}.mp3`, durationSec: Math.round(dur * 1000) / 1000 };
  console.log(`${n}  ${dur.toFixed(2)}s  ${story.shots[i].text}`);
}
writeFileSync(storyPath, JSON.stringify(story, null, 1) + "\n");
const total = story.shots.reduce((a, s) => a + s.narration.durationSec, 0);
console.log(`total ${total.toFixed(1)}s -> ${storyPath}`);
