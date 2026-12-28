# story.json schema

Units: 1 = one stud; an adult avatar is 5.2 tall, a kid with `scale: 0.8` about 4.2. Ground is y = 0.
Actors stand around the origin; the default camera looks from +Z toward -Z, so put houses, towers and doors at negative z (e.g. `[0, -8]`).
Word indexes (`faces`, `clips`, `cuts`, `openOnWord`, `growOnWord`, `sfx.word`, `flash.word`) count the words of the shot's `text` from 0.

## Sets and looks
| set | what it is |
|---|---|
| street | cobbled street, houses on both sides, lamp posts |
| plaza | tiled square, houses in a ring, fountain |
| park | grass, path, trees, hills |
| beach | sand, sea, palm trees |
| room | wooden floor, walls, window, shelf, rug (indoor) |
| school | classroom with blackboard and desks (indoor) |
| studio | plain floor for product-style shots (use with look `studio`) |
| sky | nothing but air: the top of a staircase, above the clouds |

Looks: `day`, `dawn`, `sunset`, `night` (stars, moon, lit windows and lamps), `storm` (dark, use with rain + flash), `interior`, `studio` (white), `fog` (thick grey fog, lamps on), `fogwarm` (the same fog with sun behind it), `cloudtop` (above the clouds, golden sky; the sun stands in front of the first actor on the staircase).

## Stairs, fog and clouds
A `stairs` prop is a spiral staircase floating around `pos` (put a house on the same `pos`). Step 0 is on the ground, each step is 0.5 higher, 26 steps make one turn.

- `floors`: steps already there (0-500). `growOnWord` + `add`: new steps pop in on that word (default 1).
- Actor on it: `stair: 56` (stands on step 56) or `stair: 20, toStair: 34` with clip `walk` (climbs during the shot). `pos` is ignored, `yaw` 0 faces outward, away from the house; without a `yaw` a climbing actor looks along the stairs.
- Prop on it: `stair: 25` on a `sign`, `ball`, `box`... (scale signs to about 0.5).
- Camera: target the actor as usual, or `"stair:57"` for a step. `angle` 0 looks at the actor from outside; keep it between -45 and 30 so the stairs do not hide the face.
- The whole tower from the street: `{ "type": "low", "target": [0, 30, -9], "dist": 30, "height": 1.4, "fov": 70 }`.
- Reveal above the clouds: set `sky`, look `cloudtop`, props `stairs` + `{ "kind": "cloudsea", "pos": [0, 0] }`, camera `wide` with `angle` 172 to look over the shoulder at the sun.

`examples/fail-stairs.json` (in `template/`) uses all of it.


## Example shot
```json
{
  "text": "My house grew one floor.",
  "set": "street", "look": "day", "seed": 7,
  "highlight": ["one", "floor"],
  "props": [{ "kind": "house", "pos": [0, -6], "floors": 1, "growOnWord": 2 }],
  "actors": [{ "id": "leo", "pos": [-2, -1], "yaw": 160, "clip": "idle", "clips": [{ "word": 2, "clip": "cheer" }], "face": "shock", "faces": [{ "word": 3, "face": "grin" }] }],
  "camera": { "type": "wide", "target": [0, 3.5, -5], "push": 0.12 },
  "vfx": [{ "type": "sparkle", "at": [0, 6, -3] }, { "type": "confetti" }],
  "sfx": [{ "name": "pop", "word": 2 }]
}
```

