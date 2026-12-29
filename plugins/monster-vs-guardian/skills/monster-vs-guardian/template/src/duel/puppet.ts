// Draws one character: a jointed paper puppet built from a CharacterDef.
import { INK, blob, clamp, dark, ell, glow, ink, light, limb, poly, rad, type C, type P } from "./draw";
import { ANIMALS, animal, flame, hats, horns, lowerTail, marks, pumpkin, spiderLegs, tails, trailing, wings } from "./parts";
import type { Pose } from "./poses";
import type { CharacterDef, Expr, Hold } from "./types";

export type Draw = { t: number; pose: Pose; expr: Expr; face: number; back?: boolean; hold?: Hold; silhouette?: boolean; talk?: number; mounted?: boolean; blink?: number };

const step = (p: P, a: number, l: number): P => ({ x: p.x + Math.sin(rad(a)) * l, y: p.y + Math.cos(rad(a)) * l });
const HIP = -330, TORSO = 262, UP = 122, LOW = 118, LEG = 165;

export function weapon(c: C, kind: Hold, h: P, a: number, t: number) {
  if (kind === "none") return;
  c.save(); c.translate(h.x, h.y); c.rotate(rad(a));
  const rod = (l: number, w: number, col: string, y0 = -l * 0.62) => { const p = new Path2D(); p.roundRect(-w / 2, y0, w, l, w / 2); ink(c, p, col, { sx: -w * 0.3 }); };
  switch (kind) {
    case "ironrod": rod(620, 34, "#8c97ad"); for (const y of [-350, -240, -130, 110, 180]) ink(c, poly([[-23, y], [23, y], [23, y + 20], [-23, y + 20]]), "#ffb52e", { lw: 6, sx: -8 }); break;
    case "brokenrod": rod(300, 34, "#8c97ad", -150); ink(c, poly([[-17, -150], [-6, -190], [2, -158], [11, -182], [17, -150]]), "#c8d2e6", { lw: 6 }); break;
    case "bamboo": {
      rod(900, 30, "#7fb03f");
      for (let y = -500; y < 320; y += 92) { c.strokeStyle = "#3d5c1c"; c.lineWidth = 7; c.beginPath(); c.moveTo(-17, y); c.lineTo(17, y); c.stroke(); }
      ink(c, poly([[-15, -555], [15, -555], [9, -660]]), "#e6dfa0", { lw: 7, sx: -8 });
      for (const [y, d] of [[-320, 1], [-228, -1], [-130, 1], [230, -1]]) ink(c, blob([[d * 14, y], [d * 60, y - 46], [d * 128, y - 52], [d * 70, y - 12]]), "#5f9a35", { lw: 5 });
      break;
    }
    case "staff": rod(640, 26, "#c2281c"); for (const y of [-398, 196]) ink(c, poly([[-20, y], [20, y], [20, y + 48], [-20, y + 48]]), "#ffcf3a", { lw: 6, sx: -8 }); break;
    case "hammer": rod(270, 26, "#6b4a30", -180); { const p = new Path2D(); p.roundRect(-92, -290, 184, 118, 16); ink(c, p, "#aab6cc"); } glow(c, 0, -230, 170 + Math.sin(t * 17) * 14, "#62c8ff", 0.5); break;
    case "scythe": rod(760, 24, "#4a382c", -470); ink(c, blob([[-10, -470], [120, -520], [290, -440], [330, -300], [240, -400], [110, -432]]), "#cfd6e6"); break;
    case "spear": rod(820, 24, "#d9a92c", -520); ink(c, poly([[0, -660], [34, -560], [0, -510], [-34, -560]]), "#dfe8f5", { sx: -10 }); break;
    case "sword": ink(c, poly([[-20, -40], [20, -40], [15, -430], [0, -470], [-15, -430]]), "#e8f0ff", { sx: -10 }); ink(c, poly([[-66, -56], [66, -56], [66, -30], [-66, -30]]), "#f2c84b", { lw: 6 }); rod(80, 22, "#5c3b1e", -30); glow(c, 0, -260, 190, "#8fb6ff", 0.35); break;
    case "axe": rod(420, 26, "#6b4a30", -300); ink(c, blob([[8, -300], [96, -350], [140, -240], [96, -140], [8, -196]]), "#c3cfdf"); break;
    case "ricepot": { ink(c, blob([[-78, -36], [78, -36], [88, 44], [40, 88], [-40, 88], [-88, 44]]), "#4d4a55"); ink(c, blob([[-70, -30], [-46, -84], [0, -104], [46, -84], [70, -30], [0, -14]]), "#fbfaf2", { shade: 0.12 }); break; }
    case "cane": rod(640, 26, "#7a5432"); { c.lineCap = "round"; for (const [cc, w] of [[INK, 40], ["#7a5432", 24]] as [string, number][]) { c.strokeStyle = cc; c.lineWidth = w; c.beginPath(); c.arc(22, -404, 34, 2.7, 6.9); c.stroke(); } glow(c, 22, -404, 120, "#bfe0ff", 0.7); } break;
    case "bolt": ink(c, poly([[-34, 120], [26, -30], [-14, -30], [30, -250], [-46, -70], [-4, -70]]), "#ffe14a", { sx: -10 }); glow(c, -4, -70, 240, "#8fd8ff", 0.55 + 0.2 * Math.sin(t * 23)); break;
    case "club": ink(c, blob([[-15, 60], [15, 60], [38, -230], [30, -316], [-30, -316], [-38, -230]]), "#7a5432"); for (const [x, y] of [[-14, -270], [12, -230], [-8, -180], [14, -290]]) ink(c, ell(x, y, 9, 9), "#5a3c22", { lw: 4 }); break;
    case "kanabo": ink(c, poly([[-13, 80], [13, 80], [40, -320], [-40, -320]]), "#4c5266"); for (let y = -290; y < -90; y += 50) for (const x of [-22, 0, 22]) ink(c, ell(x, y, 9, 9), "#c3cbdc", { lw: 4 }); break;
    case "bow": { c.lineCap = "round"; c.strokeStyle = INK; c.lineWidth = 32; c.beginPath(); c.moveTo(-60, -230); c.quadraticCurveTo(96, 0, -60, 230); c.stroke(); c.strokeStyle = "#ffcf3a"; c.lineWidth = 17; c.stroke(); c.strokeStyle = "#fff6d0"; c.lineWidth = 5; c.beginPath(); c.moveTo(-60, -230); c.lineTo(-60, 230); c.stroke(); glow(c, 10, 0, 210, "#ffcf3a", 0.4); break; }
    case "trident": rod(800, 24, "#2f8f9c", -500); ink(c, poly([[-66, -640], [-50, -520], [-12, -500], [-14, -680], [0, -712], [14, -680], [12, -500], [50, -520], [66, -640], [80, -500], [20, -452], [-20, -452], [-80, -500]]), "#dfe8f5", { lw: 7, sx: -10 }); break;
    case "fan": for (let i = -3; i <= 3; i++) { c.save(); c.rotate(rad(i * 17)); ink(c, blob([[-8, -20], [-28, -190], [0, -226], [28, -190], [8, -20]]), i % 2 ? "#e8f0ff" : "#c33a4a", { lw: 6, sx: -8 }); c.restore(); } break;
    case "keris": rod(70, 24, "#7a4a22", -26); ink(c, poly([[-16, -26], [16, -26], [26, -80], [8, -120], [24, -170], [6, -210], [16, -260], [0, -310], [-12, -260], [-2, -215], [-18, -170], [-6, -120], [-24, -80]]), "#dfe8f5", { sx: -9, lw: 7 }); glow(c, 0, -170, 130, "#ffcf6a", 0.3); break;
    case "saber": rod(80, 24, "#5c3b1e", -20); ink(c, blob([[-18, -24], [18, -24], [44, -190], [96, -350], [30, -270], [-8, -150]]), "#e8f0ff", { sx: -9 }); break;
    case "sickle": rod(230, 22, "#6b4a30", -140); ink(c, blob([[-8, -130], [60, -190], [160, -170], [196, -80], [130, -128], [60, -130]]), "#cfd6e6", { lw: 7 }); break;
    case "whip": { rod(90, 22, "#5c3b1e", -50); c.lineCap = "round"; for (const [cc, ww] of [[INK, 19], ["#8a5a34", 9]] as [string, number][]) { c.strokeStyle = cc; c.lineWidth = ww; c.beginPath(); c.moveTo(0, -50); c.bezierCurveTo(60, -240, 230, -200 + Math.sin(t * 5) * 30, 190, -20); c.bezierCurveTo(170, 90, 310, 120, 330, 10 + Math.sin(t * 5) * 20); c.stroke(); } break; }
    case "sack": ink(c, blob([[-26, 6], [26, 6], [40, 40], [110, 130], [70, 250], [-70, 250], [-110, 130], [-40, 40]]), "#a5814e"); ink(c, poly([[-30, 18], [30, 18], [26, 40], [-26, 40]]), "#5a3c22", { lw: 6 }); ink(c, poly([[-50, 150], [6, 140], [14, 200], [-44, 208]]), "#bd9a66", { lw: 5 }); break;
    case "bell": rod(60, 20, "#6b4a30", -44); ink(c, blob([[-26, 14], [26, 14], [46, 90], [60, 112], [-60, 112], [-46, 90]]), "#e8b93a"); ink(c, ell(0, 120, 13, 13), "#7a5a1a", { lw: 5 }); break;
    case "broom": rod(640, 22, "#7a5432", -430); ink(c, blob([[-20, 190], [20, 190], [70, 330], [0, 350], [-70, 330]]), "#c79a4a"); break;
    case "book": ink(c, poly([[-80, -46], [0, -26], [80, -46], [80, 66], [0, 86], [-80, 66]]), "#f6efd8", { shade: 0.14 }); c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(0, -26); c.lineTo(0, 86); c.stroke(); glow(c, 0, 0, 180, "#ffe9a0", 0.6); break;
    case "torch": rod(300, 26, "#6b4a30", -150); flame(c, 0, -150, 46, 150, t, "#ff8a1e"); break;
    case "stake": rod(90, 26, "#8a5a34", -40); ink(c, poly([[-20, -40], [20, -40], [0, -210]]), "#d9b27a", { lw: 7, sx: -8 }); break;
    case "skull": ink(c, blob([[-52, 40], [0, 14], [52, 40], [50, 100], [26, 120], [22, 154], [-22, 154], [-26, 120], [-50, 100]]), "#e8e2d2"); for (const k of [-1, 1]) { c.fillStyle = INK; c.fill(ell(k * 22, 84, 13, 15)); } break;
    case "lantern": rod(60, 8, "#3a2a1c", -10); ink(c, blob([[-44, 56], [44, 56], [54, 110], [44, 164], [-44, 164], [-54, 110]]), "#ffb545", { shade: 0.15 }); glow(c, 0, 110, 230, "#ffab3a", 0.8); break;
  }
  c.restore();
}

