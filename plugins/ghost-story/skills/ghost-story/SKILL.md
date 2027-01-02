---
name: ghost-story
description: Make a narrated 2D ghost story film (16:9 and 9:16, 1 to 5 minutes) with a narrator, characters who talk with lip sync, night places lit by lamps, fog, rain, and a sound director that builds dread (insects, wind, whispers, heartbeat, screams, lullabies). Voices from TTSForFree with ready prompts for scary narrators, one story file for several languages, and a rule that keeps episodes from repeating the same structure. Use when the user asks for a ghost story, scary story, horror story, folk horror, urban legend, creepypasta, campfire or bedtime horror video, truyện ma, kể chuyện ma or truyện kinh dị dân gian. Renders in about 3 minutes per minute of video without a GPU.
---

# Ghost Story

Idea → script → `story.json` → check → voice (TTSForFree) → render. Places, people, light and every sound are made in code from the JSON, so a change costs a re-render, not credits.

What works is **one person who tells it, and the others speak for themselves**. The narrator was there and has something to lose. The dead are people who want something. Fear comes from the voice, the pause and the dark, not from blood.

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
| 2D cartoon stories with characters who talk (16:9 or 9:16) | `cartoon-story` | about 4 min |
| 2D ghost stories: a narrator, dialogue, night sounds (16:9 or 9:16) | `ghost-story` (this one) | about 3 min |
| 2D monster vs guardian fights (9:16) | `monster-vs-guardian` | about 5 min |
| Blocky 3D characters (9:16 or 16:9) | `blocky-story` | about 25 min, draft about 8 min |
| 3D family films with acted voices (9:16) | `family-story` | about 35 min, draft about 18 min |

*Measured on a 4-core machine without a GPU. Rendering runs on the user's computer and costs no credits; only the voice does.

## Ask once, with defaults

| Question | Default |
|---|---|
| Story: their own, a legend, or one you suggest (offer 3, one line each with the twist) | 3 to pick from |
| Feeling: sad, creepy, or a real fright | sad and creepy, scare level 0 |
| Languages | the user's language |
| Shape and length | 16:9 and 9:16, 2-4 minutes |
| Voices | a low, slow narrator and one voice for every character |

If the user says "you pick", choose and go on.

## Workflow

1. **Plan the episode.** `node scripts/series.mjs draw 3` gives three combinations of story shape, teller, opening, wish of the ghost, ending, night and aftertaste that the last episodes did not use. Pick one that fits the idea and write it into `plan`. Do not skip this for a channel: YouTube does not pay for templated storylines (`references/script.md`).
2. **Script.** Follow `references/script.md`. Show it with the number of characters to voice and the credits, and let the user edit it before you spend anything.
3. **story.json.** Fields and ids in `references/schema.md`. Copy the shape of `template/story.json` (a finished film of 4 minutes, two languages).
4. **Check and look**, before any voice is paid for (in `template/`):
   ```bash
   npm install                                                    # also makes the sounds (needs ffmpeg)
   node scripts/check.mjs story.json                              # wrong names, missing words, length, credits, repeated plan
   npx remotion still src/index.ts places out/places.png          # the places
   npx remotion still src/index.ts cast out/cast.png              # the characters
   npx remotion still src/index.ts en-sheet out/sheet.png         # two frames of every shot on one picture
   npx remotion still src/index.ts en-sheet out/tall.png --props='{"tall":true}'
   ```
   Look at both sheets. Can you see every face that speaks? Is anybody cut off, behind a post, or without light? Fix with `lamps`, `cam`, and `tall` for the vertical film.
5. **Voice** (say the cost first; `references/voices.md`):
   ```bash
   node scripts/voice.mjs story.json en --dry                     # what it will cost
   TTSFORFREE_API_KEY=... node scripts/voice.mjs story.json en    # only voices lines whose words changed
   ```
   With the connector instead of a key: `multi_voice_to_speech` with one segment per line in the order of the story (`pause_after_ms: 0`, without the `{marks}`), save the answer of `get_job_detail` as `job.json`, then `node scripts/audio.mjs story.json en job.json`.
6. **Render.** Every language in `voices` has a wide and a tall film:
   ```bash
   npx remotion render src/index.ts en out/draft.mp4 --scale=0.5
   npx remotion render src/index.ts en out/story.mp4
   npx remotion render src/index.ts en-tall out/story-tall.mp4
   ```
   Captions are in the picture; `--props='{"captions":false}'` leaves them out (Thai, Chinese, Japanese).
7. **Sound level and subtitles.** `node scripts/finish.mjs story.json en out/story.mp4` writes `out/story.final.mp4` at -14 LUFS and `out/story.srt`.
8. **Check the film**: draw the sheet again with the real voices, and listen or measure: `ffmpeg -i out/story.final.mp4 -af silencedetect=n=-40dB:d=1.5 -f null -`. A held breath is good, a hole is not.
9. **Deliver** the MP4s, the .srt, a title, a description that says where the story comes from, and a question for the comments. Then `node scripts/series.mjs add story.json`, so the next episode is a different one.

## Rules that keep it good

- Second 0 is a picture and a sentence of at most 12 words that cannot be true. No logo, no greeting.
- At least a third of the lines are dialogue. The narrator tells what nobody could say aloud.
- Choose the scare level for the story, not for the genre: 0 = none (default for 3-5 minutes), 1 = one, after the last line, 2 = two. Never open with a scream.
- Before a fright the night goes quiet. The sound director does this by itself for `scream` and `splash`.
- Let the warm scenes be warm: `hour: "dawn"`, `fear: 0`, music `ru` or `box`. Dread needs something to lose.
- Say "adapted from a folk tale", not "a true story". Do not blame a real place, people or religion, and do not use a real person's death.
- No gore, nobody hurt on screen, no harm to children shown. Not "made for kids".
- Folk tales and legends are free when you write them in your own words. Not films, games, creepypasta by a known author or another channel's episode.
