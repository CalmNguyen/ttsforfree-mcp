# Family story template

```bash
npm install
node scripts/audio.mjs story/sunday-call.json          # draft timing without a voice (free)
node scripts/look.mjs sunday-call                      # pictures of every shot -> out/look/sunday-call/
TTSFORFREE_API_KEY=your-key node scripts/voice.mjs story/sunday-call.json   # real voices
npx remotion render src/index.ts sunday-call-draft out/sunday-call-draft.mp4
npx remotion render src/index.ts sunday-call out/sunday-call.mp4             # server without a GPU: add --gl=swangle --concurrency=2
node scripts/finish.mjs sunday-call                    # loudness + subtitles
```

No API key? Use the TTSForFree connector in Claude (see `../SKILL.md`, step 6).
Story: `story/<id>.json` · pictures: `src/shots/<id>.ts` · engine: `src/engine/`.
The two music beds are original and free to use in your videos. Voice: TTSForFree · https://ttsforfree.com
