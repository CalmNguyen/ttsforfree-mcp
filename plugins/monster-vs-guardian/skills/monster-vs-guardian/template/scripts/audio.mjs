#!/usr/bin/env node
// Put one voice clip per shot into a "hunter vs guardian" story: trims silence, shortens long pauses, evens the loudness and
// stores the length and the start of every sentence, so that cuts, effects and captions follow the voice.
//   node scripts/audio.mjs story.json [job.json] [narrator speed, e.g. 1.1]
// job.json = the answer of the TTSForFree tool get_job_detail (one segment per shot). Without it every shot needs
// narration.url (scripts/voice.mjs fills those in). Needs curl and ffmpeg.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2), file = args[0], jobFile = args.find((a, i) => i && a.endsWith(".json")), tempo = Number(args.find((a, i) => i && Number(a) > 0) ?? 1), SR = 44100;
if (!file) { console.error("usage: audio.mjs <story.json> [job.json] [speed]"); process.exit(1); }
const story = JSON.parse(readFileSync(file, "utf8")), job = jobFile ? JSON.parse(readFileSync(jobFile, "utf8")) : null;
const clips = job ? job.segments.map((g) => ({ url: g.audio_url, voice: g.voice })) : story.shots.map((s) => ({ url: s.narration?.url, voice: s.narration?.voice }));
if (clips.length !== story.shots.length || clips.some((q) => !q.url)) { console.error(`need one voice clip per shot: ${clips.filter((q) => q.url).length} clips, ${story.shots.length} shots`); process.exit(1); }
const count = {}; for (const q of clips) count[q.voice] = (count[q.voice] ?? 0) + 1;
const narrator = Object.entries(count).sort((a, b) => b[1] - a[1])[0][0], dir = process.env.DUEL_AUDIO_DIR ?? `duel/voice/${story.id}-${story.lang}`;
mkdirSync(join("public", dir), { recursive: true });
let total = 0;
story.shots.forEach((shot, i) => {
  const raw = join(tmpdir(), `duel-${process.pid}-${i}.mp3`); execFileSync("curl", ["-sS", "--fail", "--retry", "3", "-o", raw, clips[i].url]);
  // characters who are not the narrator sound bigger: a little lower, with a short echo
  const fx = clips[i].voice !== narrator ? "aresample=44100,asetrate=41000,aresample=44100,atempo=1.0756,bass=g=4:f=140,aecho=0.8:0.6:55|95:0.22|0.12" : `aresample=44100,atempo=${tempo}`;
  const pcm = execFileSync("ffmpeg", ["-nostdin", "-v", "error", "-i", raw, "-af", fx, "-ac", "1", "-ar", String(SR), "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
  const x = new Float32Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.byteLength)), w = SR / 100, n = Math.floor(x.length / w), e = [];
  for (let k = 0; k < n; k++) { let s = 0; for (let j = k * w; j < (k + 1) * w; j++) s += x[j] * x[j]; e.push(Math.sqrt(s / w)); }
  const limit = Math.max(Math.max(...e) * 0.035, 0.0015), loud = e.map((v) => v > limit), a = Math.max(0, loud.indexOf(true) - 3), b = Math.min(n, loud.lastIndexOf(true) + 10), keep = [], gaps = [];
  for (let k = a; k < b; ) {
    if (loud[k]) { keep.push(k++); continue; }
    let q = k; while (q < b && !loud[q]) q++;
    const len = q - k, use = q >= b ? len : Math.min(len, 26); if (len >= 9 && q < b) gaps.push([len, (keep.length + use) / 100]);
    for (let j = 0; j < use; j++) keep.push(k + j); k = q;
  }
  const y = new Float32Array(keep.length * w); keep.forEach((k, j) => y.set(x.subarray(k * w, (k + 1) * w), j * w));
  const stops = (shot.text.match(/[.!?…:]+["”']?(?=\s)/g) ?? []).length, breaks = gaps.sort((p, q) => q[0] - p[0]).slice(0, stops).map((g) => g[1]).sort((p, q) => p - q);
  const out = `${dir}/${String(i + 1).padStart(2, "0")}.mp3`;
  execFileSync("ffmpeg", ["-nostdin", "-y", "-v", "error", "-f", "f32le", "-ar", String(SR), "-ac", "1", "-i", "-", "-af", "loudnorm=I=-16:TP=-1.5:LRA=7,aresample=44100", "-b:a", "160k", join("public", out)], { input: Buffer.from(y.buffer) });
  shot.narration = { ...(shot.narration ?? {}), file: out, durationSec: Number((y.length / SR).toFixed(3)) }; delete shot.narration.breaks; if (stops && breaks.length === stops) shot.narration.breaks = breaks.map((t) => Number(t.toFixed(2)));
  total += y.length / SR;
});
writeFileSync(file, JSON.stringify(story, null, 1) + "\n");
console.log(`${story.id} (${story.lang}): ${total.toFixed(1)} s of voice in ${story.shots.length} shots`);
