# Voices and cost

Pick in this order: the user's favorites (`list_favorite_voices`) → their custom voices (`list_my_custom_voices`) →
`list_voices(language, gender, provider="Gemini")`. Pass the exact `v1:...` token.

| Provider | Credits / character | 40 s narration (~550 characters) | Use for |
|---|---|---|---|
| Gemini | 8 | ~4,400 | Most natural, takes emotion tags; default for tutorials and stories |
| OpenAI | 5 | ~2,750 | Natural English |
| Azure Natural | 0.5 | ~275 | Cheapest; drafts and long videos |
| Custom (designed / cloned) | per voice, see `get_voice_details` | | A brand voice used in every video |

- One voice for the whole video. A second voice only for a quote or a dialogue.
- For a tutorial pick a clear, friendly "narrator / training / assistant" voice in the market's accent.
- Make a draft with an Azure voice when the script may still change, then re-voice the final script with Gemini.
- Natural dub (Gemini reads several lines in one go) is free until 2027-01-18 and on by default; keep it on.
