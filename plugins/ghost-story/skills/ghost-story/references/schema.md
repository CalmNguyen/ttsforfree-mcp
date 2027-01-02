# story.json

One file, all languages. Directions are written once; only words change.

```json
{ "id": "ten-bowls", "title": { "en": "..." }, "pause": 0.8,
  "plan": { "shape": "nights", "teller": "insider", "opening": "last-line", "wants": "protect", "ending": "innocent", "night": "rain", "after": "love" },
  "voices": { "en": { "narrator": "Storyteller 4 Gemini (Bristol English)", "mother": { "name": "Achernar Gemini (Multi Lang)", "far": true } } },
  "cast": { "mother": { "like": "bride", "skin": "#cdd8d2", "hair": "#07090b", "style": "long", "hat": "none", "lips": "#9aa8a4", "top": { "color": "#e6ebe6", "trim": "#b8c4c0", "collar": "high", "sleeve": "slim", "pat": "none" }, "pants": "#dfe5e0" } },
  "music": [{ "name": "strings", "from": 4, "to": 9, "volume": 0.1 }, { "name": "ru", "from": 10 }],
  "shots": [
    { "place": "stall", "cam": [-20, 10, 1.0], "to": [-60, 0, 1.2], "tall": [[-60, 20, 0.84], [-150, 20, 0.95]],
      "actors": [{ "id": "mother", "at": [-330, 0], "size": 0.74, "face": "worry", "look": "right", "hidden": true }, { "id": "granny", "at": [270, 0], "size": 0.71, "act": "stir" }],
      "spirits": [{ "id": "mother" }], "lamps": [{ "at": [46, -128], "size": 46 }],
      "lines": [{ "who": "narrator", "text": { "en": "She looked up. Somebody {there}stood just outside the light." }, "gap": 0.3 }],
      "do": [{ "on": "there", "who": "mother", "hidden": false }, { "on": "there", "who": "granny", "act": "idle", "look": "mother", "face": "wow" }],
      "fx": [{ "id": "rain", "on": 0 }], "sfx": [{ "name": "whisper", "on": "there", "volume": 0.25 }], "fear": 0.5, "hold": 0.8 } ] }
```

## The world

`x` 0 is the **middle** of the picture, -960 and 960 its edges at zoom 1; `y` 0 is the middle, down is positive. People stand on the floor of the place. `cam` and `to` = `[x, y, zoom]` at the start and the end of the shot; the camera glides between them. Zoom 1 = wide, 1.3 = two people, 1.75 = one person, 2.2 or more = a face. Aim at a face: the person's `x`, `y` about -10 to -40.
`tall` = `[cam, to]` for the 9:16 film, which is much narrower: at zoom 0.85 two people 600 apart just fit. Give it for every shot with more than one person or a camera off the middle.

## When

Every `on`, `off`, `fade` takes a mark `"there"` (put `{there}` in front of the word, in **every** language), `"L2"` = start of line 2, `"L2.end"`, `"end"`, or seconds from the start of the shot. A shot lasts as long as its lines plus `hold`. A shot without lines lasts `hold` seconds.

## Shot

| Field | |
|---|---|
| `place`, `hour` | below; `night` (default) or `dawn` |
| `enter` | `fade` (default) or `cut` |
| `lines` | `who` (an id or `narrator`), `text`, and for the time of the line `face`, `act`, `look`. `gap` = silence before it |
| `actors` | people with faces: `id`, `as` (the same character twice), `at: [x, 0]`, `size` (adults 0.74, children 0.6), `face`, `act`, `look`, `hold`, `stance` (`stand` `sit` `kneel` `lie`), `hidden`. They look at whoever speaks unless `look` says otherwise |
| `do` | changes: `on`, `who`, and any of `act` `face` `look` `hold` `stance` `hidden`, or a walk `to: [x, 0]` with `secs`. They stay until changed |
| `spirits` | actors who give off a cold light of their own: `{ "id", "show": 0.8, "fade": when }`. `show` = how solid, `fade` = when they dissolve |
| `lamps` | `{ "at": [x, y], "size": 40, "power": 1, "off": when, "drift": [dx, dy], "body": false }`. The only warm light at night. On the ground: `y` = floor - 55. `off` blows it out, `drift` floats or carries it, `"body": false` = light without a lamp |
| `fx` | below |
| `sfx` | `{ "name", "on", "volume" }`. `"volume": 0` switches an automatic sound off |
| `big` | big words: `{ "text": {...}, "on": when, "off": when }`, 2-4 words, for the hook |
| `fog`, `dark` | 1 = as the place is; 0 = none |
| `fear` | how loud the dread under the shot is, 0 to 1 (default 1). 0 for warm scenes |
| `people` | small dark figures without a face, for far shots: `{ "as", "at": [x, y], "size": 200, "act", "left": true, "to": [x, y] }`. `as`: `oilman` `frogman` `oldman` `mourner` `ghost`. `act`: `stand` `walk` `carry` `sit` `drink` `laugh` `sleep` `turn` `hang` `squat` `reach` |
| `birds` | `{ "kind": "coucal" or "duck", "at", "size", "eyes": when }` |

## Places

