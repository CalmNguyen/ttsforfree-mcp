// Data of one "blocky 3D story" video (TTSForFree's own engine, Three.js inside Remotion).
// One shot = one sentence of narration with its own TTSForFree audio; the engine reads this JSON only,
// so a new video never needs code changes. Units: 1 = one stud; an avatar is 5.2 tall. Ground is y = 0.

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
  /** effect "radio": old loudspeaker sound (applied by scripts/blocky-audio.mjs) */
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
  /** narrator voice name as in the TTSForFree Voice Library (scripts/blocky-voice.mjs) */
  voice?: string;
  /** big hook text on the first shot (3-5 words) */
  hookText?: string;
};
