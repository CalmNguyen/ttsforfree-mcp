// Shared helpers for the video-edit scripts: SRT parse/format, time mapping after cuts, ffmpeg/ffprobe calls.
import fs from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";

export function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) flags[key] = true;
      else {
        flags[key] = next;
        i++;
      }
    } else positional.push(arg);
  }
  return { positional, flags };
}

/** "00:01:02,345" | "1:02.3" | "62.345" -> seconds */
export function parseTime(value) {
  if (typeof value === "number") return value;
  const text = String(value).trim().replace(",", ".");
  const parts = text.split(":").map(Number);
  if (parts.some((n) => Number.isNaN(n))) throw new Error(`Bad time: ${value}`);
  return parts.reduce((total, n) => total * 60 + n, 0);
}

export function srtTime(seconds) {
  const ms = Math.max(0, Math.round(seconds * 1000));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const pad = (n, w = 2) => String(n).padStart(w, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(ms % 1000, 3)}`;
}

/** 75.4 -> "1:15.4" (short form for transcripts and cut lists) */
export function clock(seconds) {
  const sign = seconds < 0 ? "-" : "";
  const t = Math.abs(seconds);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = (t % 60).toFixed(1).padStart(4, "0");
  return h > 0 ? `${sign}${h}:${String(m).padStart(2, "0")}:${s}` : `${sign}${m}:${s}`;
}

/** YouTube chapter style: 0:00, 1:05, 1:02:03 */
export function chapterTime(seconds) {
  const t = Math.floor(seconds);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = String(t % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

export function parseSrt(text) {
  const cues = [];
  const blocks = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split(/\n{2,}/);
  for (const block of blocks) {
    const lines = block.split("\n").filter((l) => l.trim() !== "");
    const timeIndex = lines.findIndex((l) => l.includes("-->"));
    if (timeIndex < 0) continue;
    const [a, b] = lines[timeIndex].split("-->").map((s) => s.trim().split(/\s+/)[0]);
    const body = lines.slice(timeIndex + 1).join("\n").trim();
    if (!body) continue;
    cues.push({ start: parseTime(a), end: parseTime(b), text: body });
  }
  return cues.sort((x, y) => x.start - y.start);
}

export function formatSrt(cues) {
  return cues.map((c, i) => `${i + 1}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${c.text}\n`).join("\n");
}

export const readSrt = (file) => parseSrt(fs.readFileSync(file, "utf8"));

/**
 * Keep segments = [0, duration] minus the removed ranges (merged, clamped).
 * Kept pieces shorter than minKeep (0.2 s) are dropped too, so no flash frames stay behind.
 */
export function keepSegments(duration, removes, minKeep = 0.2) {
  const ranges = removes
    .map(([s, e]) => [Math.max(0, Math.min(s, e)), Math.min(duration, Math.max(s, e))])
    .filter(([s, e]) => e - s > 0.001)
    .sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([...r]);
  }
  const keep = [];
  let cursor = 0;
  for (const [s, e] of merged) {
    if (s - cursor >= minKeep) keep.push([cursor, s]);
    cursor = Math.max(cursor, e);
  }
  if (duration - cursor >= minKeep) keep.push([cursor, duration]);
  return keep;
}

/**
 * Maps a time in the original video to the edited one. A time inside a removed range snaps to the
 * next kept segment (side = "start") or the end of the previous one (side = "end").
 */
export function mapTime(t, keep, side = "start") {
  let offset = 0;
  for (let i = 0; i < keep.length; i++) {
    const [s, e] = keep[i];
    if (t < s) return side === "start" ? offset : Math.max(0, offset);
    if (t <= e) return offset + (t - s);
    offset += e - s;
  }
  return offset;
}

/** Re-times subtitles onto the edited video; cues that were (almost) fully cut are dropped. */
export function retimeCues(cues, keep, minDuration = 0.25) {
  const out = [];
  for (const cue of cues) {
    const start = mapTime(cue.start, keep, "start");
    const end = mapTime(cue.end, keep, "end");
    if (end - start >= minDuration) out.push({ ...cue, start, end });
  }
  return out;
}

/** Shifts and clips cues to a window [from, to] (for Shorts). */
export function windowCues(cues, from, to) {
  return cues
    .filter((c) => c.end > from && c.start < to)
    .map((c) => ({ ...c, start: Math.max(0, c.start - from), end: Math.min(to, c.end) - from }))
    .filter((c) => c.end - c.start >= 0.2);
}

/** Splits long cues into short chunks (Shorts / TikTok style), timing proportional to characters. */
export function splitCues(cues, maxChars) {
  const out = [];
  for (const cue of cues) {
    const words = cue.text.replace(/\n/g, " ").split(/\s+/).filter(Boolean);
    const chunks = [];
    let current = "";
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (current && next.length > maxChars) {
        chunks.push(current);
        current = word;
      } else current = next;
    }
    if (current) chunks.push(current);
    const total = chunks.reduce((n, c) => n + c.length, 0) || 1;
    let t = cue.start;
    for (const chunk of chunks) {
      const d = ((cue.end - cue.start) * chunk.length) / total;
      out.push({ start: t, end: t + d, text: chunk });
      t += d;
    }
  }
  return out;
}

/**
 * Reads a cut list (see cut.mjs) and returns the named removals, the shortened pauses and the kept ranges,
 * all in the ORIGINAL video's time.
 */
export function loadPlan(cutsFile, duration) {
  const plan = JSON.parse(fs.readFileSync(cutsFile, "utf8"));
  const removes = (plan.remove ?? []).map((r) => ({ from: parseTime(r.from), to: parseTime(r.to), why: r.why ?? "" }));
  if (plan.silences?.file) {
    const keepPause = Number(plan.silences.keep ?? 0.3);
    for (const [a, b] of JSON.parse(fs.readFileSync(plan.silences.file, "utf8"))) {
      // Keep a short breath on both sides so words are never clipped.
      if (b - a > keepPause + 0.05) removes.push({ from: a + keepPause / 2, to: b - keepPause / 2, why: "pause" });
    }
  }
  const keep = keepSegments(duration, removes.map((r) => [r.from, r.to]));
  return { removes, keep };
}

export function probe(file) {
  const json = JSON.parse(
    execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height,r_frame_rate", "-of", "json", file]).toString()
  );
  const video = json.streams.find((s) => s.codec_type === "video");
  const audio = json.streams.find((s) => s.codec_type === "audio");
  const [num, den] = (video?.r_frame_rate ?? "30/1").split("/").map(Number);
  return {
    duration: Number(json.format.duration),
    width: video?.width ?? 0,
    height: video?.height ?? 0,
    fps: den ? num / den : 30,
    hasVideo: !!video,
    hasAudio: !!audio,
  };
}

/** Runs ffmpeg; throws with the last lines of stderr on failure. Returns stderr (some filters report there). */
export function ffmpeg(args) {
  const run = spawnSync("ffmpeg", ["-hide_banner", "-y", ...args], { encoding: "utf8", maxBuffer: 1 << 28 });
  if (run.status !== 0) throw new Error(`ffmpeg failed:\n${(run.stderr ?? "").split("\n").slice(-15).join("\n")}`);
  return run.stderr ?? "";
}

/** Escapes a path for the subtitles= filter argument. */
export function filterPath(file) {
  return file.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");
}

function assTime(seconds) {
  const cs = Math.max(0, Math.round(seconds * 100));
  const h = Math.floor(cs / 360000);
  const m = Math.floor((cs % 360000) / 6000);
  const s = Math.floor((cs % 6000) / 100);
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs % 100).padStart(2, "0")}`;
}

