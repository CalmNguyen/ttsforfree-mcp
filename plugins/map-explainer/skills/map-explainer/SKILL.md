---
name: map-explainer
description: Make a narrated, animated map explainer video (16:9 MP4) about history, geopolitics or the news, e.g. "Why did Russia invade Ukraine?", "How did the Cold War end?", or a client's documentary script. Researches and writes a sourced, neutral script, voices it with TTSForFree, lays the story out as map scenes (countries, arcs, strikes, pins) and overlays (timelines, stats, quotes, two-sides cards), and renders it with Remotion with burned-in captions plus an .srt file. Use when the user asks for a history / geopolitics / news explainer, a documentary-style video with maps, or a video from a script about countries and events.
---

# Map explainer video

Idea or script → sourced script → `stories/<slug>.json` → TTSForFree narration → Remotion render.
Every map is real geography (Natural Earth, internationally recognised borders), every frame is drawn in code,
so a re-render after an edit costs nothing.

## Needs

- **TTSForFree** for the narration: the TTSForFree connector in Claude (`https://api.ttsforfree.com/mcp`), or an API key from ttsforfree.com/en/profile (env `TTSFORFREE_API_KEY`).
- **Rendering**: Node 18+, ffmpeg/ffprobe and a folder you can run commands in (Claude Code, Claude Desktop with a local folder, or the user's own terminal). Without code execution, deliver `stories/<slug>.json` + the audio list and the commands from step 6.

## Check the environment first

Do this before the script, so the user does not approve work that cannot be rendered. Where you can run commands:

```bash
node -v; ffmpeg -version | head -1; nproc
for u in https://cdn.ttsforfree.com https://api.ttsforfree.com https://remotion.media; do curl -sS -o /dev/null -m 10 -w "$u %{http_code}\n" "$u"; done
```

Any code from 200 to 499 means the site is reachable (404 is normal here). `000`, "Could not resolve host" or a tunnel / proxy 403 means this environment blocks it. The skill needs `ttsforfree.com`, `*.ttsforfree.com` (voices, files), `*.r2.cloudflarestorage.com` (uploads), `remotion.media` (the browser Remotion renders with).

**Something blocked? Offer the fix yourself, right away, in the user's language.** Do not wait for them to ask and do not fall back to a silent video or a robot voice.

- **You have a tool that edits this environment** (Claude Code in the cloud, e.g. `update_environment`): say in one sentence which domains are missing and why, then call it with only the exact hosts that failed (`cdn.ttsforfree.com`, `api.ttsforfree.com`, `remotion.media`; for an upload, the host in `upload_url`; such tools refuse wildcards). The user only approves the card, then you try again. Once a render works, offer once to save the setup (npm packages, ffmpeg) as the environment's setup script, so the next session starts ready.
- **claude.ai chat, including the free plan** (no such tool, only the user can change it): give these steps. 1) claude.ai → Settings → Capabilities. 2) Turn on "Allow network egress". 3) Under "Additional allowed domains" add, one at a time: `ttsforfree.com`, `*.ttsforfree.com`, `*.r2.cloudflarestorage.com`, `remotion.media`. 4) Open a **new chat** and paste the message you write for them (idea, style, language and voice already chosen), so nothing has to be repeated. Steps with pictures: https://ttsforfree.com/en/claude-tts-connector/#network-allowlist
- **Claude Code in the cloud without that tool**: environment menu → Edit → Network access → Allowed domains, same list.
- **The user's own computer**: nothing to allow. If Node 18+ or ffmpeg is missing, offer the install command for their system.

List the domains by name; do not send people to "All domains" as the first choice, it opens the sandbox to every site. Only if added domains are still blocked in a new chat, mention it with that warning and let them decide.

Only `remotion.media` blocked, but a Chromium is installed (`ls /opt/pw-browsers/chromium; which chromium google-chrome`)? No change needed: add `--browser-executable=<path>` to every `npx remotion` command.

A Node script fails to connect while `curl` works? Run `export NODE_USE_ENV_PROXY=1` first (Node 22.21+ / 24+).

The user cannot or does not want to change anything: make the voice through the connector, then hand over the story file, the audio links and the commands to render on their own computer.

## Pick the style first

If the user has not named a style, ask once before writing the script, and give the render time with each choice:

| Style | Skill | Render time per minute of video* |
|---|---|---|
| Stick figures (9:16) | `stickman-short` | about 1 min |
| Animated maps: history, news (16:9) | `map-explainer` | about 3 min |
| 2D cartoon stories with characters who talk (16:9 or 9:16) | `cartoon-story` | about 4 min |
| 2D ghost stories: a narrator, dialogue, night sounds (16:9 or 9:16) | `ghost-story` | about 3 min |
| 2D monster vs guardian fights (9:16) | `monster-vs-guardian` | about 5 min |
| Blocky 3D characters (9:16 or 16:9) | `blocky-story` | about 25 min, draft about 8 min |
| The user's own recording: cuts, AI voice, subtitles | `video-edit` | no animation to render |

