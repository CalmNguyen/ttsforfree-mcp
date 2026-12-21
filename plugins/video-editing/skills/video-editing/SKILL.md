---
name: video-editing
description: Edit an existing video with Claude and an AI voice. Turns a silent screen recording, a product demo, B-roll or a silent animation into a narrated video (script per scene, TTSForFree voiceover, the footage sped up or held to fit each line, burned-in captions and an SRT); cleans up a talking video (cut long pauses, captions, replace the voice with an AI voice); and dubs a video into other languages. Use when the user asks Claude to edit a video, add a voiceover or narration to a video, add captions or subtitles, cut silences, make a tutorial from a screen recording, or dub / translate a video.
---

# Claude video editing with AI voice

Video in → scenes → script per scene → voice (TTSForFree) → the edit follows the voice → MP4 + SRT.
Everything runs on the user's computer with ffmpeg and `scripts/vedit.py` (Python 3 stdlib). The voice comes from TTSForFree.

## Needs

- **TTSForFree** for the voice: the TTSForFree connector (`https://api.ttsforfree.com/mcp`, sign in, no key) or an API key from
  ttsforfree.com/en/profile in env `TTSFORFREE_API_KEY` (then use the `ttsforfree` skill's `scripts/ttsforfree.py` or the REST API).
- **ffmpeg + ffprobe** and **Python 3.8+** on the machine, and a folder Claude can run commands in (Claude Code, Cursor, Codex,
  Claude Desktop with a local folder). In a chat without code execution, write the script and the SRT and give the user the commands.

## Pick the job (ask in one message if it is not clear)

| The user has | Job | Main tools |
|---|---|---|
| A silent video: screen recording, demo, B-roll, a clip from another animation skill | **A. Narrate it** | `scenes` → beats → `multi_voice_to_speech` → `narrate` |
| A video where they talk, with pauses and "umm" | **B. Clean it up** | `cut` → `transcribe_media` → captions (`burn`), optional AI voice with `srt_to_speech` |
| A finished video in one language | **C. Dub it** | `estimate_video_localization` → `localize_video` |
| A video plus a script or SRT whose timing must stay | **D. Voice over a fixed timeline** | `check-srt` → `srt_to_speech` → `mux` |

Ask also: language(s) of the voice, vertical or horizontal (keep the source), captions burned in or SRT only, the tone.

## A. Narrate a silent video (the voice drives the edit)

1. **Look at it.** `python3 scripts/vedit.py probe in.mp4`, then `python3 scripts/vedit.py scenes in.mp4`
   (writes `in_scenes/scenes.json`, one still per scene and `in_scenes/sheet.jpg`). Open the sheet and the stills to see what happens.
   Too many tiny scenes: raise `--min-len`; a long take with no cut: lower `--threshold` to 0.15 or split it by hand.
2. **Write beats.** One beat = one scene (or a few neighbouring scenes merged) = one line of narration.
   Read `references/writing.md`. First line: the result or a number, under 12 words. Say what the viewer sees *now*, never
   what is off screen. 2.5-3 words per second of the final video; the edit can speed a scene up to 1.6x, so a 10 s scene
   takes at most ~6 s of speech and at least a short line (the last frame is held if the line is longer than the scene).
   Show the beats as a table (scene, time, line) and let the user edit before spending credits.
3. **Voice** (say the cost first: characters × credits per character, see `references/voices.md`).
   `multi_voice_to_speech` with one segment per beat, `pause_after_ms: 0`, one voice for the whole video
   → `get_job_detail(job_id)` → every segment's `audio_url`.
4. **Edit.** Write `beats.json` - `[{"start": 0, "end": 22.8, "text": "...", "audio": "<segment audio_url>"}, ...]` - and run
   ```bash
   python3 scripts/vedit.py narrate in.mp4 --beats beats.json --out out.mp4 --burn
   ```
   Each scene is sped up (max `--max-speed 1.6`, keeping the END of the scene, where the result appears) or its last frame
   is held, so the picture lasts exactly as long as its line plus `--gap 0.25` s. Writes `out.mp4`, `out.srt` (captions
   timed to the voice) and `out.voice.m4a`. Leave out `--burn` for a clean video + SRT.
5. **Check** (always): `python3 scripts/vedit.py silences out.mp4 --noise -40 --min 1.0` must list nothing but the end.
   Look at 3-4 stills (`ffmpeg -ss 5 -i out.mp4 -frames:v 1 check.jpg`): captions readable, nothing important covered.
   Fix a line by re-voicing only that segment (`text_to_speech`) and re-running `narrate` with the new URL.

## B. Clean up a talking video

1. `python3 scripts/vedit.py cut in.mp4 --out tight.mp4` removes pauses longer than 0.6 s (`--min`), keeping 0.15 s of air
   (`--pad`). Raise `--noise` to -30 in a noisy room.
2. Captions: upload with `create_upload_url` → `curl -T` → `transcribe_media(public_url, language)` → SRT.
   Fix names and terms in the SRT, run `check-srt`, then `python3 scripts/vedit.py burn --video tight.mp4 --srt tight.srt --out final.mp4`.
3. Optional AI voice (bad mic, accent, another language): `srt_to_speech` with the fixed SRT, then `mux` (add `--keep-original 0`).
   Only replace a person's voice with their consent.

## C. Dub into other languages

`create_upload_url` → upload → `estimate_video_localization` (tell the user the credits) → `localize_video(video_url,
source_language, targets=[{language, voice}], keep_original_voice=true if there are demos/songs to keep)` →
`get_localization_status`. Each language returns a dubbed video, an `audio_url` for YouTube's multi-language audio and a
translated SRT. For a 2-speaker video pass `multi_speaker=true`.

## D. Voice over a fixed timeline

Write or fix the SRT (one sentence per cue, cue length ≥ characters / 15 s), `python3 scripts/vedit.py check-srt subs.srt`,
`srt_to_speech` (each cue starts at its timestamp and its speed auto-fits), then
`python3 scripts/vedit.py mux --video in.mp4 --audio voice.mp3 --out out.mp4 [--keep-original 0.2]`.

## Deliver

The MP4, the SRT, credits used, and for YouTube: a title, a description and chapters (one per beat group, each ≥ 10 s).

## Rules

- Never download from YouTube or other sites; ask for the original file.
- Never invent what is on screen: read the stills first. Product names, buttons and numbers in the script must match the video.
- Keep demo audio that matters (a voice sample, a song) at 1x with its own sound; narrate around it, not over it.
- Captions are the voice's words, timed to the voice; never caption text the voice does not say.
- State the credit cost before every TTS call that is not tiny, and never create the same job twice (check `list_recent_jobs`).
