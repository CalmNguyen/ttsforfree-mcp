# story.json

Types: `template/src/duel/types.ts`. A full example: `template/story.json`.

```jsonc
{
  "id": "krasue-sontinh", "lang": "en",
  "title": "Krasue hunts you. The Mountain God saves you.",
  "hunter": "krasue", "guardian": "sontinh",            // ids from characters.md, or from "cast" below
  "wheel": { "hunters": ["oni", "medusa", "krasue"], "guardians": ["thor", "sontinh", "maui"] },  // cards on the two wheels, 10-16 each
  "labels": { "top": "WHO SAVES YOU?", "hunter": "THE HUNTER", "guardian": "THE GUARDIAN" },
  "hookText": "HEAD VS MOUNTAIN",
  "handle": "yourchannel.com",                             // small text at the bottom, leave it out if you have none
  "voice": "Concierge 10 Gemini (East Coast)", "speed": 1,
  "board": { "from": 14, "to": 26, "tries": [
    { "label": "IRON ROD", "shot": 15, "word": 7, "ok": false },
    { "label": "BAMBOO", "show": 21, "shot": 26, "word": 3, "ok": true } ] },
  "music": [ { "file": "duel/eerie.mp3", "to": 10, "volume": 0.34 }, { "file": "duel/battle.mp3", "from": 11, "to": 26, "volume": 0.2 } ],
  "shots": [ ... ]
}
```

Shots and words are counted from 0. `word` is the word of the line an effect lands on, so cues follow the voice in every language. `board.show` is the shot where a label appears ("?" before that); `shot` + `word` is where it gets its cross or tick.

## Shot

```jsonc
{
  "text": "The rod comes down. Dracula turns to mist.",
  "scene": "village", "look": "fire", "seed": 3,
  "actors": [
    { "id": "dracula", "at": [260, 40], "face": -1, "clip": "claws", "expr": "snarl", "hideOnWord": 7 },
    { "id": "giong", "at": [-330, 60], "to": [-190, 60], "face": 1, "clip": "raise", "expr": "shout", "clips": [{ "word": 3, "clip": "swing" }] } ],
  "cam": { "at": [0, -560], "zoom": 0.92, "zoomTo": 1.05 },
  "fx": [ { "type": "slash", "at": [60, -560], "to": [300, -300], "word": 3, "front": true }, { "type": "mist", "at": [280, -350], "word": 5, "front": true } ],
  "highlight": ["mist"], "title": "RULE #1",
  "sfx": [ { "name": "slash", "word": 3, "volume": 0.5 } ]
}
```

- **Wheel shots** only need `text`, `sfx` and `"spin": "hunter"` / `"spin": "guardian"`. They can stand anywhere: hunter first, guardian later. `title` is the question on top of the wheel.
- `narration.pause` = extra seconds after the line, to let it breathe.
- **Space**: x to the right, y up is negative, ground y = 0, an adult is about 800 tall. The frame at zoom 1 is 1080 wide. Two fighters stand at x −300 and 300 with zoom 0.9-1.
- **actors**: `id` (`"you"` is the viewer), `at`, `to` + `moveOnWord`, `face` −1..1, `back`, `scale` / `scaleTo`, `clip` + `clips`, `expr` + `exprs`, `hold`, `talk` (lips follow the line), `showOnWord` / `hideOnWord` (as smoke), `silhouette`, `front`, `rot`, `mount: "horse"`.
- **cam**: `at` (the point in the middle), `to`, `zoom`, `zoomTo`, `rot`, `shake`; `cuts: [{ "word": 3, "cam": {...} }]` for a new angle inside the shot.
- **fx**: `at`, `to`, `word` (−1 = already there), `until` (the word it goes away on), `size`, `count`, `color`, `front` (before the actors), `back` (behind them).
- **clear**: `true` leaves out the blurred plants in front of the camera. Use it when they hide somebody.

| Field | Values |
|---|---|
| scene | room, village, bamboo, graveyard, castle, forest, sea, sky, mirror, void |
| look | night, blood, fire, dawn, candle, storm |
| clip | idle, walk, run, point, raise, claws, swing, throw, guard, hurt, fall, sit, eat, scared, laugh, fly, pull, bow, ride, arms, stiff (arms straight ahead), hop (a hopping vampire) |
| expr | calm, smile, grin, angry, snarl, shout, scared, sad, smug, sleep |
| fx | fire, mist, bats, embers, ash, rain, bolt, slash, hit, ring, dust, speed, rays, stakes, shatter, water, flash, dark, eyes, quake, giantbat, horse, rice, grove, door, sparkle, hill (a mountain rises), thorns (a cage of thorny branches), rooster (`to` = where it looks), slit (the picture through a gap in a door) |
| fx: things | gate, ball, peach, bag, bed, sun, paddy, bundle, lute, notes, arrow, cloud, elephant, branch, orb |
| hold | none, staff, hammer, scythe, spear, sword, axe, club, kanabo, bow, trident, fan, keris, saber, sickle, whip, bolt, bamboo, ironrod, brokenrod, sack, bell, broom, book, torch, stake, skull, lantern, cane, ricepot |
| sfx | knock, wheel, doorbreak, fire, bats, slash, clang, snap, quake, heart, magic, rise, impact, gallop, ghost, stake, rooster, bark |
| music | duel/eerie.mp3 (16 s loop), duel/battle.mp3 (32 s loop) |

