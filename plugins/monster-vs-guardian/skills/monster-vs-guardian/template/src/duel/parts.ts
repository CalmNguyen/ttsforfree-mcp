// Extra body parts for the world cast: animal heads, horns, wings, tails, hats and props. Everything is drawn from scratch.
import { INK, blob, dark, ell, glow, ink, light, limb, poly, rad, rng, type C, type P } from "./draw";
import type { Draw } from "./puppet";
import type { CharacterDef } from "./types";

const line = (c: C, pts: number[][], col: string, lw = 6) => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const both = (fn: (k: number) => void) => { fn(-1); fn(1); };

export const ANIMALS = ["wolf", "jackal", "fox", "tiger", "lion", "bear", "horse", "bull", "goat", "boar", "fish", "croc", "bird", "snake", "elephant", "insect"];

/** ears, skull and muzzle of an animal; returns where the mouth goes (undefined = no separate mouth) and how far apart the eyes sit */
export function animal(c: C, d: CharacterDef, q: Draw, f: number, R: number, V: number): { mouth?: [number, number, number]; eyes: number; eyeY: number } {
  const s = d.head!.shape!, skin = d.skin, two = d.head!.color2 ?? light(skin, 0.3), g = f * 0.4, m = f * 1.5;
  const tri = (k: number, x0: number, x1: number, tip: number[], inner: string) => { ink(c, poly([[k * x0 + g, -V + 26], [k * x1 + g, -V + 58], [k * tip[0] + g, -V - tip[1]]]), skin); c.fillStyle = inner; c.fill(poly([[k * (x0 + 14) + g, -V + 28], [k * (x1 - 12) + g, -V + 46], [k * (tip[0] - 4) + g, -V - tip[1] * 0.6]])); };
  const round = (k: number, r = 30) => { ink(c, ell(k * (R - 16) + g, -V + 22, r, r), skin); c.fillStyle = dark(two, 0.25); c.fill(ell(k * (R - 16) + g, -V + 24, r * 0.5, r * 0.5)); };
  const skull = (w = 1, low = 0.82) => ink(c, blob([[-R * w, -V * 0.7], [0, -V - 14], [R * w, -V * 0.7], [R * w + 6, 16], [R * 0.7 * w, V * low], [g, V * low + 14], [-R * 0.7 * w, V * low], [-R * w - 6, 16]]), skin);
  const nose = (x: number, y: number, w: number, h = w * 0.66, col = "#15121c") => ink(c, blob([[x - w, y - h * 0.6], [x + w, y - h * 0.6], [x + w * 0.4, y + h], [x - w * 0.4, y + h]]), col, { lw: 0, shade: 0 });
  const stripes = () => { const p = blob([[-R, -V * 0.7], [0, -V - 14], [R, -V * 0.7], [R + 6, 16], [R * 0.7, V * 0.8], [-R * 0.7, V * 0.8], [-R - 6, 16]]); c.save(); c.clip(p); c.fillStyle = "#1b1420"; for (const x of [-26, 0, 26]) c.fill(poly([[x - 9 + g, -V - 20], [x + 9 + g, -V - 20], [x + g, -V + 40]])); both((k) => { for (const y of [-14, 14, 42]) c.fill(poly([[k * (R + 12), y - 9], [k * (R + 12), y + 9], [k * (R - 36), y + 4]])); }); c.restore(); };
  if (s === "fox") {
    both((k) => tri(k, 22, R - 2, [R + 6, 96], "#3a2230")); skull(0.98, 0.7);
    both((k) => ink(c, blob([[k * 20 + f, 6], [k * (R + 2), 0], [k * (R + 26), 48], [k * 50 + f, 74], [k * 16 + f, 60]]), two, { lw: 0, shade: 0.12 }));
    ink(c, blob([[-28 + f, 14], [28 + f, 14], [20 + m, 74], [m, 98], [-20 + m, 74]]), two, { lw: 7 }); nose(m, 48, 13); return { mouth: [m, 74, 0.62], eyes: 1.02, eyeY: -4 };
  }
  if (s === "tiger" || s === "lion" || s === "bear") {
    both((k) => round(k, s === "bear" ? 34 : 28)); skull(1.04); if (s === "tiger") stripes();
    ink(c, blob([[-46 + f, 20], [46 + f, 20], [54 + m, 66], [26 + m, 98], [-26 + m, 98], [-54 + m, 66]]), two, { lw: 7 }); nose(m, 34, 19);
    if (s !== "bear") both((k) => { for (const y of [50, 62]) line(c, [[m + k * 34, y], [m + k * 88, y - 8 + (y - 50)]], "#f4f0ff", 4); });
    return { mouth: [m, 72, 0.9], eyes: 1, eyeY: -8 };
  }
  if (s === "horse" || s === "goat" || s === "bull") {
    if (s === "horse") both((k) => tri(k, 24, 56, [48, 62], "#c78f97"));
    else both((k) => ink(c, blob([[k * (R - 16), -44], [k * (R + 56), -58], [k * (R + 74), -30], [k * (R + 30), -8], [k * (R - 12), -14]]), skin, { lw: 7 }));
    const long = s === "bull" ? 126 : 158, w = s === "bull" ? 60 : s === "horse" ? 44 : 34; skull(s === "goat" ? 0.86 : 0.94, 0.5);
    ink(c, blob([[-46 + f, 4], [46 + f, 4], [w + m, long * 0.62], [w * 0.8 + m, long], [-w * 0.8 + m, long], [-w + m, long * 0.62]]), s === "horse" ? skin : two, { lw: 7 });
    both((k) => { c.fillStyle = "#15121c"; c.fill(ell(m + k * w * 0.5, long * 0.62, 9, 12, k * 0.4)); });
    if (s === "bull") { c.strokeStyle = "#e8b93a"; c.lineWidth = 9; c.beginPath(); c.arc(m, long * 0.66, 20, 0.25, 2.9); c.stroke(); }
    if (s === "goat") ink(c, blob([[-16 + m, long - 8], [16 + m, long - 8], [6 + m, long + 62], [m - 4, long + 70]]), dark(two, 0.2), { lw: 6 });
    if (s === "horse") ink(c, blob([[-20, -V - 30], [22, -V - 26], [30 + g, -40], [8 + g, -18], [-16 + g, -44]]), d.hair?.color ?? "#241a22", { lw: 6 });
    return { mouth: [m, long * 0.82, 0.72], eyes: 1.12, eyeY: -16 };
  }
  if (s === "boar") {
    both((k) => tri(k, 34, R, [R + 8, 34], "#c78f97")); skull(1.06); ink(c, ell(m, 34, 38, 28), two, { lw: 7 }); both((k) => { c.fillStyle = "#2a1518"; c.fill(ell(m + k * 14, 34, 7, 11)); });
    return { mouth: [m * 0.7, 76, 1], eyes: 1.06, eyeY: -14 };
  }
  if (s === "fish") {
    both((k) => ink(c, poly([[k * (R - 10), -40], [k * (R + 74), -78], [k * (R + 50), -20], [k * (R + 86), 14], [k * (R + 40), 24], [k * (R - 6), 40]]), two, { lw: 7 }));
    ink(c, poly([[-26, -V + 8], [-14, -V - 70], [8, -V - 40], [26, -V - 78], [40, -V + 10]]), two, { lw: 7 }); skull(1.08, 0.86);
    c.strokeStyle = dark(skin, 0.3); c.lineWidth = 5; for (const [x, y] of [[-50, -70], [0, -84], [50, -70], [-26, -52], [28, -52]]) { c.beginPath(); c.arc(x + g, y, 17, 0.1, 3); c.stroke(); }
    return { mouth: [f, 58, 1.35], eyes: 1.5, eyeY: -14 };
  }
  if (s === "croc") {
    skull(0.92, 0.45); both((k) => ink(c, ell(k * 42 + f, -44, 30, 30), skin, { lw: 7 }));
    ink(c, blob([[-48 + f, 0], [48 + f, 0], [42 + m, 110], [28 + m, 142], [-28 + m, 142], [-42 + m, 110]]), skin, { lw: 7 });
    both((k) => { c.fillStyle = "#101a14"; c.fill(ell(m + k * 15, 116, 6, 5)); const t: number[][] = [[m + k * 44, 34]]; for (let i = 0; i < 5; i++) t.push([m + k * (32 - i * 1.5), 46 + i * 18], [m + k * (45 - i * 3), 54 + i * 18]); ink(c, poly(t), "#fffdf2", { lw: 4, shade: 0 }); });
    return { eyes: 1.12, eyeY: -46, mouth: undefined };
  }
  if (s === "bird") {
    for (const [x, h, r] of [[-34, 50, -0.4], [0, 74, 0], [34, 50, 0.4]]) ink(c, blob([[x - 18, -V + 14], [x + r * 60 - 6, -V - h], [x + 18, -V + 14]]), two, { lw: 6 }); skull(1, 0.78);
    const bk = d.head!.color2 ? "#e8a52c" : "#d8902a", o = q.expr === "shout" || q.expr === "grin" ? 22 : (q.talk ?? 0) * 18; if (o > 4) ink(c, blob([[-22 + f, 48], [22 + f, 48], [10 + m, 76 + o], [m - 6, 84 + o]]), dark(bk, 0.3), { lw: 6 });
    ink(c, blob([[-34 + f, 8], [f, -8], [34 + f, 8], [30 + m, 54], [14 + m, 82], [m + (q.face < 0 ? -12 : 12), 104], [-12 + m, 72], [-30 + m, 50]]), bk, { lw: 7 }); return { eyes: 1.12, eyeY: -20 };
  }
  if (s === "snake") {
    ink(c, blob([[-R * 0.8, -V], [0, -V - 34], [R * 0.8, -V], [R + 70, 10], [R + 30, 130], [-R - 30, 130], [-R - 70, 10]]), two); both((k) => { c.strokeStyle = dark(two, 0.35); c.lineWidth = 7; for (const y of [-30, 10, 50]) { c.beginPath(); c.moveTo(k * (R - 4), y); c.lineTo(k * (R + 44), y - 8); c.stroke(); } });
    ink(c, blob([[-R * 0.8, -V * 0.6], [0, -V], [R * 0.8, -V * 0.6], [R * 0.86, 14], [40 + m, 82], [m, 94], [-40 + m, 82], [-R * 0.86, 14]]), skin); both((k) => { c.fillStyle = INK; c.fill(ell(m + k * 11, 34, 4, 7)); });
    const w = Math.sin(q.t * 9) * 5; line(c, [[m, 74], [m + w, 118]], "#e0304a", 7); line(c, [[m + w - 11, 138], [m + w, 118], [m + w + 11, 138]], "#e0304a", 6); return { mouth: [m, 62, 0.86], eyes: 0.98, eyeY: -14 };
  }
  if (s === "elephant") {
    both((k) => ink(c, blob([[k * (R - 20), -V + 10], [k * (R + 90), -V + 6], [k * (R + 118), 0], [k * (R + 60), 86], [k * (R - 16), 50]]), dark(skin, 0.12))); skull(1, 0.62);
    both((k) => ink(c, blob([[m * 0.5 + k * 34, 50], [m * 0.5 + k * 54, 54], [m * 0.5 + k * 74, 130], [m * 0.5 + k * 44, 84]]), "#f6efd8", { lw: 6 }));
    const w = Math.sin(q.t * 2) * 10; limb(c, [{ x: f, y: 20 }, { x: m, y: 86 }, { x: m + w, y: 146 }, { x: m + w + 34, y: 190 }], 40, skin, 7); return { eyes: 1.25, eyeY: -18 };
  }
  // insect: a mask of a face with feelers
  both((k) => { c.strokeStyle = INK; c.lineWidth = 12; c.lineCap = "round"; c.beginPath(); c.moveTo(k * 20 + g, -V); c.quadraticCurveTo(k * 40, -V - 80, k * 86, -V - 92); c.stroke(); c.strokeStyle = two; c.lineWidth = 5; c.stroke(); }); skull(0.92, 0.7); return { mouth: [f, 62, 0.7], eyes: 1.25, eyeY: -14 };
}

