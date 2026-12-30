// Usage: node tools/build-story.mjs <slug>
// Reads stories/<slug>.json (sections) + stories/<slug>.audio.json (one narration URL per section),
// downloads the clips, joins them with short pauses into public/<slug>/narration.m4a and writes
// out/props-<slug>.json for the Explainer composition (section timings + English captions).
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const slug = process.argv[2];
const story = JSON.parse(fs.readFileSync(`stories/${slug}.json`, "utf8"));
for (const s of story.sections) if (s.lines && !s.text) s.text = s.lines.map((l) => l.vi).join(" ");
const urls = JSON.parse(fs.readFileSync(`stories/${slug}.audio.json`, "utf8"));
if (urls.length !== story.sections.length) throw new Error(`audio ${urls.length} != sections ${story.sections.length}`);
const dir = `public/${slug}`;
fs.mkdirSync(dir, { recursive: true });

const LEAD = 0.6;
const GAP = story.gap ?? 0.5;
const TAIL = 3.0;
const durs = urls.map((url, i) => {
  const file = `${dir}/s${String(i).padStart(2, "0")}.mp3`;
  if (!fs.existsSync(file)) execFileSync("curl", ["-sSfL", "-o", file, url]);
  return parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString());
});

// Join: lead silence + clip0 + gap + clip1 ...
const inputs = durs.flatMap((_, i) => ["-i", `${dir}/s${String(i).padStart(2, "0")}.mp3`]);
// Per-section audio filters: "interview" makes a clip sound like a recorded phone/TV interview.
const FILTERS = { interview: "highpass=f=320,lowpass=f=3400,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,volume=1.4," };
const parts = durs.map((_, i) => `[${i}:a]aresample=44100,aformat=channel_layouts=stereo,${FILTERS[story.sections[i].audioFilter] ?? ""}${i === 0 ? `adelay=${Math.round(LEAD * 1000)}|${Math.round(LEAD * 1000)},` : ""}apad=pad_dur=${i === durs.length - 1 ? TAIL : GAP}[a${i}]`);
const filter = `${parts.join(";")};${durs.map((_, i) => `[a${i}]`).join("")}concat=n=${durs.length}:v=0:a=1[out]`;
execFileSync("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", filter, "-map", "[out]", "-c:a", "aac", "-b:a", "192k", `${dir}/narration.m4a`]);

let t = LEAD;
const sections = story.sections.map((s, i) => {
  const start = i === 0 ? 0 : t;
  const speechStart = t;
  t += durs[i] + (i === durs.length - 1 ? TAIL : GAP);
  return { ...s, start, end: t, speechStart, speechEnd: speechStart + durs[i] };
});

// Captions: sentences (long ones split at commas), timed by character share of each clip.
function chunks(text) {
  const out = [];
  const sentences = text.replace(/\s+/g, " ").match(/[^.!?]+[.!?]+["”’)]*|[^.!?]+$/g) ?? [text];
  for (let s of sentences.map((x) => x.trim()).filter(Boolean)) {
    while (s.length > 78) {
      const cut = Math.max(s.lastIndexOf(", ", 70), s.lastIndexOf(": ", 70), s.lastIndexOf(" — ", 70), s.lastIndexOf("; ", 70));
      const at = cut > 25 ? cut + 1 : s.lastIndexOf(" ", 70);
      out.push(s.slice(0, at).trim());
      s = s.slice(at).trim();
    }
    out.push(s);
  }
  return out;
}
const captions = [];
// Sections with "lines" ([{ vi, en }]) are narrated in one language and captioned in another:
// each caption is timed by the length of the narrated sentence it translates.
function lineChunks(lines) {
  const out = [];
  for (const line of lines) {
    const parts = chunks(line.en);
    const total = parts.reduce((n, p) => n + p.length, 0);
    parts.forEach((p) => out.push({ text: p, weight: ((line.vi.length + 8) * p.length) / total }));
  }
  return out;
}
sections.forEach((s) => {
  const parts = s.lines ? lineChunks(s.lines) : chunks(s.text).map((p) => ({ text: p, weight: p.length + 8 }));
  const total = parts.reduce((n, p) => n + p.weight, 0);
  let c = s.speechStart + 0.05;
  const span = s.speechEnd - s.speechStart - 0.1;
  parts.forEach((p) => {
    const d = (span * p.weight) / total;
    captions.push({ from: +c.toFixed(3), to: +(c + d).toFixed(3), text: p.text });
    c += d;
  });
});
const duration = +t.toFixed(3);
fs.mkdirSync("out", { recursive: true });
fs.writeFileSync(`out/props-${slug}.json`, JSON.stringify({ slug, sections, captions, duration, audio: `${slug}/narration.m4a` }));
const ts = (x) => new Date(x * 1000).toISOString().slice(11, 23).replace(".", ",");
fs.writeFileSync(`out/${slug}.en.srt`, captions.map((c, i) => `${i + 1}\n${ts(c.from)} --> ${ts(c.to)}\n${c.text}\n`).join("\n"));
console.log(`${slug}: ${sections.length} sections, ${duration.toFixed(1)} s, ${captions.length} captions`);
