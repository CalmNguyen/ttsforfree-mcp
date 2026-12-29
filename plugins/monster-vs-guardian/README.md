# Horror animation skill: monster vs guardian

A free Claude skill that makes **narrated 2D horror Shorts**: two wheels pick who hunts you and who saves you, a storyteller
tells in a few calm lines how you got into trouble, the guardian almost loses, then finds the monster's one weakness. Claude writes the fight,
[TTSForFree](https://ttsforfree.com/en/horror-animation-maker/?utm_source=github&utm_medium=readme&utm_campaign=monster-vs-guardian)
reads it in 100+ languages, and Remotion renders the MP4 on your own computer. No GPU needed.

![The 180 characters](characters.jpg)

Watch the sample film and browse the characters by region:
[ttsforfree.com/en/horror-animation-maker](https://ttsforfree.com/en/horror-animation-maker/?utm_source=github&utm_medium=readme&utm_campaign=monster-vs-guardian)

- Vertical 9:16, 60 to 100 seconds
- One against one, or teams up to four against four
- 180 characters (120 hunters, 60 guardians) from folklore, myth and old novels of 70 countries and regions
- Or describe your own monster: Claude builds it from the same parts
- Story cards for 36 characters: whom they come for, how you notice them, what they say, and what is tale or invented here
- 10 places, 47 effects, 18 sound effects and 2 music loops, all made in code
- Cartoon scares, no blood

## Install

Easiest: add the TTSForFree connector to Claude (see the [main README](../../README.md)) and ask for a monster vs guardian
video. The connector serves this skill, so there is nothing else to install. Without the connector, use one of these:

Claude Code, Cursor, Codex and other agents (skills CLI):

```bash
npx skills add CalmNguyen/ttsforfree-mcp --skill monster-vs-guardian
```

Claude Code plugin:

```bash
claude plugin marketplace add CalmNguyen/ttsforfree-mcp
claude plugin install monster-vs-guardian@ttsforfree
```

Claude Desktop or claude.ai: download
[monster-vs-guardian-skill.zip](https://ttsforfree.com/downloads/monster-vs-guardian-skill.zip) and upload it under
Customize → Skills. Rendering needs a local folder with Node 18+ and ffmpeg.

The voice step uses the same connector (`https://api.ttsforfree.com/mcp`) or an API key.

## Try it

```text
Use the monster-vs-guardian skill. Give me 3 pairs from two different countries, one line each with the
trick that wins the fight. I will pick one. English, 75 seconds, scary but no blood.
```

## Render time and cost

On 4 CPU cores without a GPU, one minute of video takes about 5 minutes to render.
The skill is free. You pay only for the voices: our 85-second sample used 9,024 credits with Gemini voices.
Stills, drafts and re-renders cost nothing.

## Files

- [`skills/monster-vs-guardian/SKILL.md`](skills/monster-vs-guardian/SKILL.md): the workflow Claude follows
- [`skills/monster-vs-guardian/references/characters.md`](skills/monster-vs-guardian/references/characters.md): all characters with country, rule and weakness
- [`skills/monster-vs-guardian/references/`](skills/monster-vs-guardian/references): script format, story cards, shot schema, voices
- [`skills/monster-vs-guardian/template/`](skills/monster-vs-guardian/template): the Remotion engine, the script of the sample film and a three-against-three example in Vietnamese

The notes on each legend come from popular tellings, which differ from place to place. Corrections are welcome as issues.
You may use the characters, sounds and music in your own videos.