/** pumpkin with carved, burning features */
export function pumpkin(c: C, d: CharacterDef, q: Draw, f: number, R: number, V: number) {
  ink(c, blob([[-14, -V + 8], [-22, -V - 46], [14, -V - 60], [16, -V + 8]]), "#4d6b2a", { lw: 7 });
  const w = R + 34; ink(c, blob([[-w, -30], [-w * 0.7, -V], [0, -V + 6], [w * 0.7, -V], [w, -30], [w * 0.94, 50], [w * 0.5, V], [-w * 0.5, V], [-w * 0.94, 50]]), d.skin);
  c.strokeStyle = dark(d.skin, 0.35); c.lineWidth = 7; for (const x of [-0.62, -0.22, 0.22, 0.62]) { c.beginPath(); c.moveTo(w * x * 0.6, -V + 8); c.quadraticCurveTo(w * x * 1.7, 0, w * x * 0.7, V - 8); c.stroke(); }
  if (q.back) return; const e = d.eyes.color, fl = 0.75 + 0.25 * Math.sin(q.t * 21) * Math.sin(q.t * 13), op = q.expr === "shout" || q.expr === "grin" ? 1.2 : 0.8 + (q.talk ?? 0) * 0.5;
  const cut = (p: Path2D) => ink(c, p, e, { lw: 7, shade: 0 }); both((k) => cut(poly([[f + k * 14, 0], [f + k * 64, -4], [f + k * 52, -46]]))); cut(poly([[f - 9, 22], [f + 9, 22], [f, 6]]));
  const t: number[][] = [[f - 66, 34]]; for (let i = 0; i <= 6; i++) t.push([f - 54 + i * 18, 44 + (i % 2) * 16]); t.push([f + 66, 34], [f + 40, 40 + 42 * op]); for (let i = 5; i >= 0; i--) t.push([f - 44 + i * 16, 48 + 42 * op - (i % 2) * 16]); cut(poly(t)); glow(c, f, 10, 170, e, 0.55 * fl);
}

