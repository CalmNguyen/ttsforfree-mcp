#!/usr/bin/env node
// Voice clips -> data/<id>.json: trims each clip, evens the loudness, measures word starts and mouth movement.
//   node scripts/audio.mjs story/<id>.json            draft without a voice: timing is guessed from the text (free)
//   node scripts/audio.mjs story/<id>.json urls.txt   real voice: one audio URL (or file path) per line of the story, in order
// The URLs come from get_job_detail of a multi_voice_to_speech job with one segment per line and pause_after_ms 0,
// or from scripts/voice.mjs. Needs ffmpeg and curl.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [storyPath, urlsPath] = process.argv.slice(2);
if (!storyPath) { console.error("usage: audio.mjs story/<id>.json [urls.txt]"); process.exit(1); }
const story = JSON.parse(readFileSync(storyPath, "utf8")), urls = urlsPath ? readFileSync(urlsPath, "utf8").split(/\r?\n/).map((s) => s.trim()).filter(Boolean) : null;
if (urls && urls.length !== story.lines.length) { console.error(`${urls.length} clips for ${story.lines.length} lines`); process.exit(1); }
const SR = 44100, H = 441, rel = `audio/${story.id}`, dir = join("public", rel), raw = join("out", "raw", story.id);
for (const d of [dir, raw, "data"]) mkdirSync(d, { recursive: true });
const ff = (args, input) => execFileSync("ffmpeg", ["-nostdin", "-v", "error", "-y", ...args], { input, maxBuffer: 1 << 29 });
const env = (x) => Float32Array.from({ length: Math.floor(x.length / H) }, (_, i) => { let s = 0; for (let k = i * H; k < (i + 1) * H; k++) s += x[k] * x[k]; return Math.sqrt(s / H + 1e-12); });
const pct = (a, p) => { const s = Float32Array.from(a).sort(), i = ((s.length - 1) * p) / 100, k = Math.floor(i); return s[k] + ((s[k + 1] ?? s[k]) - s[k]) * (i - k); };
const quiet = (e, thr, min) => { const out = []; for (let i = 0; i < e.length; i++) if (e[i] < thr) { let j = i; while (j < e.length && e[j] < thr) j++; if (j - i >= min) out.push([i, j]); i = j; } return out; };
const vowels = (w) => Math.max(1, (w.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().match(/[aeiouy]+/g) ?? []).length);
const weight = (w) => vowels(w) + 0.15 * w.length, r3 = (x) => Math.round(x * 1000) / 1000;

