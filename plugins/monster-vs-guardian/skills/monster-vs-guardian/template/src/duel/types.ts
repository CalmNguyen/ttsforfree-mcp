// story.json of a "hunter vs guardian" Short: every sentence is one shot.
export type Expr = "calm" | "smile" | "grin" | "angry" | "snarl" | "shout" | "scared" | "sad" | "smug" | "sleep";
export type Clip =
  | "idle" | "walk" | "run" | "point" | "raise" | "claws" | "swing" | "throw" | "guard" | "hurt" | "fall"
  | "sit" | "eat" | "scared" | "laugh" | "fly" | "pull" | "bow" | "ride" | "arms" | "stiff" | "hop";
export type SceneId = "room" | "village" | "bamboo" | "graveyard" | "castle" | "forest" | "sea" | "sky" | "mirror" | "void";
export type LookId = "night" | "blood" | "fire" | "dawn" | "candle" | "storm";
export type Hold = "none" | "ironrod" | "brokenrod" | "bamboo" | "staff" | "hammer" | "scythe" | "spear" | "sword" | "axe" | "ricepot" | "lantern"
  | "cane" | "bolt" | "club" | "kanabo" | "bow" | "trident" | "fan" | "keris" | "saber" | "sickle" | "whip" | "sack" | "bell" | "broom" | "book" | "torch" | "stake" | "skull";

export type CharacterDef = {
  name: { en: string; vi: string };
  side: "hunter" | "guardian" | "you";
  /** country or people the story comes from, shown on the card */
  land?: { en: string; vi: string };
  /** story notes: why a normal attack fails, and how the tale says it can be beaten */
  rule?: string;
  weak?: string;
  region?: "vietnam" | "thailand" | "seasia" | "eastasia" | "southasia" | "mideast" | "africa" | "europe" | "americas" | "oceania";
  /** human (default), a flying head with trailing roots, a floating flame, or a four-legged animal */
  form?: "human" | "head" | "wisp" | "beast";
  beast?: { long?: number; tall?: number; hoof?: boolean; mane?: string; back?: "spikes" | "flame"; coat?: "stripes" | "spots" | "scales" | "stone"; shell?: string; /** one ear broken off */ chipped?: boolean };
  /** 1 = adult */
  scale?: number;
  skin: string;
  body: {
    style: "coat" | "armor" | "robe" | "shirt" | "bandage" | "fur" | "bare" | "straw" | "bib" | "dress" | "shroud" | "bones" | "bark" | "stone" | "scale" | "plain";
    color: string;
    color2?: string;
    trim?: string;
    /** shoulder width, default 170 */
    wide?: number;
  };
  legs: { color: string; boots: string; hidden?: boolean; kind?: "snake" | "fish" | "one" | "cut" | "hoof" | "claw"; backwards?: boolean; thick?: number };
  arms?: { color?: string; claws?: boolean; thick?: number; pairs?: number; /** scratches on the lower arms, in this colour */ scars?: string };
  head?: { w?: number; h?: number; shape?: "round" | "long" | "wolf" | "jackal" | "skull" | "sack" | "monkey"
    | "fox" | "tiger" | "lion" | "bear" | "horse" | "bull" | "goat" | "boar" | "fish" | "croc" | "bird" | "snake" | "elephant" | "insect" | "pumpkin" | "none"; color2?: string };
  eyes: { style: "normal" | "slit" | "glow" | "hollow"; color: string; /** 0 = no face, 1 = cyclops */ count?: number };
  nose?: "long" | "big";
  marks?: { style: "stitches" | "paint" | "tears" | "cracks" | "spots" | "slit" | "talisman" | "third" | "mask"; color: string };
  horns?: { style: "bull" | "goat" | "ram" | "antlers" | "spike" | "one"; color: string };
  wings?: { style: "bat" | "bird" | "insect" | "tray"; color: string; size?: number };
  tail?: { style: "fox" | "peacock" | "tuft" | "devil" | "croc" | "flame"; color: string; color2?: string; count?: number };
  /** 1 = normal, 2 = a neck as long as a second head, 4 = snake-like */
  neck?: number;
  /** colour of the spider legs on the back */
  spider?: string;
  shell?: string;
  shield?: string;
  beads?: string;
  trail?: string;
  tongue?: boolean;
  brow?: string;
  teeth?: "fangs" | "sharp" | "flat" | "tusks";
  mouthColor?: string;
  hair?: { style: "slick" | "short" | "messy" | "long" | "wet" | "topknot" | "tuft" | "mane" | "braids" | "snakes" | "flame" | "afro" | "bun" | "spikes" | "mohawk"; color: string };
  beard?: string;
  /** a line around the neck */
  thread?: string;
  /** a scarf wound round the neck, in this colour */
  scarf?: string;
  hat?: { style: "crown" | "helmet" | "straw" | "hood" | "headband" | "nemes" | "winged" | "feathers"
    | "conical" | "turban" | "kabuto" | "crest" | "lion" | "jaguar" | "wide" | "tophat" | "sombrero" | "official" | "qing" | "gat" | "fez" | "fur" | "spire" | "laurel" | "flower" | "plumes" | "veil" | "witch" | "scarf" | "bamboohat"; color: string; color2?: string };
  cape?: { color: string; inner: string; collar?: boolean };
  hold?: Hold;
  /** glow around the character */
  aura: string;
};

