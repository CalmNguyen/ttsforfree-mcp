# Claude video editing skill (video-edit)

A free, open-source Claude skill that edits real videos with ffmpeg on your computer and
[TTSForFree](https://ttsforfree.com/en/edit-video-with-claude/?utm_source=github&utm_medium=readme&utm_campaign=claude-video-editing-skill)
for transcripts and AI voices in 100+ languages.

**Talking video**
- Cut long pauses, retakes and fumbles (Claude shows the cut list first)
- Subtitles re-timed to the cut, burned in or as an SRT; YouTube title, description and chapters
- Even out the volume (−14 LUFS); fix one wrong sentence with an AI or cloned voice
- Cut a long video into vertical Shorts with big captions; hand everything to CapCut

**Silent video** (screen recording, product demo, B-roll, a silent clip from another animation skill)
- Claude splits it into scenes, writes one line per scene and voices it
- `narrate.mjs` speeds each scene up (max 1.6x, keeping its end) or holds its last frame, so the picture
  lasts exactly as long as its line: no dead air, captions timed to the voice

Before / after example (77 s silent → 41 s narrated): <https://ttsforfree.com/en/edit-video-with-claude/#before-after>

## Install

```bash
npx skills add CalmNguyen/ttsforfree-mcp --skill video-edit
```

Claude Code plugin:

```bash
claude plugin marketplace add CalmNguyen/ttsforfree-mcp
claude plugin install video-edit@ttsforfree
```

Claude Desktop or claude.ai: download [video-edit-skill.zip](https://ttsforfree.com/downloads/video-edit-skill.zip) and upload
it under Customize → Skills. The edit itself needs Node 18+ and ffmpeg in a local folder. The voice and transcript steps use the
TTSForFree connector (`https://api.ttsforfree.com/mcp`); see the [main README](../../README.md).

## Try it

```text
Use the video-edit skill on ./raw/screen-recording.mp4 (no sound): a 40-second narrated tutorial,
one Gemini male voice, captions burned in. Show me the lines before voicing.
```

## Cost

The skill and ffmpeg are free. TTSForFree credits pay for transcripts and voices: a 40-second narration is about 550 characters,
about 4,400 credits with a Gemini voice or about 275 with an Azure voice. Claude shows the estimate before any paid step.
