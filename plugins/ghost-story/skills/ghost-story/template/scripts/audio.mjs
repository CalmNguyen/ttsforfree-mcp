#!/usr/bin/env node
// Turn the voices of one language into clips for the film: trims silence, shortens long pauses, evens the loudness, finds where every
// sentence starts and how loud every moment is (that moves the mouths). Writes public/tale/voice/<id>-<lang>/voice.json, which the film reads.
//   node scripts/audio.mjs story.json <lang> [job.json]
// job.json = the answer of the TTSForFree tool get_job_detail: one segment per line, in the order of the story. Without it the urls that
// scripts/voice.mjs saved are used. Needs curl and ffmpeg.
import { execFile, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { cpus, tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile), [file, lang, jobFile] = process.argv.slice(2), SR = 44100;
if (!file || !lang) { console.error("usage: audio.mjs <story.json> <lang> [job.json]"); process.exit(1); }
const story = JSON.parse(readFileSync(file, "utf8")), outFile = `public/tale/voice/${story.id}-${lang}/voice.json`, old = existsSync(outFile) ? JSON.parse(readFileSync(outFile, "utf8")) : {};
const say = (t) => (typeof t === "string" ? t : t[lang] ?? t.en).replace(/\{[^}]*\}\s*|\[[^\]]*\]\s*/g, "").replace(/\s+/g, " ").trim();
const raw = (t) => (typeof t === "string" ? t : t[lang] ?? t.en).replace(/\{[^}]*\}\s*/g, "").replace(/\s+/g, " ").trim(); // with the [directions] for the voice
const lines = story.shots.flatMap((s, i) => (s.lines ?? []).map((l, j) => ({ key: `${i + 1}.${j + 1}`, who: l.who, text: say(l.text), said: raw(l.text) })));
const job = jobFile ? JSON.parse(readFileSync(jobFile, "utf8")) : null, segs = job ? job.segments ?? job.data?.segments : null;
if (segs && segs.length !== lines.length) { console.error(`the job has ${segs.length} segments, the story has ${lines.length} lines`); process.exit(1); }
const PAUSE = Math.round((story.pause ?? 0.3) * 100); // longest silence kept inside a line
const flat = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""); if (segs) lines.forEach((l, i) => { if (segs[i].text && ![flat(l.text), flat(l.said)].includes(flat(segs[i].text))) console.warn(`line ${l.key}: the voice says "${segs[i].text.slice(0, 50)}", the story "${l.text.slice(0, 50)}"`); });
const dir = `tale/voice/${story.id}-${lang}`; mkdirSync(join("public", dir), { recursive: true });

