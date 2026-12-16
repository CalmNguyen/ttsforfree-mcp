// Shot and word timing. A shot lasts as long as its narration (plus a tiny tail); words are spread across the
// audio in proportion to their length, which is close enough for one-word captions and gesture cues.
import type { BlockyStory, Shot } from "./types";

export const FPS = 30;
const TAIL = 0.08;

export function shotSeconds(shot: Shot) {
  if (shot.narration?.durationSec) return shot.narration.durationSec + TAIL;
  return shot.durationSec ?? Math.max(1.2, shot.text.split(/\s+/).length / 3);
}

export function shotFrameCounts(story: BlockyStory) {
  return story.shots.map((s) => Math.max(8, Math.round(shotSeconds(s) * FPS)));
}

export function storyFrames(story: BlockyStory) {
  const END_HOLD = 30;
  return shotFrameCounts(story).reduce((a, b) => a + b, 0) + END_HOLD;
}

export function words(text: string) {
  return text.split(/\s+/).filter(Boolean);
}

/** Start time (s) of each word within the shot, and the end of speech. */
export function wordTimes(shot: Shot): { starts: number[]; end: number } {
  const ws = words(shot.text);
  const total = shot.narration?.durationSec ?? shotSeconds(shot);
  // generated voices start ~0.05 s in and end ~0.15 s before the file does
  const a = Math.min(0.06, total * 0.05), b = Math.max(a + 0.2, total - 0.12);
  const weight = ws.map((w) => w.replace(/[^\p{L}\p{N}']/gu, "").length + 2 + (/[,.!?;:…]$/.test(w) ? 3 : 0));
  const sum = weight.reduce((x, y) => x + y, 0) || 1;
  const starts: number[] = [];
  let acc = 0;
  for (const w of weight) {
    starts.push(a + ((b - a) * acc) / sum);
    acc += w;
  }
  return { starts, end: b };
}

/** Index of the word being spoken at time t (s), -1 before the first. */
export function wordAt(starts: number[], t: number) {
  let i = -1;
  for (let k = 0; k < starts.length; k++) if (t >= starts[k]) i = k;
  return i;
}

/** Shot index and local frame for a global frame. */
export function locate(counts: number[], frame: number) {
  let f = frame;
  for (let i = 0; i < counts.length; i++) {
    if (f < counts[i]) return { index: i, local: f };
    f -= counts[i];
  }
  return { index: counts.length - 1, local: counts[counts.length - 1] - 1 + f };
}
