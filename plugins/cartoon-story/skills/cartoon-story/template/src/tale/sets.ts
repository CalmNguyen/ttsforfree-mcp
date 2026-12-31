// Painted places. Each set is a list of layers from far to near; a layer is drawn once and then only moved by the camera.
import { blob, box, clamp, curve, ell, glow, lerp, lin, mix, once, paint, poly, rad, rgba, rng, stroke, type C, type V } from "./kit";
export type Cam = { x: number; y: number; z: number };
export const W = 1920, H = 1080;
/** f = how much the layer follows the camera: 1 = same plane as the people, less = farther, more = nearer */
export function layer(c: C, cam: Cam, f: number, draw: () => void) { c.save(); const z = 1 + (cam.z - 1) * lerp(0.35, 1, clamp(f, 0, 1.6)); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2 - (cam.x - W / 2) * f, -H / 2 - (cam.y - H / 2) * f); draw(); c.restore(); }
export const PAD = 240;
const FINE = 1.4; // plates are painted larger than the frame, so that close shots stay sharp
export const plate = (c: C, id: string, f: (c: C) => void) => c.drawImage(once(id, (W + PAD * 2) * FINE, (H + PAD * 2) * FINE, (k) => { k.scale(FINE, FINE); k.translate(PAD, PAD); f(k); }), -PAD, -PAD, W + PAD * 2, H + PAD * 2);
/** brush marks and paper grain, so that big areas never look like flat vector fills */
export function brush(c: C, seed: number, x: number, y: number, w: number, h: number, col: string, n = 260, a = 0.05) { const r = rng(seed); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); for (let i = 0; i < n; i++) { const px = x + r() * w, py = y + r() * h, l = 60 + r() * 220; stroke(c, curve([px, py], [px + l * 0.5, py + (r() - 0.5) * 18], [px + l, py + (r() - 0.5) * 26]), r() > 0.5 ? col : mix(col, "#ffffff", 0.35), 6 + r() * 22, a * (0.4 + r())); } c.restore(); }
/** colours pulled together at the edges, and a little paper grain. w, h = size of the picture */
export function grade(c: C, w: number, h: number, seed: number, vig = "#2a0c30", a = 0.55) {
  c.save(); c.globalCompositeOperation = "multiply"; const g0 = c.createRadialGradient(w / 2, h * 0.47, Math.min(w, h) * 0.42, w / 2, h / 2, Math.hypot(w, h) * 0.56); g0.addColorStop(0, "#ffffff"); g0.addColorStop(1, mix("#ffffff", vig, a)); c.fillStyle = g0; c.fillRect(0, 0, w, h); c.restore();
  const g = once("grain", 512, 512, (k) => { const r = rng(9), d = k.createImageData(512, 512); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (r() - 0.5) * 120; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 26; } k.putImageData(d, 0, 0); });
  c.save(); c.globalCompositeOperation = "overlay"; const ox = (seed * 137) % 512, oy = (seed * 271) % 512; for (let x = -ox; x < w; x += 512) for (let y = -oy; y < h; y += 512) c.drawImage(g, x, y); c.restore();
}
const RED = "#8e2a26", WOOD = "#5a2c22", GOLD = "#e2ac4a";

