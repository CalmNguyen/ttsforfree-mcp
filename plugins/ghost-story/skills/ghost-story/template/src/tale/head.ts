// Heads: face shapes, noses, eyes, mouths, hair, hats and beards. The middle of the face is 0,0; the chin is about +83, the top about -108.
import { blob, box, clamp, curve, ell, line, mix, paint, poly, rgba, stroke, type C, type V } from "./kit";
import type { Person, Pose } from "./person";

const GOLD = "#e9b64a", INK = "#2a1218";
/** half widths of forehead, cheeks, jaw and chin, then the height of the chin */
const SHAPES = { oval: [66, 78, 65, 28, 83], round: [69, 83, 75, 37, 78], long: [61, 71, 59, 25, 96], square: [67, 77, 75, 45, 85], heart: [71, 80, 55, 17, 84], thin: [60, 68, 50, 19, 90] } as const;
export type FaceShape = keyof typeof SHAPES;
export const chinOf = (p: Person) => SHAPES[p.face ?? "oval"][4];
const wideOf = (p: Person) => (1 + (p.belly ?? 0) * 0.12) * (SHAPES[p.face ?? "oval"][1] / 78);

export function skull(c: C, p: Person, q: Pose) {
  const t = q.turn, s = Math.sign(t) || 1, a = Math.abs(t), sk = p.skin, ln = line(sk), f = q.face, fx = t * 30, B = p.belly ?? 0, fat = 1 + B * 0.12, old = p.age ?? 0, [wt, wc, wj0, ch, cy] = SHAPES[p.face ?? "oval"], wj = wj0 * (p.fem ? 0.9 : 1), wide = wideOf(p);
  const ear = (x: number, k: number) => { paint(c, ell(x, 6, 15 * k, 21, x < 0 ? -0.18 : 0.18), sk, { lw: 2.6 }); stroke(c, curve([x - 6 * k, -5], [x + 2 * k, -9], [x + 6 * k, 0], [x, 9]), ln, 2.2, 0.55); if (p.earring) paint(c, ell(x, 31, 5, 6), p.earring, { lw: 2, shade: 0.1 }); };
  if (a < 0.4) ear(s * (74 * wide - a * 20), 1 - a);
  const jx = s > 0 ? a * 6 : -a * 6, face = blob([t * 8, -90], [wt + t * 5, -58], [wc * fat + t * 2, -4], [(wj + jx) * fat, 48], [ch + t * 15, cy + B * 8], [-ch + t * 15, cy + B * 8], [(-wj + jx) * fat, 48], [-wc * fat + t * 2, -4], [-wt + t * 5, -58]);
  paint(c, face, sk, { shade: 0.2, dx: -t * 14 - 4, dy: -9, lw: 3 });
  c.save(); c.clip(face);
  for (const k of [-1, 1]) { const x = fx * 1.05 + k * 42 * (1 - a * 0.12 * (k === s ? 1 : -0.5)), g = c.createRadialGradient(x, 30, 0, x, 30, 26); g.addColorStop(0, rgba("#e8503c", 0.5 * f.blush)); g.addColorStop(1, rgba("#e8503c", 0)); c.fillStyle = g; c.fillRect(x - 30, 0, 60, 60); }
  if (p.mark === "stubble") { c.fillStyle = rgba(mix(p.hair, sk, 0.25), 0.4); c.fill(blob([-70 + t * 6, 26], [-20 + fx, 28], [fx, 20], [20 + fx, 28], [70 + t * 6, 26], [60, 90], [t * 15, 110], [-60, 90])); }
  if (p.mark === "paint") for (const k of [-1, 1]) stroke(c, curve([fx + k * 24, 26], [fx + k * 60, 22]), "#c8342c", 7, 0.85);
  c.restore();
  if (B) stroke(c, curve([t * 15 - 26, cy - 13], [t * 15, cy - 6], [t * 15 + 26, cy - 13]), ln, 2.4, 0.45);
  ear(-s * (78 * wide - a * 38), 1);
  if (old > 0.35) for (const k of [-1, 1]) stroke(c, curve([fx + k * 24, 22], [fx + k * 36, 36], [fx + k * 34, 50]), ln, 2.4, 0.4 * Math.min(1, old * 1.4));
  if (old > 0.7) { for (const k of [-1, 1]) { stroke(c, curve([fx + k * 50, -8], [fx + k * 60, -14]), ln, 2, 0.5); stroke(c, curve([fx + k * 50, -2], [fx + k * 62, -2]), ln, 2, 0.5); stroke(c, curve([fx + k * 18, 15], [fx + k * 32, 19], [fx + k * 44, 13]), ln, 2, 0.35); } for (const y of [-64, -55]) stroke(c, curve([fx - 24, y], [fx, y - 4], [fx + 24, y]), ln, 2, 0.35); }
  if (p.mark === "freckles") for (const [x, y] of [[-46, 18], [-36, 24], [-28, 16], [28, 16], [36, 24], [46, 18]]) { c.fillStyle = rgba("#a85a34", 0.6); c.fill(ell(fx + x, y, 2.6)); }
  if (p.mark === "scar") { stroke(c, curve([fx - s * 44, 2], [fx - s * 34, 40]), "#a8483c", 4, 0.8); for (const u of [12, 26]) stroke(c, curve([fx - s * 46, u + 1], [fx - s * 32, u - 2]), "#a8483c", 2.6, 0.8); }
  if (p.mark === "mole") { c.fillStyle = "#4a2018"; c.fill(ell(fx + s * 24, 36, 3.8)); }
  // eyes
  const es = (p.eye ?? (p.kid ? 1.14 : p.fem ? 1.06 : 1)) * (old > 0.7 ? 0.9 : 1), patch = p.mark === "patch";
  for (const k of [-1, 1]) {
    const far = k === s ? a : -a * 0.3, x = fx + k * 31 * (1 - far * 0.2), y = -4, rx = 14.5 * es * (1 - far * 0.22), ry = 17.5 * es, lid = clamp(f.lid * (1 - Math.max(q.blink, k === s ? 0 : q.wink ?? 0)), 0, 1.3), h = ry * Math.min(1.12, lid);
    if (patch && k === s) { stroke(c, curve([x - s * 70, -44], [x, -8], [x + s * 40, 6]), INK, 5); paint(c, blob([x - 20, -18], [x + 20, -20], [x + 17, 10], [x, 18], [x - 17, 8]), "#2a2030", { lw: 2.4 }); continue; }
    if (h > 2.6) {
      const eye = ell(x, y, rx, ry * Math.max(1, lid * 0.96)); c.save(); const vis = new Path2D(); vis.rect(x - 30, y + ry - h * 2 + (lid > 1 ? -4 : 0), 60, 80); c.clip(vis);
      c.fillStyle = "#fffaf0"; c.fill(eye); c.save(); c.clip(eye); const lx = x + clamp(f.look[0] + t * 0.45, -1.2, 1.2) * 6, ly = y + f.look[1] * 6 + 1, sm = (lid > 1.1 ? 0.72 : 1) * es;
      c.fillStyle = p.iris ?? "#3a1c10"; c.fill(ell(lx, ly, 9.6 * sm, 11.6 * sm)); c.fillStyle = "#140806"; c.fill(ell(lx, ly, 5.4 * sm, 6.8 * sm)); c.fillStyle = "#fff"; c.fill(ell(lx - 3.4, ly - 4.6, 3.2, 3.8)); c.fill(ell(lx + 3, ly + 4, 1.5));
      if (f.under > 0) { c.fillStyle = mix(sk, "#a05040", 0.12); c.fill(ell(x, y + ry * 2.05 - f.under * 13, rx * 1.7, ry)); } c.restore(); c.restore();
      const top = y + ry - h * 2 + (lid > 1 ? -4 : 0), yy = Math.max(top, y - ry), hw = rx * Math.sqrt(clamp(1 - ((yy - y) / ry) ** 2, 0.12, 1));
      stroke(c, lid > 0.9 ? curve([x - rx - 1, y - 4], [x - rx * 0.55, y - ry * 0.86 * Math.min(1.1, lid)], [x + rx * 0.55, y - ry * 0.86 * Math.min(1.1, lid)], [x + rx + 1, y - 4]) : curve([x - Math.max(hw, rx) - 2, yy + 3], [x, yy - 1], [x + Math.max(hw, rx) + 2, yy + 3]), INK, 4.4);
      if (p.fem) stroke(c, curve([x + k * (rx + 1), y - 5], [x + k * (rx + 9), y - 13]), INK, 3.6);
      if (q.tears) { c.fillStyle = rgba("#bfe6ff", 0.9); c.fill(ell(x, y + ry * 0.7, rx * 0.8, 4.5)); }
    } else stroke(c, f.smile > 0.3 ? curve([x - rx - 2, y + 7], [x, y - 3], [x + rx + 2, y + 7]) : curve([x - rx - 1, y + 3], [x, y + 9], [x + rx + 1, y + 3]), INK, 4.6);
    if (q.tears) { const u = (q.tears * 0.9 + (k > 0 ? 0.4 : 0)) % 1; c.save(); c.globalAlpha = Math.min(1, (1 - u) * 2.5); paint(c, blob([x + k * 7, 10 + u * 46], [x + k * 7 + 6, 22 + u * 46], [x + k * 7, 29 + u * 46], [x + k * 7 - 6, 22 + u * 46]), "#9ad4f0", { lw: 2, shade: 0.1 }); c.restore(); }
    // brows
    const by = y - 31 * Math.max(1, es * 0.97) - f.brow * 9, inn = -k, tl = f.tilt * 8, bw = (p.brows ?? 1) * (p.fem ? 4 : 6.2), hc = old > 0.7 ? mix(p.hair, "#5a5060", 0.25) : mix(p.hair, "#1a0a08", 0.25);
    stroke(c, curve([x + inn * 15, by - tl], [x - inn * 1, by - 4 - Math.max(0, f.brow) * 3], [x - inn * 17, by + tl * 0.5 + 3]), hc, bw);
  }
  // nose
  const nx = fx * 1.28, N = p.nose ?? "small";
  if (N === "small") stroke(c, curve([nx - s, 2], [nx + s * (4 + a * 8), 20], [nx + s * (1 + a * 3), 25], [nx - s * 7, 24]), ln, 3, 0.85);
  else if (N === "button") { stroke(c, curve([nx - 7, 19], [nx, 25], [nx + 7, 19]), ln, 3, 0.85); c.fillStyle = "rgba(255,255,255,.4)"; c.fill(ell(nx - 1, 15, 4, 3)); }
  else if (N === "flat") { stroke(c, curve([nx - 13, 17], [nx - 14, 25], [nx - 4, 25], [nx, 27], [nx + 4, 25], [nx + 14, 25], [nx + 13, 17]), ln, 3, 0.8); }
  else { const g = N === "big" ? 1 : 0.8, tip = N === "hook" ? 10 : 0, x1 = nx + s * (6 + a * 14); paint(c, N === "big" ? blob([nx - 7, -2], [nx + 7, -2], [x1 + 14 * g, 18], [x1 + 8 * g, 30], [x1 - 14 * g, 30], [x1 - 17 * g, 18]) : blob([nx - 6, -10], [nx + s * 9, -6], [x1 + s * 13, 14], [x1 + s * 10, 28 + tip], [x1 - s * 5, 26], [x1 - s * 15, 24], [nx - s * 6, 8]), mix(sk, "#e07050", 0.14), { lw: 0, shade: 0.22, dx: -s * 5, dy: -5 }); stroke(c, N === "big" ? curve([x1 - 17, 20], [x1 - 11, 30], [x1, 32], [x1 + 11, 30], [x1 + 15, 19]) : curve([nx + s * 8, -8], [x1 + s * 14, 14], [x1 + s * 9, 28 + tip], [x1 - s * 3, 26]), ln, 3, 0.85); }
  // mouth
  const op = clamp(Math.max(f.open, q.talk)), mw = 21 * f.wide * (1 - a * 0.12) * (1 - (q.round ?? 0) * 0.42), mx = fx * 1.12, my = 46 - op * 3 + (cy - 83) * 0.5, up = -f.smile * 7.5;
  if (op < 0.07) { stroke(c, curve([mx - mw, my + up], [mx, my + 2 - up * 0.3], [mx + mw, my + up]), p.lips ? mix(p.lips, "#5a1018", 0.4) : "#6a2420", p.lips ? 5.4 : 4); if (p.lips) stroke(c, curve([mx - mw * 0.5, my + 4 - up * 0.1], [mx, my + 6 - up * 0.3], [mx + mw * 0.5, my + 4 - up * 0.1]), p.lips, 5); if (f.smile > 0.5) stroke(c, curve([mx + s * (mw + 1), my + up - 4], [mx + s * (mw + 5), my + up + 3]), ln, 2.6, 0.7); }
  else {
    const h = 6 + op * 27, m = new Path2D(); m.moveTo(mx - mw, my + up * 0.7); m.quadraticCurveTo(mx, my - up * 0.25 - (f.smile < 0 ? 6 : 0) - (q.round ?? 0) * 5, mx + mw, my + up * 0.7); m.bezierCurveTo(mx + mw * 0.95, my + h * (0.9 + f.smile * 0.1), mx - mw * 0.95, my + h * (0.9 + f.smile * 0.1), mx - mw, my + up * 0.7); m.closePath();
    c.fillStyle = "#5a1218"; c.fill(m); c.save(); c.clip(m); c.fillStyle = "#e8685c"; c.fill(ell(mx, my + h * 0.98, mw * 0.72, h * 0.42)); c.fillStyle = "#fffaf0"; c.fillRect(mx - mw, my - 12, mw * 2, 12 + Math.min(7, h * 0.26) + up * 0.1); if (p.gap) { c.fillStyle = "#5a1218"; c.fillRect(mx + s * 3 - 4, my - 12, 9, 30); } c.restore(); stroke(c, m, p.lips ?? "#4a1016", p.lips ? 4.6 : 3);
  }
  if (q.cheek) for (const k of [-1, 1]) paint(c, blob([fx + k * 34, 24], [fx + k * 58, 30], [fx + k * 60, 50], [fx + k * 38, 58], [fx + k * 26, 42]), sk, { lw: 0, shade: 0 });
  beard(c, p, mx, my, op, up, t, cy, wj * fat);
  if (p.glasses) { const g = p.glasses === "dark" ? "#17141c" : "#3a2a30"; for (const k of [-1, 1]) { const far = k === s ? a : -a * 0.3, x = fx + k * 31 * (1 - far * 0.2), r = 23 * (1 - far * 0.16), e = p.glasses === "square" ? box(x - r, -24, r * 2, 40, 8) : ell(x, -3, r, 23); c.fillStyle = p.glasses === "dark" ? rgba(g, 0.94) : "rgba(220,240,255,.2)"; c.fill(e); stroke(c, e, g, 4.4); stroke(c, curve([x - 10, -14], [x - 2, -18]), "#fff", 3.4, 0.6); } stroke(c, curve([fx - 7, -6], [fx, -10], [fx + 7, -6]), g, 4); stroke(c, curve([fx - s * 54, -6], [-s * (76 * wide - a * 34), -2]), g, 4); }
}
export function beard(c: C, p: Person, mx: number, my: number, op: number, up: number, t: number, cy: number, jaw: number) {
  if (!p.beard) return; const b = p.beardColor ?? mix(p.hair, "#000000", 0.05), y0 = my - 46 + op * 24, k0 = p.beard === "goatee" || p.beard === "lord";
  if (p.beard === "full" || p.beard === "long") { const l = p.beard === "long" ? 118 : 26, e = t * 15; paint(c, blob([-jaw - 9 + e * 0.4, 4], [-jaw + 14 + e, 30], [mx - 30, 36], [mx - 31, my + 6 + op * 14], [mx, my + 16 + op * 24], [mx + 31, my + 6 + op * 14], [mx + 30, 36], [jaw - 14 + e, 30], [jaw + 9 + e * 0.4, 4], [jaw + 2 + e, 58], [34 + e, cy + l * 0.55], [e - t * 6, cy + l], [-34 + e, cy + l * 0.55], [-jaw - 2 + e, 58]), b, { lw: 2.4, shade: 0.28 }); for (const u of [-24, 0, 24]) stroke(c, curve([mx + u, my + 24 + op * 22], [e + u * 0.8, cy + l * 0.5]), mix(b, "#ffffff", 0.3), 3, 0.5); }
  if (p.beard === "handlebar") { for (const k of [-1, 1]) paint(c, blob([mx, 32], [mx + k * 24, 30], [mx + k * 44, 40], [mx + k * 56, 24], [mx + k * 60, 38], [mx + k * 42, 54], [mx + k * 16, 46], [mx, 42]), b, { lw: 0, shade: 0.12 }); return; }
  for (const k of [-1, 1]) paint(c, p.beard === "moustache" ? blob([mx, 31], [mx + k * 14, 30], [mx + k * 31, 41 + up * 0.3], [mx + k * 24, 47], [mx + k * 6, 43]) : blob([mx, 33], [mx + k * 13, 33], [mx + k * 33, 43 + up * 0.4], [mx + k * 41, 58], [mx + k * 27, 50], [mx + k * 8, 41]), b, { lw: 0, shade: 0.1 });
  if (k0) { const l = p.beard === "lord" ? 62 : 38; paint(c, blob([mx - 13, y0 + 69], [mx + 13, y0 + 69], [mx + 13, y0 + 86], [mx + 3 - t * 5, y0 + 69 + l], [mx - 11, y0 + 86]), b, { lw: 0, shade: 0.15 }); }
}

