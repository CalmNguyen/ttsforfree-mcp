// Layered backgrounds. Still layers are painted once and cached; the camera moves them at different speeds.
import { INK, blob, clamp, dark, ell, glow, ink, lerp, light, mix, poly, rng, type C } from "./draw";
import type { LookId, SceneId } from "./types";

export type Look = { top: string; low: string; ground: string; moon: string; light: string; tint: string; shade: number; stars: number };
export const LOOKS: Record<LookId, Look> = {
  night: { top: "#070b24", low: "#2c4a80", ground: "#26383a", moon: "#fbf6dc", light: "#9ec4ff", tint: "#16265c", shade: 0.3, stars: 1 },
  blood: { top: "#14040f", low: "#7d1526", ground: "#33181f", moon: "#ff5b3e", light: "#ff8064", tint: "#4c0a24", shade: 0.3, stars: 0.4 },
  fire: { top: "#160813", low: "#b5441a", ground: "#3b2418", moon: "#ffb46a", light: "#ffc36b", tint: "#6a2410", shade: 0.22, stars: 0.3 },
  dawn: { top: "#3d4c95", low: "#ffbd7a", ground: "#4c5a3c", moon: "#fff3cf", light: "#ffe2a8", tint: "#a65a48", shade: 0.12, stars: 0 },
  candle: { top: "#0b0a18", low: "#1f2647", ground: "#4a3022", moon: "#fbf6dc", light: "#ffcf87", tint: "#3a1a10", shade: 0.22, stars: 1 },
  storm: { top: "#0a0e18", low: "#3d5168", ground: "#26302f", moon: "#cfe0ee", light: "#cfe6ff", tint: "#15243a", shade: 0.32, stars: 0 },
};

// a layer is painted in world pixels: x -1500..1500, y -2300..900
const W = 3000, H = 3200, OX = 1500, OY = 2300, Q = 0.62;
export type Layer = { par: number; img?: HTMLCanvasElement; live?: (c: C, t: number) => void };
const paint = (f: (c: C) => void, soft = 0) => {
  const k = soft ? Q * 0.5 : Q, m = document.createElement("canvas"); m.width = W * k; m.height = H * k;
  const c = m.getContext("2d")!; c.scale(k, k); c.translate(OX, OY); f(c);
  if (!soft) return m;
  // blur the finished layer once; blurring every stroke would take seconds
  const n = document.createElement("canvas"); n.width = m.width; n.height = m.height;
  const d = n.getContext("2d")!; d.filter = `blur(${soft * k}px)`; d.drawImage(m, 0, 0); return n;
};
export function drawLayer(c: C, l: Layer, t: number) { if (l.img) c.drawImage(l.img, -OX, -OY, W, H); l.live?.(c, t); }