/** which pauses are the ends of sentences: long ones, close to where the text says they should be */
function sentenceStarts(text, gaps, dur, stops) {
  const size = (q) => q.replace(/[^\p{L}\p{N}]/gu, "").length + 2, ws = text.split(/\s+/).filter(Boolean), all = ws.reduce((n, q) => n + size(q), 0), want = []; let acc = 0;
  ws.forEach((q, i) => { acc += size(q); if (i < ws.length - 1 && /[.!?…:]+["”']?$/.test(q)) want.push((acc / all) * dur); }); if (want.length !== stops || gaps.length < stops) return [];
  const list = [...gaps].sort((p, q) => p[1] - q[1]); let best = null;
  const go = (k, from, cost, out) => { if (k === stops) { if (!best || cost < best.cost) best = { cost, out }; return; } for (let i = from; i < list.length; i++) go(k + 1, i + 1, cost + Math.abs(list[i][1] - want[k]) - 0.6 * (Math.min(list[i][0], 40) / 40), [...out, list[i][1]]); }; go(0, 0, 0, []); return best?.out ?? [];
}
async function clip(l, i) {
  const url = segs ? segs[i].audio_url : old[l.key]?.url; if (!url) throw new Error(`line ${l.key} has no voice yet: run voice.mjs, or pass the job`);
  const raw = join(tmpdir(), `tale-${process.pid}-${i}.mp3`), v = story.voices?.[lang]?.[l.who], pitch = v?.pitch ?? 1, speed = (v?.speed ?? 1) * (story.speed ?? 1); await run("curl", ["-sS", "--fail", "--retry", "3", "-o", raw, url]);
  const pcm = (await run("ffmpeg", ["-nostdin", "-v", "error", "-i", raw, "-af", `aresample=${SR},asetrate=${Math.round(SR * pitch)},aresample=${SR},atempo=${(speed / pitch).toFixed(4)}`, "-ac", "1", "-f", "f32le", "-"], { encoding: "buffer", maxBuffer: 1 << 28 })).stdout;
  const x = new Float32Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.byteLength)), w = SR / 100, n = Math.floor(x.length / w), e = []; for (let k = 0; k < n; k++) { let s = 0; for (let j = k * w; j < (k + 1) * w; j++) s += x[j] * x[j]; e.push(Math.sqrt(s / w)); }
  const limit = Math.max(Math.max(...e) * 0.035, 0.0015), loud = e.map((q) => q > limit), a = Math.max(0, loud.indexOf(true) - 3), b = Math.min(n, loud.lastIndexOf(true) + 10), keep = [], gaps = [];
  for (let k = a; k < b; ) { if (loud[k]) { keep.push(k++); continue; } let q = k; while (q < b && !loud[q]) q++; const len = q - k, use = q >= b ? len : Math.min(len, PAUSE); if (len >= 9 && q < b) gaps.push([len, (keep.length + use) / 100]); for (let j = 0; j < use; j++) keep.push(k + j); k = q; }
  const y = new Float32Array(keep.length * w); keep.forEach((k, j) => y.set(x.subarray(k * w, (k + 1) * w), j * w)); const sec = y.length / SR, stops = (l.text.match(/[.!?…:]+["”']?(?=\s)/g) ?? []).length, breaks = stops ? sentenceStarts(l.text, gaps, sec, stops) : [];
  const f = Math.ceil(sec * 30), lv = Array.from({ length: f }, (_, k) => { let s = 0, c = 0; for (let j = Math.floor((k * SR) / 30); j < Math.min(y.length, ((k + 1) * SR) / 30); j++) { s += y[j] * y[j]; c++; } return Math.sqrt(s / Math.max(1, c)); }), top = [...lv].sort((p, q) => p - q)[Math.floor(f * 0.92)] || 1, mouth = lv.map((q) => Math.min(9, Math.round(9 * Math.min(1, q / top) ** 0.8))).join("");
  const out = `${dir}/${String(i + 1).padStart(2, "0")}.mp3`; execFileSync("ffmpeg", ["-nostdin", "-y", "-v", "error", "-f", "f32le", "-ar", String(SR), "-ac", "1", "-i", "-", "-af", `${v?.far ? "apad=pad_dur=0.5,aecho=0.85:0.6:70|130|210:0.28|0.2|0.12," : ""}loudnorm=I=-16:TP=-1.5:LRA=7,aresample=44100`, "-b:a", "160k", join("public", out)], { input: Buffer.from(y.buffer) });
  return [l.key, { file: out, seconds: Number(sec.toFixed(3)), ...(stops && breaks.length === stops ? { breaks: breaks.map((t) => Number(t.toFixed(2))) } : {}), mouth, text: l.text, ...(l.said !== l.text ? { said: l.said } : {}), url }];
}
const res = []; let next = 0; await Promise.all(Array.from({ length: Math.min(4, cpus().length) }, async () => { while (next < lines.length) { const i = next++; res[i] = await clip(lines[i], i); } }));
writeFileSync(outFile, `{\n${res.map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`); console.log(`${story.id} (${lang}): ${res.reduce((a, [, v]) => a + v.seconds, 0).toFixed(1)} s of voice in ${res.length} lines -> ${outFile}`);
