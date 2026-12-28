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

- The first two shots only need `text`, `sfx` and `"spin": "hunter"` / `"spin": "guardian"`.
- **Space**: x to the right, y up is negative, ground y = 0, an adult is about 800 tall. The frame at zoom 1 is 1080 wide. Two fighters stand at x −300 and 300 with zoom 0.9-1.
- **actors**: `id` (`"you"` is the viewer), `at`, `to` + `moveOnWord`, `face` −1..1, `back`, `scale` / `scaleTo`, `clip` + `clips`, `expr` + `exprs`, `hold`, `talk` (lips follow the line), `showOnWord` / `hideOnWord` (as smoke), `silhouette`, `front`, `rot`, `mount: "horse"`.
- **cam**: `at` (the point in the middle), `to`, `zoom`, `zoomTo`, `rot`, `shake`; `cuts: [{ "word": 3, "cam": {...} }]` for a new angle inside the shot.

| Field | Values |
|---|---|
| scene | room, village, bamboo, graveyard, castle, forest, sea, sky, mirror, void |
| look | night, blood, fire, dawn, candle, storm |
| clip | idle, walk, run, point, raise, claws, swing, throw, guard, hurt, fall, sit, eat, scared, laugh, fly, pull, bow, ride, arms |
| expr | calm, smile, grin, angry, snarl, shout, scared, sad, smug, sleep |
| fx | fire, mist, bats, embers, ash, rain, bolt, slash, hit, ring, dust, speed, rays, stakes, shatter, water, flash, dark, eyes, quake, giantbat, horse, rice, grove, door, sparkle |
| hold | none, staff, hammer, scythe, spear, sword, axe, club, kanabo, bow, trident, fan, keris, saber, sickle, whip, bolt, bamboo, ironrod, brokenrod, sack, bell, broom, book, torch, stake, skull, lantern, cane, ricepot |
| sfx | knock, wheel, doorbreak, fire, bats, slash, clang, snap, quake, heart, magic, rise, impact, gallop, ghost, stake |
| music | duel/eerie.mp3 (16 s loop), duel/battle.mp3 (32 s loop) |

The sounds are synthesised in code for this skill, with no third-party samples.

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