/**
 * Subtitle looks, sized from the video height so they read the same at 720p, 1080p or 4K.
 * youtube: bottom, white with a black outline. shorts: big bold words in the lower third, clear of the app buttons.
 * box: bottom, white on a dark see-through box (readable over busy screens: screen recordings, slides, UI).
 */
export const SUBTITLE_STYLES = {
  youtube: { size: 0.05, outline: 0.0035, marginV: 0.06, bold: 0, maxChars: 42, upper: false },
  shorts: { size: 0.052, outline: 0.006, marginV: 0.26, bold: 1, maxChars: 16, upper: true },
  box: { size: 0.042, outline: 0.006, marginV: 0.06, bold: 1, maxChars: 42, upper: false, box: true },
};

/** Builds an .ass file (exact pixel sizes) from cues for the ffmpeg `ass` filter. */
export function buildAss(cues, { width, height, style = "youtube", font = "Arial" }) {
  const st = SUBTITLE_STYLES[style] ?? SUBTITLE_STYLES.youtube;
  const size = Math.round(height * st.size);
  const outline = Math.max(1, Math.round(height * st.outline));
  const marginV = Math.round(height * st.marginV);
  const margin = Math.round(width * 0.06);
  const header = [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    "WrapStyle: 0",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    st.box
      ? `Style: Default,${font},${size},&H00FFFFFF,&H00FFFFFF,&H55000000,&H55000000,${st.bold ? -1 : 0},0,0,0,100,100,0,0,3,${outline},0,2,${margin},${margin},${marginV},1`
      : `Style: Default,${font},${size},&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,${st.bold ? -1 : 0},0,0,0,100,100,0,0,1,${outline},${Math.round(outline / 2)},2,${margin},${margin},${marginV},1`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];
  const lines = cues.map((c) => {
    let text = c.text.replace(/[{}]/g, "").replace(/\r?\n/g, "\\N");
    if (st.upper) text = text.toUpperCase();
    return `Dialogue: 0,${assTime(c.start)},${assTime(c.end)},Default,,0,0,0,,${text}`;
  });
  return [...header, ...lines, ""].join("\n");
}

export const VIDEO_ENCODE = ["-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p"];
export const AUDIO_ENCODE = ["-c:a", "aac", "-b:a", "192k"];
