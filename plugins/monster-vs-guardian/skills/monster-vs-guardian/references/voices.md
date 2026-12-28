# Voices and cost

- One **narrator** for the whole film (`voice` in story.json) and one **monster voice** for the monster's own lines (`narration.voice` of those shots). `scripts/audio.mjs` makes every voice that is not the narrator a little lower and adds a short echo.
- Use the voice name exactly as in the Voice Library (`list_voices` in the connector, or ttsforfree.com/en/voice-library).
- Our sample uses "Concierge 10 Gemini (East Coast)" (EN) and "Thành Đạt Gemini (Trợ lý)" (VI) as narrator and the deep "Algenib Gemini (Multi Lang)" for Dracula.
- Leave quotation marks out of the text you send. The scripts do that for you.

| Voices | Credits per character | 75 s film (about 1,100 characters) |
|---|---|---|
| Azure (Brian, NamMinh and so on) | 0.5 | about 550 credits |
| Gemini | 8 | about 8,800 credits |

Plan prices: ttsforfree.com/en/pricing. At 300,000 credits for US$2.99 a Gemini film is about 9 cents.

`speed` in story.json (for example 1.1) speeds up the narrator when a language runs slow. Under 1.15 it still sounds natural.
