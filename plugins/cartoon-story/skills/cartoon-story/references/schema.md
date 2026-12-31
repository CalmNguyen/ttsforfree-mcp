# story.json

One file, all languages. Directions are written once; only words change.

```json
{ "id": "my-tale", "title": { "en": "...", "vi": "..." },
  "voices": { "en": { "narrator": "Concierge 10 Gemini (East Coast)", "king": "Algenib Gemini (Multi Lang)" } },
  "music": [{ "name": "playful", "from": 1, "to": 5 }, { "name": "warm", "from": 6 }],
  "shots": [
    { "place": "castle", "hour": "day",
      "people": [{ "id": "euroking", "at": [1100, 0.2], "stance": "sit", "face": "bored" }, { "id": "boy", "at": [-120, 0], "hold": "box" }],
      "things": [{ "id": "throne", "at": [1100, 0.3] }],
      "lines": [
        { "who": "narrator", "text": { "en": "One day a boy {in}walked in with a box." } },
        { "who": "boy", "text": { "en": "Your majesty, {up}this box is empty!" }, "face": "proud", "cam": { "on": "boy", "size": "close" } }],
      "do": [{ "on": "in", "who": "boy", "to": [620, 0], "secs": 1.6 }, { "on": "up", "who": "boy", "act": "lift" }, { "on": "L2.end", "who": "euroking", "face": "shock" }],
      "cam": { "size": "wide" }, "fx": [{ "id": "question", "who": "euroking", "on": "L2.end" }] } ] }
```

`voices` lists the languages of the film. `speed` (story, 1 = normal) makes all voices faster.

## When

Every `on`, `at` (camera), `from`, `until` takes: a mark `"up"` (put `{up}` in front of the word, in **every** language), `"L2"` = start of line 2, `"L2.end"`, `"end"`, or seconds from the start of the shot. A shot lasts as long as its lines plus `hold` (0.3 s). A shot without lines lasts `hold` seconds.

## Shot

| Field | |
|---|---|
| `place`, `hour` | see `catalogue.md`; `day` `dusk` `night` |
| `enter` | how the shot begins: `cut` (default), `swipe` (new place), `fade` (time passes), `iris` (chapter, end) |
| `title` | big words on top: `{ "text": {...}, "sub": {...}, "from": .., "until": .. }`. Use it for the hook and the end, 2-4 words |
| `lines` | `who` (an id or `narrator`), `text`, and for the time of the line `face`, `act`, `look`, `cam`. `gap` = silence before it (0.12 s), `quiet` = no caption |
| `do` | changes: `{ "on", "who", act, face, look, hold, label, stance, to, run, secs, hidden }`. They stay until changed |
| `sfx` | extra sounds: `{ "name", "on", "volume" }`. Feet, the sound of the place, effects and `swipe` have their sound already; `"volume": 0` switches one off |

## People

`{ "id", "at": [x, depth], stance, act, face, look, hold, label, size }`

- `at`: x from 0 to 1920 (960 = middle; -150 and 2070 are outside). Depth 0 = front, 1 = back, -0.2 = nearer. Leave 380 or more between two people. In the tall film everybody moves closer to the middle by itself.
- `stance`: `stand` `sit` `kneel` `lie`. Put a `throne`, `chair`, `sofa` or `bench` at the same x, depth 0.08 more. A table in front: depth 0.25 less. Children are small: give their table or desk `"size": 0.7`.
- `look`: an id, `left`, `right`, `us`, `up`, `down`. Without it people look at whoever speaks, or at the nearest person.
- `hold`: one thing (small ones go in the hand, big ones in both), or `["torch", "sword"]` for left and right, or `none`. `label` writes on a jar, box or sign, `|` starts a new line.
- The same character twice: `{ "id": "guard2", "as": "guard" }`.
- Animals are people too: they walk with `to`, `act: "eat"`, `"doze"`, `"talk"`, faces, `stance: "sit"` for dog and cat, `run` makes birds fly.

Walking: `to: [x, depth]`, normal speed unless `secs` is given, `run: true` to run. Somebody who enters starts at -150 or 2070.

## Camera

`cam` for the start of the shot, `cams: [{ "at": when, ... }]` for later cuts, `cam` inside a line for that line. `{ "on": id | [ids] | [x, y], "size", "move", "glide", "shake" }`

- `size`: `wide` (place), `full` (whole people), `medium` (waist up), `close` (head and shoulders), `face`.
- `move`: `in` (default, slow), `out`, `left`, `right`, `still`. `glide`: seconds to travel there instead of a cut. `shake`: 10-30 for a blow.
- Without any `cam` a shot with dialogue shows everybody, then cuts to whoever speaks.

## Things

`{ "id", "at": [x, depth], size, flip, on: ["fish", "rice"], label, from, until, to }`. `on` puts food or small items on a table, stones into a stove pot, or picks the kind of tree (`round` `banyan` `pine` `palm` `bare` `blossom` `banana`). The one with the smaller depth covers the other.

## Your own character

```json
"cast": { "aunt": { "like": "farmwife", "name": { "en": "Aunt Tam", "vi": "Cô Tấm" }, "hatColor": "#aa3344", "glasses": "round", "top": { "color": "#3a7a5a", "pat": "flowers" } } }
```

`like` starts from somebody in the catalogue; give only what differs. Same character in every shot and film.

| Field | Values |
|---|---|
| `face`, `nose` | `oval` `round` `long` `square` `heart` `thin`; `small` `button` `big` `hook` `flat` |
| `skin` `hair` `iris` `lips` `pants` `shoes` `hatColor` `hatTrim` `beardColor` | colours |
| `style` | `short` `crew` `parted` `messy` `spiky` `curly` `topknot` `bun` `bob` `bangs` `long` `pony` `pigtails` `braid` `horseshoe` `none` |
| `hat` | `none` `turban` `sultan` `lord` `official` `wrap` `nonla` `straw` `cowboy` `tophat` `crown` `tiara` `wizard` `cap` `police` `helmet` `horned` `kabuto` `scarf` `hood` `chef` `beret` `headband` `flower` `bow` `nemes` |
| `beard`, `mark`, `glasses` | `goatee` `lord` `full` `long` `moustache` `handlebar`; `stubble` `freckles` `scar` `mole` `patch` `paint`; `round` `square` `dark` |
| `kid` `fem` `gap` `boots` | true / false (`gap` = a missing tooth) |
| `age` `belly` | 0 to 1 (wrinkles, belly) |
| `tall` `broad` `head` `brows` | 1 = normal |
| `top` | `color` `trim` `inner`, `collar`: `cross` `round` `open` `shirt` `tee` `suit` `vneck` `high`, `sleeve`: `wide` `slim` `short` `none`, `pat`: `cloud` `dots` `stripes` `check` `flowers` `patches` `mail`, `long` (robe), `slit` (ao dai), and colours for `skirt` `sash` `belt` `apron` `cape` `scarf` `tie` `coat` `buttons` `straps` `plate` |