function hand(c: C, h: P, a: number, d: CharacterDef) {
  c.save(); c.translate(h.x, h.y); c.rotate(rad(-a));
  if (d.arms?.claws) {
    ink(c, ell(0, 14, 25, 28), d.skin, { sx: -8, lw: 7 });
    for (const [x, r] of [[-21, 16], [-7, 5], [8, -6], [22, -18]]) { c.save(); c.translate(x, 32); c.rotate(rad(r)); ink(c, poly([[-7, 0], [7, 0], [1, 50]]), light(d.skin, 0.25), { lw: 5, sx: -3 }); c.restore(); }
  } else {
    ink(c, blob([[-26, -4], [26, -4], [30, 32], [12, 50], [-14, 50], [-30, 30]]), d.skin, { sx: -10, lw: 7 });
    c.strokeStyle = dark(d.skin, 0.5); c.lineWidth = 4; for (const x of [-9, 6]) { c.beginPath(); c.moveTo(x, 28); c.lineTo(x - 1, 46); c.stroke(); }
  }
  c.restore();
}

function capeShape(c: C, s: P, d: CharacterDef, q: Draw) {
  const k = d.cape!, o = q.pose.cape, w = (d.body.wide ?? 170) / 2, wv = (i: number) => Math.sin(q.t * 5 + i * 1.3) * (6 + o * 20), drift = -q.face * o * 90;
  const reach = w + 60 + o * 260, bottom = -26 - o * 90;
  const hem: number[][] = [];
  for (let i = 0; i <= 8; i++) hem.push([s.x - reach + (reach * 2 * i) / 8 + drift, bottom + (i % 2 ? -46 : 8) + wv(i)]);
  const p = new Path2D();
  p.moveTo(s.x - w * 0.7, s.y - 8); p.quadraticCurveTo(s.x - reach * 0.95 + drift * 0.4, s.y + 60 - o * 60, hem[0][0], hem[0][1]);
  for (const h of hem) p.lineTo(h[0], h[1]);
  p.quadraticCurveTo(s.x + reach * 0.95 + drift * 0.4, s.y + 60 - o * 60, s.x + w * 0.7, s.y - 8); p.closePath();
  ink(c, p, q.back ? k.color : k.inner, { shade: 0.35 });
  if (!q.back) { c.save(); c.clip(p); c.strokeStyle = dark(k.inner, 0.45); c.lineWidth = 9; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(s.x + (i - 4) * 12, s.y); c.quadraticCurveTo(s.x + (i - 4) * reach * 0.14, s.y + 260, hem[i][0], hem[i][1]); c.stroke(); } c.restore(); }
}