const measure = (file, line, k) => {
  const pcm = ff(["-i", file, "-ac", "1", "-ar", String(SR), "-f", "f32le", "-"]); let x = new Float32Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + (pcm.length & ~3)));
  let e = env(x); const thr = Math.max(pct(e, 95) * 0.045, 0.0016), on = [...e.keys()].filter((i) => e[i] > thr); if (!on.length) throw new Error(`line ${k + 1}: the clip is silent`);
  x = x.slice(Math.max(0, on[0] - 4) * H, (on[on.length - 1] + 9) * H); e = env(x);
  const cap = 52, F = 200, cuts = []; let p = 0; // pauses inside a line are shortened to about half a second
  for (const [a, b] of quiet(e, thr, cap + 8)) { cuts.push([p * H, (a + cap / 2) * H]); p = b - cap / 2; } cuts.push([p * H, x.length]);
  let y = x.slice(...cuts[0]); for (const c of cuts.slice(1)) { const q = x.slice(...c), n = y.length - F, z = new Float32Array(n + q.length); z.set(y.subarray(0, n)); z.set(q.subarray(F), n + F); for (let i = 0; i < F; i++) z[n + i] = (y[n + i] * (F - i) + q[i] * i) / F; y = z; }
  e = env(y); const v = e.filter((q) => q > thr), g = 10 ** (-19.5 / 20) / Math.sqrt(v.reduce((s, q) => s + q * q, 0) / v.length);
  y = y.map((q, i) => { let s = q * g; const m = Math.abs(s); if (m > 0.8) s = Math.sign(s) * (0.8 + 0.18 * Math.tanh((m - 0.8) / 0.18)); return s * Math.min(1, i / 300, (y.length - 1 - i) / 300); });
  const name = `${String(k + 1).padStart(2, "0")}.wav`; ff(["-f", "f32le", "-ar", String(SR), "-ac", "1", "-i", "-", "-c:a", "pcm_s16le", join(dir, name)], Buffer.from(y.buffer));
  e = env(y); const d = y.length / SR, t95 = pct(e, 95) * 0.05, cum = [0]; for (const q of e) cum.push(cum[cum.length - 1] + (q > t95 ? 1 : 0)); const words = line.text.split(/\s+/), ln = words.map(weight), tot = ln.reduce((a, b) => a + b, 0), gaps = quiet(e, t95, 9), starts = []; let acc = 0;
  ln.forEach((w, n) => { const want = (acc / tot) * cum[cum.length - 1]; let i = cum.findIndex((c) => c > want) - 1; if (i < 0) i = e.length; let t = i / 100; if (n && /[,.?!:;…。，、？！]$/.test(words[n - 1])) { const near = gaps.map(([, b]) => b / 100).sort((p, q) => Math.abs(p - t) - Math.abs(q - t))[0]; if (Math.abs(near - t) < 0.42) t = near; } starts.push(r3(Math.max(t, n ? starts[n - 1] + 0.05 : 0))); acc += w; });
  const fr = Array.from({ length: Math.floor(d * 30) }, (_, i) => Math.max(...e.slice(Math.floor((i * 100) / 30), Math.floor(((i + 1) * 100) / 30) + 1))), m = pct(fr, 92);
  return { file: `${rel}/${name}`, durationSec: r3(d), starts, mouth: line.who === "N" ? [] : fr.map((q) => Math.round(Math.min(100, Math.max(0, (q / m - 0.12) * 85)))) };
};
const guess = (line) => { // about 14 characters a second, a little pause after punctuation
  const starts = []; let t = 0.05; for (const w of line.text.split(/\s+/)) { starts.push(r3(t)); t += (w.length + 1) / 15 + (/[.?!]$/.test(w) ? 0.35 : /,$/.test(w) ? 0.18 : 0); }
  return { file: null, durationSec: r3(Math.max(0.8, t)), starts, mouth: line.who === "N" ? [] : Array.from({ length: Math.floor(t * 30) }, (_, i) => Math.round(35 + 35 * Math.sin(i * 0.9) * Math.sin(i * 0.37))) };
};
const lines = story.lines.map((line, k) => {
  if (!urls) return { who: line.who, text: line.text, tail: line.pause ?? 0.3, ...guess(line) };
  let src = urls[k]; if (/^https?:/.test(src)) { const f = join(raw, `${String(k + 1).padStart(2, "0")}.mp3`); execFileSync("curl", ["-sS", "--fail", "--retry", "3", "-o", f, src]); src = f; }
  return { who: line.who, text: line.text, tail: line.pause ?? 0.3, ...measure(src, line, k) };
});
const total = lines.reduce((s, l) => s + Math.round((l.durationSec + l.tail) * 24) / 24, 0);
let music = null; const bed = join("public", "bed", `${story.music}.mp3`);
if (story.music && !existsSync(bed)) { // the skill served by the connector is text only: fetch the two beds once
  mkdirSync(join("public", "bed"), { recursive: true });
  try { execFileSync("curl", ["-sSL", "--fail", "--retry", "2", "-o", bed, `https://raw.githubusercontent.com/CalmNguyen/ttsforfree-mcp/main/plugins/family-story/skills/family-story/template/public/bed/${story.music}.mp3`]); }
  catch { console.log(`no music: ${bed} is missing and could not be downloaded (put your own MP3 there)`); }
}
if (story.music && existsSync(bed)) { music = `${rel}/bed.wav`; ff(["-stream_loop", "-1", "-i", bed, "-t", total.toFixed(2), "-af", `afade=t=in:d=0.5,afade=t=out:st=${Math.max(0, total - 2).toFixed(2)}:d=2`, "-ar", String(SR), join("public", music)]); }
const { id, lang, title, hook, end, credit, cast } = story;
writeFileSync(join("data", `${id}.json`), JSON.stringify({ id, shots: story.shots ?? id, lang, title, hook, end, credit, cast, music, lines }, null, 1) + "\n");
let at = 0; for (const [i, l] of lines.entries()) { console.log(`${String(i).padStart(2)}  ${at.toFixed(1).padStart(5)}s  ${l.durationSec.toFixed(2)}+${l.tail}  ${l.who}  ${l.text}`); at += l.durationSec + l.tail; }
console.log(`${urls ? "voiced" : "DRAFT, no voice yet"}: ${total.toFixed(1)} s, ${Math.round(total * 24)} frames -> data/${id}.json`);
