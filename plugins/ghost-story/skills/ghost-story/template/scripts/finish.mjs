#!/usr/bin/env node
// Last step after the render: sound at -14 LUFS (what YouTube and TikTok play) and subtitles.
//   node scripts/finish.mjs story.json <lang> out/film.mp4      -> out/film.final.mp4 + out/film.srt
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const [file, lang, film] = process.argv.slice(2); if (!film) { console.error("usage: finish.mjs <story.json> <lang> <film.mp4>"); process.exit(1); }
const story = JSON.parse(readFileSync(file, "utf8")), base = film.replace(/\.mp4$/, ""), vf = `public/tale/voice/${story.id}-${lang}/voice.json`, voices = existsSync(vf) ? JSON.parse(readFileSync(vf, "utf8")) : {};
// two passes: measure, then one fixed gain (no pumping) and a limiter for the peaks
const run = (af) => spawnSync("ffmpeg", ["-nostdin", "-hide_banner", "-i", film, "-vn", "-af", af, "-f", "null", "-"], { encoding: "utf8" }).stderr, level = (log) => Number(log.match(/I:\s+(-?[\d.]+) LUFS(?![\s\S]*I:\s+-?[\d.]+ LUFS)/)?.[1]);
const was = level(run("ebur128")); if (!Number.isFinite(was) || was < -60) { console.error("this film has no sound: are the voices in public/tale/voice?"); process.exit(1); }
let gain = -14 - was, now = was; const chain = () => `volume=${gain.toFixed(2)}dB,aresample=192000,alimiter=limit=0.84:level=false:attack=2:release=60,aresample=48000`;
for (let i = 0; i < 3 && Math.abs(-14 - now) > 0.2; i++) { if (i) gain += -14 - now; now = level(run(`${chain()},ebur128`)); }
execFileSync("ffmpeg", ["-nostdin", "-y", "-v", "error", "-i", film, "-c:v", "copy", "-af", chain(), "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", `${base}.final.mp4`]);
// the same clock as src/tale/timing.ts: a shot is as long as its lines
const say = (t) => (typeof t === "string" ? t : t?.[lang] ?? t?.en ?? Object.values(t ?? {})[0] ?? ""), plain = (s) => s.replace(/\{[^}]*\}\s*|\[[^\]]*\]\s*/g, "").replace(/\s+/g, " ").trim(), cues = []; let from = 0;
story.shots.forEach((sh, si) => {
  let t = 0; (sh.lines ?? []).forEach((l, li) => {
    const text = plain(say(l.text)), v = voices[`${si + 1}.${li + 1}`], sec = v?.seconds ?? Math.max(0.8, text.length / 15.5 + 0.3), at = t + (l.gap ?? (li ? 0.12 : 0.04)), parts = text.split(/(?<=[.!?…]["”']?)\s+/), cut = v?.breaks ?? [];
    if (parts.length === cut.length + 1) parts.forEach((p, i) => cues.push([from + at + (i ? cut[i - 1] : 0), from + at + (i < cut.length ? cut[i] - 0.05 : sec), p])); else cues.push([from + at, from + at + sec, text]);
    t = at + sec;
  });
  const n = (sh.lines ?? []).length; from += Math.round(Math.max(n ? t + (sh.hold ?? 0.3) : sh.hold ?? 2, 0.4) * 30) / 30;
});
const ts = (t) => new Date(Math.round(t * 1000)).toISOString().slice(11, 23).replace(".", ",");
writeFileSync(`${base}.srt`, cues.map(([a, b, x], i) => `${i + 1}\n${ts(a)} --> ${ts(b)}\n${x}\n`).join("\n"));
console.log(`${base}.final.mp4 (${was} -> ${now} LUFS)  ${base}.srt (${cues.length} subtitles, ${from.toFixed(1)} s)`);
