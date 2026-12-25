#!/usr/bin/env node
// Voice a story with the TTSForFree API: one block per line in one multi-voice job, then scripts/audio.mjs.
//   TTSFORFREE_API_KEY=... node scripts/voice.mjs story/<id>.json [--force]
// story.voices maps each speaker to a voice name exactly as in the Voice Library, e.g. "Concierge 10 Gemini (East Coast)".
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const API = process.env.TTSFORFREE_API ?? "https://api.ttsforfree.com/api", key = process.env.TTSFORFREE_API_KEY;
const file = process.argv.slice(2).find((a) => !a.startsWith("--")), force = process.argv.includes("--force");
if (!file) { console.error("usage: voice.mjs story/<id>.json [--force]"); process.exit(1); }
if (!key) { console.error("Set TTSFORFREE_API_KEY (ttsforfree.com/en/profile → API credentials)"); process.exit(1); }
const headers = { "X-API-Key": key, "Content-Type": "application/json" }, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const getJson = async (url, init) => { const res = await fetch(url, { headers, ...init }); if (!res.ok) throw new Error(`${url} -> ${res.status}`); return res.json(); };
const story = JSON.parse(readFileSync(file, "utf8")), out = `out/${story.id}.urls.txt`, pending = `out/${story.id}.job.json`; mkdirSync("out", { recursive: true });
if (force || !existsSync(out)) {
  const voices = new Map((await getJson(`${API}/Common/GetListVoice?lang=${story.lang}&type=singlevoice`)).Data.map((v) => [v.FreindlyName, v])); let credits = 0;
  const blocks = story.lines.map((l) => {
    const name = story.voices[l.who], v = voices.get(name); if (!v) throw new Error(`voice of "${l.who}" not found for ${story.lang}: ${name}`);
    const text = l.mood && /gemini/i.test(name) ? `[${l.mood}] ${l.text}` : l.text; credits += Math.round(text.length * v.BaseCreditsPerCharacter);
    return { Texts: text, Voice: v.VoiceName, Volume: 1, Speed: 1, Pitch: 0, PauseAfterMs: 0 };
  });
  console.log(`${story.id}: ${blocks.length} lines, about ${credits} credits`);
  // A job that was already paid for is picked up again instead of being created twice (as long as the lines did not change).
  const old = !force && existsSync(pending) ? JSON.parse(readFileSync(pending, "utf8")) : null, same = old && JSON.stringify(old.blocks) === JSON.stringify(blocks);
  const job = same ? { Id: old.id } : await getJson(`${API}/TTS/CreateMulti`, { method: "POST", body: JSON.stringify({ ConnectionId: `family-${story.id}`, MinSpeechRate: 0.95, MaxSpeechRate: 1.5, Blocks: blocks }) }); if (!(job.Id > 0)) throw new Error(job.Message);
  writeFileSync(pending, JSON.stringify({ id: job.Id, blocks })); if (same) console.log(`waiting for job ${job.Id}, already paid`);
  let done; for (let i = 0; i < 120 && !done; i++) { await sleep(4000); const b = (await getJson(`${API}/TTS/GetJobTTSDetail?jobId=${job.Id}`)).Data.Blocks; if (b.some((q) => q.StatusId >= 400)) { rmSync(pending); throw new Error(`a line failed in job ${job.Id}: see your history on ttsforfree.com`); } if (b.every((q) => q.FilePath && q.StatusId === 200)) done = b; }
  if (!done) throw new Error(`job ${job.Id} is still running: run this again later, it will not charge twice`);
  const urls = blocks.map((b) => { const i = done.findIndex((q) => q && q.Text === b.Texts), u = done[i]?.FilePath; if (!u) throw new Error(`no audio for "${b.Texts}"`); done[i] = null; return u; }); // equal lines keep their own clip
  writeFileSync(out, urls.join("\n") + "\n"); rmSync(pending); // kept, so running audio.mjs again never pays twice
} else console.log(`${out} exists: reusing the paid voice (--force makes a new one)`);
execFileSync("node", ["scripts/audio.mjs", file, out], { stdio: "inherit" });
