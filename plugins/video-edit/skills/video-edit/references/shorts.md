# Picking Shorts from a long video

Read the whole transcript, then pick 3–5 moments that work **with no context**:

1. **Hook in the first 2 seconds**: the clip starts on a strong line (a surprising claim, a question, a number, a "most people get this wrong"). Never start on "so", "and", "as I said".
2. **One complete idea**: a tip, a story with a payoff, a mini how-to, a hot take with its reason. It ends on the payoff, not mid-thought.
3. **Length**: 20–60 s (up to 3 min is allowed on YouTube Shorts, but under 60 s performs best). Trim the lead-in and the tail.
4. **Stands alone**: no "as you saw earlier", no pointing at something off screen.
5. **Variety**: different topics, not 5 clips of the same point.

For each pick show: `from–to`, length, the hook line (quoted from the transcript), why it works, and a title (≤ 50 characters).
Then write `work/shorts.json`:

```json
[{ "from": "3:10.2", "to": "3:58.0", "title": "why most diets fail", "mode": "crop", "x": 0.5 }]
```

- `mode: "crop"` for one person talking (set `x` to where the face is: 0.3 if they sit left of centre).
- `mode: "blur"` for screen recordings, slides, two people side by side or anything that must stay fully visible.
- Snap `from` to the start of a subtitle line and `to` to the end of one.

Render: `node scripts/shorts.mjs video.mp4 --list work/shorts.json --srt video.srt`. Check the first frame of each
(`ffmpeg -ss 1 -i out/shorts/01-….mp4 -frames:v 1 work/check.jpg`) to make sure the face is in the frame.

Captions are big, bold and short (16 characters per chunk), placed in the lower third above the app buttons.
Suggest a pinned comment or caption text and 3–5 hashtags per Short.
