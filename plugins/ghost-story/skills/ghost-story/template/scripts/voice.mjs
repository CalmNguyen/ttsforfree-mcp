#!/usr/bin/env node
// Voices one language of a story with the TTSForFree API: one multi-voice job, one block per line, then audio.mjs makes the clips.
//   TTSFORFREE_API_KEY=... node scripts/voice.mjs story.json <lang> [--dry] [--force]
// The voice of every speaker is story.voices[lang][speaker], by its name in the Voice Library ("Puck Gemini (Multi Lang)"), or
// { "name": "...", "pitch": 1.1, "speed": 1 }. A speaker without one gets the narrator's. Lines whose words did not change keep their voice.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const API = "https://api.ttsforfree.com/api", [file, lang] = process.argv.slice(2).filter((a) => !a.startsWith("--")), dry = process.argv.includes("--dry"), force = process.argv.includes("--force");
if (!file || !lang) { console.error("usage: voice.mjs <story.json> <lang> [--dry] [--force]"); process.exit(1); }
const story = JSON.parse(readFileSync(file, "utf8")), say = (t) => (typeof t === "string" ? t : t[lang] ?? t.en).replace(/\{[^}]*\}\s*/g, "").replace(/\s+/g, " ").trim();
const out = `public/tale/voice/${story.id}-${lang}/voice.json`, had = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : {}, cast = story.voices?.[lang] ?? {};
const nameOf = (who) => { const v = cast[who] ?? cast.narrator; if (!v) throw new Error(`story.voices.${lang} has no voice for "${who}" and none for "narrator"`); return typeof v === "string" ? v : v.name; };
const lines = story.shots.flatMap((s, i) => (s.lines ?? []).map((l, j) => ({ key: `${i + 1}.${j + 1}`, who: l.who, text: say(l.text), voice: nameOf(l.who) })));
const old = Object.values(had), reuse = (l) => (force ? undefined : old.find((o) => (o.said ?? o.text) === l.text && (o.voice ?? l.voice) === l.voice && o.url)), todo = lines.filter((l) => !reuse(l)), chars = todo.reduce((n, l) => n + l.text.length, 0);
if (dry) { console.log(`${story.id} (${lang}): ${todo.length} of ${lines.length} lines to voice, ${chars} characters. Gemini voices cost 8 credits a character: about ${chars * 8} credits.`); process.exit(0); }
const next = Object.fromEntries(lines.map((l) => [l.key, { ...reuse(l), text: l.text, voice: l.voice }])), save = () => { mkdirSync(path.dirname(out), { recursive: true }); writeFileSync(out, JSON.stringify(next, null, 1) + "\n"); };
if (todo.length) {
  const key = process.env.TTSFORFREE_API_KEY; if (!key) { console.error("Set TTSFORFREE_API_KEY (ttsforfree.com/en/profile → API credentials), or use the TTSForFree connector: see SKILL.md"); process.exit(1); }
  const get = async (url, init) => { const r = await fetch(url, { headers: { "X-API-Key": key, "Content-Type": "application/json" }, ...init }); if (!r.ok) throw new Error(`${url} -> ${r.status}`); return r.json(); };
  const lib = new Map((await get(`${API}/Common/GetListVoice?lang=${lang}&type=singlevoice`)).Data.map((v) => [v.FreindlyName, v])); let credits = 0;
  const blocks = todo.map((l) => { const v = lib.get(l.voice); if (!v) throw new Error(`voice not found for ${lang}: ${l.voice}`); credits += l.text.length * v.BaseCreditsPerCharacter; return { Texts: l.text, Voice: v.VoiceName, Volume: 1, Speed: 1, Pitch: 0, PauseAfterMs: 0 }; }); console.log(`${story.id} (${lang}): ${blocks.length} lines, about ${Math.round(credits)} credits`);
  const job = await get(`${API}/TTS/CreateMulti`, { method: "POST", body: JSON.stringify({ ConnectionId: `tale-${story.id}-${lang}`, MinSpeechRate: 0.95, MaxSpeechRate: 1.5, Blocks: blocks }) }); if (!(job.Id > 0)) throw new Error(job.Message);
  let d; for (let i = 0; i < 120; i++) { await new Promise((r) => setTimeout(r, 4000)); d = (await get(`${API}/TTS/GetJobTTSDetail?jobId=${job.Id}`)).Data; if (d.Blocks.every((b) => b.FilePath && b.StatusId === 200)) break; if (d.Blocks.some((b) => b.StatusId >= 400)) throw new Error(`job ${job.Id}: a line failed`); }
  const left = [...d.Blocks]; for (const l of todo) { const i = left.findIndex((b) => b.Text === l.text), b = i < 0 ? undefined : left.splice(i, 1)[0]; if (!b?.FilePath) throw new Error(`job ${job.Id}: no voice for "${l.text}"`); next[l.key].url = b.FilePath; } save(); // the urls are kept: a failed download never pays twice
} else save();
execFileSync("node", [path.join(path.dirname(new URL(import.meta.url).pathname), "audio.mjs"), file, lang], { stdio: "inherit" });