The sounds are synthesised in code for this skill, with no third-party samples.

## Things

| fx | What it is |
|---|---|
| gate | a village gate to stand under. Give it `back` |
| hill + `to` | a mountain that is already there and moves away, or falls from the sky |
| ball, bundle, elephant, cloud | with `to` they roll, fly or charge there. `bundle` with `count` 1 = one thorny stick |
| bag | a sack that wobbles; `color` = eyes shining through, `count` = how many |
| bed | pillow on the left. Somebody in bed: `bed` with `back`, the actor at [330, −140] with `rot` −90, then `bed` with `front`, `count` 0 and a `color` = the blanket alone |
| orb | a light in the dark, `count` = how many |
| grain, bowl | a handful of rice falls to the ground (feed the rooster), a bowl of water to hold out (`front`) |
| paddy, sun, branch | rice in front of the camera (`front`), the rising sun (`back`), a branch to sit on (`back`) |
| lute, notes, arrow | music from `at` to `to`; an arrow that is gone after 0.3 s |

A character of your own goes into `cast`: `"thread": "#e0182c"` draws a line around the neck, `"scarf": "#2f7f8a"` a scarf, `"arms": { "scars": "#c03a2a" }` scratches, `"beast": { "chipped": true }` breaks off one ear, `"head": { "shape": "none" }` with `"eyes": { "count": 0 }` is a body without a head.

## Teams: 2 against 2, 3 against 3, 4 against 4

Add `team` and the opening wheel becomes reels that stop one after the other. The line-up on top of the picture replaces the board. A full example: `template/story.team.json` (three against three, in Vietnamese).

```jsonc
"hunter": "krasue", "guardian": "sontinh",                 // the leaders
"team": { "hunters": ["krasue", "jiangshi", "babi"], "guardians": ["sontinh", "choda", "thachsanh"], "from": 7, "to": 26 },  // shots with the line-up on top
```

| In a shot | What it does |
|---|---|
| `"versus": ["krasue", "sontinh"]` | a full-screen card, this hunter against this guardian. Needs only `text` and `sfx` |
| `"pair": ["krasue", "sontinh"]` | the two who fight now are lit in the line-up |
| `"out": [{ "id": "krasue", "word": 4 }]` | this one is beaten on that word: crossed out from here on. Hide the actor on the same word (`hideOnWord`) |
| actor `"id": "@hunters"` / `"@guardians"` | everybody of that team who is still in, side by side. `gap` = distance (300; use 430-460 with zoom 0.72 to fill the picture) |

Put at most one pair in a close shot, and the whole team only in wide shots (zoom 0.65-0.8).

## Your own character

Add it to `cast` in story.json and use its key as the id. The quickest way is to copy the closest one from `template/src/duel/world.ts` and change the parts.

```jsonc
"cast": { "saltwitch": {
  "name": { "en": "The Salt Witch", "vi": "Phù thuỷ muối" }, "side": "hunter",
  "skin": "#b9c7c4", "body": { "style": "dress", "color": "#2d4a52", "color2": "#8fb3b8" }, "legs": { "color": "#2d4a52", "boots": "#1b2c31", "hidden": true },
  "eyes": { "style": "glow", "color": "#9ff7ff" }, "hair": { "style": "wet", "color": "#e6f2f0" }, "hat": { "style": "witch", "color": "#22363c" },
  "arms": { "claws": true }, "teeth": "sharp", "hold": "sickle", "aura": "#7fe3f0" } }
```

| Part | Values |
|---|---|
| form | human, head (flying head), wisp (living flame), beast (four legs) |
| body.style | coat, armor, robe, shirt, bandage, fur, bare, straw, bib, dress, shroud, bones, bark, stone, scale, plain |
| head.shape | round, long, skull, sack, monkey, wolf, jackal, fox, tiger, lion, bear, horse, bull, goat, boar, fish, croc, bird, snake, elephant, insect, pumpkin, none |
| legs.kind | snake, fish, one, cut, hoof, claw; `hidden` for a floating robe, `backwards` for reversed feet |
| hair | slick, short, messy, long, wet, topknot, tuft, mane, braids, snakes, flame, afro, bun, spikes, mohawk |
| hat | crown, helmet, straw, hood, headband, nemes, winged, feathers, conical, turban, kabuto, crest, lion, jaguar, wide, tophat, sombrero, official, qing, gat, fez, fur, spire, laurel, flower, plumes, veil, witch, scarf, bamboohat |
| eyes | normal, slit, glow, hollow; `count` 1 for a cyclops, 0 for no face |
| more | horns, wings, tail, neck (length), spider (leg colour), shell, shield, beads, tongue, brow, teeth, beard, marks, cape, trail, scale |

Look at it before you write the shots: `npx remotion still src/index.ts story out/check.png --frame=60`.
