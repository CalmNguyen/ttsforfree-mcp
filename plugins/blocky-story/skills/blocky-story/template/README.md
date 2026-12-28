# Blocky 3D Story template

```bash
npm install
TTSFORFREE_API_KEY=your-key node scripts/voice.mjs story.json     # voices every shot with TTSForFree
npx remotion studio src/index.ts                                  # preview, or:
npx remotion render src/index.ts draft out/draft.mp4              # quick look: 3D at half size, about 3x faster
npx remotion render src/index.ts story out/story.mp4              # final; add --gl=swangle on a server without GPU
```

No API key? Use the TTSForFree connector in Claude: `multi_voice_to_speech` (one segment per shot,
`pause_after_ms: 0`) → `get_job_detail` → put the segment URLs in `urls.txt` → `node scripts/audio.mjs story.json urls.txt`.

Edit `story.json` to make a new video (fields: `../references/schema.md`). The example is
"In this world, every thank you adds a floor to your house". A longer one with a spiral staircase, fog and clouds:
`cp examples/fail-stairs.json story.json`.
Get an API key at https://ttsforfree.com/en/profile/ (API credentials). Voice: TTSForFree · https://ttsforfree.com
