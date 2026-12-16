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

Looks: `day`, `dawn`, `sunset`, `night` (stars, moon, lit windows and lamps), `storm` (dark, use with rain + flash), `interior`.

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
  | "jump" | "hold" | "facepalm" | "cross" | "talk" | "bow" | "laugh" | "scared";

export type HairStyle = "none" | "short" | "spiky" | "bun" | "long" | "curly" | "mohawk" | "pigtails";
export type HatStyle = "none" | "cap" | "beanie" | "crown" | "wizard" | "headband" | "chef" | "helmet";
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

export type SetId = "street" | "room" | "park" | "plaza" | "school" | "beach";
export type LookId = "day" | "sunset" | "night" | "interior" | "storm" | "dawn";

export type ActorDef = {
  /** key of `cast` */
  id: string;
  /** [x, z] on the ground */
  pos: [number, number];
  /** degrees; 0 faces the default camera (+Z), 90 faces +X */
  yaw?: number;
  /** walk to [x, z] over the whole shot (use with clip "walk" / "run") */
  to?: [number, number];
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
  kind: "house" | "door" | "chest" | "sign" | "tree" | "lamp" | "crate" | "table" | "well" | "gate" | "tower" | "bench" | "fountain" | "box" | "key" | "rock" | "cloud";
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
  /** house: number of storeys (1..60) and an extra storey that rises in on a word */
  floors?: number;
  growOnWord?: number;
  /** tall props sway (storm), 0..1 */
  sway?: number;
};

export type Shot = {
  /** the sentence spoken in this shot (= captions, one word at a time) */
  text: string;
  narration?: { voice?: string; url?: string; file?: string; durationSec?: number; credits?: number };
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
