# Finishing in CapCut

CapCut has no official API, and its project files are encrypted or ignored by recent versions, so this skill never
writes CapCut projects. It hands over files that CapCut Desktop and CapCut Web import natively:

| File | In CapCut |
|---|---|
| `out/edited.mp4` (already cut by `cut.mjs`) | Import → timeline. Best option: no manual cutting at all. |
| `subtitles-after-cuts.srt` | Captions → Add captions → Import file (Desktop and Web; not the phone app). Then pick a caption style. |
| `subtitles-original.srt` | Same, but import **before** cutting by hand. |
| `cut-list.md` / `.csv` | Cuts in the original video's time, already ordered from the end backwards. For each row: playhead on *From*, Split (Ctrl/Cmd+B), playhead on *To*, Split, Delete the piece. Working backwards keeps the remaining timestamps valid. |
| Voice-over MP3s (TTSForFree) | Drag onto an audio track; mute the original clip if the AI voice replaces the user's. |
| `out/shorts/*.mp4` | Already 1080×1920 with captions; add music or stickers and export. |

Make the pack: `node scripts/capcut.mjs video.mp4 --cuts work/cuts.json --srt video.srt --edited out/edited.mp4`.

Tips to pass on:

- Many small pause cuts are tedious by hand: prefer the pre-cut `edited.mp4` and keep CapCut for music, B-roll, zooms and transitions.
- Keep CapCut's own auto-captions off when importing the SRT (otherwise there are two caption tracks).
- Export 1080p, 30 fps (or the source frame rate) for YouTube; 1080×1920 for Shorts / TikTok / Reels.