function sky(c: C, k: Look, r: () => number, moonAt: [number, number] | null = [330, -1330]) {
  const g = c.createLinearGradient(0, -2100, 0, -200); g.addColorStop(0, k.top); g.addColorStop(1, k.low);
  c.fillStyle = g; c.fillRect(-OX, -OY, W, H);
  for (let i = 0; i < 170 * k.stars; i++) { c.fillStyle = "#fff"; c.globalAlpha = 0.25 + r() * 0.65; const s = 2 + r() * 4; c.fillRect(-OX + r() * W, -2250 + r() * 1700, s, s); }
  c.globalAlpha = 1;
  if (moonAt) { const [x, y] = moonAt; glow(c, x, y, 620, k.moon, 0.5); c.fillStyle = k.moon; c.fill(ell(x, y, 172)); c.fillStyle = mix(k.moon, k.low, 0.22); for (const [a, b, s] of [[-50, -40, 36], [48, 22, 50], [-22, 74, 24], [70, -72, 18]]) c.fill(ell(x + a, y + b, s)); }
  for (let i = 0; i < 9; i++) { const x = -OX + r() * W, y = -1800 + r() * 1100, w = 260 + r() * 330; c.fillStyle = mix(k.low, k.top, 0.35); c.globalAlpha = 0.5; c.fill(blob([[x - w, y], [x - w * 0.5, y - 46], [x, y - 70], [x + w * 0.5, y - 40], [x + w, y], [x, y + 28]])); }
  c.globalAlpha = 1;
}
function hills(c: C, col: string, y: number, h: number, r: () => number, spiky = false) {
  const p = new Path2D(); p.moveTo(-OX, 900); p.lineTo(-OX, y);
  let x = -OX; while (x < OX) { const w = 190 + r() * 260, u = h * (0.45 + r() * 0.55); if (spiky) { p.lineTo(x + w * 0.5, y - u); p.lineTo(x + w, y - u * 0.15); } else p.quadraticCurveTo(x + w * 0.5, y - u * 1.5, x + w, y - u * 0.1); x += w; }
  p.lineTo(OX, 900); p.closePath(); c.fillStyle = col; c.fill(p);
}
function ground(c: C, k: Look, path = true) {
  const g = c.createLinearGradient(0, -60, 0, 620); g.addColorStop(0, light(k.ground, 0.1)); g.addColorStop(1, dark(k.ground, 0.5));
  c.fillStyle = g; c.fillRect(-OX, -60, W, 960);
  if (path) { c.fillStyle = mix(k.ground, "#b08a62", 0.42); c.fill(poly([[-170, -60], [170, -60], [900, 900], [-900, 900]])); c.fillStyle = dark(mix(k.ground, "#b08a62", 0.42), 0.22); for (const [x, y, w] of [[-120, 60, 90], [160, 150, 120], [-260, 260, 170], [80, 380, 200], [330, 520, 200], [-420, 500, 190]]) c.fill(ell(x, y, w, w * 0.12)); }
}
export function bambooStalk(c: C, x: number, y: number, h: number, w: number, col: string, lean: number, r: () => number) {
  const top = [x + lean, y - h];
  c.lineCap = "round"; for (const [lw, cl] of [[w + 9, INK], [w, col]] as const) { c.strokeStyle = cl; c.lineWidth = lw; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - h * 0.6, top[0], top[1]); c.stroke(); }
  c.strokeStyle = dark(col, 0.45); c.lineWidth = 5; for (let i = 1; i < h / 120; i++) { const u = (i * 120) / h, px = lerp(lerp(x, x, u), lerp(x, top[0], u), u); c.beginPath(); c.moveTo(px - w / 2, y - h * u * (1.2 - 0.2 * u)); c.lineTo(px + w / 2, y - h * u * (1.2 - 0.2 * u)); c.stroke(); }
  for (let i = 0; i < 15; i++) { const u = 0.42 + r() * 0.58, px = lerp(x, top[0], u * u), py = y - h * u, d = r() < 0.5 ? -1 : 1, l = 90 + r() * 110, a = r() * 60 - 10; ink(c, blob([[px, py], [px + d * l * 0.5, py + a * 0.2 - 16], [px + d * l, py + a + 26], [px + d * l * 0.45, py + a * 0.5 + 18]]), mix(col, "#2c6a2a", r() * 0.6), { lw: 4, shade: 0 }); }
}
function hut(c: C, x: number, y: number, s: number, k: Look, lit: boolean) {
  c.save(); c.translate(x, y); c.scale(s, s); const wall = mix("#8a6442", k.low, 0.34), roof = mix("#a5813f", k.low, 0.36);
  ink(c, poly([[-190, 0], [-190, -210], [190, -210], [190, 0]]), wall); c.strokeStyle = dark(wall, 0.35); c.lineWidth = 6; for (let i = -4; i < 5; i++) { c.beginPath(); c.moveTo(i * 42, -205); c.lineTo(i * 42, -4); c.stroke(); }
  ink(c, poly([[-42, 0], [-42, -150], [42, -150], [42, 0]]), dark(wall, 0.55));
  for (const d of [-1, 1]) { ink(c, poly([[d * 88, -74], [d * 88, -152], [d * 154, -152], [d * 154, -74]]), lit ? "#ffc861" : dark(wall, 0.6), { shade: 0 }); if (lit) glow(c, d * 120, -112, 150, "#ffb04a", 0.6); }
  ink(c, blob([[-280, -186], [-150, -330], [0, -396], [150, -330], [280, -186], [0, -208]]), roof); c.strokeStyle = dark(roof, 0.35); c.lineWidth = 5; for (let i = -6; i < 7; i++) { c.beginPath(); c.moveTo(i * 18, -360 + Math.abs(i) * 8); c.lineTo(i * 38, -206); c.stroke(); }
  c.restore();
}
function tree(c: C, x: number, y: number, s: number, col: string, r: () => number, bare: boolean) {
  c.save(); c.translate(x, y); c.scale(s, s); const trunk = mix("#3a2820", col, 0.3);
  ink(c, blob([[-70, 6], [-34, -220], [-60, -480], [0, -560], [54, -470], [30, -220], [76, 6]]), trunk);
  if (bare) { const br = (px: number, py: number, a: number, l: number, w: number, n: number) => { const qx = px + Math.cos(a) * l, qy = py + Math.sin(a) * l; c.strokeStyle = dark(trunk, 0.2); c.lineCap = "round"; c.lineWidth = w; c.beginPath(); c.moveTo(px, py); c.lineTo(qx, qy); c.stroke(); if (n) for (const d of [-0.5, 0.45]) br(qx, qy, a + d + (r() - 0.5) * 0.4, l * 0.7, w * 0.62, n - 1); }; for (const a of [-2.5, -1.9, -1.2, -0.6]) br(0, -480, a, 190, 34, 3); }
  else for (const [a, b, u] of [[-150, -560, 170], [150, -580, 180], [0, -720, 220], [-60, -520, 150], [80, -500, 140]]) ink(c, ell(a, b, u, u * 0.78), mix(col, "#1d4a2c", 0.6));
  c.restore();
}
function tomb(c: C, x: number, y: number, s: number, col: string, kind: number) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (kind % 3 === 0) ink(c, poly([[-22, 0], [-22, -150], [-76, -150], [-76, -196], [-22, -196], [-22, -250], [22, -250], [22, -196], [76, -196], [76, -150], [22, -150], [22, 0]]), col);
  else { const p = new Path2D(); p.moveTo(-72, 0); p.lineTo(-72, -130); p.quadraticCurveTo(0, -246, 72, -130); p.lineTo(72, 0); p.closePath(); ink(c, p, col); c.strokeStyle = dark(col, 0.45); c.lineWidth = 7; for (const v of [-120, -92, -64]) { c.beginPath(); c.moveTo(-34, v); c.lineTo(34, v); c.stroke(); } }
  c.restore();
}
function castle(c: C, x: number, y: number, s: number, col: string, lit: string) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const tower = (a: number, w: number, h: number) => { ink(c, poly([[a - w, 0], [a - w, -h], [a + w, -h], [a + w, 0]]), col, { lw: 6 }); ink(c, poly([[a - w - 24, -h], [a, -h - w * 3.1], [a + w + 24, -h]]), dark(col, 0.35), { lw: 6 }); for (let v = 90; v < h - 40; v += 150) { c.fillStyle = lit; c.fill(blob([[a - 12, -v], [a, -v - 44], [a + 12, -v]])); glow(c, a, -v - 16, 50, lit, 0.5); } };
  tower(-240, 56, 420); tower(240, 60, 480); tower(-110, 66, 640); tower(120, 54, 560); tower(0, 84, 820); ink(c, poly([[-330, 0], [-330, -240], [330, -240], [330, 0]]), col, { lw: 6 });
  c.restore();
}
function planks(c: C, col: string) {
  c.fillStyle = col; c.fillRect(-OX, -OY, W, H); const r = rng(5);
  for (let i = 0; i < 26; i++) { const x = -OX + i * 118; c.fillStyle = mix(col, i % 2 ? "#000000" : "#ffffff", 0.05 + r() * 0.07); c.fillRect(x, -OY, 118, H); c.fillStyle = dark(col, 0.55); c.fillRect(x, -OY, 6, H); }
}