function torso(c: C, hip: P, d: CharacterDef, q: Draw) {
  const b = d.body, w = (b.wide ?? 170) / 2, h = w * 0.74, f = q.back ? 0 : q.face * 16, c2 = b.color2 ?? light(b.color), tr = b.trim ?? c2;
  const y0 = -TORSO;
  c.save(); c.translate(hip.x, hip.y); c.rotate(rad(q.pose.lean)); c.scale(1 + q.pose.squash, 1 - q.pose.squash);
  const base = () => { const p = new Path2D(); p.moveTo(-w + 14, y0); p.quadraticCurveTo(0, y0 - 26, w - 14, y0); p.quadraticCurveTo(w + 10, y0 + 40, h + 4, 0); p.quadraticCurveTo(0, 26, -h - 4, 0); p.quadraticCurveTo(-w - 10, y0 + 40, -w + 14, y0); return p; };
  const line = (pts: number[][], col: string, lw = 6) => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = "round"; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
  if (b.style === "shroud") {
    const p = blob([[-w + 6, y0 - 4], [0, y0 - 30], [w - 6, y0 - 4], [w + 12, -120], [w * 0.8, 120], [w * 0.5, 306], [-w * 0.5, 306], [-w * 0.8, 120], [-w - 12, -120]]);
    ink(c, p, b.color); c.save(); c.clip(p); for (const x of [-30, 12, 44]) line([[x, y0], [x * 0.7, 300]], dark(b.color, 0.16)); for (const y of [-150, 30, 210]) { line([[-w - 20, y], [w + 20, y + 8]], INK, 24); line([[-w - 20, y], [w + 20, y + 8]], c2, 13); } c.restore(); c.restore(); return;
  }
  if (b.style === "bones") {
    limb(c, [{ x: 0, y: y0 + 10 }, { x: 0, y: -6 }], 24, b.color, 6);
    for (let i = 0; i < 4; i++) { const yy = y0 + 34 + i * 40, ww = w * (0.94 - i * 0.12); for (const [cc, l] of [[INK, 30], [b.color, 16]] as [string, number][]) { c.strokeStyle = cc; c.lineWidth = l; c.lineCap = "round"; c.beginPath(); c.moveTo(f * 0.4, yy + 14); c.quadraticCurveTo(-ww, yy - 22, -ww * 0.86, yy + 34); c.moveTo(f * 0.4, yy + 14); c.quadraticCurveTo(ww, yy - 22, ww * 0.86, yy + 34); c.stroke(); } }
    ink(c, blob([[-h, -26], [0, -8], [h, -26], [h * 0.9, 22], [0, 34], [-h * 0.9, 22]]), b.color); c.restore(); return;
  }
  if (b.style === "robe" || b.style === "dress") {
    const p = new Path2D(), flare = 88 + q.pose.cape * 40, wv = Math.sin(q.t * 3) * 10;
    p.moveTo(-w + 10, y0); p.quadraticCurveTo(0, y0 - 26, w - 10, y0); p.quadraticCurveTo(h, -60, flare + 26 + wv, 262);
    for (let i = 5; i >= 0; i--) p.lineTo(-flare - 26 + ((flare + 26) * 2 * i) / 6 + wv, 300 - (i % 2) * 44 + Math.sin(q.t * 4 + i) * 8);
    p.lineTo(-flare - 26 + wv, 262); p.quadraticCurveTo(-h, -60, -w + 10, y0); p.closePath();
    ink(c, p, b.color); c.save(); c.clip(p);
    for (const x of [-46, -8, 40]) line([[x * 0.5, -40], [x * 1.5 + wv, 290]], dark(b.color, 0.35));
    if (!q.back && b.style === "robe") line([[-30 + f, y0 - 10], [f, y0 + 90], [30 + f, y0 - 10]], c2, 14);
    c.restore(); if (b.style === "robe" || b.trim) ink(c, poly([[-h - 4, -34], [h + 4, -34], [h + 6, -4], [-h - 6, -4]]), b.trim ?? c2, { lw: 6 });
  } else {
    const p = base();
    ink(c, p, b.color);
    c.save(); c.clip(p);
    if (b.style === "coat" && !q.back) {
      ink(c, poly([[-34 + f, y0 - 20], [34 + f, y0 - 20], [20 + f, -30], [-20 + f, -30]]), c2, { lw: 6, shade: 0.15 });
      ink(c, poly([[-32 + f, y0 - 10], [32 + f, y0 - 10], [f, y0 + 52]]), tr, { lw: 6 });
      for (const y of [-120, -80]) { c.fillStyle = tr; c.fill(ell(f, y, 7)); }
      line([[-52 + f, y0 - 10], [-24 + f, -10]], tr, 7); line([[52 + f, y0 - 10], [24 + f, -10]], tr, 7);
    } else if (b.style === "armor") {
      ink(c, blob([[-w + 24 + f, y0 + 26], [f, y0 + 6], [w - 24 + f, y0 + 26], [w - 40 + f, y0 + 128], [f, y0 + 154], [-w + 40 + f, y0 + 128]]), light(b.color, 0.14), { lw: 6 });
      if (!q.back) { c.fillStyle = tr; c.fill(poly([[f, y0 + 48], [f + 26, y0 + 82], [f, y0 + 116], [f - 26, y0 + 82]])); }
      for (let r = 0; r < 3; r++) for (let x = -4; x <= 4; x++) ink(c, ell(x * 32 + (r % 2) * 16, -70 + r * 28, 18, 18), c2, { lw: 4, shade: 0.2, sx: -6 });
    } else if (b.style === "bandage") { for (let y = y0; y < 30; y += 30) line([[-w - 10, y + Math.sin(y) * 8], [w + 10, y + 16 + Math.cos(y) * 8]], c2, 5); }
    else if (b.style === "fur") { ink(c, blob([[-54, y0 + 20], [54, y0 + 20], [66, y0 + 130], [30, -20], [-30, -20], [-66, y0 + 130]]), c2, { lw: 0, shade: 0.2 }); for (let i = 0; i < 12; i++) line([[-60 + i * 11, y0 + 40 + (i % 3) * 56], [-54 + i * 11, y0 + 66 + (i % 3) * 56]], dark(b.color, 0.3), 5); }
    else if (b.style === "bark") { for (const x of [-52, -18, 20, 54]) { c.strokeStyle = dark(b.color, 0.42); c.lineWidth = 8; c.beginPath(); c.moveTo(x, y0); c.bezierCurveTo(x + 26, y0 + 90, x - 26, y0 + 160, x + 8, 20); c.stroke(); } ink(c, ell(f + 8, y0 + 120, 20, 28), dark(b.color, 0.5), { lw: 5, shade: 0 }); for (const [x, y] of [[-w + 20, y0 + 40], [w - 30, y0 + 90], [-20, -40]]) ink(c, ell(x, y, 26, 15), c2, { lw: 0, shade: 0.15 }); }
    else if (b.style === "stone") { line([[-w, y0 + 70], [-20, y0 + 96], [12, y0 + 60], [w, y0 + 84]], dark(b.color, 0.4), 7); line([[-20, y0 + 96], [-6, y0 + 170], [-w, y0 + 190]], dark(b.color, 0.4), 7); line([[-6, y0 + 170], [w, y0 + 178]], dark(b.color, 0.4), 7); if (!q.back) { c.fillStyle = c2; c.fill(ell(f, y0 + 116, 18, 18)); glow(c, f, y0 + 116, 90, c2, 0.7); } }
    else if (b.style === "scale") { for (let y = 0; y < 9; y++) for (let x = -4; x <= 4; x++) { c.strokeStyle = dark(b.color, 0.3); c.lineWidth = 5; c.beginPath(); c.arc(x * 34 + (y % 2) * 17, y0 + 16 + y * 30, 17, 0.1, 3); c.stroke(); } ink(c, blob([[-34 + f, y0 + 30], [34 + f, y0 + 30], [40 + f, -30], [f, 0], [-40 + f, -30]]), c2, { lw: 0, shade: 0.15 }); }
    else if (b.style === "bare") {
      line([[-w * 0.55 + f, y0 + 92], [-10 + f, y0 + 104]], dark(b.color, 0.4)); line([[w * 0.55 + f, y0 + 92], [10 + f, y0 + 104]], dark(b.color, 0.4)); line([[f, y0 + 120], [f, -50]], dark(b.color, 0.35), 5);
      if (b.trim) { const n = blob([[-w + 26, y0 - 6], [0, y0 + 20], [w - 26, y0 - 6], [w - 50, y0 + 58], [0, y0 + 84], [-w + 50, y0 + 58]]); ink(c, n, c2, { lw: 6 }); c.save(); c.clip(n); for (let x = -4; x < 5; x++) line([[x * 26, y0], [x * 22, y0 + 90]], b.trim, 9); c.restore(); }
    } else if (b.style === "straw") { ink(c, poly([[-46 + f, y0 + 110], [22 + f, y0 + 96], [30 + f, y0 + 166], [-40 + f, y0 + 176]]), light(b.color, 0.2), { lw: 5 }); line([[-60, y0 + 40], [60, y0 + 60]], dark(b.color, 0.4)); }
    else if (b.style === "bib" && !q.back) { ink(c, poly([[f - 26, y0 + 60], [f + 26, y0 + 60], [f, y0 + 110]]), c2, { lw: 5 }); }
    else if (b.style === "shirt") { for (let x = -4; x < 5; x++) line([[x * 30, y0 - 20], [x * 26, 30]], c2, 6); if (!q.back) { line([[f, y0], [f, 20]], dark(b.color, 0.4), 5); for (const y of [-190, -130, -70]) { c.fillStyle = "#fff"; c.fill(ell(f + 13, y, 6)); } } }
    c.restore();
    if (b.style === "straw") for (let i = -4; i <= 4; i++) { ink(c, poly([[i * 17 - 9, 4], [i * 17 + 9, 4], [i * 24 + Math.sin(i * 9) * 8, 60 + (i % 2) * 14]]), c2, { lw: 5, sx: -4 }); }
    if (b.style !== "shirt" && b.style !== "bib" && b.style !== "straw" && b.style !== "plain" && b.style !== "scale" && b.style !== "bark" && b.style !== "stone") { ink(c, poly([[-h - 4, -26], [h + 4, -26], [h + 6, 6], [-h - 6, 6]]), b.style === "coat" ? "#0f0c18" : dark(c2, 0.2), { lw: 6 }); if (!q.back) ink(c, ell(f, -10, 19, 17), tr, { lw: 5, sx: -6 }); }
    if (b.style === "bare" && d.legs.kind !== "snake" && d.legs.kind !== "fish") { ink(c, poly(d.legs.kind === "one" ? [[-h - 4, 2], [h + 4, 2], [h * 0.8, 104], [-h * 0.8, 104]] : [[-h - 4, 2], [h + 4, 2], [h + 16, 112], [16, 122], [0, 66], [-16, 122], [-h - 16, 112]]), d.legs.color, { lw: 7 }); if (!q.back) ink(c, poly([[f - 20, 2], [f + 20, 2], [f + 16, 122], [f, 138], [f - 16, 122]]), light(d.legs.color, 0.14), { lw: 6 }); }
  }
  c.restore();
}