/** hair that hangs behind the shoulders: drawn before the body */
export function hairFar(c: C, p: Person, q: Pose) {
  const t = q.turn, s = Math.sign(t) || 1, a = Math.abs(t), W = 80 * wideOf(p), w = q.sway ?? 0;
  if (p.style === "long") paint(c, blob([-W - 6, -30], [-60, -92], [60, -92], [W + 6, -30], [W + 12 - s * a * 14, 90], [W - 2 + w, 196], [W - 40 + w, 210], [0 + w, 190], [-W + 40 + w, 210], [-W + 2 + w, 196], [-W - 12 - s * a * 14, 90]), p.hair, { shade: 0.35 });
  if (p.style === "pony") paint(c, blob([-s * 40, -70], [-s * (96 + a * 10), -64], [-s * (128 + a * 8) + w, 10], [-s * (112 + a * 8) + w * 2, 96], [-s * (96 + a * 6) + w, 30], [-s * 66, -20]), p.hair, { shade: 0.32 });
  if (p.style === "pigtails") for (const k of [-1, 1]) paint(c, blob([k * 62, -10], [k * 104, 0], [k * 116 + w, 56], [k * 100 + w, 104], [k * 84 + w, 60], [k * 64, 30]), p.hair, { shade: 0.3 });
}
/** a long beard falls over the sleeves: drawn once more after the arms */
export function beardAgain(c: C, p: Person, q: Pose) { const t = q.turn, a = Math.abs(t), [, , wj, , cy] = SHAPES[p.face ?? "oval"], op = clamp(Math.max(q.face.open, q.talk)); c.save(); c.beginPath(); c.rect(-300, cy + 4, 600, 400); c.clip(); beard(c, p, t * 30 * 1.12, 46 - op * 3 + (cy - 83) * 0.5, op, -q.face.smile * 7.5, t, cy, wj * (p.fem ? 0.9 : 1) * (1 + (p.belly ?? 0) * 0.12)); c.restore(); void a; }
export function hairBack(c: C, p: Person, q: Pose) {
  const s = Math.sign(q.turn) || 1, a = Math.abs(q.turn), st = p.style ?? (p.fem ? "bun" : "short"), W = wideOf(p); if (st === "none") return;
  if (st === "bun") paint(c, ell(-s * (20 + a * 48), 18, 48, 46), p.hair, { shade: 0.35 });
  else if (st === "bob") paint(c, blob([-84 * W, -20], [-50, -94], [50, -94], [84 * W, -20], [90 * W - s * a * 12, 48], [66, 78], [-66, 78], [-90 * W - s * a * 12, 48]), p.hair, { shade: 0.3 });
  else if (st === "curly") { for (let i = 0; i < 11; i++) { const g = Math.PI * (0.78 + (i / 10) * 1.44); paint(c, ell(Math.cos(g) * 84 * W - s * a * 8, -14 + Math.sin(g) * 84, 33), p.hair, { shade: 0.25, lw: 2.6 }); } }
  else if (st === "horseshoe") paint(c, blob([-86 * W, -20], [-70, -40], [70, -40], [86 * W, -20], [84 * W, 26], [60, 42], [-60, 42], [-84 * W, 26]), p.hair, { shade: 0.3 });
  else paint(c, ell(-s * a * 16, 4, 78 * W, 72), p.hair, { shade: 0.3 });
  if (st === "topknot") { paint(c, ell(t0(q) * 4 - s * a * 8, -122, 25, 24), p.hair, { shade: 0.35 }); }
}
const t0 = (q: Pose) => q.turn;
export function hairFront(c: C, p: Person, q: Pose) {
  const t = q.turn, s = Math.sign(t) || 1, a = Math.abs(t), W = 80 * wideOf(p), hl = mix(p.hair, "#ffffff", 0.16), st = p.style ?? (p.fem ? "bun" : "short"); if (st === "none" || st === "horseshoe") return;
  const L: V = [-W + t * 4, s > 0 ? 12 - a * 4 : -22], R: V = [W + t * 4, s < 0 ? 12 - a * 4 : -22], top: V[] = [[-W * 0.98 + t * 3, -50], [-46, -97], [t * 4, -108], [46, -97], [W * 0.98 + t * 3, -50]];
  let front: V[] = [[58 + t * 16, -46], [22 + t * 26, -62], [-22 + t * 26, -62], [-58 + t * 16, -46]];
  if (st === "bob" || st === "bangs" || st === "pigtails") front = [[64 + t * 10, -30], [30 + t * 24, -34], [t * 26, -31], [-30 + t * 24, -34], [-64 + t * 10, -30]];
  if (st === "parted") front = [[62 + t * 14, -40], [40 + t * 20, -46], [-14 * s + t * 24, -76], [-40 + t * 22, -52], [-60 + t * 14, -40]];
  if (st === "messy") front = [[62 + t * 12, -42], [44 + t * 20, -30], [30 + t * 24, -52], [8 + t * 26, -34], [-12 + t * 26, -54], [-32 + t * 22, -32], [-58 + t * 14, -44]];
  if (st === "spiky") { const p2: V[] = [[-W + t * 4, -8], [-W - 8, -62], [-62, -72], [-64, -112], [-30, -100], [-14, -138], [12, -106], [42, -130], [46, -94], [80, -96], [70, -62], [W + t * 4, -8], [58 + t * 14, -42], [34 + t * 22, -38], [18 + t * 24, -62], [-6 + t * 24, -40], [-28 + t * 22, -60], [-56 + t * 14, -40]]; paint(c, poly(...p2), p.hair, { shade: 0.3 }); return; }
  if (st === "curly") { for (let i = 0; i < 9; i++) { const g = Math.PI * (1.08 + (i / 8) * 0.84); paint(c, ell(Math.cos(g) * 66 * wideOf(p) + t * 10, -26 + Math.sin(g) * 58, 27), p.hair, { shade: 0.22, lw: 2.4 }); } return; }
  if (st === "crew") { front = [[62 + t * 12, -56], [24 + t * 20, -70], [-24 + t * 20, -70], [-62 + t * 12, -56]]; L[1] = Math.min(L[1], -14); R[1] = Math.min(R[1], -14); }
  paint(c, blob(L, ...top, R, ...front), p.hair, { shade: 0.3, dy: -6 }); stroke(c, curve([-40 + t * 10, -84], [-6 + t * 10, -93], [26 + t * 10, -87]), hl, 5, 0.6);
  if (st === "messy") for (const [x, y, r] of [[-30, -98, -0.5], [-4, -106, -0.1], [24, -102, 0.45]]) { c.save(); c.translate(x, y); c.rotate(r); paint(c, new Path2D("M-13 8 Q-8 -14 3 -25 Q8 -10 14 8 Z"), p.hair, { shade: 0.2, lw: 0 }); stroke(c, curve([-12, 4], [-7, -12], [3, -25]), line(p.hair), 2.6); c.restore(); }
  if (st === "long") for (const k of [-1, 1]) if (k !== s || a < 0.3) paint(c, blob([k * (W - 14) + t * 4, -40], [k * (W + 4) + t * 4, -10], [k * (W + 6), 70], [k * (W - 2), 128], [k * (W - 20), 70], [k * (W - 14), 0]), p.hair, { shade: 0.25 });
}
/** a braid over the shoulder, on top of the body */
export function hairNear(c: C, p: Person, q: Pose) { if (p.style !== "braid") return; const s = Math.sign(q.turn) || 1, x = -s * 52; for (let i = 0; i < 6; i++) paint(c, ell(x - s * i * 3 + (i % 2) * 6 + (q.sway ?? 0) * i * 0.2, 66 + i * 23, 17 - i * 1.3, 15), p.hair, { shade: 0.3, lw: 2.6 }); const y = 66 + 6 * 23; paint(c, box(x - s * 18 - 9, y - 9, 18, 11, 4), p.ribbon ?? "#d8453a", { lw: 2 }); paint(c, blob([x - s * 18 - 7, y], [x - s * 18 + 7, y], [x - s * 18 + 5, y + 24], [x - s * 18, y + 32], [x - s * 18 - 6, y + 22]), p.hair, { lw: 2.4 }); }

