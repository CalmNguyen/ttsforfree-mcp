// Small signs that make a feeling or an event readable: above a head (idea, anger, sweat...) or in the world (dust, rain, sparkles...).
import { blob, clamp, curve, ell, glow, lin, out, paint, poly, rgba, rng, stroke, type C, type V } from "./kit";
import { shine } from "./props";
import { steam } from "./sets";
export const HEAD_FX = ["idea", "question", "exclaim", "anger", "sweat", "hearts", "stars", "zzz", "notes", "gloom", "dots", "steamy", "gleam"] as const;
export const WORLD_FX = ["dust", "smoke", "sparkle", "splash", "confetti", "rain", "snow", "leaves", "petals", "fireflies", "flash", "lightning", "speed", "shine", "steam", "impact", "coins", "crumbs"] as const;
export type FxId = (typeof HEAD_FX)[number] | (typeof WORLD_FX)[number];
export const isHeadFx = (f: FxId): boolean => (HEAD_FX as readonly string[]).includes(f);
const text = (c: C, s: string, x: number, y: number, size: number, col: string, edge = "#3a1024") => { c.font = `800 ${size}px 'Baloo 2', Inter, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = size * 0.24; c.strokeStyle = edge; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); };
/** 0,0 = middle of the head, 100 = about the size of a face; u = seconds since it came, left = seconds until it goes */
export function headFx(c: C, id: FxId, u: number, left: number, side: number) {
  const pop = clamp(u / 0.12), k = (0.4 + 0.6 * pop + Math.sin(pop * Math.PI) * 0.22) * clamp(left / 0.14), a = clamp(left / 0.14); if (k <= 0) return; c.save(); c.globalAlpha *= a;
  const at = (x: number, y: number, f: () => void) => { c.save(); c.translate(x * side, y); c.scale(k, k); f(); c.restore(); };
  switch (id) {
    case "idea": at(96, -190, () => { glow(c, 0, 0, 130, "#ffe27a", 0.7); paint(c, blob([-34, -10], [-26, -44], [0, -54], [26, -44], [34, -10], [18, 18], [14, 34], [-14, 34], [-18, 18]), "#ffe27a", { shade: 0.15 }); paint(c, blob([-13, 34], [13, 34], [11, 54], [0, 60], [-11, 54]), "#a8a4b4", { lw: 2.4 }); for (let i = 0; i < 7; i++) { const g = Math.PI * (1 + i / 6), r = 66 + Math.sin(u * 14) * 4; stroke(c, curve([Math.cos(g) * r, -14 + Math.sin(g) * r], [Math.cos(g) * (r + 22), -14 + Math.sin(g) * (r + 22)]), "#ffe27a", 8); } }); break;
    case "question": at(92, -176, () => { c.rotate(0.14 * side + Math.sin(u * 5) * 0.08); text(c, "?", 0, 0, 130, "#8ad4ff"); }); break;
    case "exclaim": at(0, -210, () => { c.rotate(Math.sin(u * 26) * 0.05 * clamp(1 - u * 1.6)); text(c, "!", 0, 0, 140, "#ffd23a"); }); break;
    case "anger": at(78, -100, () => { for (let i = 0; i < 4; i++) { c.save(); c.rotate((i * Math.PI) / 2); stroke(c, curve([10, 30], [12, 12], [30, 10]), "#3a1024", 20); stroke(c, curve([10, 30], [12, 12], [30, 10]), "#ff3b30", 11); c.restore(); } }); break;
    case "sweat": for (const [x, y, d] of [[92, -64, 0], [108, -14, 0.16]]) { const v = (Math.max(0, u - d) * 0.75) % 1; if (u > d) at(x, y + v * 44, () => { c.globalAlpha *= clamp((1 - v) * 3); paint(c, blob([0, -26], [13, 2], [0, 14], [-13, 2]), "#9ad4f0", { lw: 2.6, shade: 0.12 }); }); } break;
    case "hearts": for (let i = 0; i < 4; i++) { const v = (u * 0.6 + i * 0.27) % 1; if (u * 0.6 + i * 0.27 > 0.1) at(-60 + i * 42 + Math.sin(u * 3 + i) * 10, -120 - v * 130, () => { c.globalAlpha *= clamp((1 - v) * 2.4); c.scale(0.7 + v * 0.4, 0.7 + v * 0.4); paint(c, new Path2D("M0 24 C-46 -8 -28 -40 0 -18 C28 -40 46 -8 0 24 Z"), "#ff5a78", { lw: 3, shade: 0.2 }); }); } break;
    case "stars": for (let i = 0; i < 4; i++) { const g = u * 4 + (i * Math.PI) / 2; at(Math.cos(g) * 96, -118 + Math.sin(g) * 24, () => { const p: V[] = []; for (let j = 0; j < 10; j++) { const r = j % 2 ? 9 : 21, h = (j * Math.PI) / 5 - Math.PI / 2; p.push([Math.cos(h) * r, Math.sin(h) * r]); } paint(c, poly(...p), "#ffd23a", { lw: 3, shade: 0.12 }); }); } break;
    case "zzz": for (let i = 0; i < 3; i++) { const v = (u * 0.42 + i / 3) % 1; at(70 + v * 90, -110 - v * 130, () => { c.globalAlpha *= clamp((1 - v) * 2.5) * clamp(v * 5); text(c, "Z", 0, 0, 38 + v * 44, "#bcd4ff"); }); } break;
    case "notes": for (let i = 0; i < 3; i++) { const v = (u * 0.55 + i / 3) % 1; at(70 + v * 110 + Math.sin(u * 4 + i) * 10, -60 - v * 120, () => { c.globalAlpha *= clamp((1 - v) * 2.5); text(c, i % 2 ? "♪" : "♫", 0, 0, 62, ["#ffd23a", "#ff8a9a", "#8ad4ff"][i]); }); } break;
    case "gloom": for (let i = 0; i < 6; i++) stroke(c, curve([-70 + i * 28, -150], [-70 + i * 28, -96 + (i % 2) * 22]), "#4a3a8a", 7, 0.75 * k); break;
    case "dots": at(86, -140, () => { paint(c, blob([-70, 0], [-50, -36], [0, -44], [50, -36], [70, 0], [48, 34], [0, 40], [-48, 34]), "#fffdf6", { shade: 0.08 }); paint(c, ell(-66, 50, 11), "#fffdf6", { lw: 2.6 }); for (let i = 0; i < 3; i++) { c.fillStyle = "#4a3040"; c.globalAlpha = a * (Math.floor(u * 3) % 4 > i ? 1 : 0.25); c.fill(ell(-28 + i * 28, -2, 8)); } }); break;
    case "steamy": for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const v = (u * 1.6 + i / 3) % 1; c.save(); c.globalAlpha *= 1 - v; paint(c, ell(s * (96 + v * 76), -8 - v * 26, 13 + v * 20), "#fff6ee", { lw: 2, shade: 0.1 }); c.restore(); } break;
    case "gleam": at(46, -8, () => { const r = 40 * Math.sin(clamp(u / 0.6) * Math.PI); c.fillStyle = "#ffffff"; c.fill(poly([0, -r], [r * 0.14, -r * 0.14], [r, 0], [r * 0.14, r * 0.14], [0, r], [-r * 0.14, r * 0.14], [-r, 0], [-r * 0.14, -r * 0.14])); }); break;
  }
  c.restore();
}
/** x,y in the world; full-frame weather ignores them */
export function worldFx(c: C, id: FxId, x: number, y: number, s: number, u: number, left: number, t: number) {
  const a = clamp(left / 0.25), fall = (n: number, sp: number, f: (x: number, y: number, i: number, r: () => number) => void) => { const r = rng(7); for (let i = 0; i < n; i++) { const px = -240 + r() * 2400, v = (r() + t * sp * (0.8 + r() * 0.5)) % 1; f(px, -240 + v * 1560, i, r); } }; c.save(); c.globalAlpha *= a;
  switch (id) {
    case "dust": case "smoke": { const n = id === "dust" ? 8 : 12, col = id === "dust" ? "#e8d4b0" : "#b8b0c0", v = clamp(u / (id === "dust" ? 0.7 : 1.5)); if (v < 1) for (let i = 0; i < n; i++) { const g = Math.PI * (1 + (i + 0.5) / n), d = out(v) * (90 + (i % 3) * 34) * s; c.globalAlpha = a * (1 - v) * 0.92; paint(c, ell(x + Math.cos(g) * d, y + Math.sin(g) * d * (id === "dust" ? 0.4 : 1), (22 + v * 34 + (i % 3) * 7) * s), col, { lw: 2.6, shade: 0.18 }); } break; }
    case "sparkle": for (let i = 0; i < 9; i++) { const v = (u * 0.9 + i * 0.13) % 1, g = i * 2.4, d = (50 + (i % 4) * 34) * s, r = 24 * s * Math.sin(v * Math.PI), px = x + Math.cos(g) * d, py = y + Math.sin(g) * d * 0.8; c.fillStyle = i % 3 ? "#fff6c8" : "#ffd86a"; c.fill(poly([px, py - r], [px + r * 0.18, py - r * 0.18], [px + r, py], [px + r * 0.18, py + r * 0.18], [px, py + r], [px - r * 0.18, py + r * 0.18], [px - r, py], [px - r * 0.18, py - r * 0.18])); } break;
    case "splash": case "coins": case "crumbs": { const n = id === "splash" ? 12 : id === "coins" ? 16 : 10, r = rng(3); for (let i = 0; i < n; i++) { const vx = (r() - 0.5) * 520 * s, vy = -(320 + r() * 380) * s, g = 1250 * s, q = u - r() * 0.12; if (q < 0) continue; const px = x + vx * q, py = y + vy * q + (g * q * q) / 2; if (py > y + 60 * s) continue; paint(c, id === "coins" ? ell(px, py, 15 * s * Math.abs(Math.cos(q * 9 + i)) + 2, 15 * s) : ell(px, py, (id === "splash" ? 9 : 7) * s, (id === "splash" ? 13 : 5) * s), id === "splash" ? "#8ac4e0" : id === "coins" ? "#e9b64a" : "#fffdf4", { lw: 2.2, shade: 0.15 }); } break; }
    case "confetti": fall(90, 0.34, (px, py, i, r) => { c.save(); c.translate(px + Math.sin(t * 2 + i) * 26, py); c.rotate(t * 3 + i); c.scale(1, Math.cos(t * 5 + i)); c.fillStyle = ["#ff5a5a", "#ffd23a", "#5ac8fa", "#6ad47a", "#c88aff"][Math.floor(r() * 5)]; c.fillRect(-9, -6, 18, 12); c.restore(); }); break;
    case "rain": fall(170, 1.5, (px, py) => stroke(c, curve([px, py], [px - 9, py + 44]), "#cfe4ff", 3, 0.55)); break;
    case "snow": fall(130, 0.12, (px, py, i, r) => { c.fillStyle = "rgba(255,255,255,.9)"; c.fill(ell(px + Math.sin(t + i) * 30, py, 3 + r() * 6)); }); break;
    case "leaves": case "petals": fall(34, 0.16, (px, py, i) => { c.save(); c.translate(px + Math.sin(t * 1.3 + i) * 60, py); c.rotate(t * 1.4 + i); c.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(t * 2 + i))); paint(c, blob([-17, 0], [0, -9], [17, 0], [0, 9]), id === "petals" ? "#ffb4c8" : ["#e8a83a", "#d8683a", "#9ab04a"][i % 3], { lw: 1.8, shade: 0.15 }); c.restore(); }); break;
    case "fireflies": { const r = rng(5); for (let i = 0; i < 26; i++) { const px = r() * 1920 + Math.sin(t * 0.5 + i) * 70, py = 380 + r() * 560 + Math.cos(t * 0.6 + i * 2) * 40; glow(c, px, py, 34, "#d8ff7a", 0.7 * Math.max(0, Math.sin(t * 1.6 + i * 1.7))); } break; }
    case "flash": c.fillStyle = `rgba(255,255,245,${clamp(1 - u / 0.35)})`; c.fillRect(-2000, -2000, 6000, 6000); break;
    case "lightning": if (u < 0.5) { c.fillStyle = `rgba(210,220,255,${0.6 * clamp(1 - u / 0.4)})`; c.fillRect(-2000, -2000, 6000, 6000); if (u < 0.28) { const p = curve([x, -240], [x - 60, 60], [x + 30, 160], [x - 40, 380], [x + 10, y]); stroke(c, p, "#8ab4ff", 26, 0.6); stroke(c, p, "#ffffff", 11); } } break;
    case "speed": { const r = rng(Math.floor(t * 15)); for (let i = 0; i < 16; i++) { const py = -200 + r() * 1480, px = r() * 1700 - 100; stroke(c, curve([px, py], [px + 260 + r() * 380, py]), "#ffffff", 3 + r() * 5, 0.5); } break; }
    case "shine": shine(c, x, y, 300 * s * clamp(u / 0.25), t); break;
    case "steam": steam(c, x, y, t, 8, s); break;
    case "impact": { const v = clamp(u / 0.32); if (v < 1) { const p: V[] = [], r = (60 + out(v) * 90) * s; for (let i = 0; i < 20; i++) { const g = (i * Math.PI) / 10, q = i % 2 ? r * 0.5 : r; p.push([x + Math.cos(g) * q, y + Math.sin(g) * q]); } c.globalAlpha = a * (1 - v * v); paint(c, poly(...p), "#ffe27a", { lw: 6, line: "#e2502c", shade: 0 }); } break; }
  }
  c.restore(); void lin; void rgba;
}
