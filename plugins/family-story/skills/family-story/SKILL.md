---
name: family-story
description: Make a short 3D animated family film (9:16, about 30-90 seconds) with voices that act. Writes a small true-to-life story, voices the narrator and each character with TTSForFree, stages it with ready-made 3D people, a kitchen, a bedroom and a house front, and renders an MP4 with Three.js inside Remotion. Use when the user asks for an emotional or everyday story animation, a family / parents / childhood Short, a "Pixar-like" 3D story made in code, or 3D characters that eat, cry, ride a motorbike or talk with a voiceover. 3D is slow to render without a GPU (see "Render time"), so tell the user first and show the draft before the final.
---

# Family story (3D)

Idea → story → draft without a voice (free) → shots → voice (TTSForFree) → render. People, sets and props are built in code, so a character looks the same in every shot and a re-render costs no credits.

## Pick the style first

If the user has not named a style, ask once before writing the story, and give the render time with each choice:

| Style | Skill | Render time per minute of video |
|---|---|---|
| Stick figures (9:16) | `stickman-short` | about 1 min |
| Animated maps for history and news (16:9) | `map-explainer` | about 3 min |
| 2D monster vs guardian fights (9:16) | `monster-vs-guardian` | about 5 min |
| Blocky 3D characters (9:16 or 16:9) | `blocky-story` | about 25 min, draft about 8 min |
| 3D family films with acted voices (9:16) | `family-story` (this one) | about 35 min, draft about 18 min |

## Get the files

The 3D engine is in `template/` next to this file. If you opened this skill through the TTSForFree connector and `template/` is not on disk, do not copy the files one by one: tell the user you are installing it, then run

```bash
npx -y skills add CalmNguyen/ttsforfree-mcp --skill family-story -y
```

or download and unzip `https://ttsforfree.com/downloads/family-story-skill.zip`. Copy `template/` to a new folder for the film and work there.

## Needs

- **Rendering**: Node 18+, ffmpeg, curl and a folder where you can run commands (Claude Code, or Claude Desktop with a local folder). No Blender, no GPU. In a chat without code execution, write the story file and the shots file and give the user the commands.
- **Voice**: the TTSForFree connector in Claude (`https://api.ttsforfree.com/mcp`, no key), or an API key from ttsforfree.com/en/profile (`TTSFORFREE_API_KEY`).

## What it can and cannot do

- Sets: `kitchen` (table, fridge, hallway), `bedroom` (bed, desk, chest of drawers, door), `yard` (house front, porch, gate, motorbike). Light: morning to night.
- People: mother, father, son, daughter as children and grown up. Colours, skin, hair and clothes can be changed, and new people made from them (`cast`).
- Vertical 9:16 only. The house is a modest Southeast Asian home. For another place, or horizontal video, say so and either build a new set in `src/engine/sets.ts` with the user's OK (extra work) or offer another skill: `blocky-story` (block characters, streets, classrooms, 9:16 or 16:9), `stickman-short` (fastest).

## Workflow

1. **Ask once** (one message, with choices): the memory or theme, language, and who speaks. If they have no idea, offer 5 one-line stories. Read `references/story.md`.
2. **Story**: 6-15 lines, one narrator plus at most two speakers. Show it and let the user edit it. Save as `story/<id>.json` (copy `story/sunday-call.json`).
3. **Draft timing, free**: `node scripts/audio.mjs story/<id>.json` guesses the length of every line, so the whole film can be staged before paying for a voice.
4. **Shots**: write `src/shots/<id>.ts`. Read `references/shots.md` first, and copy the way `src/shots/sunday-call.ts` works. One or two shots per line. Start from the poses in `src/engine/poses.ts`.
5. **Look**: `npx tsc --noEmit`, then `node scripts/look.mjs <id>` saves the first and the middle picture of every shot in `out/look/<id>/` (about 7 s a picture). Open them all and fix what is wrong: a head cut off, a hand through a bowl, a face in the dark, the camera inside a person. Look again at the shots you changed: `node scripts/look.mjs <id> 3 4`.
6. **Voice**: tell the user the cost first (`references/voices.md`), then
   - connector: `multi_voice_to_speech` with one segment per line, in order, `pause_after_ms: 0`, each line starting with its mood in brackets, e.g. `[quiet, fond] My dad calls every Sunday.` Then `get_job_detail`; put the segment audio URLs in `out/<id>.urls.txt`, one per line, and run `node scripts/audio.mjs story/<id>.json out/<id>.urls.txt`;
   - API key: `TTSFORFREE_API_KEY=... node scripts/voice.mjs story/<id>.json`.
   Listen to it or transcribe it once: a voice sometimes reads its mood note aloud or adds a sound. Re-voice only that line. Shots that start on a word follow the new timing by themselves.
7. **Draft, then final** (in `template/`):
   ```bash
   npm install
   npx remotion render src/index.ts <id>-draft out/<id>-draft.mp4   # show this to the user
   npx remotion render src/index.ts <id> out/<id>.mp4               # after they are happy
   node scripts/finish.mjs <id>                                     # -14 LUFS + out/<id>.srt
   ```
   On a server without a GPU add `--gl=swangle --concurrency=2`. Run it in the background. If only one shot changed, render its frames (`--frames=<from>-<to>`) and splice them in.
8. **Deliver** `out/<id>.final.mp4`, the `.srt`, the credits used, a title and three hashtags.

## Render time

Measured in December 2026 on 4 CPU cores without a GPU, `--concurrency=2`:

| | per minute of film |
|---|---|
| look.mjs (two pictures of each shot) | 1-3 minutes for a whole film |
| draft (`<id>-draft`, soft 3D) | about 18 minutes |
| final | about 35 minutes |

Kitchen shots are the slowest. A machine with a GPU is usually faster. Say the time before you start a render. Check pictures with look.mjs first: it finds most mistakes without any render.

## Rules

- Tell a small true thing. No moral at the end: the last picture carries it. Do not invent illness or death to force tears.
- Every frame must be computed from its time (`t`, `T`): no `Math.random`, no state kept between frames.
- Do not name real brands or copy characters or the look of a named studio in titles or on screen.
- The closing credit "Made with TTSForFree" can be changed or removed with `"credit"` in the story file.