export function hat(c: C, p: Person, q: Pose) {
  const t = q.turn, s = Math.sign(t) || 1, h = p.hatColor ?? "#2b2f52", tr = p.hatTrim ?? GOLD, W = wideOf(p), lite = mix(h, "#ffffff", 0.22); if (!p.hat || p.hat === "none") return; c.save();
  const band = (y: number, w: number, col: string, hh = 20) => paint(c, blob([-w, y + 2], [-w * 0.96, y - hh], [0, y - hh - 12], [w * 0.96, y - hh], [w, y + 2], [w * 0.5, y - 8], [0, y - 11], [-w * 0.5, y - 8]), col, { shade: 0.3, line: line(col) });
  switch (p.hat) {
    case "turban": c.translate(t * 4, -58); c.rotate(-t * 0.07); paint(c, blob([-84 * W, 8], [-80, -22], [-40, -44], [0, -50], [40, -44], [80, -22], [84 * W, 8], [44, -9], [0, -14], [-44, -9]), h, { shade: 0.35 }); for (let i = 0; i < 3; i++) stroke(c, curve([-80 + i * 3, -i * 11], [0, -20 - i * 11], [80 - i * 3, -i * 11]), i % 2 ? lite : line(h), 3, 0.7); break;
    case "sultan": c.translate(t * 4, -60); c.rotate(-t * 0.05); paint(c, blob([-88 * W, 8], [-104, -34], [-70, -78], [0, -94], [70, -78], [104, -34], [88 * W, 8], [44, -9], [0, -14], [-44, -9]), h, { shade: 0.35 }); for (let i = 0; i < 5; i++) stroke(c, curve([-94 + i * 8, 2 - i * 17], [-10 + i * 6, -30 - i * 13], [92 - i * 18, -22 - i * 16]), i % 2 ? lite : line(h), 3.4, 0.6); paint(c, blob([t * 26 - 6, -40], [t * 26 - 18, -96], [t * 26 + 4, -132], [t * 26 + 16, -92], [t * 26 + 8, -40]), "#fff4dc", { shade: 0.2 }); paint(c, ell(t * 26, -34, 13, 15), p.hatTrim ?? "#3a8ac8", { line: "#7a4a1a", lw: 5 }); break;
    case "lord": case "official": c.translate(t * 5, -58); for (const k of [-1, 1]) { const f = 1 - k * t * 0.45, u = p.hat === "official" ? 1.5 : 1, v = p.hat === "official" ? 0.62 : 1; paint(c, blob([k * 62 * W, -14], [k * (62 * W + 40 * f * u), -34 * v], [k * (62 * W + 84 * f * u), -26 * v], [k * (62 * W + 88 * f * u), -6], [k * (62 * W + 40 * f * u), -2]), h, { shade: 0.2, line: tr, lw: 4 }); }
      paint(c, blob([-82 * W, 6], [-78 * W, -40], [-52, -78], [0, -90], [52, -78], [78 * W, -40], [82 * W, 6], [40, -8], [0, -12], [-40, -8]), h, { shade: 0.35 }); if (p.hat === "lord") { band(6, 83 * W, tr); paint(c, blob([t * 30 - 15, -34], [t * 30, -58], [t * 30 + 15, -34], [t * 30, -16]), "#c8342c", { line: "#7a1a14" }); c.fillStyle = "#ffd9c8"; c.fill(ell(t * 30 - 4, -42, 4, 6)); for (const k of [-48, 48]) paint(c, ell(t * 16 + k, -17, 6), "#fff1c4", { lw: 2 }); } else { stroke(c, curve([-80 * W, -6], [0, -28], [80 * W, -6]), tr, 5); paint(c, ell(t * 30, -32, 10, 12), tr, { lw: 2.4 }); } break;
    case "wrap": c.translate(t * 4, -60); c.rotate(-t * 0.1); paint(c, blob([-80, 12], [-84, -14], [-44, -44], [0, -52], [44, -44], [84, -14], [80, 12], [46, -14], [0, -24], [-46, -14]), h, { shade: 0.35 }); stroke(c, curve([-70, -10], [0, -38], [70, -10]), mix(h, "#ffffff", 0.25), 3, 0.6); break;
    case "nonla": { c.translate(t * 5, -52); c.rotate(-t * 0.06); const n = blob([-146, 14], [0, -112], [146, 14], [80, 26], [0, 30], [-80, 26]); const g = new Path2D("M-150 12 L0 -116 L150 12 C96 30 -96 30 -150 12 Z"); paint(c, g, p.hatColor ?? "#f0d8a0", { shade: 0.3, dx: -20, dy: -6 }); void n; c.save(); c.clip(g); for (let i = 1; i < 9; i++) stroke(c, curve([-150 * (i / 9), -116 + 132 * (i / 9)], [0, -112 + 142 * (i / 9)], [150 * (i / 9), -116 + 132 * (i / 9)]), "#a8803c", 2.4, 0.55); c.restore(); stroke(c, curve([-74, 24], [-66, 90], [t * 15, 144], [66, 90], [74, 24]), p.hatTrim ?? "#e86a8a", 5, 0.9); break; }
    case "straw": c.translate(t * 5, -56); c.rotate(-t * 0.05); paint(c, ell(0, 4, 142, 27), p.hatColor ?? "#e6c476", { shade: 0.25 }); paint(c, blob([-70 * W, 2], [-62, -52], [0, -70], [62, -52], [70 * W, 2], [0, 12]), p.hatColor ?? "#e6c476", { shade: 0.3 }); stroke(c, curve([-69 * W, -6], [0, 6], [69 * W, -6]), p.hatTrim ?? "#a83a34", 13); for (const y of [-26, -44]) stroke(c, curve([-60, y], [0, y - 6], [60, y]), "#a8803c", 2.4, 0.5); break;
    case "cowboy": c.translate(t * 5, -56); c.rotate(-t * 0.04); paint(c, blob([-150, -18], [-90, 10], [0, 16], [90, 10], [150, -18], [90, -14], [0, -8], [-90, -14]), h, { shade: 0.3 }); paint(c, blob([-68 * W, 4], [-66, -56], [-34, -82], [0, -66], [34, -82], [66, -56], [68 * W, 4], [0, 10]), h, { shade: 0.32 }); stroke(c, curve([-68 * W, -6], [0, 2], [68 * W, -6]), tr, 11); break;
    case "tophat": c.translate(t * 5, -60); c.rotate(-t * 0.05); paint(c, ell(0, 4, 112, 20), h, { shade: 0.2 }); paint(c, new Path2D("M-66 4 C-64 -40 -72 -92 -76 -128 C-40 -142 40 -142 76 -128 C72 -92 64 -40 66 4 C30 14 -30 14 -66 4 Z"), h, { shade: 0.35 }); stroke(c, curve([-66, -12], [0, -2], [66, -12]), p.hatTrim ?? "#a83a34", 18); break;
    case "crown": case "tiara": { c.translate(t * 5, -62); const w = 74 * W, H = p.hat === "crown" ? 74 : 46; paint(c, poly([-w, 4], [-w - 8, -H * 0.72], [-w * 0.52, -H * 0.36], [-w * 0.42, -H * 0.9], [-w * 0.1, -H * 0.42], [0, -H * 1.12], [w * 0.1, -H * 0.42], [w * 0.42, -H * 0.9], [w * 0.52, -H * 0.36], [w + 8, -H * 0.72], [w, 4], [0, 10]), tr, { shade: 0.3, line: "#8a5a18" }); for (const [x, y] of [[-w - 8, -H * 0.72], [-w * 0.42, -H * 0.9], [0, -H * 1.12], [w * 0.42, -H * 0.9], [w + 8, -H * 0.72]]) paint(c, ell(x, y - 4, 7), "#fff1c4", { lw: 2 }); for (const [x, col] of [[-w * 0.6, "#3a8ac8"], [t * 20, "#d8343a"], [w * 0.6, "#3a8ac8"]] as [number, string][]) paint(c, ell(x, -10, 9, 10), p.hatColor ?? col, { lw: 2.4 }); break; }
    case "wizard": c.translate(t * 5, -56); c.rotate(-t * 0.08); paint(c, ell(0, 6, 132, 24), h, { shade: 0.25 }); paint(c, blob([-72 * W, 2], [-54, -70], [-30, -140], [-s * 34, -196], [-s * 58, -186], [-s * 20, -140], [50, -74], [72 * W, 2], [0, 14]), h, { shade: 0.35 }); stroke(c, curve([-70 * W, -8], [0, 4], [70 * W, -8]), tr, 14); for (const [x, y, r] of [[-22, -60, 7], [20, -92, 5], [18, -40, 5]]) { c.fillStyle = "#ffe9a0"; c.fill(ell(x, y, r)); } break;
    case "cap": c.translate(t * 5, -58); paint(c, blob([-80 * W, 8], [-78, -34], [-40, -62], [0, -68], [40, -62], [78, -34], [80 * W, 8], [0, -2]), h, { shade: 0.32 }); paint(c, blob([s * 6, -4], [s * 70, -14], [s * (112 + a0(t) * 12), 4], [s * 78, 14], [s * 10, 8]), p.hatTrim ?? h, { shade: 0.2 }); paint(c, ell(0, -68, 7, 5), p.hatTrim ?? h, { lw: 2 }); break;
    case "police": c.translate(t * 5, -60); paint(c, blob([-98, -30], [-60, -64], [0, -74], [60, -64], [98, -30], [70, -12], [-70, -12]), h, { shade: 0.3 }); paint(c, box(-76 * W, -20, 152 * W, 26, 6), mix(h, "#000000", 0.35), { shade: 0.2 }); paint(c, blob([-60 + t * 20, 4], [60 + t * 20, 4], [44 + t * 26, 20], [-44 + t * 26, 20]), "#17141c", { shade: 0.1 }); paint(c, ell(t * 26, -34, 14, 16), tr, { lw: 2.6 }); break;
    case "helmet": c.translate(t * 4, -40); paint(c, blob([-86 * W, 40], [-88 * W, -30], [-50, -72], [0, -82], [50, -72], [88 * W, -30], [86 * W, 40], [66 * W, 8], [30, -14], [-30, -14], [-66 * W, 8]), p.hatColor ?? "#a8b0c0", { shade: 0.35 }); stroke(c, curve([-84 * W, 2], [-40, -30], [0, -36], [40, -30], [84 * W, 2]), tr, 9); if (p.hatTrim) paint(c, blob([-6, -78], [-s * 60, -136], [-s * 118, -110], [-s * 124, -50], [-s * 90, -78], [-s * 40, -92], [8, -72]), p.hatTrim, { shade: 0.3 }); break;
    case "horned": c.translate(t * 4, -44); for (const k of [-1, 1]) paint(c, blob([k * 66, -30], [k * 116, -40], [k * 128, -98], [k * 108, -72], [k * 74, -56]), "#f4e8d0", { shade: 0.3 }); paint(c, blob([-84 * W, 14], [-82 * W, -34], [-46, -70], [0, -78], [46, -70], [82 * W, -34], [84 * W, 14], [40, -8], [-40, -8]), p.hatColor ?? "#8a8f9c", { shade: 0.35 }); band(14, 85 * W, p.hatTrim ?? "#8a5a34"); break;
    case "kabuto": c.translate(t * 4, -46); paint(c, blob([-88 * W, 6], [-120, 50], [-92, 60], [-74, 20]), h, { shade: 0.3 }); paint(c, blob([88 * W, 6], [120, 50], [92, 60], [74, 20]), h, { shade: 0.3 }); paint(c, blob([-86 * W, 10], [-82 * W, -40], [-44, -74], [0, -82], [44, -74], [82 * W, -40], [86 * W, 10], [40, -10], [-40, -10]), h, { shade: 0.35 }); for (const k of [-1, 1]) paint(c, blob([t * 24 + k * 6, -34], [t * 24 + k * 44, -62], [t * 24 + k * 60, -122], [t * 24 + k * 34, -86], [t * 24 + k * 10, -56]), tr, { shade: 0.2 }); band(10, 87 * W, mix(h, "#000000", 0.3)); break;
    case "scarf": c.translate(0, 0); paint(c, blob([-86 * W, 0], [-80 * W, -60], [-40, -106], [0, -114], [40, -106], [80 * W, -60], [86 * W, 0], [84, 50], [44, 92], [t * 14, 104], [-44, 92], [-84, 50], [-64 + t * 14, 40], [-66 + t * 12, -10], [-44 + t * 16, -56], [t * 20, -68], [44 + t * 16, -56], [66 + t * 12, -10], [64 + t * 14, 40], [84, 50]), h, { shade: 0, lw: 0 }); break;
    case "hood": break;
    case "chef": c.translate(t * 5, -60); paint(c, blob([-70, -20], [-104, -62], [-74, -108], [-30, -104], [0, -128], [34, -104], [78, -106], [102, -62], [70, -20]), "#fbf7ee", { shade: 0.25 }); paint(c, box(-74 * W, -28, 148 * W, 34, 6), "#fffdf6", { shade: 0.2 }); break;
    case "beret": c.translate(t * 5 - s * 10, -70); c.rotate(-s * 0.16); paint(c, blob([-92, 6], [-84, -30], [-20, -50], [52, -44], [92, -12], [80, 12], [0, 4]), h, { shade: 0.3 }); stroke(c, curve([0, -48], [6, -62]), line(h), 7); break;
    case "headband": c.translate(t * 4, -56); paint(c, blob([-82 * W, 14], [-80 * W, -8], [0, -26], [80 * W, -8], [82 * W, 14], [0, -4]), h, { shade: 0.25 }); for (const k of [0, 1]) paint(c, blob([-s * 80, 4], [-s * 118, 14 + k * 20], [-s * 138, 34 + k * 26], [-s * 112, 30 + k * 20], [-s * 78, 14]), h, { shade: 0.25 }); break;
    case "flower": c.translate(-s * 52, -72); for (let i = 0; i < 5; i++) { const g = i * 1.257; paint(c, ell(Math.cos(g) * 14, Math.sin(g) * 14, 12), h, { lw: 2.4, shade: 0.2 }); } paint(c, ell(0, 0, 8), "#ffd65a", { lw: 2 }); break;
    case "bow": c.translate(-s * 34, -100); for (const k of [-1, 1]) paint(c, blob([0, 0], [k * 34, -22], [k * 44, 4], [k * 32, 22]), h, { shade: 0.25 }); paint(c, ell(0, 0, 9), h, { lw: 2.4 }); break;
    case "nemes": c.translate(t * 4, 0); paint(c, blob([-86 * W, 4], [-80, -66], [-40, -104], [0, -110], [40, -104], [80, -66], [86 * W, 4], [104, 98], [58, 104], [64 + t * 10, 10], [40 + t * 16, -58], [t * 20, -66], [-40 + t * 16, -58], [-64 + t * 10, 10], [-58, 104], [-104, 98]), p.hatColor ?? "#e9b64a", { shade: 0.2, pat: (x) => { for (let i = 0; i < 12; i++) stroke(x, curve([-130, -100 + i * 22], [0, -122 + i * 22], [130, -100 + i * 22]), "#2a4a9a", 8, 0.9); } }); paint(c, blob([t * 26 - 8, -60], [t * 26 - 6, -100], [t * 26 + 8, -104], [t * 26 + 8, -60]), GOLD, { lw: 2.6 }); break;
  }
  c.restore();
}
const a0 = (t: number) => Math.abs(t);
/** hood or head scarf: the part around the face, drawn over the hair */
export function wrapHead(c: C, p: Person, q: Pose) {
  if (p.hat !== "hood" && p.hat !== "scarf") return; const t = q.turn, W = wideOf(p), h = p.hatColor ?? "#5a3a6a", cy = chinOf(p), o = blob([-94 * W, -6], [-84 * W, -72], [-42, -116], [0, -124], [42, -116], [84 * W, -72], [94 * W, -6], [88, 66], [48, cy + 26], [t * 12, cy + 34], [-48, cy + 26], [-88, 66]);
  const i = blob([t * 16, -66], [44 + t * 18, -52], [66 + t * 14, -8], [58 + t * 16, 48], [26 + t * 18, cy - 1], [-26 + t * 18, cy - 1], [-58 + t * 16, 48], [-66 + t * 14, -8], [-44 + t * 18, -52]), r = new Path2D(); r.addPath(o); r.addPath(i);
  c.save(); c.beginPath(); const inv = new Path2D(); inv.rect(-400, -400, 800, 800); inv.addPath(i); c.clip(inv, "evenodd"); paint(c, o, h, { shade: 0.32, pat: p.hatTrim ? (x) => { for (let j = 0; j < 9; j++) for (let k = -4; k < 5; k++) { x.fillStyle = p.hatTrim!; x.fill(ell(k * 30 + (j % 2) * 15, -120 + j * 30, 4.5)); } } : undefined }); c.restore(); stroke(c, i, line(h), 3); if (p.hat === "scarf") { paint(c, blob([t * 14 - 14, cy + 8], [t * 14 + 14, cy + 8], [t * 14 + 26, cy + 44], [t * 14 + 4, cy + 26], [t * 14 - 22, cy + 46]), h, { shade: 0.25 }); }
}