function eyes(c: C, d: CharacterDef, q: Draw, f: number, s: number) {
  const e = d.eyes, n = e.count ?? 2, big = n === 1 ? 1.75 : 1, x = q.expr, shut = x === "sleep" || (q.blink ?? 0) > 0.5;
  if (!n) return;
  for (const k of n === 1 ? [0] : [-1, 1]) {
    c.save(); if (big > 1) { c.translate(f, -10); c.scale(big, big); c.translate(-f, 10); }
    const ex = k * 36 * s + f, ey = -6;
    if (shut || (x === "laugh" as Expr)) { c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = "round"; c.beginPath(); c.arc(ex, ey - 4, 17, 0.3, 2.84); c.stroke(); c.restore(); continue; }
    const open = x === "scared" || x === "shout" ? 1.25 : x === "smug" || x === "angry" || x === "snarl" ? 0.72 : 1;
    if (e.style === "hollow") { c.fillStyle = "#04090b"; c.fill(ell(ex, ey, 25, 30 * open)); c.fillStyle = e.color; c.fill(ell(ex + f * 0.1, ey, 6, 6)); glow(c, ex, ey, 40, e.color, 0.4); }
    else if (e.style === "glow") { ink(c, blob([[ex - 28, ey + 2], [ex - k * 4, ey - 19 * open], [ex + 28, ey + (k > 0 ? -10 : 2)], [ex, ey + 17]]), e.color, { lw: 6, shade: 0 }); c.fillStyle = "#fff"; c.fill(ell(ex + f * 0.1, ey, 8, 8 * open)); glow(c, ex, ey, 46, e.color, 0.6); }
    else {
      const p = ell(ex, ey, 21, 25 * open);
      ink(c, p, e.style === "slit" ? e.color : "#fff", { lw: 6, shade: 0 });
      c.fillStyle = e.style === "slit" ? "#120a08" : e.color; const small = x === "scared" ? 0.6 : 1;
      c.fill(e.style === "slit" ? ell(ex + f * 0.18, ey, 5, 17) : ell(ex + f * 0.22, ey + 2, 11 * small, 13 * small));
      c.fillStyle = "#fff"; c.fill(ell(ex + f * 0.22 - 4, ey - 4, 4, 4));
      if (e.style === "slit") glow(c, ex, ey, 48, e.color, 0.35);
    }
    if (d.brow || e.style === "normal") {
      const tilt = x === "angry" || x === "snarl" || x === "shout" ? 14 : x === "scared" || x === "sad" ? -13 : x === "smug" ? (k > 0 ? -10 : 8) : 0, up = x === "scared" ? -14 : 0;
      c.strokeStyle = d.brow ?? d.hair?.color ?? INK; c.lineWidth = 13; c.lineCap = "round"; c.beginPath(); c.moveTo(ex - k * 25, ey - 36 + tilt + up); c.lineTo(ex + k * 27, ey - 40 - tilt + up); c.stroke();
    }
    c.restore();
  }
}

function mouth(c: C, d: CharacterDef, q: Draw, f: number, y: number, s: number) {
  const x = q.expr, talk = q.talk ?? 0, inside = d.mouthColor ?? "#5a0f1c";
  const wide = x === "shout" || x === "snarl" ? 46 : x === "grin" ? 50 : x === "scared" ? 22 : 30;
  const open = x === "shout" ? 34 + talk * 14 : x === "snarl" ? 22 + talk * 10 : x === "grin" ? 19 + talk * 9 : x === "scared" ? 22 : talk * 20;
  c.save(); c.translate(f * 0.9, y); c.scale(s, s);
  const tusks = () => { if (d.teeth === "tusks") for (const k2 of [-1, 1]) ink(c, blob([[k2 * wide * 0.5 - 9, 8], [k2 * wide * 0.5 + 9, 8], [k2 * wide * 0.72 + 4, -34], [k2 * wide * 0.72 - 3, -34]]), "#fffdf2", { lw: 5, shade: 0.1 }); if (d.tongue && open >= 4) ink(c, blob([[-15, open * 0.5], [15, open * 0.5], [17, open + 60], [Math.sin(q.t * 6) * 8, open + 96], [-15, open + 60]]), "#e0405a", { lw: 6 }); };
  const bd = d.beard, darkBeard = !!bd && parseInt(bd.slice(1, 3), 16) + parseInt(bd.slice(3, 5), 16) + parseInt(bd.slice(5, 7), 16) < 190;
  if (open < 4) { c.strokeStyle = darkBeard ? "#b98a78" : INK; c.lineWidth = 8; c.lineCap = "round"; c.beginPath(); const k = x === "sad" ? -12 : x === "smile" || x === "smug" ? 13 : 2; c.moveTo(-wide * 0.8, 0); c.quadraticCurveTo(x === "smug" ? 12 : 0, k, wide * 0.8, x === "smug" ? -9 : 0); c.stroke(); if (d.teeth === "fangs" && d.side === "hunter") for (const k2 of [-1, 1]) ink(c, poly([[k2 * 15 - 6, 2], [k2 * 15 + 6, 2], [k2 * 15, 22]]), "#fff", { lw: 4, shade: 0 }); tusks(); c.restore(); return; }
  const p = new Path2D(); p.moveTo(-wide, -open * (x === "grin" ? 0.7 : 0.4)); p.quadraticCurveTo(0, x === "grin" ? 2 : -open * 0.9, wide, -open * (x === "grin" ? 0.7 : 0.4)); p.quadraticCurveTo(wide * 0.8, open * 1.25, 0, open * 1.25); p.quadraticCurveTo(-wide * 0.8, open * 1.25, -wide, -open * (x === "grin" ? 0.7 : 0.4));
  c.fillStyle = inside; c.fill(p); c.save(); c.clip(p);
  c.fillStyle = "#c9485a"; c.fill(ell(0, open * 1.3, wide * 0.6, open * 0.5));
  c.fillStyle = "#fffdf2"; c.strokeStyle = INK; c.lineWidth = 3;
  if (d.teeth === "sharp") for (let i = -4; i <= 4; i++) { const u = poly([[i * 14 - 7, -open], [i * 14 + 7, -open], [i * 14, -open * 0.05]]), l = poly([[i * 14, open * 1.3], [i * 14 + 14, open * 1.3], [i * 14 + 7, open * 0.5]]); c.fill(u); c.stroke(u); c.fill(l); c.stroke(l); }
  else { c.fillRect(-wide, -open, wide * 2, open * 0.62); if (d.teeth === "fangs") for (const k of [-1, 1]) { const u = poly([[k * 20 - 9, -open * 0.5], [k * 20 + 9, -open * 0.5], [k * 20, open * 0.75]]); c.fill(u); c.stroke(u); } }
  c.restore(); c.strokeStyle = INK; c.lineWidth = 7; c.lineJoin = "round"; c.stroke(p); tusks(); c.restore();
}

