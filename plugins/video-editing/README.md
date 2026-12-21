# Claude video editing skill (video-editing)

A free, open-source Claude skill that edits real videos with an AI voice. Give Claude a silent screen recording, a product
demo or a clip from another animation tool, and get back a narrated MP4 with captions: Claude watches the scenes, writes one
line per scene, [TTSForFree](https://ttsforfree.com/en/claude-video-editing-skill/?utm_source=github&utm_medium=readme&utm_campaign=claude-video-editing-skill)
voices it in 100+ languages, and the cut follows the voice (each scene sped up to 1.6x or held, so there is never dead air).

- **Narrate a silent video**: screen recordings, demos, B-roll, silent clips from other Claude animation skills
- **Clean up a talking video**: cut long pauses, transcribe, burn captions, optional AI voice
- **Dub into other languages** with one call, keeping demos and songs in the original voice
- **Voice over a fixed timeline** from an SRT

Runs on your computer with ffmpeg and one Python file (`scripts/vedit.py`, stdlib only).

## Install

```bash
npx skills add CalmNguyen/ttsforfree-mcp --skill video-editing
```

Claude Code plugin:

```bash
claude plugin marketplace add CalmNguyen/ttsforfree-mcp
claude plugin install video-editing@ttsforfree
```

Claude Desktop or claude.ai: download [video-editing-skill.zip](https://ttsforfree.com/downloads/video-editing-skill.zip)
and upload it under Customize → Skills (it needs a local folder with ffmpeg to run the edit).
The voice step uses the TTSForFree connector (`https://api.ttsforfree.com/mcp`); see the [main README](../../README.md).

## Try it

```text
Use the video-editing skill on recording.mp4: a 40-second narrated tutorial in English and Vietnamese,
one Gemini male voice, captions burned in.
```

## The helper script

```bash
python3 scripts/vedit.py scenes in.mp4                       # scene list + stills + contact sheet for Claude to look at
python3 scripts/vedit.py narrate in.mp4 --beats beats.json --out out.mp4 --burn   # voice-driven edit + SRT
python3 scripts/vedit.py cut talk.mp4 --out tight.mp4        # remove pauses
python3 scripts/vedit.py burn --video v.mp4 --srt v.srt --out final.mp4
python3 scripts/vedit.py mux --video v.mp4 --audio voice.mp3 --out out.mp4 --keep-original 0.2
```

## Cost

The skill is free. You pay only for the voice: a 40-second narration is about 550 characters, so about 4,400 credits with a
Gemini voice or about 275 with an Azure voice. Dubbing is priced per minute; Claude shows the estimate before it starts.
