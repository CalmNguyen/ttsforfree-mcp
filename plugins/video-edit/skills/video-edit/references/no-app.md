# Editing without installing anything (claude.ai chat)

Claude chat can't run ffmpeg on the user's video, and a chat upload is limited to about 30 MB, which most videos exceed.
Google Drive does not help either: the Drive connector reads documents, PDFs and images, not video.
What every edit needs first is the **transcript**, and that never needs the video in the chat:

1. The user uploads the video on **https://ttsforfree.com/en/video-to-srt/** (large files are fine there) and either
   - downloads the `.srt` and attaches it to the chat (a few KB), or
   - copies the file link from the result and pastes it: with the TTSForFree connector, `transcribe_media` accepts that link.
2. From the SRT, Claude does the thinking parts in the chat:
   - **Cut list**: every retake, fumble and long pause with from/to times and a reason, listed from the end of the video backwards.
   - **Clean subtitles**: corrected `.srt` (names, spelling, punctuation), and a re-timed one after the cuts if the user cuts first.
   - **Title, description, chapters** (`references/youtube.md`).
   - **Shorts picks** (`references/shorts.md`) with exact times.
   - **AI voice-over** with `srt_to_speech` or `text_to_speech` (MP3 links).
3. The user applies them with free tools, no install:
   - **CapCut Desktop / Web**: cut list + `Captions > Add captions > Import file` for the SRT (`references/capcut.md`).
   - **TTSForFree browser tools** (run in the browser, the file never leaves the computer):
     trim https://ttsforfree.com/en/trim-video/, burn subtitles https://ttsforfree.com/en/add-subtitles-to-video/,
     replace or add audio https://ttsforfree.com/en/add-audio-to-video/, compress https://ttsforfree.com/en/compress-video/.

If the user wants Claude to do the cutting itself, they need Claude Code or Claude Desktop with a local folder
(free to install) plus Node and ffmpeg; the scripts in this skill then do everything in one go.

When the chat has no file creation, write the SRT and the cut list as code blocks the user can copy into a `.srt` / `.txt` file.
