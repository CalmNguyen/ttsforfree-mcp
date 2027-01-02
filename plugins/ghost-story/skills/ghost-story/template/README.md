# Ghost Story template

```bash
npm install
npx remotion still src/index.ts places out/places.png        # all places
npx remotion still src/index.ts cast out/cast.png            # all characters
node scripts/series.mjs draw 3                               # ideas for an episode that differs from the last ones
node scripts/check.mjs story.json                            # finds mistakes, says length and cost
npx remotion still src/index.ts en-sheet out/sheet.png       # the whole film on one picture
TTSFORFREE_API_KEY=your-key node scripts/voice.mjs story.json en
npx remotion render src/index.ts en out/story.mp4            # 16:9
npx remotion render src/index.ts en-tall out/story-tall.mp4  # 9:16
node scripts/finish.mjs story.json en out/story.mp4          # sound at -14 LUFS and subtitles: out/story.final.mp4, out/story.srt
```

No API key? Use the TTSForFree connector in Claude: `multi_voice_to_speech` (one segment per line, `pause_after_ms: 0`), save the answer of
`get_job_detail` as `job.json`, then `node scripts/audio.mjs story.json en job.json`.

Edit `story.json` to make a new film (`../references/schema.md`). The example, "Ten bowls of porridge", is adapted from a folk motif told in many
countries of Asia, in English (`en`) and Vietnamese (`vi`). Without voices it still renders, with timing guessed from the words.
Get an API key at https://ttsforfree.com/en/profile/ (API credentials). Voices: TTSForFree · https://ttsforfree.com
