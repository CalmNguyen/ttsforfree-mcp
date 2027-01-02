# Ghost story skill: a voice, a lamp and the dark

A free Claude skill that makes **narrated 2D ghost story films** of 1 to 5 minutes. Give Claude an old legend or one strange idea.
It writes the story anew, a narrator tells it, the characters speak for themselves with lip sync, and Remotion draws the film on your
own computer. The voices come from [TTSForFree](https://ttsforfree.com/en/ghost-story-video/?utm_source=github&utm_medium=readme&utm_campaign=ghost-story) in 100+ languages. No GPU needed.

![Places of the skill](places.jpg)

Watch the 4-minute sample and hear the scary voices: [ttsforfree.com/en/ghost-story-video](https://ttsforfree.com/en/ghost-story-video/?utm_source=github&utm_medium=readme&utm_campaign=ghost-story)

- Wide 16:9 and vertical 9:16 from one story file, in as many languages as you like
- 15 places at night, lit by the moon, a lamp or a window, with fog and rain
- A sound director: insects, wind, footsteps, whispers, heartbeat, a lullaby. The night goes quiet before a scare
- Scare level 0, 1 or 2. No blood, nobody hurt on screen
- Ready prompts for scary narrators in Voice Design
- A deck of seven cards (story shape, teller, opening, wish, ending, night, aftertaste) that stops episodes from repeating each other
- The whole film on one picture before you pay for voices

## Install

Easiest: add the TTSForFree connector to Claude (see the [main README](../../README.md)) and ask for a ghost story.
The connector serves this skill, so there is nothing else to install. Without the connector, use one of these:

Claude Code, Cursor, Codex and other agents (skills CLI):

```bash
npx skills add CalmNguyen/ttsforfree-mcp --skill ghost-story
```

Claude Code plugin:

```bash
claude plugin marketplace add CalmNguyen/ttsforfree-mcp
claude plugin install ghost-story@ttsforfree
```

Claude Desktop or claude.ai: download
[ghost-story-skill.zip](https://ttsforfree.com/downloads/ghost-story-skill.zip) and upload it under
Customize → Skills. Rendering needs a local folder with Node 18+ and ffmpeg.

The voice step uses the same connector (`https://api.ttsforfree.com/mcp`) or an API key.

## Try it

```text
Use the ghost-story skill. Suggest 3 ghost stories based on folk legends from three different countries, one line each
with the twist. I will pick one. English, 3 minutes, sad more than scary.
```

## Render time and cost

On 4 CPU cores without a GPU, one minute of video takes about 3 minutes to render.
The skill is free. You pay only for the voices: our 4-minute sample used 20,328 credits with Gemini voices.
Stills, sounds, drafts and re-renders cost nothing.

## Files

- [`skills/ghost-story/SKILL.md`](skills/ghost-story/SKILL.md): the workflow Claude follows
- [`skills/ghost-story/references/`](skills/ghost-story/references): how to write the story, the fields of the story file, voices and narrator prompts
- [`skills/ghost-story/template/`](skills/ghost-story/template): the Remotion engine, the sound maker and the script of the sample film in English and Vietnamese

You may use the places, sounds and music in your own videos. Write folk tales in your own words, and do not retell films, games or
stories by a known author.