export function horns(c: C, d: CharacterDef, R: number, V: number, f: number) {
  const h = d.horns!, col = h.color, g = f * 0.3;
  if (h.style === "one") { ink(c, blob([[-18 + g, -V + 6], [g - 4, -V - 84], [g + 10, -V - 84], [18 + g, -V + 6]]), col, { lw: 7 }); return; }
  both((k) => {
    if (h.style === "bull") ink(c, blob([[k * (R - 34) + g, -V + 26], [k * (R + 40), -V + 4], [k * (R + 74), -V - 78], [k * (R + 60), -V - 96], [k * (R + 26), -V - 34], [k * (R - 44) + g, -V + 2]]), col, { lw: 7 });
    else if (h.style === "goat") { ink(c, blob([[k * 20 + g, -V + 12], [k * 34, -V - 90], [k * 96, -V - 176], [k * 118, -V - 172], [k * 76, -V - 74], [k * 58 + g, -V + 14]]), col, { lw: 7 }); for (const y of [30, 60, 92]) line(c, [[k * (30 + y * 0.18) + g, -V - y], [k * (56 + y * 0.32) + g, -V - y + 12]], dark(col, 0.4), 5); }
    else if (h.style === "ram") { const p = new Path2D(); p.arc(k * (R + 14), -30, 50, 0, 7); ink(c, p, col, { lw: 7 }); c.strokeStyle = dark(col, 0.45); c.lineWidth = 7; c.beginPath(); c.arc(k * (R + 14), -30, 28, 0.4, 5.6); c.stroke(); c.beginPath(); c.arc(k * (R + 14), -30, 10, 0.4, 5); c.stroke(); }
    else if (h.style === "antlers") { const b: P[] = [{ x: k * 30 + g, y: -V + 8 }, { x: k * 58, y: -V - 60 }, { x: k * 54, y: -V - 140 }]; limb(c, b, 15, col, 6); limb(c, [{ x: k * 58, y: -V - 60 }, { x: k * 116, y: -V - 108 }], 12, col, 5); limb(c, [{ x: k * 56, y: -V - 100 }, { x: k * 18, y: -V - 150 }], 10, col, 5); limb(c, [{ x: k * 92, y: -V - 90 }, { x: k * 96, y: -V - 138 }], 9, col, 5); }
    else ink(c, blob([[k * 26 + g, -V + 14], [k * 44, -V - 56], [k * 56, -V - 58], [k * 66 + g, -V + 26]]), col, { lw: 7 });
  });
}

