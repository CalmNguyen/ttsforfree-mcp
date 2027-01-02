import type { Fig } from "./people";
import type { V } from "./kit";
import type { Actor, Do, Line, Shot as Base, Story as BaseStory, Text, When } from "../tale/types";
export type { Line, Text, When };
/** camera: x, y in the world (0,0 = middle of the picture) and zoom */
export type Cam = [number, number, number];
export type Who = Fig & { to?: V; on?: When; off?: When; secs?: number; behind?: boolean; dim?: number };
export type Flock = { kind: "coucal" | "duck"; at: V; size?: number; left?: boolean; eyes?: When; behind?: boolean };
export type Lamp = { at: V; size?: number; power?: number; off?: When; drift?: V; body?: boolean };
export type Fx =
  | { id: "face"; at: V; size: number; on?: When; open?: When; rise?: number; secs?: number; tilt?: number; off?: When; behind?: boolean }
  | { id: "peek"; at: V; size: number; on?: When; open?: When }
  | { id: "eyes"; at: V; gap?: number; r?: number; on?: When; col?: string }
  | { id: "splash"; at: V; on?: When }
  | { id: "shadow"; at: V; size: number; act?: string; as?: string; on?: When; to?: V }
  | { id: "hands"; at: V; on?: When; size?: number }
  | { id: "black" | "blink" | "shake" | "rain" | "embers" | "bowl"; on?: When };
export type Night = { place: string; hour?: "night" | "dawn"; cam?: Cam; to?: Cam; /** other camera for the 9:16 film */ tall?: [Cam, Cam]; people?: Who[]; /** people with faces, from the cast of the 2D stories. `at` = [x, 0] with 0 in the middle */ actors?: Actor[]; do?: Do[]; /** where they stand */ floor?: number; /** ids that give off a cold light of their own; `fade` = when they dissolve */ spirits?: { id: string; fade?: When; show?: number }[]; /** how loud the dread is, 0..1 */ fear?: number; birds?: Flock[]; lamps?: Lamp[]; fx?: Fx[]; fog?: number; dark?: number; big?: { text: Text; on?: When; off?: When } };
export type Shot = Omit<Base, "place" | "people" | "fx" | "do" | "hour" | "cam" | "cams"> & Night;
/** what kind of ghost story this is; scripts/series.mjs keeps the last episodes apart */
export type Plan = { shape: string; teller: string; opening: string; wants: string; ending: string; night: string; after: string };
export type Story = Omit<BaseStory, "shots"> & { shots: Shot[]; plan?: Plan; /** longest silence kept inside a line, seconds */ pause?: number };