function head(c: C, n: P, d: CharacterDef, q: Draw) {
  const H = d.head ?? {}, w = H.w ?? 1, h = H.h ?? 1, f = q.back ? 0 : clamp(q.face, -1, 1) * 24, R = 88 * w, V = 102 * h, hr = d.hair, shape = H.shape ?? "round", T = q.t;
  c.save(); c.translate(n.x, n.y); c.rotate(rad(q.pose.lean * 0.35 + q.pose.head)); c.translate(0, -V * 0.86);
  const hc = hr?.color ?? "#222", beast = ANIMALS.includes(shape) && shape !== "wolf" && shape !== "jackal";
  if (shape === "none") { if (d.eyes.count !== 0) flame(c, 0, V * 0.86, 62, 190, T, d.eyes.color); c.restore(); return; }
  if (hr?.style === "snakes") for (let i = -4; i <= 4; i++) { const a = rad(i * 25 - 90), pts: P[] = []; for (let k = 0; k <= 5; k++) { const l = R * 0.7 + k * 24, w2 = Math.sin(T * 4 + i * 1.3 + k * 0.9) * k * 5; pts.push({ x: Math.cos(a) * l - Math.sin(a) * w2, y: Math.sin(a) * l * 1.08 + Math.cos(a) * w2 }); } limb(c, pts, 20, hc, 6); const e = pts[5]; ink(c, ell(e.x, e.y, 19, 16), light(hc, 0.12), { lw: 6 }); c.fillStyle = "#ffe14a"; c.fill(ell(e.x - 6, e.y - 3, 4, 4)); c.fill(ell(e.x + 6, e.y - 3, 4, 4)); }
  if (hr?.style === "flame") flame(c, 0, -V * 0.1, R * 1.25, V * 2.5, T, hc);
  if (hr?.style === "afro") ink(c, blob(Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 6.283; return [Math.cos(a) * (R + 40 + (i % 2) * 12), Math.sin(a) * (V + 34 + (i % 2) * 12) - 20]; })), hc);
  if (hr?.style === "bun") ink(c, ell(0, -V - 34, 50, 42), hc);
  if (hr?.style === "spikes") { const pts: number[][] = []; for (let i = 0; i <= 12; i++) { const a = rad(-200 + i * 18.3); const r2 = i % 2 ? 1.62 : 1.08; pts.push([Math.cos(a) * R * r2, Math.sin(a) * V * r2]); } ink(c, poly(pts), hc); }
  // behind the head
  if (hr?.style === "long" || hr?.style === "wet") ink(c, blob([[-R - 16, -50], [0, -V - 24], [R + 16, -50], [R + 30, 110], [R + (hr.style === "wet" ? 26 : 6), hr.style === "wet" ? 330 : 190], [0, hr.style === "wet" ? 280 : 150], [-R - (hr.style === "wet" ? 30 : 6), hr.style === "wet" ? 350 : 190], [-R - 30, 110]]), hc);
  if (hr?.style === "mane") { const pts: number[][] = []; for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; const r = (i % 2 ? 1.12 : 1.42) + Math.sin(T * 6 + i) * 0.02; pts.push([Math.cos(a) * R * r, Math.sin(a) * V * r + 4]); } ink(c, poly(pts), hc); }
  if (d.hat?.style === "plumes") hats(c, d, q, R, V, f);
  if (d.horns && (d.horns.style === "ram" || d.horns.style === "goat" || d.horns.style === "antlers")) horns(c, d, R, V, f);
  if (d.hat?.style === "nemes") { ink(c, blob([[-R - 26, -30], [0, -V - 26], [R + 26, -30], [R + 60, 120], [R - 10, 150], [-R + 10, 150], [-R - 60, 120]]), d.hat.color); c.strokeStyle = d.hat.color2!; c.lineWidth = 14; for (const k of [-1, 1]) for (const y of [20, 56, 92]) { c.beginPath(); c.moveTo(k * (R + 2), y); c.lineTo(k * (R + 36 + y * 0.12), y + 6); c.stroke(); } }
  if (d.hat?.style === "hood") ink(c, blob([[-R - 34, 20], [-R - 6, -V - 10], [q.back ? 0 : -f, -V - 62], [R + 6, -V - 10], [R + 34, 20], [R + 40, 130], [-R - 40, 130]]), d.hat.color);
  // skull and ears
  if (shape === "wolf" || shape === "jackal") for (const k of [-1, 1]) { if (d.beast?.chipped && k > 0) { ink(c, poly([[k * 26 + f * 0.4, -V + 30], [k * (R - 4) + f * 0.4, -V + 62], [k * (R - 12) + f * 0.4, -V + 14], [k * 60 + f * 0.4, -V + 22], [k * 44 + f * 0.4, -V + 4]]), d.skin); continue; } const tall = shape === "jackal" ? 150 : 84; ink(c, poly([[k * 26 + f * 0.4, -V + 30], [k * (R - 4) + f * 0.4, -V + 62], [k * (R - 4) + f * 0.4, -V - tall]]), d.skin); c.fillStyle = shape === "jackal" ? "#8a5a34" : "#c78f97"; c.fill(poly([[k * 44 + f * 0.4, -V + 34], [k * (R - 18) + f * 0.4, -V + 48], [k * (R - 13) + f * 0.4, -V - tall * 0.62]])); }
  else if (shape === "round" || shape === "long" || shape === "monkey") for (const k of [-1, 1]) if (hr?.style !== "wet" && d.hat?.style !== "nemes") { const p = shape === "long" ? poly([[k * (R - 14), -14], [k * (R + 42), -56], [k * (R - 6), 34]]) : ell(k * (R + 2) - f * 0.3, 8, 19, 25); ink(c, p, d.skin, { lw: 7, sx: -8 }); }
  if (shape === "monkey") ink(c, blob([[-R - 14, -V * 0.6], [0, -V - 26], [R + 14, -V * 0.6], [R + 16, 30], [R * 0.7, V + 4], [-R * 0.7, V + 4], [-R - 16, 30]]), hc);
  const lay = beast && !q.back ? animal(c, d, q, f, R, V) : null; if (shape === "pumpkin") pumpkin(c, d, q, f, R, V);
  let p: Path2D;
  if (shape === "monkey") p = blob([[-R + 8 + f * 0.5, -46], [-34 + f, -66], [f, -34], [34 + f, -66], [R - 8 + f * 0.5, -46], [R - 12 + f * 0.4, 30], [R * 0.72 + f, 66], [f, V + 6], [-R * 0.72 + f, 66], [-R + 12 + f * 0.4, 30]]);
  else
  if (shape === "long") p = blob([[-R + 6, -V * 0.75], [0, -V - 14], [R - 6, -V * 0.75], [R + 4, 10], [R * 0.6, V * 0.86], [f * 0.5, V + 26], [-R * 0.6, V * 0.86], [-R - 4, 10]]);
  else if (shape === "skull") p = blob([[-R, -V * 0.6], [0, -V - 16], [R, -V * 0.6], [R - 2, 24], [R * 0.5, 50], [R * 0.44, V * 0.9], [-R * 0.44, V * 0.9], [-R * 0.5, 50], [-R + 2, 24]]);
  else if (shape === "sack") p = blob([[-R - 4, -V * 0.6], [0, -V - 10], [R + 4, -V * 0.6], [R + 8, 40], [R * 0.5, V], [-R * 0.5, V], [-R - 8, 40]]);
  else p = blob([[-R, -V * 0.72], [0, -V - 16], [R, -V * 0.72], [R + 6, 20], [R * 0.72, V * 0.82], [f * 0.4, V + 10], [-R * 0.72, V * 0.82], [-R - 6, 20]]);
  if (!lay && shape !== "pumpkin") ink(c, p, d.skin);
  if (d.marks && d.marks.style !== "talisman" && d.marks.style !== "third" && d.marks.style !== "mask" && !q.back && !lay) marks(c, d, f, R, V);
  if (d.body.style === "bandage") { c.save(); c.clip(p); c.strokeStyle = d.body.color2!; c.lineWidth = 5; for (let y = -V; y < V; y += 27) { c.beginPath(); c.moveTo(-R - 9, y + Math.sin(y) * 7); c.lineTo(R + 9, y + 12 + Math.cos(y) * 9); c.stroke(); } c.fillStyle = "#2b2114"; c.fillRect(-R, -30, R * 2, 46); c.restore(); }
  const s = Math.min(1.25, w);
  if (lay) {
    c.save(); c.translate(0, lay.eyeY + 6); eyes(c, d, q, f, s * lay.eyes); c.restore();
    if (lay.mouth) mouth(c, d, q, lay.mouth[0] / 0.9, lay.mouth[1], lay.mouth[2]);
    if (d.marks) marks(c, d, f, R, V);
  } else if (!q.back && shape !== "pumpkin") {
    if (shape === "round" && d.side !== "hunter") { c.fillStyle = "#ff6a5a"; c.globalAlpha *= 0.25; c.fill(ell(-50 * s + f, 34, 19, 12)); c.fill(ell(50 * s + f, 34, 19, 12)); c.globalAlpha /= 0.25; }
    if (shape === "wolf" || shape === "jackal") {
      eyes(c, d, q, f * 0.7, s);
      const sn = shape === "jackal" ? 1.12 : 1, sx = f * 1.6;
      ink(c, blob([[-42 + f, 14], [42 + f, 14], [46 + sx, 60 * sn], [22 + sx, 96 * sn], [-22 + sx, 96 * sn], [-46 + sx, 60 * sn]]), light(d.skin, 0.16), { lw: 7 });
      ink(c, ell(sx, 44, 21, 14), "#15121c", { lw: 0, shade: 0 });
      mouth(c, d, q, sx / 0.9, 74, 0.86);
    } else {
      eyes(c, d, q, f, s);
      if (shape === "skull") { c.fillStyle = INK; c.fill(poly([[f - 9, 34], [f + 9, 34], [f, 16]])); c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(-34 + f, 66); c.lineTo(34 + f, 66); c.stroke(); for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 14 + f, 56); c.lineTo(i * 14 + f, 78); c.stroke(); } }
      else {
        c.strokeStyle = dark(d.skin, 0.45); c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); if (shape === "long") { c.moveTo(f - 2, 6); c.lineTo(f + (q.face < 0 ? -15 : 15), 38); c.lineTo(f - 2, 40); } else if (d.eyes.count === 0) { /* no face */ } else if (d.nose === "long") { ink(c, blob([[f - 13, 4], [f + 13, 4], [f * 4.6 + 12, 34], [f * 4.6 - 4, 46], [f - 13, 32]]), light(d.skin, 0.1), { lw: 6 }); } else if (d.nose === "big") ink(c, ell(f * 1.2, 22, 25, 21), light(d.skin, 0.08), { lw: 6 }); else if (shape !== "sack") c.arc(f, 26, 9, 0.2, 2.9); if (d.nose === undefined) c.stroke();
        if (d.beard) ink(c, blob([[-R + 4 + f * 0.3, 20], [-44 + f, 40], [f, 36], [44 + f, 40], [R - 4 + f * 0.3, 20], [R * 0.78, V * 0.9], [f, V + 66], [-R * 0.78, V * 0.9]]), d.beard, { lw: 7 });
        if (d.eyes.count !== 0) mouth(c, d, q, f, 62 * h, s);
        if (shape === "sack") { c.strokeStyle = "#5b3a1c"; c.lineWidth = 5; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 15 + f, 46); c.lineTo(i * 15 + f + 2, 84); c.stroke(); } }
      }
    }
  }
  if (!q.back && !lay && d.marks && (d.marks.style === "third" || d.marks.style === "mask")) marks(c, d, f, R, V);
  // hair in front
  if (hr && !beast && shape !== "pumpkin") {
    const cap = (low: number) => { const g = new Path2D(); g.moveTo(-R - 9, low); g.quadraticCurveTo(-R - 18, -V - 8, 0, -V - 26); g.quadraticCurveTo(R + 18, -V - 8, R + 9, low); return g; };
    if (q.back && hr.style !== "tuft") ink(c, blob([[-R - 8, -V * 0.7], [0, -V - 28], [R + 8, -V * 0.7], [R + 12, 40], [R * 0.5, V * 0.8], [-R * 0.5, V * 0.8], [-R - 12, 40]]), hc);
    else if (hr.style === "slick") { const g = cap(-20); g.quadraticCurveTo(R * 0.72, -62, R * 0.42 + f, -74); g.lineTo(f, -30); g.lineTo(-R * 0.42 + f, -74); g.quadraticCurveTo(-R * 0.72, -62, -R - 9, -20); g.closePath(); ink(c, g, hc); c.strokeStyle = light(hc, 0.28); c.lineWidth = 6; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 26 + f * 0.6, -V - 8); c.quadraticCurveTo(k * 58, -V + 4, k * 68, -64); c.stroke(); } }
    else if (hr.style === "messy" || hr.style === "short") { const g = cap(-10); const n2 = hr.style === "messy" ? 6 : 4; for (let i = n2; i >= 0; i--) { const u = -R - 4 + ((R + 4) * 2 * i) / n2; g.lineTo(u + 10, -44 - (i % 2) * 6); if (i) g.lineTo(u - R / n2 + f * 0.3, hr.style === "messy" ? -18 : -40); } g.closePath(); ink(c, g, hc); if (hr.style === "messy") ink(c, blob([[-14, -V - 14], [18, -V - 64], [50, -V - 56], [22, -V - 20]]), hc, { lw: 7 }); }
    else if (hr.style === "topknot") { const g = cap(-14); g.quadraticCurveTo(R * 0.6, -66, f, -70); g.quadraticCurveTo(-R * 0.6, -66, -R - 9, -14); g.closePath(); ink(c, g, hc); ink(c, ell(0, -V - 50, 44, 38), hc); ink(c, poly([[-26, -V - 28], [26, -V - 28], [22, -V - 10], [-22, -V - 10]]), "#d5281e", { lw: 5 }); }
    else if (hr.style === "tuft" && shape !== "monkey") { ink(c, blob([[-40 + f * 0.3, -V + 4], [-18, -V - 34], [18, -V - 34], [40 + f * 0.3, -V + 4], [f * 0.3, -V + 26]]), hc, { lw: 7 }); for (const k of [-1, 1]) ink(c, ell(k * (R - 20), -V * 0.5, 17, 24, k * 0.5), hc, { lw: 6 }); }
    else if (hr.style === "bun" || hr.style === "snakes" || hr.style === "afro" || hr.style === "spikes") { const g = cap(-6); g.quadraticCurveTo(R * 0.86, -66, f, hr.style === "bun" ? -84 : -66); g.quadraticCurveTo(-R * 0.86, -66, -R - 9, -6); g.closePath(); ink(c, g, hc); if (hr.style === "bun") { c.strokeStyle = "#ffcf3a"; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(-64, -V - 60); c.lineTo(60, -V - 14); c.stroke(); } }
    else if (hr.style === "mohawk") ink(c, blob([[-20, -V + 26], [-46, -V - 30], [-30, -V - 86], [4, -V - 62], [34, -V - 90], [42, -V - 26], [20, -V + 26]]), hc);
    else if (hr.style === "braids") { const g = cap(-6); g.quadraticCurveTo(R * 0.6, -70, f, -82); g.quadraticCurveTo(-R * 0.6, -70, -R - 9, -6); g.closePath(); for (const k of [-1, 1]) for (let i = 0; i < 6; i++) ink(c, ell(k * (R + 6 + i * 3), 20 + i * 30, 19 - i, 21), hc, { lw: 6 }); ink(c, g, hc); }
    else if (hr.style === "long") { const g = cap(30); g.quadraticCurveTo(R - 6, -50, f + 8, -78); g.quadraticCurveTo(-R + 6, -50, -R - 9, 30); g.closePath(); ink(c, g, hc); }
    else if (hr.style === "wet") { for (const [x, l, ww] of [[-74, 230, 26], [-46, 60, 17], [-6, -8, 20], [60, 190, 24], [80, 250, 26]]) ink(c, blob([[x - ww, -V + 6], [x + ww, -V + 6], [x + ww * 0.8, l * 0.4], [x + Math.sin(T * 2 + x) * 8, l], [x - ww * 0.8, l * 0.4]]), hc, { lw: 6 }); ink(c, blob([[-R - 6, -40], [-R * 0.6, -V - 16], [R * 0.6, -V - 16], [R + 6, -40], [0, -V + 24]]), hc, { lw: 0 }); }
  }
  if (d.horns && d.horns.style !== "ram" && d.horns.style !== "goat" && d.horns.style !== "antlers") horns(c, d, R, V, f);
  if (!q.back && d.marks?.style === "talisman") marks(c, d, f, R, V);
  const hat = d.hat;
  if (hat) {
    if (hat.style !== "plumes") hats(c, d, q, R, V, f);
    if (hat.style === "headband") { ink(c, blob([[-R - 9, -58], [f, -48], [R + 9, -58], [R + 9, -26], [f, -14], [-R - 9, -26]]), hat.color, { lw: 7 }); const k = q.face < 0 ? 1 : -1; ink(c, blob([[k * R, -48], [k * (R + 70), -30 + Math.sin(T * 7) * 14], [k * (R + 130), 10 + Math.sin(T * 7 + 1) * 20], [k * (R + 60), -4]]), hat.color, { lw: 6 }); }
    if (hat.style === "crown") { ink(c, poly([[-R + 4, -58], [-R - 6, -V - 46], [-40, -V + 4], [0, -V - 66], [40, -V + 4], [R + 6, -V - 46], [R - 4, -58]]), hat.color); for (const x of [-46, 0, 46]) ink(c, ell(x + f * 0.4, -80, 9), "#d5281e", { lw: 4, shade: 0 }); }
    if (hat.style === "feathers") { ink(c, blob([[-R - 14, -64], [f, -54], [R + 14, -64], [R + 12, -38], [f, -26], [-R - 12, -38]]), hat.color, { lw: 7 }); ink(c, ell(f, -44, 16, 16), hat.color2 ?? "#d5281e", { lw: 5 }); for (const k of [-1, 1]) for (const w2 of [17, 9]) { c.strokeStyle = w2 === 17 ? INK : "#e8b23a"; c.lineWidth = w2; c.lineCap = "round"; c.beginPath(); c.moveTo(k * 40, -78); c.bezierCurveTo(k * 70, -V - 160, k * 190, -V - 190 + Math.sin(T * 3) * 12, k * 260, -V - 60 + Math.sin(T * 3 + k) * 18); c.stroke(); } }
    if (hat.style === "nemes") { ink(c, blob([[-R - 6, -44], [-R * 0.7, -V - 18], [R * 0.7, -V - 18], [R + 6, -44], [f, -64]]), hat.color, { lw: 7 }); ink(c, blob([[f - 16, -62], [f - 12, -V - 40], [f + 12, -V - 40], [f + 16, -62]]), hat.color2!, { lw: 5 }); }
    if (hat.style === "winged") { ink(c, blob([[-R - 10, -40], [-R * 0.8, -V - 20], [0, -V - 58], [R * 0.8, -V - 20], [R + 10, -40], [f, -58]]), hat.color); for (const k of [-1, 1]) ink(c, blob([[k * R, -50], [k * (R + 60), -110], [k * (R + 96), -196], [k * (R + 26), -130], [k * (R - 4), -84]]), "#f3f6ff", { lw: 7 }); }
    if (hat.style === "straw") { ink(c, blob([[-R * 0.7, -70], [-20, -V - 92], [30, -V - 88], [R * 0.7, -70]]), hat.color); ink(c, ell(0, -66, R + 66, 25, -0.05), light(hat.color, 0.12)); }
    if (hat.style === "hood" && !q.back) { const g = new Path2D(); g.addPath(blob([[-R - 36, 20], [-R - 8, -V - 12], [-f, -V - 64], [R + 8, -V - 12], [R + 36, 20], [R + 20, 140], [-R - 20, 140]])); g.addPath(blob([[-R + 10 + f * 0.5, 8], [-R * 0.6 + f * 0.5, -V + 24], [f * 0.6, -V + 4], [R * 0.6 + f * 0.5, -V + 24], [R - 10 + f * 0.5, 8], [R * 0.6, V], [-R * 0.6, V]])); c.fillStyle = hat.color; c.fill(g, "evenodd"); c.strokeStyle = INK; c.lineWidth = 8; c.stroke(g); }
  }
  c.restore();
}