function pillar(c: C, x: number, w: number, y0: number, y1: number) {
  paint(c, box(x - w / 2, y0, w, y1 - y0), RED, { shade: 0, lw: 0 }); c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, [0, "rgba(40,6,24,.65)"], [0.35, "rgba(40,6,24,.12)"], [0.72, "rgba(255,190,110,.34)"], [1, "rgba(60,8,20,.35)"]); c.fillRect(x - w / 2, y0, w, y1 - y0);
  for (const y of [y0 + 70, y1 - 120]) { paint(c, box(x - w / 2 - 3, y, w + 6, 52, 4), GOLD, { shade: 0.3, line: "#7a4a1a" }); for (let i = 0; i < 4; i++) stroke(c, curve([x - w / 2 + 6 + (i * w) / 4, y + 38], [x - w / 2 + (i + 0.45) * (w / 4) + 2, y + 13], [x - w / 2 + ((i + 1) * w) / 4, y + 38]), "#9a5a1e", 3.4); }
  c.save(); c.beginPath(); c.rect(x - w / 2, y0, w, y1 - y0); c.clip(); c.globalAlpha = 0.5; const d = new Path2D(); for (let u = 0; u <= 60; u++) { const y = lerp(y0 + 160, y1 - 160, u / 60), dx = Math.sin(u * 0.42) * w * 0.3; u ? d.lineTo(x + dx, y) : d.moveTo(x + dx, y); } c.strokeStyle = GOLD; c.lineWidth = 9; c.stroke(d); c.lineWidth = 3; c.strokeStyle = "#fbe0a0"; c.stroke(d); c.restore();
  paint(c, poly([x - w / 2 - 16, y1], [x + w / 2 + 16, y1], [x + w / 2 + 26, y1 + 40], [x - w / 2 - 26, y1 + 40]), "#b9a894", { shade: 0.3 });
}
function lattice(c: C, x: number, y: number, w: number, h: number, sky: string[]) {
  paint(c, box(x - 16, y - 16, w + 32, h + 32, 6), WOOD, { shade: 0.3 }); c.fillStyle = lin(c, 0, y, 0, y + h, [0, sky[0]], [0.6, sky[1]], [1, sky[2]]); c.fillRect(x, y, w, h);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = rgba(sky[3], 0.8); c.fill(blob([x - 40, y + h + 40], [x - 10, y + h * 0.72], [x + w * 0.3, y + h * 0.6], [x + w * 0.55, y + h * 0.76], [x + w * 0.8, y + h * 0.62], [x + w + 40, y + h * 0.8], [x + w + 40, y + h + 40])); c.restore();
  const s = 46, n = Math.round(w / s), m = Math.round(h / s); for (let i = 1; i < n; i++) stroke(c, curve([x + (i * w) / n, y], [x + (i * w) / n, y + h]), WOOD, 6); for (let j = 1; j < m; j++) stroke(c, curve([x, y + (j * h) / m], [x + w, y + (j * h) / m]), WOOD, j % 3 ? 5 : 11);
}
export type Hour = "day" | "dusk" | "night";
/** the lord's hall: red pillars, lattice windows, a painted screen, a floor of old tiles */
export const HALL = {
  floor: 905,
  back(c: C, cam: Cam, hour: Hour, t: number) {
    const sky = hour === "day" ? ["#8ac8e8", "#c0e4ee", "#f0f4dc", "#7aa878"] : hour === "dusk" ? ["#f0a05a", "#ffd08a", "#ffe9b8", "#a8604a"] : ["#141a4a", "#2a2f6e", "#5a4a86", "#141236"], wall = hour !== "night" ? "#c98a54" : "#7d4c4a", id = "hall" + hour;
    layer(c, cam, 0.7, () => { plate(c, id + "wall", (k) => {
      k.fillStyle = lin(k, 0, -PAD, 0, 760, [0, mix(wall, "#3a1428", 0.6)], [1, wall]); k.fillRect(-PAD, -PAD, W + PAD * 2, 1100); brush(k, 3, -PAD, -PAD, W + PAD * 2, 1000, wall, 420, 0.09);
      lattice(k, 70, 170, 330, 400, sky); lattice(k, 1520, 170, 330, 400, sky);
      // carved beam with hanging valance
      paint(k, box(-PAD, -40, W + PAD * 2, 92), WOOD, { shade: 0.35 }); for (let i = -4; i < 34; i++) paint(k, blob([i * 66 + 8, 12], [i * 66 + 32, -6], [i * 66 + 56, 12], [i * 66 + 32, 30]), GOLD, { lw: 2.4, shade: 0.25, line: "#7a4a1a" });
      paint(k, box(-PAD, 640, W + PAD * 2, 130), mix(WOOD, RED, 0.35), { shade: 0.2 }); for (let i = -2; i < 14; i++) { paint(k, box(i * 170 - 20, 662, 144, 86, 5), mix(WOOD, RED, 0.6), { shade: 0.35, lw: 3 }); stroke(k, curve([i * 170 + 10, 722], [i * 170 + 34, 690], [i * 170 + 52, 712], [i * 170 + 74, 684], [i * 170 + 96, 722]), GOLD, 4, 0.75); }
      // painted screen: sun, mountains, pine, cranes
      paint(k, box(596, 96, 728, 600, 10), "#4a2018", { shade: 0.3 }); paint(k, box(612, 112, 696, 568, 4), GOLD, { shade: 0, lw: 0 }); k.save(); k.beginPath(); k.rect(626, 126, 668, 540); k.clip(); k.fillStyle = lin(k, 0, 126, 0, 666, [0, "#e8c27a"], [0.55, "#f6e2b0"], [1, "#d8a868"]); k.fillRect(626, 126, 668, 540); k.fillStyle = "#d8553a"; k.fill(ell(1130, 236, 58));
      const mt = (y: number, h: number, col: string, sd: number) => { const r = rng(sd), p: V[] = [[560, 720]]; for (let i = 0; i <= 8; i++) p.push([590 + i * 92, y - (i % 2 ? h * (0.6 + r() * 0.5) : r() * 24)]); p.push([1380, 720]); paint(k, blob(...p), col, { shade: 0.25, dx: 22, dy: -4, lw: 2.4 }); }; mt(470, 190, "#8fb0a0", 4); for (let i = 0; i < 5; i++) { k.fillStyle = "rgba(255,246,220,.55)"; k.fill(ell(680 + i * 140, 480 + (i % 2) * 14, 120, 14)); } mt(560, 130, "#5f8f86", 8); mt(640, 90, "#3d6f6a", 2);
      stroke(k, curve([1290, 690], [1236, 560], [1262, 470], [1190, 404]), "#4a2a1c", 20); for (const [x, y, s] of [[1190, 396, 1], [1130, 430, 0.8], [1256, 440, 1.1], [1230, 520, 0.9]]) paint(k, blob([x - 66 * s, y + 10], [x - 34 * s, y - 24 * s], [x + 20 * s, y - 30 * s], [x + 66 * s, y + 8], [x, y + 16]), "#3f7a4e", { shade: 0.3, lw: 2.6 });
      for (const [x, y, s] of [[760, 230, 1], [850, 280, 0.75]]) { stroke(k, curve([x - 46 * s, y - 20 * s], [x - 18 * s, y - 14 * s], [x, y]), "#fffaf0", 13 * s); stroke(k, curve([x + 46 * s, y - 24 * s], [x + 18 * s, y - 14 * s], [x, y]), "#fffaf0", 13 * s); stroke(k, curve([x - 6 * s, y + 4], [x + 26 * s, y + 10 * s], [x + 42 * s, y + 2 * s]), "#fffaf0", 9 * s); k.fillStyle = "#c8342c"; k.fill(ell(x + 43 * s, y - 1, 5 * s)); } k.restore();
      if (hour === "night") { k.fillStyle = "rgba(24,10,54,.42)"; k.fillRect(-PAD, -PAD, W + PAD * 2, H + PAD * 2); }
    }); });
    layer(c, cam, 0.9, () => plate(c, id + "floor", (k) => {
      const y0 = 770, a = hour !== "night" ? "#b0573a" : "#6a3040", b = hour !== "night" ? "#c96f48" : "#7d3f48"; k.fillStyle = a; k.fillRect(-PAD, y0, W + PAD * 2, H + PAD - y0); const vx = W / 2, vy = 250; const Y = (j: number) => y0 + (H + PAD - y0) * Math.pow(j / 7, 1.7), X = (i: number, y: number) => vx + (i * 210 * (y - vy)) / (y0 - vy);
      for (let j = 0; j < 7; j++) for (let i = -9; i < 9; i++) if ((i + j) % 2 === 0) { k.fillStyle = b; k.fill(poly([X(i, Y(j)), Y(j)], [X(i + 1, Y(j)), Y(j)], [X(i + 1, Y(j + 1)), Y(j + 1)], [X(i, Y(j + 1)), Y(j + 1)])); }
      for (let j = 0; j < 8; j++) stroke(k, curve([-PAD, Y(j)], [W + PAD, Y(j)]), "#5a2424", 3, 0.45); for (let i = -12; i < 13; i++) stroke(k, curve([X(i, y0), y0], [X(i, H + PAD), H + PAD]), "#5a2424", 3, 0.45); brush(k, 6, -PAD, y0, W + PAD * 2, 520, b, 300, 0.1);
      k.fillStyle = lin(k, 0, y0, 0, y0 + 120, [0, "rgba(40,8,34,.55)"], [1, "rgba(40,8,34,0)"]); k.fillRect(-PAD, y0, W + PAD * 2, 120);
      // carpet
      paint(k, poly([500, 838], [1420, 838], [1640, H + 160], [280, H + 160]), "#7a1f34", { shade: 0.15, line: GOLD, lw: 10 }); stroke(k, poly([540, 858], [1380, 858], [1570, H + 160], [350, H + 160]), GOLD, 3, 0.7);
      for (const x of [478, 1442]) pillar(k, x, 92, -PAD, 800);
      if (hour === "night") { k.fillStyle = "rgba(24,10,54,.22)"; k.fillRect(-PAD, -PAD, W + PAD * 2, H + PAD * 2); }
    }));
    layer(c, cam, 0.9, () => { for (const x of [300, 1620]) lantern(c, x, 250, t, hour === "night" ? 1 : 0.55); if (hour !== "night") { c.save(); c.globalCompositeOperation = "screen"; for (const [x, d] of [[1560, 0], [1690, 90]]) { c.fillStyle = lin(c, x, 200, x - 760, 1000, [0, "rgba(255,206,120,.42)"], [1, "rgba(255,170,90,0)"]); c.fill(poly([x, 190 + d], [x + 96, 190 + d], [x - 560, 1010], [x - 800, 1010])); } c.restore(); const r = rng(5); for (let i = 0; i < 34; i++) { const u = r(), v = (r() + t * 0.012 * (1 + r())) % 1, x = 1600 - v * 640 + u * 120 + Math.sin(t * 0.7 + i) * 12, y = 220 + v * 720; c.fillStyle = `rgba(255,232,180,${0.25 + 0.3 * Math.sin(t * 1.3 + i * 2) ** 2})`; c.fill(ell(x, y, 1.6 + r() * 2)); } } });
  },
};
export function lantern(c: C, x: number, y: number, t: number, on: number) {
  c.save(); c.translate(x, y - 300); c.rotate(Math.sin(t * 1.1 + x) * 0.02); c.translate(0, 300); stroke(c, curve([0, -400], [0, -78]), "#3a1c18", 5);
  glow(c, 0, 0, 260, "#ff9a3a", 0.5 * on * (0.94 + 0.06 * Math.sin(t * 9 + x))); const p = blob([-40, -62], [0, -70], [40, -62], [66, 0], [40, 62], [0, 70], [-40, 62], [-66, 0]); paint(c, p, "#e2502c", { shade: 0.2, line: "#7a1a14" }); c.save(); c.clip(p); c.fillStyle = rad(c, 0, 8, 80, [0, rgba("#fff0b0", 0.4 + on * 0.55)], [1, "rgba(255,160,60,0)"]); c.fillRect(-90, -90, 180, 180); for (const k of [-0.7, -0.35, 0, 0.35, 0.7]) stroke(c, curve([k * 44, -70], [k * 84, 0], [k * 44, 70]), "#8e2418", 3, 0.6); c.restore();
  for (const k of [-1, 1]) paint(c, box(-34, k * 70 - 8, 68, 16, 5), GOLD, { shade: 0.3, line: "#7a4a1a" }); for (let i = -2; i < 3; i++) stroke(c, curve([i * 7, 78], [i * 8 + Math.sin(t * 2 + i) * 3, 128]), "#c8342c", 4); c.restore();
}

