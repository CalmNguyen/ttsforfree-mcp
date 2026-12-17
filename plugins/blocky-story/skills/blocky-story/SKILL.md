---
name: blocky-story
description: Make a narrated blocky 3D world story video (9:16, about 1-2 minutes) in the style of popular block-avatar animation channels. Writes an "In this world..." story, voices it with TTSForFree, lays out every sentence as a 3D shot in JSON (characters, sets, lighting, camera, effects) and renders it with Three.js inside Remotion. Use when the user asks for a blocky / block-character / 3D avatar story animation, a "what if" world-rule story, or a kids-channel style Short or YouTube video with voiceover.
---

# Blocky 3D Story

Idea → story → voice (TTSForFree) → `story.json` → Remotion render. Characters, sets and cameras are built in code from the JSON, so every shot stays on model and a re-render costs nothing.

## Needs

- **TTSForFree** for the voice: the TTSForFree connector in Claude (`https://api.ttsforfree.com/mcp`, no key needed), or an API key from ttsforfree.com/en/profile (env `TTSFORFREE_API_KEY`).
- **Rendering**: Node 18+, ffmpeg, a folder you can run commands in (Claude Code, Claude Desktop with a local folder, or the user's terminal). Rendering uses WebGL in one browser tab (`remotion.config.ts` sets concurrency 1: parallel WebGL tabs return garbled frames); on a server without a GPU add `--gl=swangle`. A 65 s story renders in about 15-20 minutes. In a chat without code execution, write `story.json` and give the user the commands in step 6.

## Workflow

1. **Ask** (one message, offer choices): length (60-75 s Short / ~2 min YouTube), language, and the world idea or "give me 10 ideas".
2. **Ideas**: 10 world laws, each one line: *"In this world, <a rule that touches everyday life>"*. Good laws are visual (it changes houses, bodies, the sky), have an obvious upside, and hide a cost. Follow `references/story-format.md`.
3. **Story**: one sentence per shot, 4-16 words, 18-30 shots for a Short (370-435 words for 2 min). Structure: law → who wins under it → narrator with the worst trait → turn at 35-45 % → everyone's advantage fails → the narrator's flaw saves the day → reframe → callback joke as the last line. Show the story and let the user edit it.
4. **Voice** (state the cost first, see `references/voices.md`): one male or female Gemini voice for the whole story reads most naturally (8 credits / char, ~7,000 credits for a 65 s story); Azure voices cost 0.5 credit / char.
5. **story.json**: one shot per sentence, schema in `references/schema.md`. For each shot choose set + look, place actors, pick expression + clip, give a camera, and add props / crowd / vfx / sfx where the sentence needs them. Rules for cutting in `references/directing.md`.
6. **Voice + render** (in `template/`):
   ```bash
   npm install
   TTSFORFREE_API_KEY=... node scripts/voice.mjs story.json        # one TTS block per shot, writes public/audio/*
   npx remotion still src/index.ts story out/check.png --frame=60   # look at a frame first
   npx remotion render src/index.ts story out/story.mp4
   ```
   With the connector instead of a key: call `multi_voice_to_speech` with one segment per shot (`pause_after_ms: 0`), then `get_job_detail`, put the segment `audio_url`s in `urls.txt` (one per line, in order) and run `node scripts/audio.mjs story.json urls.txt` (downloads, trims silence, fills `narration.file` and `durationSec`).
7. **Check** 6-8 stills across the video (hook, turn, ending) before the full render; fix framing (a head cut off, a wall filling the screen) by changing the camera, not the story.
8. **Deliver** the MP4, credits used, a title in the format *"In this world, <law> <one emoji>"*, and 3 hashtags.

## Rules

- Same character = same `cast` entry in every shot. Kids use `scale` 0.75-0.85.
- Captions show one word at a time; mark 1-2 key words per shot in `highlight`.
- Every frame must render on its own: never add randomness that is not seeded.
- Do not use real brands, game names, logos or copyrighted characters in titles, captions or on screen. "Blocky 3D" describes the style.
