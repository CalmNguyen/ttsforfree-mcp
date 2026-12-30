// Voices every section of stories/<slug>.json with TTSForFree (one block per section of a single multi-voice job)
// and writes stories/<slug>.audio.json (one audio URL per section, in order) for tools/build-story.mjs.
//   TTSFORFREE_API_KEY=... node tools/voice.mjs <slug>
// story.voice = the voice name exactly as shown in the Voice Library, story.lang = its language code (e.g. "en").
// With the TTSForFree connector in Claude you can skip this script: call text_to_speech once per section
// and write the audio_url values to stories/<slug>.audio.json yourself.
import fs from "node:fs";

const API = "https://api.ttsforfree.com/api";
const key = process.env.TTSFORFREE_API_KEY;
if (!key) throw new Error("Set TTSFORFREE_API_KEY (ttsforfree.com/en/profile) or use the connector instead");
const headers = { "X-API-Key": key, "Content-Type": "application/json" };
const slug = process.argv[2];
if (!slug) throw new Error("Usage: node tools/voice.mjs <slug>");
const story = JSON.parse(fs.readFileSync(`stories/${slug}.json`, "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const getJson = async (url, init) => {
  const res = await fetch(url, { headers, ...init });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
};

const list = await getJson(`${API}/Common/GetListVoice?lang=${story.lang ?? "en"}&type=singlevoice`);
// Exact name first; a short name ("Marcus – Documentary Narrator") is accepted when it matches exactly one voice.
const want = (story.voice ?? "").trim().toLowerCase();
const exact = list.Data.find((v) => v.FreindlyName.trim().toLowerCase() === want);
const partial = want ? list.Data.filter((v) => v.FreindlyName.toLowerCase().startsWith(want)) : [];
const voice = exact ?? (partial.length === 1 ? partial[0] : undefined);
if (!voice) {
  const hint = (partial.length ? partial : list.Data.filter((v) => want && v.FreindlyName.toLowerCase().includes(want.split(/\s+/)[0]))).slice(0, 5);
  throw new Error(`Voice not found for ${story.lang}: "${story.voice}". Use the full name from the Voice Library${hint.length ? `, e.g. ${hint.map((v) => `"${v.FreindlyName}"`).join(", ")}` : ""}.`);
}
if (!exact) console.log(`voice: using "${voice.FreindlyName}"`);
const chars = story.sections.reduce((n, s) => n + s.text.length, 0);
console.log(`${slug}: ${story.sections.length} sections, ${chars} characters, ~${Math.round(chars * voice.BaseCreditsPerCharacter)} credits`);

const blocks = story.sections.map((s) => ({ Texts: s.text, Voice: voice.VoiceName, Volume: 1, Speed: 1, Pitch: 0, PauseAfterMs: 0 }));
const created = await getJson(`${API}/TTS/CreateMulti`, {
  method: "POST",
  body: JSON.stringify({ ConnectionId: `explainer-${slug}`, MinSpeechRate: 0.95, MaxSpeechRate: 1.5, Blocks: blocks }),
});
if (!(created.Id > 0)) throw new Error(`${slug}: ${created.Message}`);

let detail;
for (let i = 0; i < 150; i++) {
  await sleep(4000);
  detail = (await getJson(`${API}/TTS/GetJobTTSDetail?jobId=${created.Id}`)).Data;
  if (detail.Blocks.every((b) => b.FilePath && b.StatusId === 200)) break;
  if (detail.Blocks.some((b) => b.StatusId >= 400)) throw new Error(`${slug}: a block failed`);
}
const byText = new Map(detail.Blocks.map((b) => [b.Text, b.FilePath]));
const urls = story.sections.map((s) => {
  const url = byText.get(s.text);
  if (!url) throw new Error(`Missing audio for: ${s.text.slice(0, 60)}…`);
  return url;
});
fs.writeFileSync(`stories/${slug}.audio.json`, JSON.stringify(urls, null, 1));
console.log(`Wrote stories/${slug}.audio.json`);
