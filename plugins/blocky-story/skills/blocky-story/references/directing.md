# Directing: shots, cuts and framing (9:16)

- **Cut rate**: about 30-40 cuts per minute. A shot is one sentence; add 1 `cuts` entry inside sentences longer than ~2.5 s.
- **Camera types**: `wide` (place, crowd), `medium` (body language), `close` (reaction), `extreme` (punchline face), `two` (dialogue between two actors), `ots` (over one shoulder to the other), `low` (towers, giants; set `dist` and `height` for low angles up a tall prop), `high` (crowds), `aerial` (whole town).
- **Never** two identical camera types in a row on the same actor; alternate wide → close → medium.
- `whip: "left" | "right"` on a shot that starts a new beat; pair it with a `whoosh` sfx.
- `shake` 0.15-0.3 for storms, panic and impacts; `flash` vfx with a `boom` sfx for lightning or a reveal.
- Faces carry the joke: switch `face` on the word the joke lands on (`faces: [{ word, face }]`).
- Clips: `talk` for a character speaking (with `talk: true`), `shrug`, `cross`, `facepalm`, `point`, `cheer`, `scared`, `run` with `to`.
- Captions sit at 66 % of the height: keep faces in the upper half (the camera recipes do this).
- Check stills: no wall filling the frame, no head cut at the top, the actor who speaks is visible.
