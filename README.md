# TTSForFree MCP server

Text-to-speech, multi-voice podcasts, subtitle voiceovers, transcription and video dubbing for Claude and any
other MCP client. Thousands of AI voices in 100+ languages, returned as hosted MP3 URLs.

**[➕ Add to Claude](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=TTSForFree&connectorUrl=https%3A%2F%2Fapi.ttsforfree.com%2Fmcp)** · **[Install in VS Code](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522ttsforfree%2522%252C%2522type%2522%253A%2522http%2522%252C%2522url%2522%253A%2522https%253A%252F%252Fapi.ttsforfree.com%252Fmcp%2522%257D)** · **[Add to Cursor](cursor://anysphere.cursor-deeplink/mcp/install?name=ttsforfree&config=eyJ1cmwiOiJodHRwczovL2FwaS50dHNmb3JmcmVlLmNvbS9tY3AifQ%3D%3D)** · [Gemini CLI extension](#gemini-cli) · [Claude Code plugin](#claude-code-plugin-mcp--skills)

- **Server URL:** `https://api.ttsforfree.com/mcp` (Streamable HTTP, remote, nothing to install)
- **Sign-in:** OAuth. Click *Connect* and sign in to TTSForFree. No API key needed. An API key (`X-API-Key` header) also
  works for scripts and agents.
- **Registry:** [`io.github.CalmNguyen/ttsforfree`](https://registry.modelcontextprotocol.io/v0/servers?search=io.github.CalmNguyen/ttsforfree)
- **Glama:** [TTSForFree MCP connector](https://glama.ai/mcp/connectors/io.github.CalmNguyen/ttsforfree): browse the tools,
  check the quality score and try the server online in the [MCP Inspector](https://glama.ai/mcp/inspector).
- **Website:** [ttsforfree.com](https://ttsforfree.com/?utm_source=github&utm_medium=readme&utm_campaign=ttsforfree-mcp) · setup guide:
  [ttsforfree.com/en/claude-tts-connector](https://ttsforfree.com/en/claude-tts-connector/?utm_source=github&utm_medium=readme&utm_campaign=ttsforfree-mcp)

A free plan is included. Paid generation uses your TTSForFree credits.

## Connect

### Claude (claude.ai, Desktop, mobile)

**One click:** [Add to Claude](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=TTSForFree&connectorUrl=https%3A%2F%2Fapi.ttsforfree.com%2Fmcp) opens Claude's *Add custom connector* dialog with the name and URL filled in.
Confirm, then click **Connect**, sign in to TTSForFree and allow access.

- Free plan: Claude allows one custom connector.
- Team / Enterprise: an Owner adds it once for the organization with
  [this admin link](https://claude.ai/admin-settings/connectors?modal=add-custom-connector&connectorName=TTSForFree&connectorUrl=https%3A%2F%2Fapi.ttsforfree.com%2Fmcp); members then click **Connect**.

Manual setup, if the link does not open:

1. **Settings → Connectors → Add custom connector**
2. URL: `https://api.ttsforfree.com/mcp`
3. Click **Connect**, sign in to TTSForFree and allow access.

### Claude Code

#### Claude Code plugin (MCP + skills)

This repository is also a Claude Code plugin marketplace. The `ttsforfree` plugin adds the MCP connector and the
`ttsforfree` skill (voice choice, SRT timing and ffmpeg merge rules), so Claude knows how to use the tools well.

```bash
claude plugin marketplace add CalmNguyen/ttsforfree-mcp
claude plugin install ttsforfree@ttsforfree
```

Then run `/mcp` → `plugin:ttsforfree:ttsforfree` → **Authenticate**. Optional: `claude plugin install stickman-short@ttsforfree`
adds a skill that turns an idea into a narrated stick-figure Short (9:16 MP4) rendered with Remotion, and
`claude plugin install blocky-story@ttsforfree` one for narrated 3D animation videos (Three.js + Remotion); see the
[Claude 3D animation skill](plugins/blocky-story/README.md) (`npx skills add CalmNguyen/ttsforfree-mcp --skill blocky-story`).
`claude plugin install family-story@ttsforfree` adds the [Claude animation skill for 3D family films](plugins/family-story/README.md):
people who eat, cry and talk, one acted voice per character, and a free draft before you pay for the voices.
`claude plugin install monster-vs-guardian@ttsforfree` adds the [horror animation skill](plugins/monster-vs-guardian/README.md):
a monster hunts you, a guardian saves you, with 180 folklore characters from 70 countries and regions (2D, fast to render).
`claude plugin install map-explainer@ttsforfree` adds a skill for history, geopolitics and news videos with animated maps (16:9),
see [ttsforfree.com/en/map-explainer-video](https://ttsforfree.com/en/map-explainer-video/?utm_source=github&utm_medium=readme&utm_campaign=ttsforfree-mcp).
`claude plugin install video-edit@ttsforfree` adds the [Claude video editing skill](plugins/video-edit/README.md):
cut pauses and retakes, subtitles, chapters, Shorts, CapCut hand-off, and narrate a silent screen recording (the cut follows the voice).

The video skills download your voiceover and the browser they render with, so they first check that the environment can
reach these hosts, and tell you what to allow if it cannot: `ttsforfree.com`, `*.ttsforfree.com`,
`*.r2.cloudflarestorage.com`, `remotion.media`. How to add them in claude.ai and Claude Code:
[network allowlist guide](https://ttsforfree.com/en/claude-tts-connector/#network-allowlist).

#### MCP server only

```bash
claude mcp add --transport http ttsforfree https://api.ttsforfree.com/mcp
```

Then run `/mcp` → `ttsforfree` → **Authenticate**. With an API key instead:

```bash
claude mcp add --transport http ttsforfree https://api.ttsforfree.com/mcp \
  --header "X-API-Key: YOUR_API_KEY"
```

### Cursor, VS Code and other clients

VS Code: [Install in VS Code](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522ttsforfree%2522%252C%2522type%2522%253A%2522http%2522%252C%2522url%2522%253A%2522https%253A%252F%252Fapi.ttsforfree.com%252Fmcp%2522%257D), or run

```bash
code --add-mcp '{"name":"ttsforfree","type":"http","url":"https://api.ttsforfree.com/mcp"}'
```

Cursor: [Add to Cursor](cursor://anysphere.cursor-deeplink/mcp/install?name=ttsforfree&config=eyJ1cmwiOiJodHRwczovL2FwaS50dHNmb3JmcmVlLmNvbS9tY3AifQ%3D%3D) opens Cursor's install dialog. Guide:
[ttsforfree.com/en/cursor-tts](https://ttsforfree.com/en/cursor-tts/?utm_source=github&utm_medium=readme&utm_campaign=ttsforfree-mcp).
VS Code guide: [ttsforfree.com/en/vscode-tts](https://ttsforfree.com/en/vscode-tts/?utm_source=github&utm_medium=readme&utm_campaign=ttsforfree-mcp).

Cursor (manual) and other clients: add this to the client's MCP config.

```json
{
  "mcpServers": {
    "ttsforfree": {
      "url": "https://api.ttsforfree.com/mcp"
    }
  }
}
```

Add `"headers": { "X-API-Key": "YOUR_API_KEY" }` if the client does not support OAuth.
Get an API key at [ttsforfree.com/en/profile](https://ttsforfree.com/en/profile/?utm_source=github&utm_medium=readme&utm_campaign=ttsforfree-mcp).

### Gemini CLI

This repository is a Gemini CLI extension ([`gemini-extension.json`](gemini-extension.json)):

```bash
gemini extensions install https://github.com/CalmNguyen/ttsforfree-mcp
```

Then run `/mcp auth ttsforfree` inside Gemini CLI and sign in to TTSForFree. With an API key instead, see
[ttsforfree.com/en/gemini-cli-tts](https://ttsforfree.com/en/gemini-cli-tts/?utm_source=github&utm_medium=readme&utm_campaign=ttsforfree-mcp).

### Claude API (MCP connector)

```bash
curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "anthropic-beta: mcp-client-2025-11-20" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-opus-5-5",
    "max_tokens": 2048,
    "mcp_servers": [{
      "type": "url",
      "name": "ttsforfree",
      "url": "https://api.ttsforfree.com/mcp",
      "authorization_token": "YOUR_TTSFORFREE_API_KEY"
    }],
    "tools": [{ "type": "mcp_toolset", "mcp_server_name": "ttsforfree" }],
    "messages": [{ "role": "user", "content": "Read this in a warm British voice: Welcome to our channel!" }]
  }'
```

## What you can ask

| Ask Claude | Tools it uses |
|---|---|
| "Read this lesson in a calm British voice from my favorites." | `list_favorite_voices` → `text_to_speech` |
| "Turn this article into a 2-host podcast, one MP3." | `multi_voice_to_speech` → `get_job_detail` |
| "Translate this SRT to Spanish, keep the timestamps, voice it, give me the ffmpeg command." | `srt_to_speech` → `get_job_status` |
| "Transcribe this video into an SRT file." | `create_upload_url` → `transcribe_media` |
| "Dub this video into Vietnamese, Spanish and Japanese for YouTube. Cost first." | `create_upload_url` → `estimate_video_localization` → `localize_video` → `get_localization_status` |
| "Make a 30-second video about why Rome fell. Which style is fastest?" | video skills: stick figures, animated maps, 2D horror fights or blocky 3D |
| "Make me a young male voice that reviews stories, southern Vietnamese accent." | `design_custom_voice` |

Video walkthroughs: [ttsforfree.com/en/claude-tts-connector](https://ttsforfree.com/en/claude-tts-connector/?utm_source=github&utm_medium=readme&utm_campaign=ttsforfree-mcp).

## Tools (33)

| Tool | Type | What it does |
|---|---|---|
| `list_languages` | read | All supported languages and their codes. |
| `list_voices` | read | Search voices by language, gender, provider and keywords ("warm narrator"). |
| `get_voice_details` | read | Persona, use case, accent, styles, preview audio and credit cost of one voice. |
| `list_favorite_voices` | read | The user's favorite voices, in saved order. |
| `list_my_custom_voices` | read | Personal voices from Voice Design / Voice Clone and the remaining quota. |
| `add_favorite_voice` | write | Save a voice to favorites. |
| `remove_favorite_voice` | write | Remove a voice from favorites. |
| `design_custom_voice` | write | Create a new personal voice from a text description. |
| `get_account_status` | read | Plan, remaining credits, per-request limits and API rate limits. |
| `text_to_speech` | job | One text + one voice → MP3 (narration, articles, lessons). |
| `multi_voice_to_speech` | job | Ordered segments with different voices → one MP3 (podcast, dialogue). |
| `srt_to_speech` | job | SRT/WebVTT or timed segments → timeline-aligned MP3 + ffmpeg merge commands. |
| `get_job_status` | read | Poll a job until SUCCESS and get the audio URL. |
| `list_recent_jobs` | read | Recent jobs with audio URLs, to reuse instead of paying twice. |
| `list_history` | read | History of one tool (transcriptions, dubs, SRT translations...), filtered by date. |
| `get_srt_translation` | read | One SRT translation from the history as a ready-to-save SRT file. |
| `get_job_detail` | read | Per-segment audio of a multi-voice/SRT job (for Remotion and captions). |
| `create_upload_url` | write | One-time upload URL for a local video/audio file (PUT, up to 2 GB). |
| `transcribe_media` | job | Video/audio → timestamped SRT (speech-to-text). |
| `get_transcription` | read | Status and SRT of a transcription. |
| `estimate_video_localization` | read | Credit estimate to dub a video into several languages. |
| `localize_video` | job | Dub one video into many languages: audio track + dubbed video per language. |
| `get_localization_status` | read | Progress and results (audio URL for YouTube, dubbed video, SRT) per language. |
| `set_speaker_voices` | write | Multi-speaker dub: give each detected character its own voice, then dubbing continues. |
| `get_speaker_lines` | read | Multi-speaker dub: every line with its detected speaker, to check speaker detection. |
| `set_speaker_lines` | write | Multi-speaker dub: move lines to another speaker or add a character before voicing. |
| `get_localization_lines` | read | Every line of a finished dub with original and translated text and its keep-original flag. |
| `set_keep_original_lines` | write | Pick lines that keep the original voice (demos, songs) and re-render, no new voicing. |
| `ai_keep_original_lines` | write | Let AI pick the lines that should keep the original voice from an instruction. |
| `get_publishing_status` | read | Which platforms (YouTube, X) the user can publish to and which accounts are connected. |
| `publish_video` | write | Post a finished video to the user's YouTube or X account, after the user confirms. |
| `list_published_posts` | read | Recent YouTube / X posts with status and live link. |
| `cancel_scheduled_post` | write | Cancel a scheduled X post before it goes out. |

`job` tools are asynchronous: they return a `job_id`, and the client polls the matching status tool until `SUCCESS`.

**Prompts:** `make_video` (asks which video style you want and shows the render time first), `youtube_multi_language_audio`, `video_voiceover`, `dub_multi_character_video`, `podcast_episode`, `narrate_text`.

## Privacy and data

- OAuth access is scoped to your TTSForFree account and can be revoked any time from your TTSForFree profile
  (Connected apps).
- Text, subtitles and uploaded media are processed only to produce the audio, subtitles or video you asked for.
- Privacy policy: [ttsforfree.com/en/privacy-policy](https://ttsforfree.com/en/privacy-policy/?utm_source=github&utm_medium=readme&utm_campaign=ttsforfree-mcp)

## Support

Open an issue in this repository or contact us via [ttsforfree.com/en/contact](https://ttsforfree.com/en/contact/?utm_source=github&utm_medium=readme&utm_campaign=ttsforfree-mcp).

## Repository layout

| Path | What it is |
|---|---|
| [`server.json`](server.json) | Entry published to the MCP Registry |
| [`docs/directory-listings.md`](docs/directory-listings.md) | Copy for submitting to MCP directories (Glama, Smithery, awesome lists...) |
| [`gemini-extension.json`](gemini-extension.json), [`GEMINI.md`](GEMINI.md) | Gemini CLI extension (MCP server + usage notes) |
| [`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json) | Claude Code plugin marketplace (`ttsforfree`) |
| [`plugins/ttsforfree`](plugins/ttsforfree) | Plugin: MCP connector (`.mcp.json`) + `ttsforfree` skill |
| [`plugins/stickman-short`](plugins/stickman-short) | Plugin: `stickman-short` skill (Remotion template) |
| [`plugins/cartoon-story`](plugins/cartoon-story) | Plugin: `cartoon-story` 2D cartoon film skill (2D canvas + Remotion template), [README](plugins/cartoon-story/README.md) |
| [`plugins/ghost-story`](plugins/ghost-story) | Plugin: `ghost-story` narrated 2D ghost story film skill (2D canvas + Remotion template), [README](plugins/ghost-story/README.md) |
| [`plugins/map-explainer`](plugins/map-explainer) | Plugin: `map-explainer` animated map video skill (Remotion template) |
| [`plugins/video-edit`](plugins/video-edit) | Plugin: `video-edit` Claude video editing skill (ffmpeg + Node scripts), [README](plugins/video-edit/README.md) |
| [`plugins/blocky-story`](plugins/blocky-story) | Plugin: `blocky-story` Claude 3D animation skill (Three.js + Remotion template), [README](plugins/blocky-story/README.md) |
| [`plugins/family-story`](plugins/family-story) | Plugin: `family-story` Claude animation skill for 3D family films (Three.js + Remotion template), [README](plugins/family-story/README.md) |
| [`plugins/monster-vs-guardian`](plugins/monster-vs-guardian) | Plugin: `monster-vs-guardian` horror animation skill (2D canvas + Remotion template), [README](plugins/monster-vs-guardian/README.md) |

The skills are copies of the downloads on ttsforfree.com (`/claude/ttsforfree-skill.zip`,
`/downloads/stickman-short-skill.zip`, `/downloads/cartoon-story-skill.zip`, `/downloads/ghost-story-skill.zip`, `/downloads/map-explainer-skill.zip`, `/downloads/blocky-story-skill.zip`, `/downloads/family-story-skill.zip`, `/downloads/monster-vs-guardian-skill.zip`, `/downloads/video-edit-skill.zip`); update both places together. Check changes with `claude plugin validate .`.

## Registry metadata

[`server.json`](server.json) is the entry published to the
[MCP Registry](https://registry.modelcontextprotocol.io). To publish an update, bump `version` in `server.json`
and push a tag `vX.Y.Z` (or run the *Publish to MCP Registry* workflow manually). The workflow signs in with
GitHub OIDC, so no secret is needed.
