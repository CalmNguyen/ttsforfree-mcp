---
name: cartoon-story
description: Make a narrated 2D cartoon film (16:9 and 9:16, 40 s to several minutes) with drawn characters who walk, sit, act, hold things and speak in their own voices with lip sync. Comes with 51 characters (old Vietnam, kings, knights, pirates and witches from old tales, a modern family, school and office), 11 animals, 12 places by day, dusk and night, 64 acts, 21 faces, effects, sounds and music, and voices from TTSForFree. One story file gives the film in several languages. Use when the user asks for a cartoon, a 2D animation, an animated folk tale, fable, bedtime story, funny story, moral story, history anecdote, or a skit with characters who talk. Renders in about 4 minutes per minute of video without a GPU.
---

# Cartoon Story

Idea → script → `story.json` → check → voice (TTSForFree) → render. Characters, places and movement are drawn in code from the JSON, so a character always looks the same and a change costs a re-render, not credits.

## Needs

- **TTSForFree** for the voices: the TTSForFree connector in Claude (`https://api.ttsforfree.com/mcp`, no key needed), or an API key from ttsforfree.com/en/profile (env `TTSFORFREE_API_KEY`).
- **Rendering**: Node 18+, ffmpeg and a folder you can run commands in (Claude Code, Claude Desktop with a local folder, or the user's terminal). In a chat without code execution, write `story.json` and give the user the commands below.

## Check the environment first

Do this before the script, so the user does not approve work that cannot be rendered. Where you can run commands:

```bash
node -v; ffmpeg -version | head -1; nproc
for u in https://cdn.ttsforfree.com https://api.ttsforfree.com https://remotion.media; do curl -sS -o /dev/null -m 10 -w "$u %{http_code}\n" "$u"; done
```

Any code from 200 to 499 means the site is reachable (404 is normal here). `000`, "Could not resolve host" or a tunnel / proxy 403 means this environment blocks it. The skill needs `ttsforfree.com`, `*.ttsforfree.com` (voices, files), `*.r2.cloudflarestorage.com` (uploads), `remotion.media` (the browser Remotion renders with).

**Something blocked? Offer the fix yourself, right away, in the user's language.** Do not wait for them to ask and do not fall back to a silent video or a robot voice.

- **You have a tool that edits this environment** (Claude Code in the cloud, e.g. `update_environment`): say in one sentence which domains are missing and why, then call it with only the exact hosts that failed (`cdn.ttsforfree.com`, `api.ttsforfree.com`, `remotion.media`; for an upload, the host in `upload_url`; such tools refuse wildcards). The user only approves the card, then you try again. Once a render works, offer once to save the setup (npm packages, ffmpeg) as the environment's setup script, so the next session starts ready.
- **claude.ai chat, including the free plan** (no such tool, only the user can change it): give these steps. 1) claude.ai → Settings → Capabilities. 2) Turn on "Allow network egress". 3) Under "Additional allowed domains" add, one at a time: `ttsforfree.com`, `*.ttsforfree.com`, `*.r2.cloudflarestorage.com`, `remotion.media`. 4) Open a **new chat** and paste the message you write for them (idea, style, language and voice already chosen), so nothing has to be repeated. Steps with pictures: https://ttsforfree.com/en/claude-tts-connector/#network-allowlist
- **Claude Code in the cloud without that tool**: environment menu → Edit → Network access → Allowed domains, same list.
- **The user's own computer**: nothing to allow. If Node 18+ or ffmpeg is missing, offer the install command for their system.

List the domains by name; do not send people to "All domains" as the first choice, it opens the sandbox to every site. Only if added domains are still blocked in a new chat, mention it with that warning and let them decide.

Only `remotion.media` blocked, but a Chromium is installed (`ls /opt/pw-browsers/chromium; which chromium google-chrome`)? No change needed: add `--browser-executable=<path>` to every `npx remotion` command.

A Node script fails to connect while `curl` works? Run `export NODE_USE_ENV_PROXY=1` first (Node 22.21+ / 24+).

The user cannot or does not want to change anything: make the voice through the connector, then hand over the story file, the audio links and the commands to render on their own computer.

## Pick the style first

If the user has not named a style, ask once before writing the script, and give the render time with each choice:

