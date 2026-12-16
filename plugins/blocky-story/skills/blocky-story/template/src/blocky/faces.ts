// Flat drawn faces on the front of the block head: big round eyes, simple brows and mouth.
// A face = expression + mouth state (0 closed, 1 half, 2 open) + blink + gaze; every combination is one cached texture.
import * as THREE from "three";
import type { Expression, Look } from "./types";

const cache = new Map<string, THREE.Texture>();
const S = 256;

type Spec = {
  brow: number; // tilt: + = angry (inner ends down), - = worried
  browY: number; // offset up (+) / down
  eye: "round" | "happy" | "wide" | "half" | "x" | "heart";
  mouth: "smile" | "grin" | "flat" | "frown" | "o" | "smirk" | "wobble";
  blush?: boolean;
  tears?: boolean;
};

const SPECS: Record<Expression, Spec> = {
  neutral: { brow: 0, browY: 0, eye: "round", mouth: "flat" },
  happy: { brow: -0.05, browY: 4, eye: "round", mouth: "smile", blush: true },
  grin: { brow: -0.05, browY: 6, eye: "happy", mouth: "grin", blush: true },
  sad: { brow: -0.35, browY: 0, eye: "round", mouth: "frown" },
  shock: { brow: -0.1, browY: 14, eye: "wide", mouth: "o" },
  angry: { brow: 0.45, browY: -4, eye: "round", mouth: "frown" },
  worried: { brow: -0.4, browY: 6, eye: "round", mouth: "wobble" },
  smug: { brow: 0.15, browY: 0, eye: "half", mouth: "smirk" },
  determined: { brow: 0.3, browY: -2, eye: "round", mouth: "flat" },
  sleepy: { brow: 0, browY: -2, eye: "half", mouth: "flat" },
  cry: { brow: -0.4, browY: 4, eye: "round", mouth: "frown", tears: true },
  love: { brow: -0.1, browY: 6, eye: "heart", mouth: "smile", blush: true },
};

const GAZE: Record<Look, [number, number]> = { center: [0, 0], left: [-6, 0], right: [6, 0], up: [0, -6], down: [0, 6] };