export type Point = [number, number];

export type ActorDef = {
  /** a character, or "@hunters" / "@guardians": everybody of that team who is still in the fight, side by side */
  id: string;
  /** distance between the members of a team, default 300 */
  gap?: number;
  /** x, y in world pixels; the ground is y = 0, up is negative, an adult is about 800 tall */
  at: Point;
  to?: Point;
  /** how the move is timed: whole shot (default), or from a word on */
  moveOnWord?: number;
  /** -1 looks left, 1 looks right, 0 at the camera */
  face?: number;
  back?: boolean;
  scale?: number;
  scaleTo?: number;
  clip?: Clip;
  clips?: { word: number; clip: Clip }[];
  expr?: Expr;
  exprs?: { word: number; expr: Expr }[];
  hold?: Hold;
  /** mouth moves with the sentence */
  talk?: boolean;
  /** rides the iron horse */
  mount?: "horse";
  /** appear / vanish on a word (as smoke) */
  showOnWord?: number;
  hideOnWord?: number;
  /** only a black shape with glowing eyes */
  silhouette?: boolean;
  /** draw in front of the effects */
  front?: boolean;
  rot?: number;
};

export type CameraDef = { at?: Point; zoom?: number; to?: Point; zoomTo?: number; rot?: number; shake?: number; whip?: "left" | "right" };

export type FxDef = {
  type:
    | "fire" | "mist" | "bats" | "embers" | "ash" | "rain" | "bolt" | "slash" | "hit" | "ring" | "dust" | "speed" | "rays"
    | "stakes" | "shatter" | "water" | "flash" | "dark" | "eyes" | "quake" | "giantbat" | "horse" | "rice" | "grain" | "bowl" | "grove" | "door" | "sparkle"
    /** a mountain that rises, a cage of thorny branches, a rooster that crows */
    | "hill" | "thorns" | "rooster"
    /** things (props.ts) */
    | "gate" | "ball" | "peach" | "bag" | "bed" | "sun" | "paddy" | "bundle" | "lute" | "notes" | "arrow" | "cloud" | "elephant" | "branch" | "orb"
    /** the picture through a gap in a door */
    | "slit";
  at?: Point;
  to?: Point;
  word?: number;
  /** stop on this word */
  until?: number;
  color?: string;
  count?: number;
  size?: number;
  front?: boolean;
  /** behind everybody */
  back?: boolean;
};

export type Shot = {
  text: string;
  /** small second line under the caption (another language) */
  sub?: string;
  narration?: { file?: string; url?: string; durationSec?: number; voice?: string; pause?: number; /** start (s) of the 2nd, 3rd... sentence */ breaks?: number[] };
  durationSec?: number;
  /** the opening wheel stops on this character */
  spin?: "hunter" | "guardian";
  /** team stories: a full-screen card, this hunter against this guardian */
  versus?: [string, string];
  /** team stories: the two who fight now, lit up in the line-up */
  pair?: [string, string];
  /** team stories: who is beaten, on which word */
  out?: { id: string; word?: number }[];
  scene?: SceneId;
  /** leave out the blurred plants in front of the camera */
  clear?: boolean;
  look?: LookId;
  seed?: number;
  actors?: ActorDef[];
  cam?: CameraDef;
  cuts?: { word: number; cam: CameraDef }[];
  fx?: FxDef[];
  /** big words over the picture */
  title?: string;
  highlight?: string[];
  sfx?: { name: string; word?: number; volume?: number }[];
};

export type DuelStory = {
  id: string;
  lang: string;
  title: string;
  hunter: string;
  guardian: string;
  /** several on each side (2-4): the wheel becomes reels, and the line-up on top replaces the board. hunter and guardian are the leaders */
  team?: { hunters: string[]; guardians: string[]; /** shots with the line-up on top */ from?: number; to?: number };
  /** order of the cards on the two wheels (default: every character of that side) */
  wheel?: { hunters?: string[]; guardians?: string[] };
  /** what the guardian tries, shown on top during the fight. show = shot where the label is revealed (a "?" before that), shot + word = where it fails or works */
  board?: { from: number; to: number; tries: { label: string; show?: number; shot: number; word?: number; ok: boolean }[] };
  labels: { top: string; hunter: string; guardian: string };
  hookText?: string;
  /** narrator, the voice name exactly as in the TTSForFree Voice Library; a shot can use another one in narration.voice */
  voice?: string;
  /** speed of the narrator, 1 = as recorded */
  speed?: number;
  handle?: string;
  /** background loops: from the first to the last shot (numbers from 0), volume 0..1 */
  music?: { file: string; from?: number; to?: number; volume?: number }[];
  /** extra or changed characters */
  cast?: Record<string, CharacterDef>;
  shots: Shot[];
};
