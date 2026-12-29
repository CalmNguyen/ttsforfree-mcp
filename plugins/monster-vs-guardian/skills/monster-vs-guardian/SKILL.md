---
name: monster-vs-guardian
description: Make a narrated 2D horror story Short (9:16, 60-120 s) in the "who hunts you, who saves you" format. Two wheels pick the monster that hunts "you" and the guardian who protects you, a storyteller tells in a few calm lines how you got into trouble, the guardian almost loses, then finds the monster's one weakness. Comes with 180 ready-drawn characters from folklore and myth of 70 countries and regions (Vietnam, Thailand, Japan, Philippines, Mexico, Greece and more), over 40 effects, sounds and music, and voices from TTSForFree. Use when the user asks for a hunter vs guardian video, "X hunts you, Y saves you", monster vs hero, protector vs attacker, a folklore ghost battle, or a horror battle Short. 2D, so it renders in about 5 minutes per minute of video without a GPU.
---

# Monster vs Guardian

Idea → choose the cast → script → voice (TTSForFree) → `story.json` → Remotion render. Every character, place and effect is drawn in code from the JSON, so a re-render costs nothing and characters always look the same.

## Needs

- **TTSForFree** for the voice: the TTSForFree connector in Claude (`https://api.ttsforfree.com/mcp`, no key needed), or an API key from ttsforfree.com/en/profile (env `TTSFORFREE_API_KEY`).
- **Rendering**: Node 18+, ffmpeg and a folder you can run commands in (Claude Code, Claude Desktop with a local folder, or the user's terminal). About 5 minutes per minute of 1080×1920 video on 4 CPU cores without a GPU. In a chat without code execution, write `story.json` and give the user the commands of step 6.

## Pick the style first

If the user has not named a style, ask once before writing the script, and give the render time with each choice:

| Style | Skill | Render time per minute of video* |
|---|---|---|
| Stick figures (9:16) | `stickman-short` | about 1 min |
| Animated maps for history and news (16:9) | `map-explainer` | about 3 min |
| 2D monster vs guardian fights (9:16) | `monster-vs-guardian` (this one) | about 5 min |
| Blocky 3D characters (9:16 or 16:9) | `blocky-story` | about 25 min, draft about 8 min |
| 3D family films with acted voices (9:16) | `family-story` | about 35 min, draft about 18 min |

*Measured on a 4-core machine without a GPU. Rendering runs on the user's computer and costs no credits; only the voice does.

## Let the user choose the fight (one message)

Ask once, with these defaults. If the user says "you pick", choose and go on.

| Question | Options | Default |
|---|---|---|
| Set | Vietnam · Thailand · Southeast Asia · East Asia · South Asia · Middle East and North Africa · Africa · Europe · Americas · Oceania · **mix two sets** | a monster and a guardian from two different sets |
| Format | one against one · **teams**: 2 against 2 up to 4 against 4, everybody with their own move | one against one |
| Characters | name them, describe your own, or "surprise me" (offer 3 pairs, one line each with the twist) | 3 pairs to pick from |
| Opening | **wheels, then a short story**: both wheels at second 0, 3-4 calm lines of story, then the monster (85-100 s) · late wheels: the story first, each wheel when you need it (100-115 s) | wheels, then a short story |
| Rounds | 2 failed tries · 3 failed tries | 2 |
| Scare level | 1 spooky · 2 scary · 3 dark (still no blood, no gore) | 2 |
| Ending | creepy last detail · happy ending · cliffhanger | creepy last detail |
| Language and voice | any language of the voice library | the user's language, one narrator plus one voice for the monster |

`references/characters.md` lists all 180 characters by set: id, name, country, the rule that makes the monster hard to beat, and what beats it. To show the user what they look like (inside `template/`):

```bash
npx remotion still src/index.ts cast out/cast.png --props='{"region":"thailand"}'
npx remotion still src/index.ts cast out/cast.png --props='{"ids":["krasue","giong","dracula"]}'
```

Not in the list? Build it in `cast` of `story.json` from the same parts (`references/schema.md`, "Your own character"). Use folklore, myth and books in the public domain. Do not draw characters that belong to a game, film or channel (Huggy Wuggy, Siren Head, Freddy and so on): offer an original monster with the same fear in it instead. Leave out gods and spirits that people pray to today when the scene would make fun of them.

## Workflow

1. **Choose** the set, the pair and the options above.
2. **Check the folklore.** `rule` and `weak` in `characters.md` are short notes from popular tellings, and tellings differ between regions. When the fight depends on a detail, look it up first and keep the source for the description.
3. **Script**: write the story first, then cut it into lines, one line per shot, 28-34 shots. Read the cards of both characters in `references/legends.md` (no card: look them up and write one). Follow `references/story-format.md`, then go through its list "So that it feels natural" and rewrite the lines that fail. Show it with the character count and the voice cost, and let the user edit it before you spend credits.
4. **story.json**: one shot per line, schema in `references/schema.md`. Copy the shape of `template/story.json` (Dracula hunts you, Saint Giong of Vietnam saves you) or, for teams, `template/story.team.json`.
5. **Voice** (state the cost first): one narrator for the whole film and one deeper voice for the monster's own lines. Gemini voices cost 8 credits per character (about 9,000 credits for 75 s), Azure voices 0.5. See `references/voices.md`.
6. **Voice and render** (in `template/`):
   ```bash
   npm install                                                      # also makes the sound effects (needs ffmpeg)
   TTSFORFREE_API_KEY=... node scripts/voice.mjs story.json        # one clip per shot, writes public/duel/voice/*
   npx remotion still src/index.ts story out/check.png --frame=60   # look at a few frames first
   npx remotion render src/index.ts story out/draft.mp4 --scale=0.5 # half size, quick
   npx remotion render src/index.ts story out/story.mp4
   ```
   With the connector instead of a key: `multi_voice_to_speech` with one segment per shot (`pause_after_ms: 0`, no quotation marks in the text), then save the answer of `get_job_detail` as `job.json` and run `node scripts/audio.mjs story.json job.json`.
7. **Check** before you hand it over: stills of the wheel, the first look at the monster, every failed try, the winning blow and the last shot. No face covered by a caption, both fighters inside the frame, effects land on the word that names them. Then `ffmpeg -i out/story.mp4 -af silencedetect=n=-40dB:d=1 -f null -` must find no silence before the end.
8. **Deliver** the MP4 with a title, a description that names the country of each legend, and a pinned question ("who should hunt you next?"). Suggest "not made for kids" on YouTube.

## Rules that keep it good

- Teams: every monster fears one thing and one guardian brings it. Never let a crowd win by numbers. `references/story-format.md`, "Teams".
- Second 0 is the first wheel, already spinning, never a logo or a greeting.
- After the wheels take a breath: 3-4 calm lines, 10-17 seconds, then something is wrong. Not less (it feels rushed), not more (people scroll away).
- The way to win is hidden in those lines, before anybody needs it.
- The monster has one rule that makes normal attacks fail, and the viewer hears it before the fight.
- The guardian's first tries fail for that reason. The win comes from the rule, not from hitting harder.
- Show the tries on the board (`board` in the JSON): a label, a cross when it fails, a tick when it works. No health bars.
- "You" is a character: scared, funny, never injured on screen.
- No blood, no gore, no torture. Monsters end as ash, smoke, light, stone or run away.
