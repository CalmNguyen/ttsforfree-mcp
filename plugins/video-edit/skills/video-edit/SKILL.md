---
name: video-edit
description: Edit a video with Claude. Talking video - cut long pauses, retakes and fumbles, add subtitles re-timed to the cut, write the YouTube title, description and chapters, even out the volume, fix one wrong sentence with an AI or cloned voice, cut a long video into vertical Shorts with big captions, and hand everything over to CapCut. Silent video (screen recording, product demo, B-roll, a clip from an animation tool) - write one line per scene and narrate it with an AI voice, the cut following the voice so there is no dead air, with captions. Uses ffmpeg plus TTSForFree for the transcript and voices. Use when the user asks to edit, trim, tighten, subtitle or "clean up" a recording, add a voiceover or narration to a video, turn a screen recording into a tutorial, make Shorts, TikToks or Reels from a long video, or prepare an edit for CapCut.
---

# Video edit

Talking video: transcript first, then every edit is decided from the words: what to cut, where subtitles go, which part becomes a Short.
Silent video: scenes first, then a line per scene, and the cut follows the voice (see "Silent video" below).
The original file is never overwritten; everything goes to `out/`.

## Needs

- **Transcript (SRT)** for a talking video (a silent video needs none), from TTSForFree, one of:
  - Connector in Claude: `create_upload_url` → `curl -T video.mp4 "<upload_url>"` → `transcribe_media` with the `public_url`.
  - Website, no install: the user uploads on https://ttsforfree.com/en/video-to-srt/ and downloads the SRT (or pastes the file link, which `transcribe_media` accepts). See `references/no-app.md`.
  - The user already has subtitles: use their SRT.
- **Editing**: Node 18+ and ffmpeg/ffprobe in a folder you can run commands in (Claude Code, or Claude Desktop with a local folder). Run the scripts from this skill's folder or copy `scripts/` next to the video. Loaded from the TTSForFree connector (Skills over MCP)? Read every file in `scripts/` and save it unchanged into a `scripts/` folder next to the video first (all scripts need `lib.mjs`).
- **No command line** (claude.ai chat): do the thinking parts (cut list, subtitles, titles, Shorts picks) and hand them over for CapCut or the TTSForFree browser tools. Chat uploads are limited to about 30 MB, so never ask for the video itself there: work from the SRT. See `references/no-app.md`.

## Check the environment first

Do this before asking for files, so the user does not approve work that cannot be finished. Where you can run commands:

```bash
node -v; ffmpeg -version | head -1; nproc
for u in https://cdn.ttsforfree.com https://api.ttsforfree.com; do curl -sS -o /dev/null -m 10 -w "$u %{http_code}\n" "$u"; done
```

Any code from 200 to 499 means the site is reachable (404 is normal here). `000`, "Could not resolve host" or a tunnel / proxy 403 means this environment blocks it. The skill needs `ttsforfree.com`, `*.ttsforfree.com` (voices, files), `*.r2.cloudflarestorage.com` (uploads).

**Something blocked? Offer the fix yourself, right away, in the user's language.** Do not wait for them to ask and do not fall back to a silent video or a robot voice.

- **You have a tool that edits this environment** (Claude Code in the cloud, e.g. `update_environment`): say in one sentence which domains are missing and why, then call it with only the exact hosts that failed (`cdn.ttsforfree.com`, `api.ttsforfree.com`; for an upload, the host in `upload_url`; such tools refuse wildcards). The user only approves the card, then you try again. Once the scripts run, offer once to save the setup (npm packages, ffmpeg) as the environment's setup script, so the next session starts ready.
- **claude.ai chat, including the free plan** (no such tool, only the user can change it): give these steps. 1) claude.ai → Settings → Capabilities. 2) Turn on "Allow network egress". 3) Under "Additional allowed domains" add, one at a time: `ttsforfree.com`, `*.ttsforfree.com`, `*.r2.cloudflarestorage.com`. 4) Open a **new chat** and paste the message you write for them (idea, style, language and voice already chosen), so nothing has to be repeated. Steps with pictures: https://ttsforfree.com/en/claude-tts-connector/#network-allowlist
- **Claude Code in the cloud without that tool**: environment menu → Edit → Network access → Allowed domains, same list.
- **The user's own computer**: nothing to allow. If Node 18+ or ffmpeg is missing, offer the install command for their system.

List the domains by name; do not send people to "All domains" as the first choice, it opens the sandbox to every site. Only if added domains are still blocked in a new chat, mention it with that warning and let them decide.

A Node script fails to connect while `curl` works? Run `export NODE_USE_ENV_PROXY=1` first (Node 22.21+ / 24+).

The user cannot or does not want to change anything: do the thinking parts and follow `references/no-app.md`.

## Workflow

