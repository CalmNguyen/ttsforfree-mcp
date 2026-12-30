# stories/<slug>.json

```jsonc
{
  "title": "Why Did Russia Invade Ukraine?",
  "lang": "en",                       // voice language (tools/voice.mjs)
  "voice": "<name exactly as in the Voice Library>",
  "gap": 0.5,                          // optional pause between sections (s)
  "sections": [ Section, ... ]
}
```

## Section

| field | meaning |
|---|---|
| `text` | narration for this section (also the captions) |
| `chip` | date tag top-left, inherited by later sections; `""` hides it |
| `map` | map state from this section on (inherited until another section sets one) |
| `overlay` | what is drawn over the map for this section only |
| `lines` | instead of `text`: [{ vi, en }] pairs — narrated in one language (vi), captioned in another (en); each caption is timed by its narrated sentence |
| `audioFilter` | `"interview"`: band-limited, compressed, like a recorded phone/TV interview (for reconstructed quotes) |

## map

```jsonc
{
  "focus": [lon, lat] | "world",
  "zoom": 1,            // 1 = whole world, ~2.5 Europe, ~5 Ukraine, ~10 Crimea, ~80 Gaza
  "colors": { "804": "ua", "643": "red", "@NATO2024": "navy", "275": "#15803d" },
  "labels": [{ "at": [lon, lat], "text": "UKRAINE", "color": "gold", "size": 30 }],
  "pins":   [{ "at": [lon, lat], "text": "Kyiv", "color": "gold", "left": true }],
  "arcs":   [{ "from": [lon, lat], "to": [lon, lat], "kind": "strike" | "link" | "move", "color": "red" }]
}
```

Palette keys: red, blue, navy, sky, ua, gold, gray, green, purple, orange, teal, rose (or any hex).
Flag fills: `"804": "flag:ua"` (blue/yellow) and `"643": "flag:ru"` (white/blue/red). Use them for the two sides of a war.
Groups: NATO1949, NATO1997, NATO2024, USSR, WARSAW, EU.
`strike` arcs end with an impact flash, `link` arcs are gold connections, `move` arcs show troop or people movement.

## overlay kinds

- `title` { kicker, text, sub }: opening card (dims the map)
- `headline` { text, sub, color }: big line over the map (map stays bright)
- `cards` { title, items: [{ head, body, color }] }: 2–4 items work best
- `timeline` { title, events: [{ year, label, color }] }: 3–5 events
- `stats` { title, items: [{ value, label, color }], note }: put the source in `note`
- `quote` { text, by }: only exact, sourced quotes
- `versus` { title, left: { head, body, color }, right: {…} }: two sides of a dispute
- `end` { text, sub }: closing card with the TTSForFree credit
- `thumb` { text, sub, kicker, color, align, size }: YouTube thumbnail. Make a story with one 10 s section (map + thumb), build props by hand, then
  `npx remotion still src/index.ts Explainer out/thumb.png --props=<file> --frame=120 --scale=0.6667` (1280×720)

### Documentary scenes (use them so the video is not "map, map, map")
- `archive` { image, tag, quote, sub }: black-and-white photo with film grain, vignette and slow zoom; red tag top-left (e.g. "RECONSTRUCTED AUDIO · 23/02/2022"); the quote in italics above the captions. Pair it with `audioFilter: "interview"` and a different voice.
- `newspaper` { headline, mark, big, date, sub, papers }: two generic newspaper sheets (no real mastheads), the `mark` word highlighted, a big number, confetti and a cheering crowd. For elections and big news. `papers` = the two generic mastheads in the video language (default "THE BULLETIN", "WORLD NEWS"; Vietnamese: ["BẢN TIN", "THỜI SỰ"]).
- `document` { title, lines, date, stamp }: paper decree/article with a red stamp that slams in. For laws, decrees, treaties, essays.
- `table` { label, sub }: the long-table meeting room. For summits and talks.
- `crowd` { words, title }: cheering silhouettes with 2–3 big words. For openings and "the people" moments.
- `feature` { images: [{ src, round }], kicker, text, sub, note }: up to 2 images (book cover, portrait) next to a title. Images go in `public/`.
- `headline` also takes `avatar` (round portrait next to the title) for "according to …" lines.
- `end` takes `credit: false` to hide the TTSForFree line (client videos).

## Composition props (out/props-<slug>.json)
Add after `build-story.mjs`:
- `brand`: { logo, name, short } — logo + name faint in the centre and logo + short name top-right, for the whole video (anti-copy branding for clients).
- `watermark`: big diagonal text (or use `tools/preview.sh` on the final MP4 to make a 720p preview).
