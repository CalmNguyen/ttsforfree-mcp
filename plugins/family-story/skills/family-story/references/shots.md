# Shots: how the film is staged

`src/shots/<id>.ts` exports a list of shots (`Cut[]`). The engine shows shot *i* from its start until the next one starts.

```ts
{ line: 3,                       // line of the story, from 0
  on: "bus",                     // optional: start on this spoken word; ["i", 1] = its second occurrence; 1.8 = seconds into the line
  set: "yard", look: "evening",
  cam: { from: [0.7, 1.6, 5.9], to: [0.6, 1.55, 5.5], at: [0, 1.0, 0.8], fov: 42, dof: 2 },
  act: ({ t }, W) => { ... } }   // puts people and things in place for this moment
```

Every line needs a shot that starts at the line itself, or the previous shot simply continues. Shots must start in order.

**Time.** `t` seconds inside the shot, `d` its length, `u` = t/d (0..1), `T` seconds in the film (use it for walking so steps do not jump), `open` = mouth of the person speaking, `w("word", nth?)` = second inside the shot at which a word is spoken. Helpers: `S(t, a, b)` eases 0→1 between a and b, `L3(p, q, k)` blends two points, `mix(a, b, k)`, `blend(FACES.sad, FACES.warm, k)`.

**Space.** Metres; y up; x to the right and z towards the viewer when the camera looks at the back wall. `yaw` 0 faces +z, `Math.PI` faces away, `-Math.PI/2` faces left (-x).

**Camera.** `from` → `to` over the shot, looking at `at` (→ `atTo`). `cam` can be a function of the context. `fov` 28-36 for faces, 40-58 in tight places. `dof` 0-5 blurs what is behind the people. `far: 1.3` moves the camera 30 % back: the quick fix when a head fills the frame. Move slowly: 10-40 cm per shot. Heads are large, so keep the camera at least 0.9 m from a face, and check that it does not start inside somebody. Captions cover y 70-78 % of the picture: keep faces and hands above.

Extras: `light: (p, ctx) => {...}` moves the small point light (`p.color`, `p.intensity`, `p.position`), `lamp: 0` switches the kitchen lamp off, `veil: ({ t }) => 0..1` white veil for memories.

## Sets and light

| set | looks | places |
|---|---|---|
| `kitchen` x ±2.35, z -1.75..3.2 | `dinner` `late` `night` `hall` (dark, seen from the hallway) `memory` | table centre [0, 0, 0], top 0.6; chairs `CHAIR.left/right/side`; fridge [-1.75, 0, -1.4], `W.K.fridge.open(0..2)`; stove at the back right; doorway on the right wall x 2.35, z -0.3..0.62, hallway behind it |
| `bedroom` x ±1.9, z -1.7..2.3 | `lamp` `dark` `day` `dawn` | bed along the back wall, x -1.9..0.1, top 0.44; desk [1.05, 0, -1.4], top 0.742, chair in front of it; chest of drawers on the right wall z 0.75, `W.R.drawer(0..1)`; door on the left wall z 0.55..1.4, `W.R.door(angle)`; `W.R.quilt/quiltDay/tent.visible = true` |
| `yard` house front at z 0, gate at z 6 | `morning` `evening` `dusk` `porch` (night, lamp on) | porch floor y 0.12 up to about z 1.6, ground y 0 after it; doorway x ±0.5 |

Faces are dark in `dusk` and `dark`: use `porch` or add `light`.

## People

`W.person(id, pose)`. Ids: `mom` (young) `momMid` `momOld` `dad` `son` (student) `sonOld` `kid` (boy, 6-8) `sis` (girl, 8-10) `sisOld`. Each person is one body: do not use the same id twice in a shot.

Change or add people in the story file: `"cast": { "dad": { "shirt": "#7d8b5a", "grey": 0.8 }, "me": { "base": "son", "hair": "short", "skin": "#c98f68" } }`. Fields: `skin`, `hair` (`bun` `ponytail` `boy` `youth` `short`), `hairColor`, `grey` 0-1, `shirt`, `pants`, `age` 0-1 (wrinkles), `mustache`, `backpack` (colour), `shoulder`, `girth`.

| Pose field | |
|---|---|
| `at`, `yaw` | feet (or seat) position on the floor and direction |
| `sit`, `hip` | sitting: pelvis height 0.42-0.47 on chairs and bed |
| `lean`, `hunch`, `twist`, `nod`, `headTilt` | small numbers, 0.05-0.5 |
| `look` | point the head and eyes turn to. Always set it: it is most of the acting |
| `face` | `calm` `warm` `joy` `tired` `sad` `hurt` `surprised` `shy` `curious` `angry` `worn` `down`, or a `blend` |
| `open` | mouth 0-1; pass the context's `open` to the one who speaks |
| `blink` 1 = eyes shut, `tear` 0-1, `chew` = t | |
| `r`, `l` | right and left hand targets; `rDir`, `lDir` where the fingers point; `grip`, `gripL` 0-1; `elbow` pushes elbows out |
| `walk` | `T * 5` to `T * 6`, and move `at` 0.4-0.7 m/s |
| `sticks`, `gap` | chopsticks with their tips at this point (right hand) |
| `pack`, `gold`, `lie` | backpack, earrings, lying on the back |

Without `r`/`l` the arms hang down. A hand that does not reach stops at arm's length.

**Ready-made (`src/engine/poses.ts`)**: `dinner` `sitAtTable` `eatAtTable` `reach` · `porch` `porchProps` `porchPose` `onPhone` `weep` · `bike` `ride` · `desk` `onBed` `underBlanket`. Each takes overrides: `sitAtTable(W, "dad", "left", { face: "shy", open })`.

## Things

`W.put(name, [x, y, z], yaw?, tilt?)` shows a thing for this shot and returns it.

Food: `fish` (`W.steaks(1..3)`), `held` (one piece, for chopsticks), `greens` `headPlate` `bowlA` `bowlB` `bowlC` (rice) `bowlEmpty` `cup` `cup2` `sticks1` `sticks2` `cover` (upturned bowl), `W.steam([x, y, z])`. House: `stoolA` `stoolB` `sideTable` `tea` `tet` (blossom branch in a pot). Papers: `testA`..`testF` (graded tests) `award` `notebook` `bag` `money`. `phone` lies screen up, `.userData.on(true)` = incoming call. `bike`. `shards` with `.userData.set(seconds)` = a bowl breaking.

Things lie flat by default. New thing: add a builder to `PROPS` in `film.ts` with the helpers from `mats.ts` (`rbox`, `ball`, `caps`, `skin`) and `lathe` from `props.ts`.

## Cutting

- A new picture every 2-4 seconds; longer for the moment that matters and for the end (5-8 s).
- Wide to say where we are, then the face of the person the line is about, then the hands or the thing. When somebody speaks, show them.
- Cut on the word that names what we see (`on: "phone"`).
- Something moves in every shot: the camera a little, a look, a hand, breathing.
- End on a wide shot that slowly pulls back.