1. **Ask once** (one question with choices): what the video is for (YouTube, Shorts/TikTok, course, client), what to do (tighten, subtitles, titles/chapters, Shorts, fix a line, CapCut hand-off, narrate a silent video), the subtitle language, and whether to keep the user's voice or replace it with an AI voice.
2. **Transcript**: get the SRT (above), then read it with `node scripts/transcript.mjs video.srt`. It numbers every line and shows the pauses between lines.
3. **Cut list** (tighten):
   - `node scripts/silences.mjs video.mp4` → `work/silences.json` (pauses ≥ 0.7 s; `--noise -30` for noisy rooms).
   - From the transcript, find retakes (the same sentence said twice: keep the LAST, best take), false starts, fumbles, "um/uh" lines, off-topic chatter, and the dead air at the start and end.
   - Write `work/cuts.json`: `{"remove":[{"from":"0:12.4","to":"0:15.0","why":"retake of #4"}],"silences":{"file":"work/silences.json","keep":0.3}}`. Cut on line boundaries from the SRT, never mid-word.
   - `node scripts/cut.mjs video.mp4 --cuts work/cuts.json --srt video.srt --dry-run` and **show the cut list to the user**. Only after their OK:
   - `node scripts/cut.mjs video.mp4 --cuts work/cuts.json --srt video.srt` → `out/edited.mp4` + `out/edited.srt` (subtitles re-timed to the cut).
4. **Volume**: `node scripts/loudness.mjs out/edited.mp4` (−14 LUFS, the YouTube/TikTok level; add `--denoise` for room hiss).
5. **Subtitles**: fix spelling and names in the SRT first (keep the timestamps), then either deliver the `.srt` (YouTube: upload as a subtitle track, best for search) or burn them in: `node scripts/subtitles.mjs out/edited.loud.mp4 out/edited.srt --style youtube --font "Noto Sans"`.
6. **Title, description, chapters** from the edited SRT: follow `references/youtube.md`.
7. **Fix one sentence** without re-shooting: find the line's start/end in the SRT, voice the corrected sentence with `text_to_speech` (the user's cloned voice from `list_my_custom_voices` if they have one, otherwise the closest voice), download the MP3, then `node scripts/replace-line.mjs out/edited.mp4 --from 1:02.4 --to 1:05.1 --audio work/fix.mp3`. Tell the user which line changed.
8. **Shorts**: pick 3–5 moments with `references/shorts.md`, show the picks (time, hook line, why), then `node scripts/shorts.mjs video.mp4 --list work/shorts.json --srt video.srt` → `out/shorts/*.mp4` (1080×1920, big captions).
9. **CapCut hand-off**: `node scripts/capcut.mjs video.mp4 --cuts work/cuts.json --srt video.srt --edited out/edited.mp4` → `out/capcut/` (cut list from the end backwards, SRTs, README). See `references/capcut.md`.
10. **Deliver**: file paths, old → new length, what was cut, the titles/chapters, and the TTSForFree credits used. Offer `localize_video` (dub into other languages) and `publish_video` (YouTube/X) if the connector is there; offer once.

## Silent video: narrate it (the voice drives the edit)

For a screen recording, a demo, B-roll or a silent clip from an animation tool. No transcript needed.

1. `node scripts/scenes.mjs video.mp4` → `work/scenes/scenes.json`, one still per scene and `work/scenes/sheet.jpg`.
   **Look at the sheet and the stills** before writing anything: buttons, numbers and names in the script must match the screen.
2. **Beats**: one beat = one scene, or a few short neighbouring scenes merged = one line. Follow `references/narration.md`
   (first line: the result or a number, ≤ 12 words; describe what is on screen now; 2.5-3 words per second).
   A scene can be sped up to 1.6x, so a 10 s scene takes at most ~6 s of speech; a line longer than its scene holds the last frame.
   Show the beats as a table (scene, time, line) and wait for the user's OK.
3. **Voice** (say the cost: characters × credits per character, Gemini 8, Azure 0.5): `multi_voice_to_speech` with one
   segment per beat, `pause_after_ms: 0`, one voice → `get_job_detail` → each segment's `audio_url`.
4. Write `work/beats.json` (`[{"start": 0, "end": 22.8, "text": "...", "audio": "<segment audio_url>"}]`) and run
   `node scripts/narrate.mjs video.mp4 --beats work/beats.json --out out/narrated.mp4 --font "Noto Sans"`
   → video + `out/narrated.srt` (timed to the voice) + `out/narrated.voice.m4a`. `--subtitles none` for a clean video.
5. **Check**: `node scripts/silences.mjs out/narrated.mp4 --min 1 --noise -40` should find only the end; look at 3-4 stills.
   To change one line, re-voice that segment only (`text_to_speech`) and re-run `narrate.mjs` with the new URL.
6. More languages: write the beats natively in each language (same scenes), voice them and run `narrate.mjs` again, or
   dub the finished video with `localize_video` (one call, all languages).

## AI voice instead of the user's voice

When the user dislikes their voice or the room was noisy: tidy the SRT into clean sentences (remove fillers, keep each timestamp), show it, then `srt_to_speech` with the chosen voice (cues keep their timing; speed auto-fits), and mux with the commands it returns in `video_merge` (or mute the original track). Show the credit estimate first.

## Rules

- Always show the cut list (and Shorts picks) before rendering; the user decides.
- Cut at the end of a line / start of the next, keep ~0.15 s of breath; never cut inside a word.
- Never invent words in subtitles; only fix spelling, names and punctuation. Keep timestamps.
- Credits are real money: say the estimate before `transcribe_media`, `text_to_speech` or `srt_to_speech` on long files.
- Do not clone or imitate someone else's voice; replace a voice only with the user's own clone or a stock voice.
- Music: only files the user supplies (no copyrighted tracks).