/** where the middle of the head is for a resting pose: x (looking right), y */
export function headAt(d: CharacterDef): [number, number] {
  if (d.form === "beast") return [(d.beast?.long ?? 190) + 24, -420 - (d.beast?.tall ?? 0)];
  if (d.form === "wisp") return [0, -470];
  return [0, HIP - TORSO - 18 - ((d.neck ?? 1) - 1) * 130 - 102 * (d.head?.h ?? 1) * 0.86];
}

function wisp(c: C, d: CharacterDef, q: Draw) {
  const y = q.pose.lift * 0.6 + Math.sin(q.t * 2.6) * 16, x = q.pose.dx + Math.sin(q.t * 1.7) * 14, col = d.body.color, f = q.back ? 0 : q.face * 24;
  for (let i = 0; i < 3; i++) { const a = q.t * 1.4 + i * 2.1; flame(c, x + Math.cos(a) * 190, y - 440 + Math.sin(a * 1.3) * 110, 24, 74, q.t + i, col, 0.8); }
  flame(c, x, y - 380, 150, 420, q.t, col); if (q.back) return; c.save(); c.translate(x, y - 462); eyes(c, d, q, f, 1.15); mouth(c, d, q, f, 58, 1); c.restore();
}

function beast(c: C, d: CharacterDef, q: Draw) {
  const p = q.pose, b = d.beast ?? {}, k = q.face < 0 ? -1 : 1, L = b.long ?? 190, tall = b.tall ?? 0, y = -250 - tall + p.lift * 0.6, x = p.dx, two = d.body.color2 ?? light(d.body.color), wob = Math.sin(q.t * 3) * 3, leg = 205 + tall - Math.max(0, p.lift * 0.6);
  const lg = (dx: number, a: number, far: boolean) => { const h: P = { x: x + dx, y: y + 34 }, m = step(h, a * 0.9 + (b.hoof ? 0 : k * 9), leg * 0.5), e = step(m, a * 0.6 - (b.hoof ? 0 : k * 9), leg * 0.44); limb(c, [h, m, e], b.hoof ? 38 : 50, far ? dark(d.legs.color, 0.25) : d.legs.color); ink(c, b.hoof ? poly([[e.x - 25, e.y - 10], [e.x + 25, e.y - 10], [e.x + 31, e.y + 28], [e.x - 31, e.y + 28]]) : blob([[e.x - 32, e.y - 14], [e.x + 32, e.y - 14], [e.x + 34 + k * 10, e.y + 26], [e.x - 34 + k * 10, e.y + 26]]), d.legs.boots, { lw: 7 }); };
  lg(L * 0.62 * k + 30 * k, p.lL[0], true); lg(-L * 0.62 * k + 30 * k, p.lR[0], true);
  if (d.wings) wings(c, d, q, { x: x + k * 20, y: y - 90 });
  if (d.tail) tails(c, d, q, { x: x - k * (L + 8), y: y - 40 });
  const body = blob([[x - L - 26, y - 40], [x - L * 0.5, y - 104], [x + L * 0.4, y - 92], [x + L + 30, y - 60], [x + L + 26, y + 34], [x + L * 0.3, y + 78 + wob], [x - L * 0.5, y + 70 + wob], [x - L - 24, y + 40]]);
  if (b.back === "spikes") for (let i = -3; i <= 3; i++) ink(c, poly([[x + (i * L) / 3.4 - 24, y - 74], [x + (i * L) / 3.4 + 24, y - 74], [x + (i * L) / 3.4 - k * 12, y - 148]]), two, { lw: 7 });
  if (b.back === "flame") for (let i = -2; i <= 2; i++) flame(c, x + (i * L) / 2.6, y - 60, 40, 130, q.t + i, d.eyes.color, 0.9);
  ink(c, body, d.body.color); c.save(); c.clip(body);
  if (b.coat === "stripes") { c.fillStyle = "#1b1420"; for (let i = -4; i <= 4; i++) c.fill(poly([[x + i * 48 - 12, y - 120], [x + i * 48 + 12, y - 120], [x + i * 48 + k * 10, y + 10]])); }
  if (b.coat === "spots") { c.fillStyle = two; for (let i = 0; i < 14; i++) c.fill(ell(x - L + (i * 71) % (2 * L), y - 74 + (i * 43) % 120, 15, 12)); }
  if (b.coat === "scales" || b.coat === "stone") { c.strokeStyle = dark(d.body.color, 0.32); c.lineWidth = 5; for (let r = 0; r < 6; r++) for (let i = -8; i <= 8; i++) { c.beginPath(); c.arc(x + i * 36 + (r % 2) * 18, y - 90 + r * 32, 18, 0.1, 3); c.stroke(); } }
  ink(c, ell(x, y + 86, L * 0.9, 40), two, { lw: 0, shade: 0 }); c.restore();
  if (b.shell) { const sh = blob([[x - L - 6, y - 20], [x - L * 0.5, y - 170], [x + L * 0.4, y - 170], [x + L * 0.92, y - 20], [x, y + 16]]); ink(c, sh, b.shell); c.save(); c.clip(sh); c.strokeStyle = dark(b.shell, 0.4); c.lineWidth = 8; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(x + i * 60, y - 180); c.lineTo(x + i * 78, y + 10); c.stroke(); } c.beginPath(); c.moveTo(x - L, y - 88); c.lineTo(x + L, y - 88); c.stroke(); c.restore(); }
  lg(L * 0.62 * k - 34 * k, p.lR[0], false); lg(-L * 0.62 * k - 34 * k, p.lL[0], false);
  const n: P = { x: x + k * (L + 22), y: y - 82 + p.head }; limb(c, [{ x: x + k * L * 0.76, y: y - 30 }, n], 92, d.body.color);
  if (b.mane) { const pts: number[][] = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283, r = (i % 2 ? 128 : 172) + Math.sin(q.t * 5 + i) * 3; pts.push([n.x + Math.cos(a) * r, n.y - 88 + Math.sin(a) * r]); } ink(c, poly(pts), b.mane); }
  head(c, n, d, { ...q, back: false, face: Math.abs(q.face) < 0.25 ? k * 0.4 : q.face });
  if (q.hold && q.hold !== "none") weapon(c, q.hold, { x: n.x, y: n.y + 6 }, 90 * k, q.t);
}

