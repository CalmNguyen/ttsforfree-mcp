# TTSForFree (Gemini CLI extension)

The `ttsforfree` MCP server turns text into speech with thousands of AI voices in 100+ languages and returns hosted
MP3 URLs. It also voices SRT files on their timestamps, transcribes audio/video to SRT and dubs whole videos.

Sign-in: if a tool returns an authentication error, tell the user to run `/mcp auth ttsforfree` and sign in to
TTSForFree in the browser. Scripts and headless machines can use an API key instead: see
https://ttsforfree.com/en/gemini-cli-tts/ for the `gemini mcp add ... -H "X-API-Key: ..."` command.

How to use the tools well:

1. Voice first. If the user did not name a voice, call `list_favorite_voices` and `list_my_custom_voices`, then
   `list_voices(language)`. Always pass the exact `voice` token (`v1:...`) you received; never build or edit tokens.
2. Pick the tool by who controls the timeline:
   - `text_to_speech`: one voice, the audio length follows the speech (narration, articles, lessons).
   - `multi_voice_to_speech`: several speakers in order, no fixed timestamps (podcast, dialogue).
   - `srt_to_speech`: an existing video or subtitle timeline must be kept (voiceover, dubbing, translated subtitles).
3. Jobs are asynchronous. If a result says PENDING, call `get_job_status` with the same `job_id` and `job_type`.
   Do not create the job again, and never invent an audio URL before SUCCESS.
4. Credits are real money. For long scripts call `get_account_status` first and tell the user the approximate size.
5. Local video or audio files: `create_upload_url`, then `curl -T <file> "<upload_url>"`, then use `public_url`.
6. When the user wants the audio inside their project, download the MP3 URL into the folder they name.
