---
name: stickman-short
description: Make a narrated stick-figure animated Short (9:16 MP4) from an idea, a script or existing audio. Writes a viral-style script, voices it with TTSForFree (budget Azure, hybrid or Gemini voices), lays out scenes as JSON and renders the animation with Remotion. Use when the user asks for a stickman / stick figure / cartoon Short, TikTok or Reel, or a story/explainer animation with voiceover. The fastest animated style to render, about 1 minute per minute of video.
---

# Stickman Short

Turn an idea into a finished vertical video: script → voice (TTSForFree) → `story.json` → Remotion render.
Everything is drawn in code (stick figures, props, backgrounds), so characters look the same in every scene and a re-render costs nothing.

## Needs

- **TTSForFree** for the voice: the TTSForFree connector in Claude (`https://api.ttsforfree.com/mcp`, no key needed), or an API key from ttsforfree.com/en/profile (env `TTSFORFREE_API_KEY`).
- **Rendering** needs Node 18+ and a folder you can run commands in (Claude Code, Claude Desktop with a local folder, or the user's own terminal). In a chat without code execution, produce `story.json` + audio and give the user the three commands from step 6.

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
| Animated maps: history, news (16:9) | `map-explainer` | about 3 min |
| 2D cartoon stories with characters who talk (16:9 or 9:16) | `cartoon-story` | about 4 min |
| 2D ghost stories: a narrator, dialogue, night sounds (16:9 or 9:16) | `ghost-story` | about 3 min |
| 2D monster vs guardian fights (9:16) | `monster-vs-guardian` | about 5 min |
| Blocky 3D characters (9:16 or 16:9) | `blocky-story` | about 25 min, draft about 8 min |
| The user's own recording: cuts, AI voice, subtitles | `video-edit` | no animation to render |

*Measured on a 4-core machine without a GPU. Rendering runs on the user's computer and costs no credits; only the voice does.

- In a hurry, on an old laptop, or just testing an idea: recommend stick figures.
- 3D chosen: say the render time before starting, and offer a draft or a shorter video (15-30 s).
- Skill missing? Download pages: ttsforfree.com/en/ + `stickman-animation-video`, `map-explainer-video`, `horror-animation-maker`, `blocky-story-video`, `edit-video-with-claude`.

## Workflow

1. **Ask where we start** (one question, offer choices): ideas from scratch / I have a script / I have audio. Then length: 15–25 s, 25–40 s, 40–60 s. Then the use case (see `references/use-cases.md`): history twist, motivation, fight / action, what-if science, storytime, psychology tip, or "surprise me".
2. **Ideas**: give 10 numbered ideas for the chosen use case. Each = a one-line hook that creates a question in the first 2 seconds. Prefer true, checkable facts for history / science; say so if a famous story is disputed and tell the honest version.
3. **Script**: one short sentence per scene (5–14 words), 6–12 scenes. Structure: hook (scene 1–2) → setup → escalation → twist → one-line CTA. Show the script and let the user edit it.
4. **Voice tier** (show the cost from `references/voices.md` before generating):
   - *budget*: one Azure Natural voice (0.5 credit / character): ~100–200 credits per Short.
   - *hybrid*: Gemini voice for the hook and the twist, Azure for the rest: ~1,000–1,500 credits.
   - *premium*: Gemini voice for every scene (8 credits / character): ~4,000+ credits for 45 s.
   Ask for favorite voices first if the connector is available (`list_favorite_voices`), otherwise suggest from `references/voices.md`.
5. **story.json**: write `template/story.json` following `references/schema.md`: one scene per sentence with background, actors (pose, position, expression, hat, color, prop), props, effects, camera, optional speech bubble or big number. Vary the camera and poses scene to scene; put the big reveal on a `bigText` + `flash` or `shake` scene.
6. **Voice + render** (in `template/`):
   ```bash
   npm install
   TTSFORFREE_API_KEY=... node scripts/voice.mjs story.json     # one TTS block per scene, downloads public/audio/*
   npx remotion render short out/short.mp4
   ```
   With the connector instead of a key: call `multi_voice_to_speech` with one segment per scene (`pause_after_ms: 0`), then `get_job_detail` and download each block's audio into `public/audio/`; set every scene's `narration.file` (`audio/<name>.mp3`) and `narration.durationSec` (ffprobe), then render.
7. **Deliver** the MP4 path, total credits used, and 2–3 title + hashtag ideas.

## Rules

- Caption text = the narration sentence; mark 1–2 key words per scene in `highlight`.
- Keep characters consistent: same `hat` and `color` for the same actor in every scene.
- Never claim one voice "sounds best"; offer a 3-voice preview when the user is unsure.
- No copyrighted characters, logos or real people's likeness beyond a plain stick figure with a hat.