## Types
```ts
export type Expression =
  | "neutral" | "happy" | "grin" | "sad" | "shock" | "angry" | "worried" | "smug" | "determined" | "sleepy" | "cry" | "love";

export type Look = "center" | "left" | "right" | "up" | "down";

export type Clip =
  | "idle" | "walk" | "run" | "wave" | "point" | "cheer" | "shock" | "think" | "sad" | "shrug"
  | "jump" | "hold" | "facepalm" | "cross" | "talk" | "bow" | "laugh" | "scared" | "sing";

export type HairStyle = "none" | "short" | "spiky" | "bun" | "long" | "curly" | "mohawk" | "pigtails";
export type HatStyle = "none" | "cap" | "beanie" | "crown" | "wizard" | "headband" | "chef" | "helmet" | "nonla";
export type Pattern = "plain" | "stripes" | "plaid" | "hoodie" | "star" | "overalls" | "jacket" | "dress";
export type HandProp = "none" | "key" | "lantern" | "book" | "phone" | "flag" | "sword" | "cup" | "flower" | "bag" | "wand" | "broom";

export type Character = {
  name?: string;
  skin: string;
  shirt: string;
  /** second colour of the pattern (stripes, plaid, jacket lapels...) */
  shirt2?: string;
  pattern?: Pattern;
  pants: string;
  shoes?: string;
  hair?: { style: HairStyle; color: string };
  hat?: { style: HatStyle; color: string };
  glasses?: boolean;
  /** 0.6..1.1: kids are smaller (default 1). */
  scale?: number;
};

export type SetId = "street" | "room" | "park" | "plaza" | "school" | "beach" | "studio" | "sky";
export type LookId = "day" | "sunset" | "night" | "interior" | "storm" | "dawn" | "fog" | "fogwarm" | "cloudtop" | "studio";

export type ActorDef = {
  /** key of `cast` */
  id: string;
  /** [x, z] on the ground */
  pos: [number, number];
  /** degrees; 0 faces the default camera (+Z), 90 faces +X */
  yaw?: number;
  /** walk to [x, z] over the whole shot (use with clip "walk" / "run") */
  to?: [number, number];
  /** stand on / climb between steps of the staircase in this shot (pos is ignored; yaw is relative to facing outward) */
  stair?: number;
  toStair?: number;
  face?: Expression;
  /** expression changes on a word of the shot's sentence (index from 0) */
  faces?: { word: number; face: Expression }[];
  clip?: Clip;
  /** clip changes on a word */
  clips?: { word: number; clip: Clip }[];
  look?: Look;
  /** mouth follows the narration (the narrator, or a character whose line this is) */
  talk?: boolean;
  prop?: HandProp;
  propColor?: string;
};

export type ShotType = "wide" | "medium" | "close" | "extreme" | "ots" | "low" | "high" | "aerial" | "two";

export type CameraDef = {
  type: ShotType;
  /** actor id (or [x, y, z]) the camera frames */
  target?: string | [number, number, number];
  /** for "ots": whose shoulder we look over */
  over?: string;
  /** orbit angle around the target in degrees (0 = from the front, 90 = from screen-right) */
  angle?: number;
  /** push-in amount over the shot (default 0.18); negative pulls out */
  push?: number;
  /** horizontal drift in degrees over the shot */
  orbit?: number;
  /** the shot starts with a whip pan from this side */
  whip?: "left" | "right";
  /** camera shake strength 0..1 (impacts, panic) */
  shake?: number;
  fov?: number;
  /** overrides: camera distance from the target, and absolute camera height */
  dist?: number;
  height?: number;
};

export type VfxDef =
  | { type: "sparkle"; at?: [number, number, number]; color?: string; count?: number }
  | { type: "rain"; heavy?: boolean }
  | { type: "snow" }
  | { type: "embers" }
  | { type: "glow"; at: [number, number, number]; color?: string; size?: number }
  | { type: "confetti" }
  | { type: "fireflies" }
  | { type: "flash"; word?: number }
  | { type: "dust"; at?: [number, number, number] };

export type SetProp = {
  kind: "house" | "door" | "chest" | "sign" | "tree" | "lamp" | "crate" | "table" | "well" | "gate" | "tower" | "bench" | "fountain" | "box" | "key" | "rock" | "cloud" | "cart" | "speaker" | "radio" | "stairs" | "ball" | "cloudsea";
  /** stairs: how many steps pop in on growOnWord (default 1) */
  add?: number;
  /** stand this prop on a step of the staircase */
  stair?: number;
  /** slide to [x, z] over the shot (ball) */
  to?: [number, number];
  /** cloudsea: height of the cloud tops (default: just below the top of the stairs) */
  y?: number;
  pos: [number, number];
  yaw?: number;
  color?: string;
  /** text for signs (short) */
  label?: string;
  scale?: number;
  /** door / gate / chest: open amount 0..1, or animate from 0 to 1 on a word */
  open?: number;
  openOnWord?: number;
  /** emissive glow (gold key, magic door) */
  glow?: string;
  /** house: number of storeys (1..60) and an extra storey that rises in on a word; stairs: number of steps (0..500) */
  floors?: number;
  growOnWord?: number;
  /** tall props sway (storm), 0..1 */
  sway?: number;
};

export type Shot = {
  /** the sentence spoken in this shot (= captions, one word at a time) */
  text: string;
  /** effect "radio": old loudspeaker sound (applied by scripts/audio.mjs) */
  narration?: { effect?: "radio"; tempo?: number; pause?: number; voice?: string; url?: string; file?: string; durationSec?: number; credits?: number };
  /** seconds, only when there is no narration */
  durationSec?: number;
  set: SetId;
  look: LookId;
  /** seed of the set's random layout: same seed = same place */
  seed?: number;
  actors: ActorDef[];
  props?: SetProp[];
  /** background crowd */
  crowd?: { count: number; area: [number, number, number, number]; mood?: "calm" | "cheer" | "panic" | "worried"; walk?: boolean; seed?: number };
  camera: CameraDef;
  /** extra cuts inside the sentence: a new camera from a word on */
  cuts?: { word: number; camera: CameraDef }[];
  /** small label at the top of the frame (whose voice this is...) */
  badge?: string;
  vfx?: VfxDef[];
  /** caption words drawn in the accent colour */
  highlight?: string[];
  /** synthesised sound on the first frame (or on a word) */
  sfx?: { name: "whoosh" | "pop" | "punch" | "ding" | "boom" | "click" | "cash" | "drop"; word?: number; volume?: number }[];
};

export type BlockyStory = {
  id: string;
  lang: string;
  title: string;
  /** default 1080x1920 */
  width?: number;
  height?: number;
  /** words to keep capitalised in captions (names) */
  names?: string[];
  cast: Record<string, Character>;
  shots: Shot[];
  /** quiet background music file under public/ (optional), played about 18 dB under the voice */
  music?: string;
  /** big hook text on the first shot (3-5 words) */
  hookText?: string;
};
```