/** wings behind the shoulders; s = middle of the shoulders */
export function wings(c: C, d: CharacterDef, q: Draw, s: P) {
  const w = d.wings!, flap = Math.sin(q.t * 7) * 0.13 + q.pose.cape * 0.22;
  both((k) => {
    c.save(); c.translate(s.x + k * 30, s.y + 40); c.rotate(-k * flap); c.scale(k * (w.size ?? 1), w.size ?? 1);
    if (w.style === "bat") { ink(c, poly([[0, 0], [90, -150], [300, -210], [420, -70], [340, -76], [300, 20], [230, -20], [170, 80], [120, 20], [40, 110]]), w.color); for (const e of [[340, -76], [230, -20], [120, 20]]) line(c, [[90, -150], e], dark(w.color, 0.45), 7); line(c, [[0, 0], [90, -150], [300, -210]], INK, 13); }
    else if (w.style === "bird") for (let r = 2; r >= 0; r--) for (let i = 6; i >= 0; i--) { const a = rad(-62 + i * 21), l = (300 - r * 74) * (1 - i * 0.055); c.save(); c.translate(26, 0); c.rotate(a); ink(c, blob([[0, -20], [l * 0.7, -26], [l, 0], [l * 0.7, 24], [0, 20]]), r === 0 ? light(w.color, 0.2) : r === 1 ? w.color : dark(w.color, 0.2), { lw: 6, sx: -8 }); c.restore(); }
    else if (w.style === "insect") { c.globalAlpha *= 0.85; ink(c, blob([[0, -10], [160, -190], [330, -170], [280, -40], [60, 30]]), w.color, { lw: 7, shade: 0.12 }); ink(c, blob([[0, 10], [190, 10], [240, 120], [120, 150]]), light(w.color, 0.15), { lw: 7, shade: 0.12 }); }
    else { // two flat rice trays tied to the arms
      ink(c, ell(170, -20, 165, 96, -0.35), w.color); c.save(); c.clip(ell(170, -20, 165, 96, -0.35)); for (let i = -9; i < 12; i++) { line(c, [[170 + i * 28 - 90, -160], [170 + i * 28 + 60, 130]], dark(w.color, 0.3), 5); line(c, [[170 + i * 28 + 90, -160], [170 + i * 28 - 90, 130]], dark(w.color, 0.3), 5); } c.restore(); c.strokeStyle = dark(w.color, 0.4); c.lineWidth = 12; c.stroke(ell(170, -20, 152, 84, -0.35));
    }
    c.restore();
  });
}

export function tails(c: C, d: CharacterDef, q: Draw, hip: P) {
  const t = d.tail!, n = t.count ?? 1;
  for (let i = 0; i < n; i++) {
    const a = n === 1 ? (q.face < 0 ? 62 : -62) : -78 + (156 * i) / (n - 1), sw = Math.sin(q.t * 3 + i * 0.8) * 9;
    c.save(); c.translate(hip.x, hip.y + 6); c.rotate(rad(a + sw));
    if (t.style === "fox") { ink(c, blob([[-14, 0], [-52, -150], [-40, -300], [0, -390], [40, -300], [52, -150], [14, 0]]), t.color); ink(c, blob([[-34, -290], [-12, -270], [12, -296], [34, -280], [18, -350], [0, -386], [-20, -350]]), t.color2 ?? light(t.color, 0.5), { lw: 6 }); }
    else if (t.style === "peacock") { ink(c, blob([[-10, 0], [-30, -330], [0, -390], [30, -330], [10, 0]]), t.color, { lw: 7 }); c.fillStyle = t.color2 ?? "#ffd23a"; c.fill(ell(0, -336, 17, 24)); }
    else { const pts: P[] = []; for (let k = 0; k <= 6; k++) pts.push({ x: Math.sin(k * 0.8 + q.t * 3) * 14 * (k / 3), y: -k * 46 }); limb(c, pts, t.style === "croc" ? 44 : 22, t.color, 7); const e = pts[6]; if (t.style === "devil") ink(c, poly([[e.x - 26, e.y + 8], [e.x + 26, e.y + 8], [e.x, e.y - 46]]), t.color, { lw: 7 }); if (t.style === "flame") { glow(c, e.x, e.y, 130, "#ff8a1e", 0.9); ink(c, blob([[e.x - 30, e.y + 16], [e.x + 30, e.y + 16], [e.x + 12, e.y - 60], [e.x - 10, e.y - 40]]), "#ffb02e", { lw: 6 }); } if (t.style === "tuft") ink(c, ell(e.x, e.y - 12, 24, 34), t.color2 ?? dark(t.color, 0.4), { lw: 7 }); }
    c.restore();
  }
}

