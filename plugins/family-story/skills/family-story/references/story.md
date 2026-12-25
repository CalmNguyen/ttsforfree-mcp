# Writing the story

A 60-second film holds about 130 spoken words (English) in 12-15 lines. Short is better.

**Shape that works**
1. First line = the sentence people remember, or a small contradiction ("I already ate." / "My dad calls every Sunday. He never has anything to say."). The picture is already in the middle of the story. No intro.
2. Two to four lines of ordinary life: what this person always did.
3. The moment the narrator saw something they had missed. Give it a quiet shot and a pause (`"pause": 0.6-1.0`).
4. A small action, not an explanation: a bowl, a phone call, a hand.
5. Stop. The last line is plain, the camera stays 4-5 seconds longer (`"pause": 4.5-5.2`), and `end` shows one sentence like a text message ("Call home tonight.").

**Rules**
- One narrator (`who: "N"`) and one or two characters who speak one to three short lines each.
- Lines of 4-16 words. Say what was seen, not what it means. Cut "suddenly", "I realised that", "it taught me".
- Write the way people talk in that language. Translate the feeling, not the words: a second language gets its own wording.
- `hook` = 2-5 words in capitals, the same idea as the first line. It is on screen while the first line is spoken.
- A mood per line, two or three words the voice can act: `quiet, fond` · `gruff, gentle` · `whispers` · `holding back emotion, slow`. Leave it empty for plain narration: a mood on every line sounds theatrical. Gemini voices only.

**story/<id>.json**

| Field | Meaning |
|---|---|
| `id`, `lang`, `title` | `id` is the file name and the composition name; `lang` is an ISO code |
| `shots` | optional: use `src/shots/<shots>.ts` of another story. Shots timed on words need the words to exist in this language too, so for a translation use seconds (`on: 1.8`) or copy the file |
| `hook`, `end`, `credit` | texts on screen |
| `music` | `"warm"`, `"sad"` or null; files in `public/bed/` (add your own MP3 there) |
| `voices` | speaker → voice name as in the TTSForFree Voice Library |
| `cast` | changes to people, see `shots.md` |
| `lines[]` | `who`, `mood`, `text`, `pause` (seconds of silence after the line, 0.2-1.0) |