/** Origin = the point on the ground between the feet, scale 1 = adult. */
export function puppet(c: C, d: CharacterDef, q: Draw) {
  if (d.form === "wisp") return wisp(c, d, q);
  if (d.form === "beast") return beast(c, d, q);
  if (d.form === "head") { const n = { x: q.pose.dx + Math.sin(q.t * 1.8) * 12, y: HIP - TORSO - 18 + q.pose.lift * 0.5 + Math.sin(q.t * 2.5) * 14 }; trailing(c, d, q, n); head(c, n, d, q); return; }
  const p = q.pose, hip: P = { x: p.dx, y: HIP + p.lift }, ang = rad(p.lean);
  const up = (x: number, y: number): P => ({ x: hip.x + x * Math.cos(ang) - y * Math.sin(ang), y: hip.y + x * Math.sin(ang) + y * Math.cos(ang) });
  const w = (d.body.wide ?? 170) / 2, longer = ((d.neck ?? 1) - 1) * 130, neck = up(longer ? Math.sin(q.t * 2) * longer * 0.08 : 0, -TORSO - 6 - longer), base = up(0, -TORSO - 6), sL = up(-w + 4, -TORSO + 26), sR = up(w - 4, -TORSO + 26), thick = d.arms?.thick ?? 46;
  const armColor = d.arms?.color ?? (d.body.style === "bare" || d.body.style === "bark" || d.body.style === "stone" || d.body.style === "scale" || d.body.style === "bib" || d.body.style === "armor" ? d.skin : d.body.color), hold = q.hold ?? d.hold ?? "none";
  const arm = (s: P, a: [number, number], held: boolean) => {
    const e = step(s, a[0], UP), h = step(e, a[1], LOW);
    if (held && hold !== "none") weapon(c, hold, step(h, a[1], 18), hold === "ricepot" || hold === "lantern" ? 0 : Math.abs(a[1]) < 60 && Math.abs(a[0]) < 60 ? (q.face < 0 ? -7 : 7) : 180 - a[1] - (q.face < 0 ? -1 : 1) * (Math.abs(a[1]) > 120 && Math.abs(a[1]) < 200 ? 34 : 0), q.t);
    limb(c, [s, e, h], thick, armColor);
    if (d.arms?.scars) for (let i = 0; i < 4; i++) { const m = step(e, a[1], 22 + i * 26), g = i % 2 ? -1 : 1, u = a[1] + 90; const p0 = step(m, u + g * 24, thick * 0.3), p1 = step(m, u + 180 + g * 24, thick * 0.3); c.strokeStyle = d.arms.scars; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(p0.x, p0.y); c.lineTo(p1.x, p1.y); c.stroke(); }
    if (d.body.style === "armor") { ink(c, ell(s.x, s.y + 2, thick * 0.86, thick * 0.74), d.body.color, { lw: 7 }); const m = { x: (e.x + h.x) / 2, y: (e.y + h.y) / 2 }; limb(c, [m, h], thick + 4, d.body.color2 ?? d.body.color, 7); }
    if (d.body.style === "coat") limb(c, [step(e, a[1], LOW - 16), h], thick + 2, d.body.color2 ?? "#fff", 6);
    if (d.body.style === "straw") for (const k of [-1, 0, 1]) { const z = step(h, a[1] + k * 24, 42); limb(c, [h, z], 9, d.body.color2!, 4); }
    hand(c, h, a[1], d);
  };
  const leg = (x: number, a: [number, number]) => {
    const h = up(x, -8), k = step(h, a[0], LEG), f = step(k, a[1], LEG - 22);
    limb(c, [h, k, f], d.legs.thick ?? (d.body.style === "bib" ? 52 : 58), d.body.style === "bare" || d.body.style === "bib" ? (d.body.style === "bib" ? d.skin : d.skin) : d.legs.color);
    if (d.body.style === "bandage") { c.strokeStyle = d.body.color2!; c.lineWidth = 5; for (let i = 1; i < 5; i++) { const m = { x: k.x + ((f.x - k.x) * i) / 5, y: k.y + ((f.y - k.y) * i) / 5 }; c.beginPath(); c.moveTo(m.x - 26, m.y); c.lineTo(m.x + 26, m.y + 9); c.stroke(); } }
    c.save(); c.translate(f.x, f.y); c.rotate(rad(-a[1] * 0.75)); const t = (q.back ? 0 : q.face * 24 + (x < 0 ? -7 : 7)) * (d.legs.backwards ? -1.5 : 1);
    if (d.legs.kind === "hoof") { ink(c, poly([[-26, -20], [26, -20], [34, 34], [-34, 34]]), d.legs.boots, { lw: 7 }); c.restore(); return; }
    if (d.legs.kind === "claw") { for (const u of [-1, 0, 1]) ink(c, blob([[u * 14 - 13 + t * 0.4, -10], [u * 14 + 13 + t * 0.4, -10], [u * 34 + t, 38]]), d.legs.boots, { lw: 6, sx: -6 }); c.restore(); return; }
    ink(c, blob([[-33, -26], [33, -26], [36 + Math.max(0, t), 24], [28 + t, 36], [-28 + t, 36], [-36 + Math.min(0, t), 24]]), d.legs.boots, { lw: 7 }); c.restore();
  };
  const shadowOnly = q.silhouette;
  const body = () => {
    const near = q.face >= 0;
    if (d.wings) wings(c, d, q, base);
    if (d.spider) spiderLegs(c, d, q, base);
    if (d.tail) tails(c, d, q, hip);
    if (d.cape) capeShape(c, base, d, q);
    const wrapped = d.body.style === "shroud";
    if ((d.arms?.pairs ?? 1) > 1) { arm({ x: sL.x + 6, y: sL.y + 44 }, [p.aL[0] - 38, p.aL[1] - 74], false); arm({ x: sR.x - 6, y: sR.y + 44 }, [p.aR[0] + 38, p.aR[1] + 74], false); }
    if (!wrapped) { if (near) arm(sL, p.aL, false); else arm(sR, p.aR, false); }
    if (d.legs.kind === "snake" || d.legs.kind === "fish") lowerTail(c, d, q, hip);
    else if (d.legs.kind === "one") leg(0, near ? p.lR : p.lL);
    else if (d.legs.kind === "cut") { for (let i = -2; i <= 2; i++) limb(c, [up(i * 20, -6), up(i * 22 + Math.sin(q.t * 4 + i) * 8, 50 + (i % 2 ? 26 : 0))], 13, d.legs.color, 5); }
    else if (!d.legs.hidden && !wrapped) { if (q.mounted) leg(0, near ? p.lR : p.lL); else { leg(-w * 0.42, p.lL); leg(w * 0.42, p.lR); } }
    if (d.shell) ink(c, ell(base.x - (near ? 1 : -1) * 18, base.y + 140, w + 40, 156), d.shell);
    torso(c, hip, d, q);
    if (longer) { const m = { x: (base.x + neck.x) / 2 + Math.sin(q.t * 2 + 1) * longer * 0.16, y: (base.y + neck.y) / 2 }; limb(c, [up(0, -TORSO + 10), base, m, neck], 40, d.skin, 7); } else limb(c, [up(0, -TORSO + 10), neck], 48, d.skin, 7);
    if (d.beads) for (let i = -4; i <= 4; i++) ink(c, ell(base.x + i * 17, base.y + 44 - i * i * 2.4, 11, 11), d.beads, { lw: 4, sx: -4 });
    if (d.cape?.collar) ink(c, blob([[neck.x - w * 0.72, neck.y + 40], [neck.x - 128, neck.y - 96], [neck.x - 62, neck.y - 44], [neck.x + 62, neck.y - 44], [neck.x + 128, neck.y - 96], [neck.x + w * 0.72, neck.y + 40]]), q.back ? d.cape.color : d.cape.inner);
    const top = { x: neck.x, y: neck.y - 12 }; head(c, top, d, q);
    if (d.thread) { c.strokeStyle = d.thread; c.lineWidth = 11; c.lineCap = "round"; c.beginPath(); c.moveTo(neck.x - 28, neck.y + 6); c.quadraticCurveTo(neck.x, neck.y + 24, neck.x + 28, neck.y + 6); c.stroke(); }
    if (d.scarf) { const e = near ? -1 : 1; ink(c, blob([[neck.x + e * 14, neck.y + 22], [neck.x + e * 62, neck.y + 30], [neck.x + e * 72, neck.y + 150], [neck.x + e * 26, neck.y + 146]]), d.scarf, { lw: 7 }); ink(c, ell(neck.x, neck.y + 26, 74, 30), d.scarf, { lw: 7 }); ink(c, ell(neck.x, neck.y + 2, 66, 26), light(d.scarf, 0.12), { lw: 7 }); }
    if (d.cape && !q.back && !d.cape.collar) ink(c, blob([[base.x - w * 0.8, base.y + 30], [base.x - 34, base.y - 6], [base.x + 34, base.y - 6], [base.x + w * 0.8, base.y + 30], [base.x, base.y + 56]]), d.cape.color, { lw: 7 });
    if (!wrapped) { if (near) arm(sR, p.aR, true); else arm(sL, p.aL, true); }
    if (d.shield && !q.back) { const a = near ? p.aL : p.aR, e = step(near ? sL : sR, a[0], UP), h = step(e, a[1], LOW); ink(c, ell(h.x, h.y - 8, 84, 92), d.shield); c.strokeStyle = light(d.shield, 0.35); c.lineWidth = 8; c.stroke(ell(h.x, h.y - 8, 62, 70)); ink(c, ell(h.x, h.y - 8, 20, 20), light(d.shield, 0.4), { lw: 6 }); }
    if (d.shell && q.back) ink(c, ell(base.x, base.y + 150, w + 30, 150), d.shell);
    if (q.back && d.cape) { capeShape(c, base, d, q); head(c, top, d, q); }
  };
  if (!shadowOnly) return body();
  // black cut-out with burning eyes
  body();
}
