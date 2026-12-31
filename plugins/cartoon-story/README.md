# Cartoon story skill: 2D films with characters who talk

A free Claude skill that makes **narrated 2D cartoon films**: folk tales, jokes, skits and lessons. Characters walk in, sit down,
hold things, react and speak with lip sync. Claude writes and stages the story,
[TTSForFree](https://ttsforfree.com/en/cartoon-animation-maker/?utm_source=github&utm_medium=readme&utm_campaign=cartoon-story)
gives every role its own voice in 100+ languages, and Remotion renders the MP4 on your own computer. No GPU needed.

![The characters](characters.jpg)

Watch the sample film and browse the characters and places:
[ttsforfree.com/en/cartoon-animation-maker](https://ttsforfree.com/en/cartoon-animation-maker/?utm_source=github&utm_medium=readme&utm_campaign=cartoon-story)

- Wide 16:9 and vertical 9:16 from the same story file, in as many languages as you like
- 51 people and 11 animals: old Vietnam, fairy tales, old China and Japan, and people of today
- 12 places with day, dusk and night
- 64 acts and gestures, faces, props to hold and to stand in the room, effects
- Mouths follow the voice, subtitles light up word by word, sounds are added by themselves
- A picture of the whole film before you pay for voices: mistakes are written on it in red
- Need somebody else? Claude builds a new character from the same parts

## Install

Easiest: add the TTSForFree connector to Claude (see the [main README](../../README.md)) and ask for a cartoon story.
The connector serves this skill, so there is nothing else to install. Without the connector, use one of these:

Claude Code, Cursor, Codex and other agents (skills CLI):

```bash
npx skills add CalmNguyen/ttsforfree-mcp --skill cartoon-story
```

Claude Code plugin:

```bash
claude plugin marketplace add CalmNguyen/ttsforfree-mcp
claude plugin install cartoon-story@ttsforfree
```

Claude Desktop or claude.ai: download
[cartoon-story-skill.zip](https://ttsforfree.com/downloads/cartoon-story-skill.zip) and upload it under
Customize → Skills. Rendering needs a local folder with Node 18+ and ffmpeg.

The voice step uses the same connector (`https://api.ttsforfree.com/mcp`) or an API key.

## Try it

```text
Use the cartoon-story skill. Suggest 3 funny folk tales from three different countries, one line each
with the twist. I will pick one. English, 75 seconds, wide and vertical.
```

## Render time and cost

On 4 CPU cores without a GPU, one minute of video takes about 4 minutes to render.
The skill is free. You pay only for the voices: our 76-second sample used 7,552 credits with Gemini voices.
Stills, drafts and re-renders cost nothing.

## Files

- [`skills/cartoon-story/SKILL.md`](skills/cartoon-story/SKILL.md): the workflow Claude follows
- [`skills/cartoon-story/references/catalogue.md`](skills/cartoon-story/references/catalogue.md): all characters, animals, places, acts, props, effects and sounds
- [`skills/cartoon-story/references/`](skills/cartoon-story/references): how to write the story, the fields of the story file, voices
- [`skills/cartoon-story/template/`](skills/cartoon-story/template): the Remotion engine and the script of the sample film in English and Vietnamese

You may use the characters, places, sounds and music in your own videos.