/** snake or fish body instead of legs; the ground is y = 0 */
export function lowerTail(c: C, d: CharacterDef, q: Draw, hip: P) {
  const k = q.face < 0 ? -1 : 1, col = d.legs.color, two = d.legs.boots, w = (d.body.wide ?? 170) * 0.62, sw = Math.sin(q.t * 3) * 12;
  if (d.legs.kind === "fish") {
    const e = { x: hip.x + k * 60 + sw, y: -70 }; ink(c, blob([[e.x - 14, e.y], [e.x - 128, e.y + 44], [e.x - 104, e.y + 92], [e.x, e.y + 54], [e.x + 104, e.y + 92], [e.x + 128, e.y + 44], [e.x + 14, e.y]]), two);
    const p = blob([[hip.x - w * 0.86, hip.y - 26], [hip.x + w * 0.86, hip.y - 26], [hip.x + w * 0.8, hip.y + 80], [e.x + 34, e.y - 36], [e.x + 10, e.y + 28], [e.x - 26, e.y + 10], [hip.x - w * 0.7, hip.y + 130]]); ink(c, p, col); c.save(); c.clip(p); c.strokeStyle = dark(col, 0.32); c.lineWidth = 5; for (let y = hip.y; y < 0; y += 32) for (let x = -5; x <= 5; x++) { c.beginPath(); c.arc(hip.x + x * 32 + (Math.round((y - hip.y) / 32) % 2) * 16, y, 16, 0.1, 3); c.stroke(); } c.restore(); return;
  }
  const pts: P[] = [{ x: hip.x, y: hip.y - 10 }, { x: hip.x - k * 40, y: hip.y + 120 }, { x: hip.x + k * 60, y: -96 }, { x: hip.x + k * 170, y: -46 }]; limb(c, [{ x: hip.x - k * 190, y: -30 }, { x: hip.x - k * 100, y: -26 }, { x: hip.x + k * 60, y: -30 }], 58, dark(col, 0.12)); limb(c, [{ x: hip.x - k * 190, y: -30 }, { x: hip.x - k * 262, y: -54 + sw }, { x: hip.x - k * 290, y: -112 + sw }], 28, dark(col, 0.12));
  limb(c, pts, w * 0.98, col); c.strokeStyle = two; c.lineWidth = 9; c.lineCap = "round"; for (let i = 0; i < 5; i++) { const u = i / 5, x = hip.x - k * 34 * Math.sin(u * 3), y = hip.y + 14 + u * 190; c.beginPath(); c.moveTo(x - w * 0.24, y); c.lineTo(x + w * 0.24, y + 6); c.stroke(); }
}

/** what hangs below a flying head: roots of light rather than gore */
export function trailing(c: C, d: CharacterDef, q: Draw, n: P) {
  const col = d.trail ?? "#ff5a6e", r = rng(5), T = q.t; glow(c, n.x, n.y + 130, 250, d.aura, 0.5);
  for (let i = 0; i < 7; i++) { const x0 = -42 + i * 14, l = 170 + r() * 190, ph = r() * 6, pts: P[] = []; for (let k = 0; k <= 7; k++) pts.push({ x: n.x + x0 * (1 + k * 0.12) + Math.sin(T * 3.2 + ph + k * 0.7) * (4 + k * 4), y: n.y + 10 + (l * k) / 7 }); limb(c, pts, 15 - (i % 2) * 5, i % 2 ? light(col, 0.18) : col, 5); }
  both((k) => ink(c, blob([[n.x + k * 8, n.y + 34], [n.x + k * 56, n.y + 44], [n.x + k * 58, n.y + 112], [n.x + k * 12, n.y + 116]]), light(col, 0.12), { lw: 6 })); const b = 1 + 0.09 * Math.sin(T * 11); ink(c, blob([[n.x, n.y + 80], [n.x + 26 * b, n.y + 62], [n.x + 32 * b, n.y + 96], [n.x, n.y + 136 * (0.95 + b * 0.05)], [n.x - 32 * b, n.y + 96], [n.x - 26 * b, n.y + 62]]), dark(col, 0.12), { lw: 6 }); glow(c, n.x, n.y + 96, 90, "#ffd0c0", 0.35 * b);
}

export function flame(c: C, x: number, y: number, w: number, h: number, t: number, col: string, a = 1) {
  c.save(); c.globalAlpha *= a; glow(c, x, y - h * 0.4, h * 1.15, col, 0.7);
  for (const [s, cc] of [[1, col], [0.7, light(col, 0.4)], [0.42, "#ffffff"]] as [number, string][]) { const a1 = Math.sin(t * 9) * w * 0.12, a2 = Math.sin(t * 13 + 1) * w * 0.14; const p = blob([[x - w * s, y - h * 0.12 * s], [x - w * 0.86 * s + a1, y - h * 0.5 * s], [x - w * 0.24 * s + a2, y - h * 0.72 * s], [x + a2, y - h * s], [x + w * 0.34 * s + a1, y - h * 0.66 * s], [x + w * 0.9 * s, y - h * 0.42 * s], [x + w * s, y - h * 0.1 * s], [x, y + h * 0.08 * s]]); if (s === 1) ink(c, p, cc, { lw: 7, shade: 0.12 }); else { c.fillStyle = cc; c.globalAlpha *= 0.75; c.fill(p); } }
  c.restore();
}

