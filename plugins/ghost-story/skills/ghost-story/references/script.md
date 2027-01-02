# The script

2-4 minutes, 25-36 shots, 1,500-2,600 characters of speech. First write the story in five sentences. If those are not sad, strange or unfair, darkness will not save it.

## Choose the seven cards

`node scripts/series.mjs draw 3`. The cards go into `plan`:

| | |
|---|---|
| `shape` | `warning` ignored · `nights` one step closer · `return` not the same person · `taboo` broken · `gift` with a price · `search` |
| `teller` | `insider` now old · `ghost` · `child` · `record` (log, report) · `two` who disagree · `guide` (driver, guard) |
| `opening` | `last-line` first · `object` · `rule` · `sound` or a few bars of a song · `question` · `calm` with one wrong detail |
| `wants` | `return` of a thing · `replace` · `name` remembered · `thanks` · `protect` · `unaware` it is dead |
| `ending` | `listener` is next · `dead-teller` · `innocent` ghost · `trace` stays · `disbelief` · `loop` |
| `night` | `river` · `rain` · `wind` · `wood` · `silence` · `feast` |
| `after` | `love` · `debt` · `pride` · `kindness` · `forget` · `greed` · `grief` · `promise` |

A card stays used for 2 to 5 episodes. That is not decoration: YouTube's rules on [inauthentic content](https://support.google.com/youtube/answer/1311392) name templated storylines, characters who repeat the same situation with the same outcome, and readings of other people's material. No tool can promise monetisation; different stories in your own words are what you can do about it.

## Four things every script needs

1. **The teller has something at stake.** Guilt, a debt, somebody they loved. Not "a man once told me".
2. **A rule, said early.** *"They bury you with nine coins, to pay your way across the river."* Later the rule does the frightening.
3. **One object or sentence that comes back** and means something else the second time. A dry dress in the rain. A bowl. A call to dinner.
4. **The last words belong to a character.** Short. Then three to six seconds of picture and sound.

## The arc

| Part | Shots | What happens |
|---|---|---|
| **Hook** | 1 | The impossible sentence. 2-4 big words in `big`. |
| **The ordinary night** | 3-5 | Who, where, what do they want. One detail is wrong and nobody mentions it. |
| **Again** | 3-6 | It comes back. Each time a little nearer, a little stranger. Somebody asks the innocent question with the terrible answer. |
| **The rule** | 2-3 | Somebody who knows says it. *"Don't."* |
| **Against the rule** | 4-6 | The teller or the hero does it anyway, for a good reason. The quietest part. |
| **What it was** | 2-4 | We see it. One sentence for each picture. |
| **After** | 2-4 | Light. Who lived, what it cost, what they still do every night. |
| **Last words** | 1-2 | The object comes back. A character says it. |

## Lines

- 3-14 words. Full stops make pauses, `...` makes somebody hesitate. The most frightening line is the shortest, after a silence (`gap: 0.7`).
- People speak differently: the ghost polite and slow, the neighbour fast, the old woman warm.
- Do not say what we see and do not name the feeling. Not "she was terrified" but *"She could hear only one pair of footsteps."*
- Write each language for itself, with the same `{marks}`.
- Whisper at most three lines: `[whispers]` at the start of a line; the brackets are not spoken and not shown.

## Pictures

- Two people talk: wide, then close on whoever speaks, a third picture at least every 10 seconds.
- The ghost stands still and looks at somebody. Do not let it wave its arms. Show the feet, a hand, the back before the face.
- Every face needs light: a `lamp` beside the living; a `spirit` glows by itself.
- Camera: slow. `cam` to `to` differ by 0.1-0.25 in zoom; 0.6 once, for the worst line.