export function buildScene(id: SceneId, look: LookId, seed: number): { layers: Layer[]; look: Look; fog: string } {
  const k = LOOKS[look], r = rng(seed * 7 + 3), far = mix(k.low, k.top, 0.35), mid = mix(k.low, "#0b0d1c", 0.45), L: Layer[] = [];
  const moon: [number, number] = [seed % 2 ? 330 : -330, -1340];
  const fgStalks = (col: string) => L.push({ par: 1.45, img: paint((c) => { for (const x of [-640, -560, 600, 700]) bambooStalk(c, x + r() * 40, 700, 2300, 44, col, (x < 0 ? 1 : -1) * 130, r); }, 9) });
  if (id === "void") return { layers: [{ par: 0, img: paint((c) => { const g = c.createRadialGradient(0, -480, 60, 0, -480, 1300); g.addColorStop(0, mix(k.low, k.top, 0.2)); g.addColorStop(1, "#05040a"); c.fillStyle = g; c.fillRect(-OX, -OY, W, H); }) }], look: k, fog: k.low };
  if (id === "room" || id === "mirror") {
    const wall = "#6b4630";
    L.push({ par: 1, img: paint((c) => {
      planks(c, mix(wall, k.tint, 0.25));
      if (id === "room") {
        ink(c, poly([[-262, 0], [-262, -900], [262, -900], [262, 0]]), "#3d271b", { lw: 10 });
        c.save(); const d = poly([[-210, 0], [-210, -850], [210, -850], [210, 0]]); c.clip(d); const g = c.createLinearGradient(0, -850, 0, 0); g.addColorStop(0, "#0a1030"); g.addColorStop(1, "#31508a"); c.fillStyle = g; c.fillRect(-210, -850, 420, 850); glow(c, 60, -640, 300, "#fbf6dc", 0.6); c.fillStyle = "#fbf6dc"; c.fill(ell(60, -640, 74)); hills(c, "#16264c", -120, 120, rng(4)); c.restore(); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(d);
        ink(c, poly([[360, -480], [360, -760], [600, -760], [600, -480]]), "#27406e", { lw: 12, shade: 0 }); c.strokeStyle = "#3d271b"; c.lineWidth = 16; c.beginPath(); c.moveTo(480, -760); c.lineTo(480, -480); c.moveTo(360, -620); c.lineTo(600, -620); c.stroke();
        ink(c, poly([[-640, -40], [-640, -210], [-350, -210], [-350, -40]]), "#54341f"); ink(c, blob([[-660, -200], [-640, -262], [-420, -262], [-340, -190], [-500, -176]]), "#b9c6ea"); 
        c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.moveTo(-430, -1500); c.lineTo(-430, -930); c.stroke(); ink(c, blob([[-474, -930], [-386, -930], [-376, -870], [-394, -810], [-466, -810], [-484, -870]]), "#ffb545", { shade: 0.1 });
      } else {
        ink(c, poly([[-330, -40], [-330, -330], [330, -330], [330, -40]]), "#54341f"); ink(c, poly([[-380, -330], [-380, -376], [380, -376], [380, -330]]), "#7c5434"); ink(c, blob([[-170, -376], [170, -376], [120, -436], [-120, -436]]), "#dfe7f5");
        const f = ell(0, -900, 300, 390); ink(c, ell(0, -900, 342, 432), "#a5722c", { lw: 10 }); ink(c, f, "#2a3f66", { lw: 9, shade: 0.12 });
        for (const x of [-450, 450]) { ink(c, poly([[x - 17, -560], [x - 17, -640], [x + 17, -640], [x + 17, -560]]), "#f6ecd0"); ink(c, poly([[x - 44, -560], [x + 44, -560], [x + 26, -520], [x - 26, -520]]), "#a5722c"); }
      }
      c.fillStyle = "#3b2417"; c.fillRect(-OX, 0, W, 900); for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? "#45291a" : "#3b2417"; c.fill(poly([[-OX + i * 250, 0], [-OX + i * 250 + 250, 0], [(-OX + i * 250 + 250) * 1.9, 900], [(-OX + i * 250) * 1.9, 900]])); } c.fillStyle = "#241409"; c.fillRect(-OX, -8, W, 16);
    }) });
    L.push({ par: 1, live: (c, t) => { const f = 1 + Math.sin(t * 13) * 0.05 + Math.sin(t * 31) * 0.03; if (id === "room") glow(c, -430, -870, 760 * f, "#ff9b3a", 0.62); else for (const x of [-450, 450]) { glow(c, x, -680, 520 * f, "#ff9b3a", 0.55); c.fillStyle = "#ffe08a"; c.fill(blob([[x - 11, -650], [x, -706 - f * 10], [x + 11, -650], [x, -640]])); } } });
    return { layers: L, look: k, fog: "#2a1a22" };
  }
  L.push({ par: 0.08, img: paint((c) => sky(c, k, r, id === "sky" ? [0, -1250] : moon)) });
  if (id === "sky") {
    L.push({ par: 0.3, img: paint((c) => hills(c, far, 420, 420, r, true)) });
    for (const [par, y, a] of [[0.5, -160, 0.55], [0.85, 160, 0.8], [1.3, 520, 0.95]] as const) L.push({ par, img: paint((c) => { for (let i = 0; i < 16; i++) { const x = -OX + r() * W, w = 230 + r() * 240, yy = y + r() * 160; c.globalAlpha = a; c.fillStyle = mix(k.low, "#ffffff", 0.18 + r() * 0.3); c.fill(blob([[x - w, yy + 40], [x - w * 0.6, yy - 60], [x - w * 0.1, yy - 116], [x + w * 0.5, yy - 70], [x + w, yy + 40], [x, yy + 90]])); } }, 5) });
    return { layers: L, look: k, fog: k.low };
  }
  if (id === "sea") {
    L.push({ par: 0.25, img: paint((c) => hills(c, far, -420, 260, r, true)) });
    L.push({ par: 0.6, live: (c, t) => { for (let j = 0; j < 9; j++) { const y = -420 + j * 48 + j * j * 5; c.fillStyle = mix(mix("#1c5b86", k.low, 0.35), "#04101e", j / 13); const p = new Path2D(); p.moveTo(-OX, 900); for (let x = -OX; x <= OX; x += 60) p.lineTo(x, y + Math.sin(x * 0.008 + t * (1.2 + j * 0.1) + j * 2) * (9 + j * 3)); p.lineTo(OX, 900); c.fill(p); c.strokeStyle = "#d8f2ff"; c.globalAlpha = 0.2; c.lineWidth = 4; c.stroke(p); c.globalAlpha = 1; } } });
    L.push({ par: 1, img: paint((c) => { ground(c, { ...k, ground: mix("#a88a62", k.tint, 0.5) }, false); for (let i = 0; i < 12; i++) ink(c, blob([[-OX + i * 260, 10], [-OX + i * 260 + 60, -50 - r() * 70], [-OX + i * 260 + 170, -30], [-OX + i * 260 + 200, 20]]), mix("#4a4c5a", k.tint, 0.3)); }) });
    return { layers: L, look: k, fog: k.low };
  }
  L.push({ par: 0.22, img: paint((c) => { hills(c, far, -430, 380, r, id === "castle"); if (id === "castle" || id === "graveyard") castle(c, seed % 2 ? -260 : 260, -470, id === "castle" ? 1 : 0.62, mix(far, "#0a0814", 0.42), "#ffb13a"); }) });
  L.push({ par: 0.5, img: paint((c) => {
    hills(c, mid, -190, 190, r);
    if (id === "village") for (const [x, s] of [[-760, 0.7], [-330, 0.52], [420, 0.58], [880, 0.72]]) hut(c, x, -140, s, { ...k, low: mix(k.low, "#0b0d1c", 0.3) }, r() < 0.8);
    if (id === "bamboo") for (let i = 0; i < 26; i++) bambooStalk(c, -OX + r() * W, 0, 1300 + r() * 700, 26, mix("#4c7a3a", mid, 0.62), (r() - 0.5) * 260, r);
    if (id === "forest") for (let i = 0; i < 12; i++) tree(c, -OX + r() * W, -20, 1 + r() * 0.6, mid, r, false);
    if (id === "graveyard") for (let i = 0; i < 16; i++) tomb(c, -OX + r() * W, -110 + r() * 40, 0.55, mix("#6d7287", mid, 0.5), i);
  }) });
  L.push({ par: 0.86, img: paint((c) => {
    if (id === "village") { hut(c, -760, -34, 1.35, k, true); hut(c, 800, -34, 1.3, k, false); for (const x of [-480, 500, 1160, -1200]) bambooStalk(c, x, 0, 1100, 28, mix("#5c8a3e", k.tint, 0.4), (r() - 0.5) * 200, r); }
    if (id === "bamboo") for (const x of [-900, -720, -590, -460, 450, 590, 740, 930]) bambooStalk(c, x, 0, 1700, 38, mix("#5f9440", k.tint, 0.38), -x * 0.36, r);
    if (id === "forest") for (const [x, s] of [[-720, 1.7], [760, 1.9], [-1250, 1.6]]) tree(c, x, 0, s, mix("#2b4a35", k.tint, 0.4), r, false);
    if (id === "graveyard") { tree(c, -640, 0, 1.5, mid, r, true); for (const [x, s, n] of [[-380, 1, 1], [410, 1.15, 0], [700, 0.95, 2], [-900, 1, 0]]) tomb(c, x, -20, s, mix("#767c92", k.tint, 0.36), n); }
    if (id === "castle") { for (const x of [-700, 700]) { ink(c, poly([[x - 90, 0], [x - 90, -900], [x + 90, -900], [x + 90, 0]]), mix("#4d5168", k.tint, 0.4)); ink(c, blob([[x - 70, -900], [x - 50, -1010], [x, -1080], [x + 50, -1010], [x + 70, -900]]), mix("#5d627c", k.tint, 0.35)); } }
  }) });
  L.push({ par: 1, img: paint((c) => { ground(c, k, id !== "forest"); for (let i = 0; i < 70; i++) { const x = -OX + r() * W, y = -56 + r() * 60; if (Math.abs(x) < 210) continue; c.strokeStyle = mix(k.ground, "#5d8a3c", 0.4); c.lineWidth = 7; c.lineCap = "round"; for (const d of [-14, 0, 14]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + d, y - 26 - r() * 26); c.stroke(); } } }) });
  if (id === "bamboo" || id === "village") fgStalks(mix("#1d3320", k.tint, 0.5));
  return { layers: L, look: k, fog: k.low };
}
export const fogOver = (c: C, col: string, a: number) => { const g = c.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0.35, col + "00"); g.addColorStop(0.62, col + "55"); g.addColorStop(1, col + "00"); c.globalAlpha = clamp(a); c.fillStyle = g; c.fillRect(0, 0, 1080, 1920); c.globalAlpha = 1; };
