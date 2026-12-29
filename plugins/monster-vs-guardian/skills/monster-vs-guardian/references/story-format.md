# The script

Tell it like someone telling a story in the evening. 28-34 lines, one line per shot, 85-100 seconds, about 1,100-1,350 characters.

## The film, line by line

| Part | Lines | What happens |
|---|---|---|
| **Wheel: who hunts you?** | 1 | Second 0. `"spin": "hunter"`: a number or a contradiction, then the name. *"What hunts you has twelve eyes: Ong Ba Bi."* 3-5 words on screen in `hookText`. `narration.pause` 0.35. |
| **Wheel: who saves you?** | 1 | `"spin": "guardian"`: the more unlikely, the better. *"What saves you has not moved for five hundred years: a stone dog."* `narration.pause` 0.45, so that the story does not fall into the wheel. |
| Every day | 1-2 | The calm part starts: your habit with the guardian, or the place you come to. |
| The warning | 1 | Somebody says the rule in their own words. The way to win is hidden in it. |
| The mistake | 1 | You want something small and forget the warning because of it. |
| Something is off | 1-3 | One wrong detail, then a voice. |
| The monster | 1-2 | What it is and whom it takes. That is you, tonight. |
| Chase | 2 | You run to the guardian or into them. |
| The guardian | 2 | *"And for the first time in five hundred years, it barked."* |
| Tries 1 and 2 | 2-3 each | It should work and it does not, for a reason we have heard. |
| Low point | 2-3 | The monster uses the rule against you. |
| The trick | 2-3 | The guardian uses the same rule the other way round. The viewer should think "of course". |
| Final blow | 3-4 | Short lines. |
| After | 2 | The next day. The habit from the start comes back, a little different: *"You pat its head. Twice."* Or something is still wrong. |
| Question | 1 | *"Who hunts you next?"* with silhouettes. |

**The calm part is 3-4 lines and 10-17 seconds, together.** Straight from the wheel into the chase feels rushed; six lines before anything happens is too long. When you have more, keep the line that hides the trick and the line that is funny or kind, drop the rest.

Late wheels: for a longer film the wheels can stand inside the story, each one when the viewer asks the question ("title": "WHO HUNTS YOU?"). Then second 0 needs a hook of its own: one strange fact, at most 12 words.

## So that it feels natural

1. **Because, but, so.** Between two lines you must be able to say "because", "but" or "so". If only "and then" fits, a reason is missing.
2. **Nobody arrives by chance.** The guardian is on the second wheel and, if you can, in the calm part. The weapon, the weakness and the place too.
3. **People speak rules.** Not "Rule: it only takes children who are alone", but grandmother at the door. The narrator may repeat it later in one line.
4. **You do something.** You want, forget, call out, hide, cry, shout the idea. Things do not just happen to you.
5. **Rhythm.** The opening breathes: 8-16 words a line, 3-5 seconds a shot, `narration.pause` 0.25-0.45. From the chase on 3-9 words and 2-3 seconds. A pause of 0.6-0.8 after the biggest moment.
6. **The monster has a life.** Read its card in `legends.md`: whom it comes for, how you notice it, what it says. One true detail is worth more than three adjectives.
7. **Read it aloud once.** Cut what sounds like a caption: lists of nouns, two short sentences where one would flow, the word "suddenly".

Ask the voice for it as well: Gemini voices follow a note in brackets at the start of the text you send, such as `[warm storyteller, unhurried]` for the opening, `[storyteller, quiet and uneasy]` before the voice, and nothing in the fight. The note goes only into the voice text, never into `text` in story.json.

Before and after, the same scene:

> Night. Everyone is inside. Only you, looking for the ball. The ball rolls back to your feet. But nobody kicked it.

> Every afternoon on the way home from school you pat its head. Grandma says: the stone dog cannot leave the village, so never play where it cannot see you. But that day you played football and forgot the time. It got dark, and the ball rolled into the bamboo. You called: is anybody in there? Nobody answered. But the ball rolled back out.

Write it so it can be read aloud: no brackets, no lists. Numbers as words when the voice could read them wrongly.

## Five calm parts that work

| Pair | The lines after the wheels | How it comes back |
|---|---|---|
| Ong Ba Bi, stone dog | Every day after school you pat its head. Grandma: the stone dog cannot leave the village. But that day you played football and forgot the time. | It barks; the bag cannot leave either; you pat it twice |
| Ma lai, Wukong | You stay the night at an inn. The innkeeper wears a scarf in the middle of summer. "Never come into my room, nobody may touch me while I sleep." | The body without a head, and then a thousand of them |
| Jiangshi, Son Tinh | He is on his way to ask for a bride and has lost it. You show him the way and feed his hungry rooster. | Mountain and elephant fail; "the rooster you fed" crows |
| Krasue, Thach Sanh | Summer at grandma's. The whole village plants thorns, nobody says why. Every evening a woodcutter walks by with scratched arms. | His firewood is thorns |
| Three against three | Grandma leaves for a wedding: each ghost fears exactly one thing. You just laugh. | At three to zero you remember her words |

## Finding the trick

1. Take the monster's rule and its weakness from `characters.md`, its life and habits from `legends.md`.
2. Ask how this guardian, with what they carry in their own legend, could produce exactly that weakness.
   Dracula dies from a wooden stake; Giong's iron rod breaks and he fights on with bamboo, and sharp bamboo is a stake.
3. No link? Try the guardian from the same region, or let "you" find it at home (salt, a mirror, rice, a rooster crowing).

## Teams

2 against 2 up to 4 against 4 (`team` in `references/schema.md`). Three against three fits in 60-75 seconds with 28-32 short lines. The same rule holds for everybody: **each monster fears exactly one thing, and exactly one guardian brings it.**

| Part | Lines | What happens |
|---|---|---|
| Reels | 2 | The three hunters, then the three guardians. One of them does not fit in: a dog, a rooster, a three-year-old. |
| Home | 3-4 | One sign for each monster: a sound, a light, a pair of eyes. |
| The rule | 1 | *"Each of them fears only one thing."* |
| Chase, guardians | 3 | All three run after you. Three shadows step out of the gate. |
| Wrong pairs | 6 | A `versus` card and one line for each fight. Every guardian loses for a clear reason. |
| Low point | 3 | "Three to zero." You see it: they are not weak, they picked the wrong opponent. |
| The swap | 1 | You shout it. Now the viewer can guess who takes whom. |
| Right pairs | 6 | Two lines each, fast. One cross after the other in the line-up. |
| Last detail, question | 3-4 | Home again, one of the sounds comes back. *"Which three do you pick?"* |

Other shapes: a relay (the winner stays and meets the next one), or one big monster against a team where everybody brings one part of the trick.

## Pairs to start from

- **Krasue** (Thailand) hunts you, **Son Tinh** (Vietnam) saves you: she must be back in her body before dawn; he raises a mountain in front of it.
- **Jiangshi** (China) hunts you, **Sun Wukong** saves you: it finds you by your breath; he fills the street with a thousand breathing copies.
- **Medusa** (Greece) hunts you, **Thach Sanh** (Vietnam) saves you: nobody may look at her; he fights with his eyes shut and lets his lute find her.
- **Oni** (Japan) hunts you, a guardian from Africa saves you: "oni out, luck in", so a bag of beans beats an iron club.
- **La Llorona** (Mexico) hunts you, **Maui** (Polynesia) saves you: she owns the river; he takes the river away.

These are story ideas made for the format, not old legends. Say so when somebody asks.
