#!/usr/bin/env node
// Master a render to -14 LUFS and write the subtitles.   node scripts/finish.mjs <id>   (out/<id>.mp4 -> out/<id>.final.mp4 + .srt)
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
const id = process.argv[2]; if (!id) { console.error("usage: finish.mjs <id>"); process.exit(1); }
const d = JSON.parse(readFileSync(`data/${id}.json`, "utf8")), src = `out/${id}.mp4`, ln = "loudnorm=I=-14:TP=-1.5:LRA=11", log = spawnSync("ffmpeg", ["-nostdin", "-hide_banner", "-i", src, "-vn", "-af", `${ln}:print_format=json`, "-f", "null", "-"], { encoding: "utf8" }).stderr, j = JSON.parse(log.match(/\{[^{}]*\}/)[0]);
execFileSync("ffmpeg", ["-nostdin", "-y", "-v", "error", "-i", src, "-c:v", "copy", "-af", `${ln}:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true,aresample=48000,alimiter=limit=0.8:level=false`, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", `out/${id}.final.mp4`]);
const ts = (t) => new Date(Math.round(t * 1000)).toISOString().slice(11, 23).replace(".", ","); let at = 0;
writeFileSync(`out/${id}.srt`, d.lines.map((l, i) => { const s = `${i + 1}\n${ts(at + l.starts[0])} --> ${ts(at + l.durationSec)}\n${l.text}\n`; at += Math.round((l.durationSec + l.tail) * 24) / 24; return s; }).join("\n"));
console.log(`out/${id}.final.mp4  out/${id}.srt  (was ${j.input_i} LUFS)`);