*Measured on a 4-core machine without a GPU. Rendering runs on the user's computer and costs no credits; only the voice does.

- In a hurry, on an old laptop, or just testing an idea: recommend stick figures.
- 3D chosen: say the render time before starting, and offer a draft or a shorter video (15-30 s).
- Skill missing? Download pages: ttsforfree.com/en/ + `stickman-animation-video`, `map-explainer-video`, `horror-animation-maker`, `blocky-story-video`, `edit-video-with-claude`.

## Workflow

1. **Topic and angle.** Ask (one question with choices): topic, length (3, 5 or 8 minutes), language, and whether the user has a script. For news topics, say the date the video will be "updated" to.
2. **Research.** Anything after your knowledge cutoff, or "latest", must be searched first. Collect dates, numbers and who said what, with sources. Follow `references/editorial.md`: attribute claims, give both sides on contested issues, never present a prediction as fact.
3. **Script.** 12–18 sections, 25–60 words each (~150 words per minute). Section 1 = hook + title card; last section = one-line takeaway + `end` card. Show the script and the source list to the user before voicing.
4. **Story file.** Write `template/stories/<slug>.json` following `references/schema.md`: per section the narration `text`, an optional `map` (focus, zoom, country colors, labels, pins, arcs), an optional `overlay` (title, headline, cards, timeline, stats, quote, versus, end) and an optional date `chip`. Alternate map scenes and overlay scenes; never keep the same picture for more than ~25 seconds.
5. **Voice** (show the credit estimate first: characters × voice rate; Gemini voices are 8 credits/character):
   - Connector: call `text_to_speech` once per section with the same voice, in order, and write the `audio_url`s to `stories/<slug>.audio.json` (a JSON array).
   - API key: `TTSFORFREE_API_KEY=... node tools/voice.mjs <slug>` (set `voice` and `lang` in the story).
6. **Build + render** (in `template/`):
   ```bash
   npm install                                  # also builds src/map-data.json
   node tools/build-story.mjs <slug>            # joins audio, times every scene and caption
   npx remotion still src/index.ts Explainer out/check.png --props=out/props-<slug>.json --frame=300
   npx remotion render src/index.ts Explainer out/<slug>.mp4 --props=out/props-<slug>.json
   ```
   Check a few stills (one per scene type) before the full render: labels overlapping, a zoom that is too far out (a small territory like Gaza needs zoom ≈ 80), text too long for a card.
7. **Thumbnail**: a one-section story with a map and a `thumb` overlay (2–3 big words, a kicker, no photos of real people), rendered as a still.
8. **Deliver** the MP4, the thumbnail, `out/<slug>.en.srt`, the credits used, the source list, and 2–3 title ideas.

## Style (what clients liked)

- **Vary the picture**: at most 2 map sections in a row, and at least a third of sections non-map (`crowd`, `archive`, `newspaper`, `document`, `table`, `feature`, `stats`, `versus`, `timeline`).
- **Flags for the two sides** of a conflict (`flag:ua`, `flag:ru`) instead of plain blue/red.
- **Open with a hook** (`crowd` + 2–3 words, or a "Imagine…" question), then the title card.
- **Quotes from real people**: `archive` scene with their photo, tag "RECONSTRUCTED AUDIO" (in the video's language), a *different* narration voice and `audioFilter: "interview"`. Prefer the speaker's language (e.g. Ukrainian) with the translation on screen. Never imitate or clone a real person's voice.
- **Elections / big news**: `newspaper`. **Decrees, treaties, essays**: `document`. **Summits**: `table`.
- **Chapter titles** from the script are shown as `title` cards, not read aloud.

## Client videos

- Narrate in the client's language and caption in another with `lines` ([{ vi, en }]).
- Put the client's logo, book cover and portraits in `public/<client>/`; set `brand` in the props; `end` with `credit: false`.
- Reuse the narration clips of unchanged sections when the client edits the script (only re-voice changed sections).
- Deliver a watermarked 720p preview first (`tools/preview.sh out/<slug>.mp4`), the clean 1080p + .srt after payment.

## Rules

- Country colors use ISO 3166 numeric codes ("804" Ukraine, "643" Russia, "840" USA…) or groups (`@NATO2024`, `@USSR`, `@EU`…).
- Crimea is drawn as part of Ukraine (UNGA resolution 68/262). Do not change borders to "de facto" lines.
- Spell names the way the people concerned do (Kyiv, Odesa) and keep captions identical to the narration.
- No logos or flags of organisations; use text cards. No real photos unless the user supplies them.
- If the user asks for a loaded framing ("barbaric", "will certainly be removed"), keep the facts and the strongest sourced evidence, but write it as attributed claims and let viewers judge. Say so to the user.
