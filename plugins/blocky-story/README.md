# Claude 3D animation skill (blocky-story)

A free, open-source Claude skill that turns one prompt into a **narrated 3D animation** MP4.
Claude writes the story and plans every shot (characters, set, light, camera, effects) as JSON,
[TTSForFree](https://ttsforfree.com/en/claude-3d-animation-skill/?utm_source=github&utm_medium=readme&utm_campaign=claude-3d-skill)
voices each line in 100+ languages, and Three.js inside Remotion renders the video on your own computer.
No Blender, no game engine, no GPU.

- Vertical 9:16 Shorts or horizontal 16:9 YouTube videos, 30 s to 2+ min
- Block characters with outfits, faces and gestures timed to the narration
- Sets: streets, houses, parks, classrooms, rooms, open sky; day, sunset, night, storm, thick fog, above the clouds
- Spiral staircases characters can climb, houses that grow floors, a sea of clouds
- Camera moves, whip pans, sparkles and sound effects per sentence
- One AI voice per line, or a voice you design or clone

## Install

Claude Code, Cursor, Codex and other agents (skills CLI):

```bash
npx skills add CalmNguyen/ttsforfree-mcp --skill blocky-story
```

Claude Code plugin:

```bash
claude plugin marketplace add CalmNguyen/ttsforfree-mcp
claude plugin install blocky-story@ttsforfree
```

Claude Desktop or claude.ai: download
[blocky-story-skill.zip](https://ttsforfree.com/downloads/blocky-story-skill.zip) and upload it under
Customize → Skills. Rendering needs a local folder with Node 18+ and ffmpeg.

The voice step uses the TTSForFree connector (`https://api.ttsforfree.com/mcp`); see the
[main README](../../README.md) to add it.

## Try it

```text
Use the blocky-story skill. Make a 60-second vertical story: "In this world, every lie makes
you shrink 1 cm." Narrator: the biggest liar in school. One Gemini male voice.
```

A 3D story time video with a climb (the skill ships this one as `template/examples/fail-stairs.json`,
[watch it](https://ttsforfree.com/en/blocky-story-video/?utm_source=github&utm_medium=readme&utm_campaign=claude-3d-skill)):

```text
Use the blocky-story skill. Make a 90-second motivational 3D story time video: "In this world,
every time you fail, you get one stair." Use the spiral staircase, the fog and the sea of clouds.
```

## What it costs

The skill and engine are free. You pay only for the voice: a 65-second story is about 850 characters,
so about 6,800 credits with a Gemini voice or about 425 with an Azure voice.

## How long it takes to render

3D is slow without a GPU. Measured on 4 CPU cores, per minute of finished video:

| Style | Skill | Render time |
|---|---|---|
| Stick figures | [`stickman-short`](../stickman-short) | about 1 min |
| Animated maps | [`map-explainer`](https://ttsforfree.com/en/map-explainer-video/) | about 3 min |
| Blocky 3D, draft | `blocky-story` | about 8 min |
| Blocky 3D, final | `blocky-story` | about 25 min |

Render the draft first (`npx remotion render src/index.ts draft out/draft.mp4`), then the final (`story`).

## Files

- [`skills/blocky-story/SKILL.md`](skills/blocky-story/SKILL.md): the workflow Claude follows
- [`skills/blocky-story/references/`](skills/blocky-story/references): story format, directing, JSON schema and voices
- [`skills/blocky-story/template/`](skills/blocky-story/template): the Remotion + Three.js engine

Samples, a tutorial video and a comparison with other Claude 3D skills:
<https://ttsforfree.com/en/claude-3d-animation-skill/>
