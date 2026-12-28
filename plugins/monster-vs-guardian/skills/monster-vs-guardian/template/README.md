# Monster vs Guardian template

```bash
npm install
npx remotion still src/index.ts cast out/cast.png --props='{"region":"vietnam"}'   # see the characters of one set
TTSFORFREE_API_KEY=your-key node scripts/voice.mjs story.json                        # voices every shot with TTSForFree
npx remotion studio src/index.ts                                                     # preview, or:
npx remotion render src/index.ts story out/draft.mp4 --scale=0.5
npx remotion render src/index.ts story out/story.mp4
```

No API key? Use the TTSForFree connector in Claude: `multi_voice_to_speech` (one segment per shot, `pause_after_ms: 0`),
save the answer of `get_job_detail` as `job.json`, then `node scripts/audio.mjs story.json job.json`.

Edit `story.json` to make a new film (fields: `../references/schema.md`, characters: `../references/characters.md`).
The example is "Dracula hunts you, Saint Giong of Vietnam saves you". Without voice clips it still renders, with timing guessed from the text.
Get an API key at https://ttsforfree.com/en/profile/ (API credentials). Voice: TTSForFree · https://ttsforfree.com
