# Directory listings

Copy for submitting the TTSForFree MCP server to MCP directories. Keep it in sync with `server.json` and the
README tool table when tools change.

| Directory | Status (2026-12-19) | How it gets updated |
|---|---|---|
| [MCP Registry](https://registry.modelcontextprotocol.io/v0/servers?search=io.github.CalmNguyen/ttsforfree) | Listed | `server.json` + *Publish to MCP Registry* workflow |
| [Glama connectors](https://glama.ai/mcp/connectors/io.github.CalmNguyen/ttsforfree) | Listed | Imported from the MCP Registry |
| PulseMCP | Not checked (site blocks bots) | Imports the MCP Registry; submit form if missing |
| [awesome-remote-mcp-servers](https://github.com/punkpeye/awesome-remote-mcp-servers) | Not listed | Pull request |
| Smithery | Not checked | Web form |
| mcp.so | Not listed | Web form |
| Cline MCP Marketplace | Not listed | GitHub issue |
| LobeHub MCP, mcpservers.org | Not listed | Web form |

## Shared facts

- **Name:** TTSForFree
- **Endpoint:** `https://api.ttsforfree.com/mcp` (Streamable HTTP, remote, nothing to install)
- **Auth:** OAuth (sign in to TTSForFree). An API key in the `X-API-Key` header also works.
- **Homepage / docs:** https://ttsforfree.com/en/mcp/
- **Repository:** https://github.com/CalmNguyen/ttsforfree-mcp
- **Logo:** https://ttsforfree.com/images/logo.png (900x900 PNG)
- **Pricing:** free credits to start, paid plans from $2.99
- **Category:** Multimedia / Text-to-Speech / Audio
- **Tags:** text-to-speech, tts, voice, ai-voice, voiceover, subtitles, srt, transcription, speech-to-text,
  dubbing, video-localization, podcast, youtube

**One line (≤ 100 characters, same as `server.json`):**

> Text-to-speech, SRT voiceovers, transcription and multi-speaker video dubbing in 100+ languages.

**Short (≤ 120 characters):**

> Text-to-speech in 100+ languages, SRT voiceovers, transcription and multi-speaker video dubbing as hosted MP3s.

**Long:**

> TTSForFree gives your AI assistant a voice studio. Pick from thousands of AI voices (Gemini, Azure, OpenAI,
> Google) in 100+ languages and get hosted MP3 URLs back. Voice an SRT file on its original timeline, turn an
> article into a two-host podcast, transcribe a video into subtitles, or dub a whole video into several
> languages at once, with a separate AI voice for every character. Finished videos can be posted to YouTube or X
> from the chat. Works in Claude, ChatGPT, Cursor, VS Code, Gemini CLI and Antigravity over one remote URL with
> OAuth sign-in; no API key or install needed.

**Example prompts:**

- "Read this lesson in a calm British voice."
- "Turn this article into a 2-host podcast, one MP3."
- "Translate this SRT to Spanish, keep the timestamps and voice it."
- "Transcribe this video into an SRT file."
- "Dub this drama clip into English, one voice per character. Cost first."

## awesome-remote-mcp-servers

Rules: star the repo with the account that opens the PR, add the entry alphabetically under **🎥 Multimedia**,
and put the URL of a page on our website that links to the Glama connector in the PR description
(https://ttsforfree.com/en/mcp/ has the link once the web change is deployed). CI checks that the endpoint answers
`initialize`, which it does without auth.

```markdown
- [TTSForFree](https://ttsforfree.com/en/mcp/) `https://api.ttsforfree.com/mcp`
  [![TTSForFree MCP connector](https://glama.ai/mcp/connectors/io.github.CalmNguyen/ttsforfree/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.CalmNguyen/ttsforfree)
  🔐 - Text-to-speech in 100+ languages, SRT voiceovers, transcription and multi-speaker video dubbing as hosted MP3s.
```

PR title: `Add TTSForFree`

PR description:

> Adds TTSForFree, a remote MCP server (Streamable HTTP, OAuth) for text-to-speech, SRT voiceovers,
> transcription and multi-speaker video dubbing.
>
> - Endpoint: https://api.ttsforfree.com/mcp
> - Glama connector: https://glama.ai/mcp/connectors/io.github.CalmNguyen/ttsforfree
> - Backlink to the Glama listing on our website: https://ttsforfree.com/en/mcp/

The non-remote list (`awesome-mcp-servers`) only takes installable servers, so we do not submit there.

## Smithery, mcp.so, LobeHub, mcpservers.org, PulseMCP

Web forms. Use the shared facts above: name, endpoint, homepage, repository, short description, long
description, tags and logo. Pick "remote / Streamable HTTP" and "OAuth" where asked.

## Cline MCP Marketplace

Open an issue at https://github.com/cline/mcp-marketplace with the repository link, the 400x400 logo [`docs/logo-400.png`](logo-400.png) and the short description. The README already has the install steps.