| `place` | | floor |
|---|---|---|
| `bridge` | Monkey bridge over the river | 118 |
| `hut` | Hut on the river bank | 214 |
| `field` | Rice field | 300 |
| `room` | Inside the hut | 300 |
| `deep` | Under water | none |
| `dike` | Dike at first light | 330 |
| `pool` | Close to the water | 420 |
| `stall` | Night porridge stall at the ferry landing | 306 |
| `graves` | Graveyard by the river | 320 |
| `path` | Muddy path at night | 316 |
| `forest` | Bare woods, a clearing in the middle | 316 |
| `house` | Old wooden house: porch and door at x = 380, a lit window upstairs | 322 |
| `hall` | Long corridor, doors on both sides, an open one at the far end (x = 0) | 352 |
| `road` | Country road, street lamp at x = 311 and a bench at x = 600 | 320 |
| `well` | Village yard with a stone well at x = 331 | 318 |
| `moneybox` | The money box | none |
| `nine` | Nine bowls at first light | none |
| `black` | Darkness | none |

`stall` and `well` hide the legs of people who stand behind the counter (x 90 to 450) or the well (x 331). In `road` light the lamp with `{ "at": [311, -345], "size": 44, "power": 1.5, "body": false }`. See them all: `npx remotion still src/index.ts places out/places.png`.

## Effects

`rain` · `blink` (a cut to black for a moment: another night) · `black` (darkness, everything goes silent) · `shake` · `embers` · `splash` `at` · `bowl` (a bowl falls through a hand at x -150) · `eyes` `at`, `gap` (two eyes in the dark) · `face` `at`, `size`, `on`, `open` (a pale face rises; `open` = the mouth) · `peek` (only the top of a head comes out of the water) · `shadow` `at`, `size`, `act` (a shadow on the wall that nobody throws) · `hands` `at` (hands come up from below)

## Sounds

Moments: `boom` `rise` `scream` `whisper` `creak` `blow` `call` `heart` `drop` `splash` `coucal` `dog` `bigdrum` `funeral` `bell` `baby` `steps` `dig`

As long as the shot, or as `music`: `crickets` `frogs` `lapping` `wind` `under` `rain` `dread` `strings` `box` `ru`

`music`: `{ "name", "from": shot, "to": shot, "volume" }`. `strings` tense, `box` a music box, `ru` a lullaby on a bamboo flute.
By themselves: the insects, wind and water of the place, rain, a dread that grows until the end, a heartbeat before a `shadow`, the breath that blows out a lamp, a creak when figures walk in `room` and on `bridge`. Before a `scream` or `splash` the night goes silent for two seconds.

## Characters

Everybody in the 2D cast can play (`npx remotion still src/index.ts cast out/cast.png`): `quynh` `lord` `maid` `guard` `king` `mandarin` `farmer` `farmwife` `bride` `granny` `elder` `buffaloboy` `villagegirl` `merchant` `thief` `fairy` `euroking` `queen` `princess` `prince` `knight` `wizard` `witch` `woodcutter` `redhood` `pirate` `sultan` `desertgirl` `viking` `samurai` `scholar` `hanbok` `pharaoh` `cowboy` `beggar` `dad` `mom` `boy` `girl` `student` `teacher` `boss` `worker` `manager` `doctor` `chef` `police` `rider` `grandpa` `hijabi` `youtuber`

`cast` changes them: `like` starts from somebody above, give only what differs. The dead: pale skin (`#cdd8d2`), black loose hair (`"style": "long"`), one colour from neck to foot, no pattern. One wrong thing is enough: a dry dress in the rain, no shoes, yesterday's flowers.
Fields: colours `skin` `hair` `iris` `lips` `pants` `shoes` `hatColor` `beardColor`; `style` (`short` `messy` `curly` `bun` `bob` `bangs` `long` `braid` `pigtails` `none` ...); `hat` (`none` `nonla` `straw` `wrap` `hood` `scarf` `cap` `police` `tophat` ...); `beard` (`goatee` `full` `long` `moustache`); `glasses`; `age` and `belly` 0-1; `tall` `broad` 1 = normal; `kid` `fem`; `top`: `color` `trim` `inner`, `collar` (`cross` `round` `open` `shirt` `suit` `high`), `sleeve` (`wide` `slim` `short`), `pat` (`none` `dots` `stripes` `check` `flowers` `patches`), `long`, `slit`, `skirt` `sash` `apron` `cape` `coat`.

Acts: `idle` `talk` `explain` `point` `pointup` `pointself` `scold` `wave` `call` `refuse` `stop` `offer` `greet` `listen` `bow` `think` `scratch` `laugh` `giggle` `cry` `gasp` `facepalm` `cover` `whisper` `hips` `cross` `shrug` `cheer` `clap` `shake` `stomp` `tremble` `pray` `hug` `salute` `yawn` `doze` `dance` `jump` `push` `pull` `hold` `show` `carry` `serve` `lift` `eat` `gobble` `drink` `stir` `chop` `sweep` `dig` `swing` `write` `read` `type` `phone` `selfie` `fan` `knock` `sing` `steer` `sneak` `limp` `listen` = on the knees, ear to the ground (with `"stance": "kneel"`).

Faces: `calm` `happy` `smile` `sly` `bored` `angry` `furious` `disgust` `shock` `wow` `bliss` `sad` `cry` `scared` `giggle` `laugh` `think` `proud` `worry` `tired` `sleep`. For the dead use `worry`, `calm` and a small `smile`; `angry` looks like a cartoon.

One hand: `staff` `cane` `spear` `sword` `wand` `broom` `hoe` `torch` `lantern` `umbrella` `fan` `scroll` `letter` `book` `pen` `cup` `bottle` `bowl` `chopsticks` `spoon` `ladle` `knife` `phone` `bag` `coins` `flower` `apple` `fish` `key` `bell` `magnifier` `brush` `axe` `net` `mic`

Both hands: `jar` `plate` `chicken` `fishplate` `ricebowl` `tray` `box` `gift` `basket` `stonebasket` `bigbook` `sack` `pot` `laptop` `baby` `sign` `chest` `cake` `rock`