| Style | Skill | Render time per minute of video* |
|---|---|---|
| Stick figures (9:16) | `stickman-short` | about 1 min |
| Animated maps for history and news (16:9) | `map-explainer` | about 3 min |
| 2D cartoon stories with characters who talk (16:9 or 9:16) | `cartoon-story` (this one) | about 4 min |
| 2D ghost stories: a narrator, dialogue, night sounds (16:9 or 9:16) | `ghost-story` | about 3 min |
| 2D monster vs guardian fights (9:16) | `monster-vs-guardian` | about 5 min |
| Blocky 3D characters (9:16 or 16:9) | `blocky-story` | about 25 min, draft about 8 min |
| 3D family films with acted voices (9:16) | `family-story` | about 35 min, draft about 18 min |

*Measured on a 4-core machine without a GPU. Rendering runs on the user's computer and costs no credits; only the voice does.

## Ask once, with defaults

| Question | Default |
|---|---|
| Story: their own, or a tale you suggest (offer 3, one line each with the twist) | 3 to pick from |
| Languages | the user's language |
| Shape: 16:9, 9:16 or both | both; they come from the same story |
| Length | 60-90 s, 10-16 shots |
| Voices | a narrator plus one voice for every speaking character |

If the user says "you pick", choose and go on.

## Workflow

1. **Script.** Follow `references/story-format.md`. Show it with the characters, the number of characters to voice and the credits, and let the user edit it before you spend anything.
2. **story.json.** Fields in `references/schema.md`, ids in `references/catalogue.md`. Copy the shape of `template/story.json` (a finished 60 s film, 12 shots, two languages).
3. **Check and look**, before any voice is paid for (in `template/`):
   ```bash
   npm install                                                    # also makes the sounds (needs ffmpeg)
   node scripts/check.mjs story.json                              # wrong names, missing words, length, credits
   npx remotion still src/index.ts en-sheet out/sheet.png         # two frames of every shot on one picture
   npx remotion still src/index.ts en-sheet out/tall.png --props='{"tall":true}'
   ```
   Look at both pictures. Faults (a hand that cannot reach, somebody looking at a person who is not there) are written in red on the frame. Everybody who matters is inside the frame, no face behind a caption or a table, nobody stands inside somebody else. Fix the story, look again. `--props='{"shots":[3],"at":[0.1,0.3,0.5,0.7,0.9]}'` shows one shot in detail.
4. **Voice** (say the cost first; `references/voices.md`):
   ```bash
   node scripts/voice.mjs story.json en --dry                     # what it will cost
   TTSFORFREE_API_KEY=... node scripts/voice.mjs story.json en    # only voices lines whose words changed
   ```
   With the connector instead of a key: `multi_voice_to_speech` with one segment per line in the order of the story (`pause_after_ms: 0`, without the `{marks}`), save the answer of `get_job_detail` as `job.json`, then `node scripts/audio.mjs story.json en job.json`.
5. **Render.** Every language in `voices` has a wide and a tall film:
   ```bash
   npx remotion render src/index.ts en out/draft.mp4 --scale=0.5
   npx remotion render src/index.ts en out/story.mp4
   npx remotion render src/index.ts en-tall out/story-tall.mp4
   ```
   Captions are drawn into the picture. `--props='{"captions":false}'` leaves them out: for a clean copy with only the .srt, and for languages without spaces between words (Thai, Chinese, Japanese).
6. **Sound level and subtitles.** `node scripts/finish.mjs story.json en out/story.mp4` writes `out/story.final.mp4` at -14 LUFS (what YouTube and TikTok play) and `out/story.srt`.
7. **Check the film**: draw the sheet again (the timing now follows the real voices), watch the draft if you can, and `ffmpeg -i out/story.final.mp4 -af silencedetect=n=-40dB:d=1 -f null -` must find no silence before the end.
8. **Deliver** the final MP4 and the .srt with a title, a description that names the source of the tale, and a question for the comments.

## Rules that keep it good

- Second 0 is the strangest picture of the film with one sentence of at most 12 words. No logo, no greeting, no "once upon a time".
- Every line needs something to look at. Hang acts, faces, camera cuts and effects on words with `{marks}`; the voice sets the time.
- A new picture every 2-4 seconds: another shot, another size, somebody walks in, an effect. Wide to show where we are, close for a feeling.
- Characters react while others talk. Give the listener a face.
- Dialogue carries the story; the narrator only links scenes. Two short lines sound better than one long one.
- One idea per shot, at most 4 people in a wide picture, 3 in a tall one.
- Use folk tales, fables, history and your own stories. Do not draw characters that belong to a film, game or channel, and do not make a real living person say things they did not say.
- For children: no cruelty, and mark the video "made for kids" on YouTube when it is.
