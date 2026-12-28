#!/usr/bin/env node
// Voice a "hunter vs guardian" story with the TTSForFree API: one block per shot in a single multi-voice job, then
// download + trim each block with audio.mjs.
//   TTSFORFREE_API_KEY=... node scripts/voice.mjs story.json [--force]
// Voice: story.voice (or shot.narration.voice) = the voice name exactly as in the Voice Library,
// e.g. "Concierge 10 Gemini (East Coast)". Give the monster its own voice in shot.narration.voice.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const API = "https://api.ttsforfree.com/api";
const key = process.env.TTSFORFREE_API_KEY;
if (!key) throw new Error("Set TTSFORFREE_API_KEY (ttsforfree.com/en/profile → API credentials)");
const headers = { "X-API-Key": key, "Content-Type": "application/json" };
const file = process.argv.slice(2).find((a) => !a.startsWith("--"));
const force = process.argv.includes("--force");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const getJson = async (url, init) => {
  const res = await fetch(url, { headers, ...init });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
};

// quotation marks are for the caption only
const speech = (shot) => shot.text.replace(/["“”]/g, "");
const story = JSON.parse(readFileSync(file, "utf8"));
const voices = new Map((await getJson(`${API}/Common/GetListVoice?lang=${story.lang}&type=singlevoice`)).Data.map((v) => [v.FreindlyName, v]));
const todo = story.shots.filter((s) => force || !s.narration?.url);
if (todo.length) {
  let credits = 0;
  const blocks = todo.map((shot) => {
    const name = shot.narration?.voice ?? story.voice;
    const v = voices.get(name);
    if (!v) throw new Error(`voice not found for ${story.lang}: ${name}`);
    shot.narration = { ...(shot.narration ?? {}), voice: name, credits: Math.round(speech(shot).length * v.BaseCreditsPerCharacter) };
    credits += shot.narration.credits;
    return { Texts: speech(shot), Voice: v.VoiceName, Volume: 1, Speed: 1, Pitch: 0, PauseAfterMs: 0 };
  });
  console.log(`${story.id}: ${blocks.length} shots, ~${credits} credits`);
  const created = await getJson(`${API}/TTS/CreateMulti`, { method: "POST", body: JSON.stringify({ ConnectionId: `duel-${story.id}`, MinSpeechRate: 0.95, MaxSpeechRate: 1.5, Blocks: blocks }) });
  if (!(created.Id > 0)) throw new Error(`${story.id}: ${created.Message}`);
  let detail;
  for (let i = 0; i < 120; i++) {
    await sleep(4000);
    detail = (await getJson(`${API}/TTS/GetJobTTSDetail?jobId=${created.Id}`)).Data;
    if (detail.Blocks.every((b) => b.FilePath && b.StatusId === 200)) break;
    if (detail.Blocks.some((b) => b.StatusId >= 400)) throw new Error(`${story.id}: a block failed`);
  }
  const byText = new Map(detail.Blocks.map((b) => [b.Text, b.FilePath]));
  for (const shot of todo) {
    shot.narration.url = byText.get(speech(shot));
    if (!shot.narration.url) throw new Error(`${story.id}: missing audio for "${shot.text}"`);
  }
  writeFileSync(file, JSON.stringify(story, null, 1) + "\n"); // keep URLs: a failed download never pays twice
}
execFileSync("node", [path.join(path.dirname(new URL(import.meta.url).pathname), "audio.mjs"), file, String(story.speed ?? 1)], { stdio: "inherit" });
