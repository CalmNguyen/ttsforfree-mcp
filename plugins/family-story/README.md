# Claude animation skill: 3D family films (family-story)

A free Claude skill that turns one memory into a **3D short film with voices that act**.
Claude writes the story and stages every shot in code,
[TTSForFree](https://ttsforfree.com/en/claude-animation-skill/?utm_source=github&utm_medium=readme&utm_campaign=claude-animation-skill)
gives each person a voice in 100+ languages, and Three.js inside Remotion renders the MP4 on your own computer.
No Blender, no GPU needed.

![Five short films made with this 3D engine](films.jpg)

Watch the films with sound:
[ttsforfree.com/en/claude-animation-skill](https://ttsforfree.com/en/claude-animation-skill/?utm_source=github&utm_medium=readme&utm_campaign=claude-animation-skill)

- Vertical 9:16, about 30 to 90 seconds
- Nine people at different ages; change skin, hair and clothes
- A kitchen, a bedroom and a house front, from morning to night
- Faces, tears, looks, chopsticks, a phone call, a motorbike; lips follow the voice
- A draft without any voice first, so you see the film before you spend credits

## Install

Easiest: add the TTSForFree connector to Claude (see the [main README](../../README.md)) and ask for a 3D family film.
The connector serves this skill, so there is nothing else to install. Without the connector, use one of these:

Claude Code, Cursor, Codex and other agents (skills CLI):

```bash
npx skills add CalmNguyen/ttsforfree-mcp --skill family-story
```

Claude Code plugin:

```bash
claude plugin marketplace add CalmNguyen/ttsforfree-mcp
claude plugin install family-story@ttsforfree
```

Claude Desktop or claude.ai: download
[family-story-skill.zip](https://ttsforfree.com/downloads/family-story-skill.zip) and upload it under
Customize → Skills. Rendering needs a local folder with Node 18+ and ffmpeg.

The voice step uses the same connector (`https://api.ttsforfree.com/mcp`) or an API key.

## Try it

```text
Use the family-story skill. My dad drove me to school on his motorbike every morning until I was
ashamed of it. 45 seconds, English, a calm male narrator and an older voice for Dad.
Show me the story first.
```

## Render time and cost

On 4 CPU cores without a GPU, one minute of film takes about 35 minutes to render, and a draft about 18.
For something faster, use [`blocky-story`](../blocky-story/README.md) (about 25) or
[`stickman-short`](../stickman-short) (about 1).

The skill is free. You pay only for the voices: a 60-second story is about 5,500 to 7,500 credits with Gemini
voices. Drafts, stills and re-renders cost nothing.

## Files

- [`skills/family-story/SKILL.md`](skills/family-story/SKILL.md): the workflow Claude follows
- [`skills/family-story/references/`](skills/family-story/references): writing the story, staging shots, voices
- [`skills/family-story/template/`](skills/family-story/template): the Remotion + Three.js engine and one sample story

The stories and shots of the five films above are not included; the sample story `sunday-call` is.
You may use the 3D models and the two music tracks in your own videos.