function drawEye(g: CanvasRenderingContext2D, x: number, y: number, spec: Spec, blink: boolean, gaze: [number, number], side: -1 | 1) {
  g.lineCap = "round";
  if (blink || spec.eye === "happy") {
    g.strokeStyle = "#1b1b1b";
    g.lineWidth = 7;
    g.beginPath();
    if (spec.eye === "happy" && !blink) g.arc(x, y + 6, 15, Math.PI * 1.15, Math.PI * 1.85);
    else { g.moveTo(x - 15, y + 2); g.quadraticCurveTo(x, y + 9, x + 15, y + 2); }
    g.stroke();
    return;
  }
  if (spec.eye === "heart") {
    g.fillStyle = "#e0245e";
    g.beginPath();
    g.moveTo(x, y + 14);
    g.bezierCurveTo(x - 26, y - 4, x - 10, y - 22, x, y - 8);
    g.bezierCurveTo(x + 10, y - 22, x + 26, y - 4, x, y + 14);
    g.fill();
    return;
  }
  const rx = spec.eye === "wide" ? 21 : 17, ry = spec.eye === "wide" ? 24 : 19;
  g.fillStyle = "#ffffff";
  g.strokeStyle = "#1b1b1b";
  g.lineWidth = 4;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  const pr = spec.eye === "wide" ? 7 : 9;
  g.fillStyle = "#1b1b1b";
  g.beginPath();
  g.arc(x + gaze[0], y + gaze[1] + 1, pr, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.arc(x + gaze[0] + 3, y + gaze[1] - 3, 2.6, 0, Math.PI * 2);
  g.fill();
  if (spec.eye === "half") {
    // heavy lid over the top half
    g.fillStyle = "#1b1b1b";
    g.beginPath();
    g.ellipse(x, y, rx + 2, ry + 2, 0, Math.PI, Math.PI * 2);
    g.fill();
  }
  void side;
}

function drawMouth(g: CanvasRenderingContext2D, spec: Spec, open: number) {
  const cx = S / 2, cy = 172;
  g.strokeStyle = "#1b1b1b";
  g.fillStyle = "#3a1414";
  g.lineWidth = 6;
  g.lineCap = "round";
  if (open > 0 && spec.mouth !== "o") {
    // talking: an open mouth whose shape keeps the expression's corners
    const h = open === 2 ? 22 : 12, w = spec.mouth === "frown" ? 22 : 28;
    const lift = spec.mouth === "smile" || spec.mouth === "grin" ? -4 : spec.mouth === "frown" ? 4 : 0;
    g.beginPath();
    g.moveTo(cx - w, cy + lift);
    g.quadraticCurveTo(cx, cy - 4, cx + w, cy + lift);
    g.quadraticCurveTo(cx, cy + h + 6, cx - w, cy + lift);
    g.fill();
    g.stroke();
    if (open === 2) {
      g.fillStyle = "#e86a7a";
      g.beginPath();
      g.ellipse(cx, cy + h - 2, 11, 5, 0, 0, Math.PI * 2);
      g.fill();
    }
    return;
  }
  g.beginPath();
  switch (spec.mouth) {
    case "smile":
      g.moveTo(cx - 26, cy - 4);
      g.quadraticCurveTo(cx, cy + 18, cx + 26, cy - 4);
      g.stroke();
      break;
    case "grin":
      g.moveTo(cx - 32, cy - 6);
      g.quadraticCurveTo(cx, cy + 34, cx + 32, cy - 6);
      g.closePath();
      g.fillStyle = "#ffffff";
      g.fill();
      g.stroke();
      break;
    case "frown":
      g.moveTo(cx - 22, cy + 10);
      g.quadraticCurveTo(cx, cy - 8, cx + 22, cy + 10);
      g.stroke();
      break;
    case "o":
      g.ellipse(cx, cy + 6, 13, 18, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      break;
    case "smirk":
      g.moveTo(cx - 18, cy + 4);
      g.quadraticCurveTo(cx + 8, cy + 10, cx + 26, cy - 8);
      g.stroke();
      break;
    case "wobble":
      g.moveTo(cx - 24, cy + 4);
      for (let i = 1; i <= 6; i++) g.lineTo(cx - 24 + i * 8, cy + 4 + (i % 2 ? -5 : 5));
      g.stroke();
      break;
    default:
      g.moveTo(cx - 18, cy + 2);
      g.lineTo(cx + 18, cy + 2);
      g.stroke();
  }
}

export function faceTexture(expr: Expression, open: number, blink: boolean, look: Look, glasses: boolean) {
  const key = `${expr}|${open}|${blink}|${look}|${glasses}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const spec = SPECS[expr] ?? SPECS.neutral;
  const gaze = GAZE[look] ?? GAZE.center;
  const ey = 112;
  if (spec.blush) {
    g.fillStyle = "rgba(255,110,120,0.35)";
    g.beginPath(); g.ellipse(62, 150, 18, 10, 0, 0, 7); g.ellipse(194, 150, 18, 10, 0, 0, 7); g.fill();
  }
  drawEye(g, 92, ey, spec, blink, gaze, -1);
  drawEye(g, 164, ey, spec, blink, gaze, 1);
  if (spec.tears && !blink) {
    g.fillStyle = "rgba(90,170,255,0.9)";
    g.beginPath(); g.ellipse(84, ey + 34, 6, 12, 0, 0, 7); g.ellipse(172, ey + 34, 6, 12, 0, 0, 7); g.fill();
  }
  // brows
  g.strokeStyle = "#1b1b1b";
  g.lineWidth = 7;
  g.lineCap = "round";
  const by = ey - 34 - spec.browY;
  for (const side of [-1, 1] as const) {
    const x = S / 2 + side * 36;
    const inner = x - side * 16, outer = x + side * 16;
    g.beginPath();
    g.moveTo(inner, by + spec.brow * 22);
    g.lineTo(outer, by - spec.brow * 10);
    g.stroke();
  }
  if (glasses) {
    g.strokeStyle = "#222";
    g.lineWidth = 5;
    g.beginPath();
    g.roundRect(64, ey - 24, 56, 48, 12);
    g.roundRect(136, ey - 24, 56, 48, 12);
    g.moveTo(120, ey - 4); g.lineTo(136, ey - 4);
    g.stroke();
  }
  drawMouth(g, spec, open);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}