export type FireAt = V;
/** a country kitchen: mud wall, thatch, clay jars, a wood stove, garlic and corn on the beam */
export const KITCHEN = {
  floor: 930, fire: [900, 838] as FireAt,
  back(c: C, cam: Cam, hr: Hour, t: number) {
    const fl = 0.86 + 0.09 * Math.sin(t * 11) + 0.05 * Math.sin(t * 23.7 + 1);
    layer(c, cam, 0.35, () => plate(c, "ksky" + hr, (k) => { if (hr !== "night") { k.fillStyle = hr === "day" ? lin(k, 0, 100, 0, 640, [0, "#6ab8e0"], [1, "#e8f4d8"]) : lin(k, 0, 100, 0, 640, [0, "#c86a78"], [1, "#ffc878"]); k.fillRect(-PAD, -PAD, W + PAD * 2, H); k.fillStyle = hr === "day" ? "rgba(255,255,255,.85)" : "rgba(255,220,180,.7)"; for (const [x, y, r] of [[1420, 260, 30], [1460, 244, 40], [1506, 262, 28]]) k.fill(ell(x, y, r)); } else { k.fillStyle = lin(k, 0, 100, 0, 640, [0, "#16205a"], [1, "#4a5aa0"]); k.fillRect(-PAD, -PAD, W + PAD * 2, H); k.fillStyle = "#fff4d0"; k.fill(ell(1500, 250, 52)); k.fillStyle = "rgba(255,244,208,.16)"; k.fill(ell(1500, 250, 104)); const r = rng(3); for (let i = 0; i < 60; i++) { k.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; k.fill(ell(1200 + r() * 700, 80 + r() * 420, 1 + r() * 2)); } } for (const [x, y, s, a] of [[1330, 640, 1, -0.5], [1400, 650, 1.1, 0.1], [1640, 660, 1.2, -0.2], [1720, 640, 1, 0.5]]) { k.save(); k.translate(x, y); k.rotate(a); k.scale(s, s); paint(k, blob([-10, 0], [-40, -120], [-30, -250], [0, -330], [30, -250], [40, -120], [10, 0]), hr === "night" ? "#23506a" : "#4a8a4a", { shade: 0.25, lw: 2 }); stroke(k, curve([0, 0], [0, -320]), hr === "night" ? "#4a80a0" : "#8ac070", 4, 0.7); k.restore(); } }));
    layer(c, cam, 0.75, () => { plate(c, "kwall", (k) => {
      const mud = "#8f5f42"; const w = new Path2D(); w.rect(-PAD, -PAD, W + PAD * 2, 1200); w.roundRect(1270, 150, 460, 430, 14); k.save(); k.clip(w, "evenodd"); k.fillStyle = lin(k, 0, 0, W, 0, [0, "#6b4034"], [0.45, mud], [1, "#5a3432"]); k.fillRect(-PAD, -PAD, W + PAD * 2, 1200); brush(k, 12, -PAD, -PAD, W + PAD * 2, 1100, mud, 620, 0.12); const r = rng(8); for (let i = 0; i < 90; i++) stroke(k, curve([r() * 2300 - 200, r() * 760], [r() * 2300 - 200, r() * 760]), "#d8a870", 0, 0); for (let i = 0; i < 150; i++) { const x = r() * 2300 - 200, y = r() * 780, a = r() * 6; stroke(k, curve([x, y], [x + Math.cos(a) * 22, y + Math.sin(a) * 9]), "#e0b478", 3, 0.35); }
      for (const [x, y] of [[180, 540], [1080, 200]]) { k.fillStyle = "#a8744e"; stroke(k, curve([x, y], [x + 46, y + 30], [x + 40, y + 74], [x + 92, y + 110]), "#4a2822", 4, 0.5); } k.restore();
      paint(k, box(1246, 126, 508, 26, 5), "#4a2a20", { shade: 0.3 }); paint(k, box(1246, 574, 508, 34, 5), "#5a3426", { shade: 0.3 }); for (const x of [1250, 1720]) paint(k, box(x, 140, 24, 446, 4), "#4a2a20", { shade: 0.3 }); for (const x of [1386, 1500, 1614]) paint(k, box(x - 8, 150, 16, 426, 6), "#7a5a34", { shade: 0.3 });
      // thatch and beam
      for (let j = 0; j < 3; j++) for (let i = -8; i < 64; i++) { const x = i * 36 + j * 14; stroke(k, curve([x, -PAD], [x + 8, -60 + j * 34], [x - 5, 24 + j * 24 - (i % 3) * 9]), j ? "#a87c44" : "#7a5630", 15, 0.95); } paint(k, box(-PAD, 76, W + PAD * 2, 44, 6), "#4a2a20", { shade: 0.35 });
      // garlic, corn, chilli
      const hang = (x: number, l: number) => stroke(k, curve([x, 110], [x + 2, 110 + l]), "#c8a468", 4); for (const [x, n] of [[300, 5], [352, 4]] as V[]) { hang(x, n * 36); for (let i = 0; i < n; i++) for (const d of [-1, 1]) paint(k, blob([x + d * 2, 128 + i * 36], [x + d * 24, 146 + i * 36], [x + d * 15, 170 + i * 36], [x + d * 1, 164 + i * 36]), "#f4e6d0", { lw: 2.4, shade: 0.25 }); }
      for (const x of [470, 520, 566]) { hang(x, 40); paint(k, blob([x - 17, 150], [x, 142], [x + 17, 150], [x + 14, 226], [x, 248], [x - 14, 226]), "#e8b13a", { shade: 0.3 }); for (let j = 0; j < 5; j++) for (let i = -1; i < 2; i++) stroke(k, ell(x + i * 9, 166 + j * 15, 4), "#b87a1e", 1.8, 0.8); paint(k, blob([x - 20, 148], [x - 30, 188], [x - 12, 168]), "#c8b878", { lw: 2 }); paint(k, blob([x + 20, 148], [x + 32, 184], [x + 12, 168]), "#c8b878", { lw: 2 }); }
      hang(1130, 30); for (let i = 0; i < 12; i++) { const a = (i - 5.5) * 0.16; k.save(); k.translate(1130, 138 + (i % 4) * 13); k.rotate(a * 2); paint(k, blob([-6, 0], [6, 0], [8, 30], [0, 56], [-7, 30]), "#c8302a", { lw: 2, shade: 0.25 }); k.restore(); }
      // shelf with bowls and jars
      paint(k, box(60, 420, 380, 22, 4), "#4a2a20", { shade: 0.3 }); for (const [x, h, w2, col] of [[110, 84, 74, "#6b3a2a"], [206, 60, 86, "#d8cdb8"], [300, 94, 66, "#8a4a30"], [384, 58, 80, "#d8cdb8"]] as [number, number, number, string][]) { paint(k, blob([x - w2 * 0.3, 420 - h], [x + w2 * 0.3, 420 - h], [x + w2 * 0.5, 420 - h * 0.55], [x + w2 * 0.32, 420], [x - w2 * 0.32, 420], [x - w2 * 0.5, 420 - h * 0.55]), col, { shade: 0.35 }); if (col === "#d8cdb8") stroke(k, curve([x - w2 * 0.42, 420 - h * 0.45], [x, 420 - h * 0.36], [x + w2 * 0.42, 420 - h * 0.45]), "#3a5a9a", 5, 0.8); }
      for (const [x, y, r] of [[800, 300, 86], [986, 330, 58]]) { paint(k, ell(x, y, r), "#c89a52", { shade: 0.3 }); paint(k, ell(x, y, r * 0.84), "#dcb878", { shade: 0.15, lw: 2.4 }); k.save(); k.clip(ell(x, y, r * 0.84)); for (let i = -9; i < 10; i++) { stroke(k, curve([x + i * 13 - 60, y - 90], [x + i * 13 + 60, y + 90]), "#a87c3c", 2.4, 0.5); stroke(k, curve([x + i * 13 + 60, y - 90], [x + i * 13 - 60, y + 90]), "#a87c3c", 2.4, 0.5); } k.restore(); }
      stroke(k, curve([700, 120], [702, 236]), "#c8a468", 4); paint(k, blob([682, 236], [722, 236], [738, 300], [728, 420], [702, 446], [676, 420], [666, 300]), "#b88a48", { shade: 0.3 }); for (let j = 0; j < 6; j++) stroke(k, curve([668, 276 + j * 26], [702, 284 + j * 26], [736, 276 + j * 26]), "#7a5426", 3, 0.6);
    }); });
    layer(c, cam, 0.95, () => { plate(c, "kfloor", (k) => {
      const e = "#6b4434"; k.fillStyle = lin(k, 0, 770, 0, H + PAD, [0, "#4a2a2a"], [0.3, e], [1, "#3a2028"]); k.fillRect(-PAD, 770, W + PAD * 2, H); brush(k, 21, -PAD, 776, W + PAD * 2, 540, e, 380, 0.13);
      // big water jars at the right, woodpile at the left
      for (const [x, y, s] of [[1560, 960, 1.15], [1772, 986, 0.95]]) { k.save(); k.translate(x, y); k.scale(s, s); k.fillStyle = "rgba(20,6,30,.45)"; k.fill(ell(0, 0, 150, 24)); paint(k, blob([-62, -262], [62, -262], [124, -170], [112, -60], [66, 0], [-66, 0], [-112, -60], [-124, -170]), "#7d4632", { shade: 0.4, dx: 24 }); paint(k, ell(0, -262, 70, 17), "#4a261e", {}); paint(k, ell(0, -266, 80, 20), "#9a6a44", { shade: 0.25 }); stroke(k, curve([-118, -150], [0, -128], [118, -150]), "#4a261e", 5, 0.6); k.restore(); }
      for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - j; i++) { const x = 60 + i * 74 + j * 37, y = 950 - j * 52; paint(k, ell(x, y, 37, 27), "#8a5a38", { shade: 0.3 }); stroke(k, ell(x, y, 22, 16), "#5a3622", 3, 0.7); stroke(k, ell(x, y, 9, 6), "#5a3622", 3, 0.7); }
    }); });
    if (hr !== "night") layer(c, cam, 0.75, () => { c.save(); c.globalCompositeOperation = "soft-light"; c.fillStyle = hr === "day" ? "rgba(255,244,214,.62)" : "rgba(255,190,130,.4)"; c.fillRect(-PAD, -PAD, W + PAD * 2, H + PAD * 2); c.restore(); glow(c, 1500, 360, 720, hr === "day" ? "#fff4d0" : "#ffb070", 0.3); });
    c.save(); layer(c, cam, 0.95, () => { glow(c, KITCHEN.fire[0], KITCHEN.fire[1], 860, "#ff7a2a", 0.36 * fl); glow(c, KITCHEN.fire[0], KITCHEN.fire[1] - 40, 380, "#ffb050", 0.4 * fl); }); c.restore();
  },
};
export function flames(c: C, x: number, y: number, w: number, h: number, t: number, seed = 0) { for (const [col, k, n] of [["#e2421c", 1, 5], ["#ff8a2a", 0.74, 4], ["#ffd65a", 0.46, 3]] as [string, number, number][]) { const p: V[] = [[x - w * k, y]]; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, f = Math.sin(t * (9 + i * 1.7) + seed + i * 2.1) * 0.5 + 0.5; p.push([x + (u - 0.5) * 2 * w * k + Math.sin(t * 13 + i + seed) * 5, y - h * k * (0.55 + 0.5 * f) * (1 - Math.abs(u - 0.5) * 0.9)]); if (i < n - 1) p.push([x + (u + 0.5 / n - 0.5) * 2 * w * k, y - h * k * 0.25]); } p.push([x + w * k, y], [x, y + 8]); c.fillStyle = col; c.fill(blob(...p)); } }
export function steam(c: C, x: number, y: number, t: number, n: number, s: number, col = "#fff2dc") { for (let i = 0; i < n; i++) { const u = (t * 0.33 + i / n) % 1, q = Math.sin(i * 7.3) * 0.5; c.save(); c.globalAlpha = 0.24 * Math.sin(u * Math.PI); const r = (34 + u * 90) * s; c.fillStyle = rad(c, 0, 0, 1, [0, rgba(col, 1)], [1, rgba(col, 0)]); c.translate(x + q * 120 * s + Math.sin(t * 1.4 + i * 2) * 26 * u * s, y - u * 330 * s); c.scale(r, r * 0.85); c.fillRect(-1, -1, 2, 2); c.restore(); } }
