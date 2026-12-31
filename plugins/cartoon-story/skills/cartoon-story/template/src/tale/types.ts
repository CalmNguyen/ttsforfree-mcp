// story.json: one film in one or more languages. The directions are written once; only the words and the voices change with the language.
import type { ActId } from "./acts";
import type { FxId } from "./fx";
import type { Item } from "./items";
import type { FaceId, Person } from "./person";
import type { PlaceId } from "./places";
import type { Hour } from "./sets";
import type { ThingId } from "./things";

/** the same words in every language of the film. Put {a mark} into a line to hang an action on that word: "Then he {gone}ran away." */
export type Text = string | Record<string, string>;
/** when: a mark from a line ("gone"), "L2" = start of line 2, "L2.end", "end", or seconds from the start of the shot */
export type When = string | number;
/** "left", "right", "us" (into the camera), "up", "down" or the id of somebody in the shot */
export type Look = string;
export type Stance = "stand" | "sit" | "kneel" | "lie";
/** one thing (small ones go into the hand they look to, big ones into both hands), or [left hand, right hand] */
export type Holding = Item | "none" | [Item | "none", Item | "none"];
export type Actor = {
  /** somebody from cast.ts, an animal, or one of `cast` in this file */ id: string; /** the same character twice in one shot: give the second one another id and name the character here */ as?: string;
  /** x 0..1920 (960 = middle), depth 0 = at the front, 1 = at the back */ at: [number, number?]; stance?: Stance; act?: ActId; face?: FaceId; look?: Look; hold?: Holding; /** words on a jar or a sign */ label?: Text; size?: number; hidden?: boolean;
};
export type Do = { on: When; who: string; act?: ActId; face?: FaceId; look?: Look; hold?: Holding; label?: Text; stance?: Stance; /** walks there */ to?: [number, number?]; run?: boolean; /** seconds for the way, instead of the normal speed */ secs?: number; hidden?: boolean };
export type Cam = { /** who or what to frame: ids, or [x, y] of the 1920x1080 world */ on?: string | string[] | [number, number]; size?: "wide" | "full" | "medium" | "close" | "face"; move?: "in" | "out" | "left" | "right" | "still"; /** seconds to glide there, 0 = cut (default) */ glide?: number; shake?: number };
export type Line = { /** id of the speaker, or "narrator" */ who: string; text: Text; face?: FaceId; act?: ActId; look?: Look; /** seconds of silence before the line, default 0.12 */ gap?: number; cam?: Cam; /** no caption */ quiet?: boolean };
export type Thing = { id: ThingId; at: [number, number?]; size?: number; flip?: boolean; /** food on a table, or the kind of tree */ on?: string[]; label?: Text; from?: When; until?: When; to?: [number, number?] };
export type Fx = { id: FxId; on?: When; until?: When; /** above the head of this person */ who?: string; at?: [number, number]; size?: number; label?: Text };
export type Shot = {
  place: PlaceId; hour?: Hour; people?: Actor[]; things?: Thing[]; lines?: Line[]; do?: Do[]; cam?: Cam; cams?: (Cam & { at: When })[]; fx?: Fx[]; sfx?: { name: string; on?: When; volume?: number }[];
  /** seconds: total length of a shot without words, or the pause after the last word (default 0.3) */ hold?: number; enter?: "cut" | "fade" | "iris" | "swipe"; /** big words on the picture */ title?: { text: Text; sub?: Text; from?: When; until?: When };
};
export type Clip = { file: string; seconds: number; /** starts of the 2nd, 3rd... sentence */ breaks?: number[]; /** how loud, 30 digits a second: moves the mouth */ mouth?: string; text?: string };
export type Story = {
  id: string; title: Text; /** voice names from the TTSForFree library: { "vi": { "narrator": "...", "king": "..." } } */ voices: Record<string, Record<string, string>>; speed?: number;
  /** new characters, or changes to old ones: { "aunt": { "like": "farmwife", "hatColor": "#aa3344" } } */ cast?: Record<string, Partial<Person> & { like?: string }>;
  music?: { name: string; from?: number; to?: number; volume?: number }[]; shots: Shot[];
};
export type Voices = Record<string, Clip>;