export function hats(c: C, d: CharacterDef, q: Draw, R: number, V: number, f: number) {
  const h = d.hat!, a = h.color, b = h.color2 ?? dark(a, 0.3), T = q.t, back = q.back;
  switch (h.style) {
    case "conical": ink(c, poly([[-R - 74, -34], [0, -V - 104], [R + 74, -34]]), a); for (const k of [0.35, 0.65]) line(c, [[-(R + 74) * k * 1.1, -34 - (V + 70) * (1 - k * 1.1)], [(R + 74) * k * 1.1, -34 - (V + 70) * (1 - k * 1.1)]], dark(a, 0.25), 5); ink(c, blob([[-R - 74, -40], [0, -22], [R + 74, -40], [0, -4]]), dark(a, 0.18), { lw: 6 }); break;
    case "turban": ink(c, blob([[-R - 16, -36], [-R - 30, -V - 10], [-20, -V - 72], [30, -V - 68], [R + 30, -V - 6], [R + 16, -36], [f, -58]]), a); for (const y of [0, 26, 52]) { c.strokeStyle = dark(a, 0.28); c.lineWidth = 6; c.beginPath(); c.moveTo(-R - 14 + y * 0.4, -V + 18 - y); c.quadraticCurveTo(10, -V + 46 - y * 1.2, R + 14 - y * 0.4, -V - 4 - y * 0.8); c.stroke(); } ink(c, ell(f, -V + 8, 15, 18), b, { lw: 6 }); break;
    case "kabuto": ink(c, blob([[-R - 44, 40], [-R - 16, -50], [R + 16, -50], [R + 44, 40], [R + 6, 26], [R - 4, -30], [-R + 4, -30], [-R - 6, 26]]), b); ink(c, blob([[-R - 12, -36], [-R * 0.8, -V - 26], [0, -V - 50], [R * 0.8, -V - 26], [R + 12, -36], [f, -56]]), a); both((k) => ink(c, blob([[k * 14 + f, -V + 20], [k * 60 + f, -V - 50], [k * 70 + f, -V - 128], [k * 40 + f, -V - 66], [k * 4 + f, -V - 6]]), "#f2c84b", { lw: 6 })); break;
    case "crest": ink(c, blob([[-26, -V + 10], [-84, -V - 60], [-40, -V - 128], [20, -V - 140], [70, -V - 100], [36, -V - 30]]), b); ink(c, blob([[-R - 14, 40], [-R - 12, -40], [-R * 0.7, -V - 20], [0, -V - 42], [R * 0.7, -V - 20], [R + 12, -40], [R + 14, 40], [R - 14, 34], [R - 12, -34], [f, -52], [-R + 12, -34], [-R + 14, 34]]), a); if (!back) ink(c, poly([[f - 9, -56], [f + 9, -56], [f + 7, 18], [f - 7, 18]]), a, { lw: 6 }); break;
    case "lion": case "jaguar": both((k) => ink(c, ell(k * (R - 4), -V - 16, 28, 28), a)); ink(c, blob([[-R - 26, 60], [-R - 24, -40], [-R * 0.7, -V - 40], [0, -V - 62], [R * 0.7, -V - 40], [R + 24, -40], [R + 26, 60], [R + 2, 40], [R - 8, -40], [f, -60], [-R + 8, -40], [-R - 2, 40]]), a); if (!back) { both((k) => { ink(c, ell(k * 34 + f, -V + 2, 13, 9), "#ffe14a", { lw: 5, shade: 0 }); ink(c, poly([[k * 40 + f - 7, -58], [k * 40 + f + 7, -58], [k * 40 + f, -28]]), "#fff", { lw: 4, shade: 0 }); }); ink(c, ell(f, -V + 26, 22, 14), b, { lw: 6 }); } if (h.style === "jaguar") { c.fillStyle = b; for (const [x, y] of [[-60, -V - 14], [-26, -V - 38], [26, -V - 38], [60, -V - 14], [-R - 10, -10], [R + 10, -10]]) c.fill(ell(x, y, 9, 7)); } break;
    case "wide": ink(c, blob([[-R * 0.72, -66], [-R * 0.66, -V - 66], [0, -V - 80], [R * 0.66, -V - 66], [R * 0.72, -66]]), a); ink(c, poly([[-R * 0.74, -92], [R * 0.74, -92], [R * 0.76, -66], [-R * 0.76, -66]]), b, { lw: 6 }); ink(c, ell(0, -62, R + 82, 24, -0.04), a); break;
    case "tophat": ink(c, poly([[-R * 0.7, -64], [-R * 0.82, -V - 130], [R * 0.82, -V - 130], [R * 0.7, -64]]), a); ink(c, poly([[-R * 0.72, -100], [R * 0.72, -100], [R * 0.72, -68], [-R * 0.72, -68]]), b, { lw: 6 }); ink(c, ell(0, -62, R + 36, 18), a); break;
    case "sombrero": ink(c, blob([[-R * 0.6, -66], [-R * 0.42, -V - 80], [0, -V - 104], [R * 0.42, -V - 80], [R * 0.6, -66]]), a); ink(c, blob([[-R - 128, -92], [-R - 60, -48], [0, -40], [R + 60, -48], [R + 128, -92], [R + 70, -88], [0, -78], [-R - 70, -88]]), a); line(c, [[-R - 96, -76], [0, -54], [R + 96, -76]], b, 8); break;
    case "official": both((k) => ink(c, blob([[k * (R - 10), -V + 18], [k * (R + 100), -V + 6 + Math.sin(T * 6) * 5], [k * (R + 108), -V + 26 + Math.sin(T * 6) * 5], [k * (R - 10), -V + 36]]), a, { lw: 6 })); ink(c, blob([[-R - 8, -48], [-R - 2, -V - 6], [R + 2, -V - 6], [R + 8, -48], [f, -60]]), a); ink(c, blob([[-R * 0.68, -V + 4], [-R * 0.6, -V - 66], [R * 0.6, -V - 66], [R * 0.68, -V + 4]]), a); ink(c, ell(f, -V + 22, 14, 14), b, { lw: 5 }); break;
    case "qing": ink(c, blob([[-R - 30, -46], [-R - 12, -80], [R + 12, -80], [R + 30, -46], [0, -36]]), b); ink(c, blob([[-R * 0.86, -78], [-R * 0.5, -V - 42], [0, -V - 62], [R * 0.5, -V - 42], [R * 0.86, -78]]), a); ink(c, ell(0, -V - 66, 13, 15), "#d5281e", { lw: 5 }); break;
    case "gat": c.save(); c.globalAlpha *= 0.94; ink(c, poly([[-R * 0.5, -66], [-R * 0.42, -V - 96], [R * 0.42, -V - 96], [R * 0.5, -66]]), a); ink(c, ell(0, -64, R + 98, 22), a); c.restore(); both((k) => line(c, [[k * (R - 6), -50], [k * (R - 26), 60], [k * 6 + f, 128]], b, 5)); break;
    case "fez": ink(c, poly([[-R * 0.62, -66], [-R * 0.5, -V - 72], [R * 0.5, -V - 72], [R * 0.62, -66]]), a); line(c, [[0, -V - 72], [R * 0.6, -V - 60], [R * 0.72, -V + 4]], b, 8); break;
    case "fur": ink(c, blob([[-R - 24, -34], [-R - 22, -78], [R + 22, -78], [R + 24, -34], [0, -26]]), b); ink(c, blob([[-R * 0.9, -76], [-R * 0.62, -V - 58], [0, -V - 78], [R * 0.62, -V - 58], [R * 0.9, -76]]), a); break;
    case "spire": ink(c, poly([[-R + 2, -56], [-R - 8, -84], [-R * 0.62, -V + 2], [-R * 0.42, -V - 34], [-22, -V - 54], [-9, -V - 120], [0, -V - 210], [9, -V - 120], [22, -V - 54], [R * 0.42, -V - 34], [R * 0.62, -V + 2], [R + 8, -84], [R - 2, -56]]), a); for (const y of [-V - 2, -V - 34, -V - 62]) line(c, [[-R * 0.6 * ((y + V + 130) / 130), y], [R * 0.6 * ((y + V + 130) / 130), y]], b, 6); ink(c, ell(f * 0.5, -70, 11, 13), "#d5281e", { lw: 5, shade: 0 }); both((k) => ink(c, blob([[k * (R - 4), -40], [k * (R + 34), -78], [k * (R + 26), -8], [k * (R + 2), 6]]), a, { lw: 6 })); break;
    case "laurel": both((k) => { for (let i = 0; i < 6; i++) { c.save(); c.translate(k * (R + 2 - i * i * 2.4), -30 - i * 15); c.rotate(k * (0.9 - i * 0.22)); ink(c, ell(0, 0, 11, 23), a, { lw: 5, sx: -5 }); c.restore(); } }); break;
    case "flower": for (let i = -3; i <= 3; i++) { const x = i * 27 + f * 0.3, y = -V + 26 + Math.abs(i) * 9; c.save(); c.translate(x, y); for (let k = 0; k < 5; k++) { c.rotate(1.2566); ink(c, ell(0, -12, 9, 13), i % 2 ? a : b, { lw: 4, shade: 0.1 }); } ink(c, ell(0, 0, 6, 6), "#ffd23a", { lw: 3, shade: 0 }); c.restore(); } break;
    case "plumes": for (let i = -4; i <= 4; i++) { c.save(); c.translate(f * 0.3, -40); c.rotate(rad(i * 17 + Math.sin(T * 3 + i) * 2)); ink(c, blob([[-14, -60], [-18, -170], [0, -226 + Math.abs(i) * 10], [18, -170], [14, -60]]), i % 2 ? a : b, { lw: 6, sx: -7 }); c.restore(); } ink(c, blob([[-R - 8, -64], [f, -84], [R + 8, -64], [R + 8, -30], [f, -44], [-R - 8, -30]]), "#e8b93a", { lw: 7 }); break;
    case "veil": ink(c, blob([[-R - 26, 170], [-R - 24, -30], [-R * 0.7, -V - 24], [0, -V - 44], [R * 0.7, -V - 24], [R + 24, -30], [R + 26, 170], [R - 10, 150], [R - 6, -20], [f, -V + 18], [-R + 6, -20], [-R + 10, 150]]), a); break;
    case "witch": ink(c, blob([[-R * 0.8, -62], [-R * 0.3, -V - 60], [30, -V - 150], [70, -V - 130], [44, -V - 100], [R * 0.8, -62]]), a); ink(c, ell(0, -62, R + 66, 22, -0.05), a); line(c, [[-R * 0.74, -84], [R * 0.74, -84]], b, 14); break;
    case "scarf": { const g = new Path2D(), y = V + 26; g.addPath(blob([[-R - 20, 40], [-R - 14, -50], [-R * 0.7, -V - 22], [0, -V - 40], [R * 0.7, -V - 22], [R + 14, -50], [R + 20, 40], [f + 40, y + 18], [f - 40, y + 18]])); if (!back) g.addPath(blob([[-R + 14 + f * 0.4, 6], [-R * 0.62 + f * 0.5, -V + 34], [f * 0.6, -V + 14], [R * 0.62 + f * 0.5, -V + 34], [R - 14 + f * 0.4, 6], [R * 0.6 + f * 0.4, 74], [f, V + 4], [-R * 0.6 + f * 0.4, 74]])); c.fillStyle = a; c.fill(g, "evenodd"); c.strokeStyle = INK; c.lineWidth = 8; c.stroke(g); for (const [x, y2] of [[-60, -84], [0, -V - 12], [60, -84]]) { c.fillStyle = b; c.fill(ell(x, y2, 9, 9)); } if (!back) both((k) => ink(c, poly([[f, y + 6], [f + k * 52, y + 40], [f + k * 22, y + 56]]), a, { lw: 6 })); break; }
    case "bamboohat": ink(c, blob([[-R - 20, -10], [-R - 6, -V - 34], [0, -V - 64], [R + 6, -V - 34], [R + 20, -10], [f, -28]]), a); for (let i = -4; i <= 4; i++) line(c, [[i * 20, -V - 50], [i * 25, -22]], dark(a, 0.3), 4); break;
  }
}

