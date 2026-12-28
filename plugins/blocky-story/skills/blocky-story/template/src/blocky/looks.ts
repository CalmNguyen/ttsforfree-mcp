// Lighting presets. A look sets the sky, haze, sun, fill light, exposure and whether windows / lamps glow.
import type { LookId } from "./types";

export type LookDef = {
  sky: [string, string, string];
  fog: { color: string; density: number };
  sun: { color: string; intensity: number; dir: [number, number, number] };
  hemi: { sky: string; ground: string; intensity: number };
  exposure: number;
  windows: number; // emissive strength of windows
  lamps: boolean;
  stars?: boolean;
  moon?: boolean;
  sunDisc?: string;
};

export const LOOKS: Record<LookId, LookDef> = {
  day: {
    sky: ["#5aa6f5", "#cfe6fb", "#b9c8d6"],
    fog: { color: "#cddff0", density: 0.0075 },
    sun: { color: "#fff1dc", intensity: 2.4, dir: [-0.55, 1, 0.65] },
    hemi: { sky: "#cfe6ff", ground: "#8a7a64", intensity: 1.05 },
    exposure: 1.0,
    windows: 0.05,
    lamps: false,
  },
  dawn: {
    sky: ["#8f8fd6", "#f3c3d2", "#c9a9b9"],
    fog: { color: "#e6c3cf", density: 0.011 },
    sun: { color: "#ffd9c2", intensity: 1.9, dir: [0.7, 0.55, 0.4] },
    hemi: { sky: "#f1d4e6", ground: "#7d6470", intensity: 0.95 },
    exposure: 1.02,
    windows: 0.25,
    lamps: false,
  },
  sunset: {
    sky: ["#4f5fae", "#ffab6e", "#c98b6a"],
    fog: { color: "#f0a77c", density: 0.012 },
    sun: { color: "#ffb26b", intensity: 2.3, dir: [0.85, 0.32, -0.45] },
    hemi: { sky: "#ffcaa0", ground: "#6e4a3a", intensity: 0.85 },
    exposure: 1.0,
    windows: 0.55,
    lamps: true,
    sunDisc: "#ffd28a",
  },
  night: {
    sky: ["#060d26", "#22305e", "#1a2244"],
    fog: { color: "#1b2448", density: 0.014 },
    sun: { color: "#a9bcff", intensity: 0.75, dir: [-0.4, 1, 0.3] },
    hemi: { sky: "#4a5c9c", ground: "#1b1a26", intensity: 0.55 },
    exposure: 1.15,
    windows: 1.25,
    lamps: true,
    stars: true,
    moon: true,
  },
  storm: {
    sky: ["#3a4150", "#7d8594", "#4c525c"],
    fog: { color: "#6d7482", density: 0.02 },
    sun: { color: "#d6defa", intensity: 0.9, dir: [0.2, 1, 0.4] },
    hemi: { sky: "#a8b2c6", ground: "#3a3a40", intensity: 0.8 },
    exposure: 1.05,
    windows: 0.7,
    lamps: true,
  },
  // plain white photo studio (thumbnails, product-style shots); use with set "studio"
  studio: {
    sky: ["#f4f5fb", "#ffffff", "#ffffff"],
    fog: { color: "#ffffff", density: 0.012 },
    sun: { color: "#ffffff", intensity: 2.6, dir: [-0.5, 1, 0.8] },
    hemi: { sky: "#ffffff", ground: "#d9dbe6", intensity: 1.5 },
    exposure: 1.4,
    windows: 0.05,
    lamps: false,
  },
  fog: {
    sky: ["#a9b1bd", "#c6ccd5", "#b9bfc8"],
    fog: { color: "#c3c9d2", density: 0.042 },
    sun: { color: "#e6ebf5", intensity: 1.0, dir: [0.2, 1, 0.5] },
    hemi: { sky: "#dfe5ee", ground: "#7d7a78", intensity: 1.15 },
    exposure: 0.98, windows: 1.0, lamps: true,
  },
  fogwarm: {
    sky: ["#f6dcae", "#e2d2b8", "#c9c2ba"],
    fog: { color: "#dccdb4", density: 0.036 },
    sun: { color: "#ffdca0", intensity: 1.7, dir: [0.3, 1, 0.5] },
    hemi: { sky: "#fff0d0", ground: "#8d8478", intensity: 1.1 },
    exposure: 1.0, windows: 0.8, lamps: true,
  },
  cloudtop: {
    sky: ["#2f74da", "#ffc27a", "#ffc490"],
    fog: { color: "#ffe2ba", density: 0.0034 },
    sun: { color: "#ffe0a6", intensity: 2.7, dir: [0, 0.5, 1] },
    hemi: { sky: "#dcecff", ground: "#f3c9a0", intensity: 1.0 },
    exposure: 1.02, windows: 0.2, lamps: false, sunDisc: "#fff2bd",
  },
  interior: {
    sky: ["#9cc8f0", "#e8f1fa", "#d6dde3"],
    fog: { color: "#e9e2d6", density: 0.004 },
    sun: { color: "#fff0d8", intensity: 1.5, dir: [0.4, 1, 0.7] },
    hemi: { sky: "#fff4e4", ground: "#8a7462", intensity: 1.15 },
    exposure: 1.0,
    windows: 0.9,
    lamps: true,
  },
};