/** things worn on the face or skin */
export function marks(c: C, d: CharacterDef, f: number, R: number, V: number) {
  const m = d.marks!, col = m.color; c.save();
  if (m.style === "stitches") { line(c, [[-R * 0.7 + f, -60], [-10 + f, -44], [14 + f, -70]], col, 6); for (let i = 0; i < 5; i++) line(c, [[-54 + i * 15 + f, -66 + i * 3], [-50 + i * 15 + f, -44 + i * 3]], col, 5); line(c, [[R * 0.4 + f, 16], [R * 0.66 + f, 60]], col, 6); for (let i = 0; i < 3; i++) line(c, [[R * 0.4 + f + i * 9 - 9, 28 + i * 13], [R * 0.4 + f + i * 9 + 13, 20 + i * 13]], col, 5); }
  if (m.style === "paint") both((k) => { c.fillStyle = col; c.fill(poly([[f + k * 28, 22], [f + k * 66, 14], [f + k * 62, 30], [f + k * 30, 36]])); c.fill(poly([[f + k * 6, -44], [f + k * 12, -82], [f + k * 18, -46]])); });
  if (m.style === "tears") both((k) => line(c, [[f + k * 36, 16], [f + k * 40, 44], [f + k * 36, 78]], col, 9));
  if (m.style === "cracks") { line(c, [[-20 + f, -V + 6], [-8 + f, -66], [-28 + f, -46], [-14 + f, -34]], col, 6); line(c, [[R * 0.7, 0], [R * 0.42, 16], [R * 0.54, 40]], col, 6); line(c, [[-R * 0.72, 26], [-R * 0.48, 44], [-R * 0.56, 64]], col, 6); }
  if (m.style === "spots") { c.fillStyle = col; for (const [x, y, r] of [[-58, -50, 9], [56, -58, 11], [-64, 32, 10], [60, 40, 8], [0, -78, 10], [30, -80, 6]]) c.fill(ell(x + f * 0.4, y, r, r * 0.8)); }
  if (m.style === "slit") { line(c, [[f - 66, 34], [f - 30, 62]], col, 7); line(c, [[f + 66, 34], [f + 30, 62]], col, 7); }
  if (m.style === "talisman") { ink(c, poly([[f - 25, -V + 6], [f + 25, -V + 6], [f + 22, 74], [f - 22, 78]]), "#ffd84a", { lw: 6, shade: 0.12 }); for (const y of [-70, -46, -20]) { line(c, [[f - 11, y], [f + 11, y + 4]], "#c2281c", 6); } line(c, [[f, -78], [f, 4], [f - 9, 18], [f + 9, 34], [f, 52]], "#c2281c", 6); }
  if (m.style === "third") ink(c, blob([[f, -84], [f + 15, -58], [f, -34], [f - 15, -58]]), "#fff6c8", { lw: 6, shade: 0 }), (c.fillStyle = col), c.fill(ell(f, -58, 6, 10)), glow(c, f, -58, 60, col, 0.6);
  if (m.style === "mask") { ink(c, blob([[-R + 6 + f * 0.4, -30], [f, -44], [R - 6 + f * 0.4, -30], [R - 14 + f * 0.4, 14], [f, 8], [-R + 14 + f * 0.4, 14]]), col, { lw: 6 }); }
  c.restore();
}

/** eight-legged back for spider women */
export function spiderLegs(c: C, d: CharacterDef, q: Draw, s: P) { both((k) => { for (let i = 0; i < 4; i++) { const w = Math.sin(q.t * 6 + i * 1.7 + k) * 14, a: P = { x: s.x + k * 20, y: s.y + 60 + i * 22 }, b = { x: s.x + k * (190 + i * 22), y: s.y - 110 + i * 84 + w }, e = { x: s.x + k * (270 + i * 14), y: s.y + 90 + i * 92 }; limb(c, [a, b, e], 22, d.spider!, 7); } }); }
