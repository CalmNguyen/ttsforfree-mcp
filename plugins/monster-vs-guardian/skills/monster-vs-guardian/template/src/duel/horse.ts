// The iron horse, seen from the side, looking right. Origin = ground under its belly, about 700 tall.
import { INK, blob, dark, ell, glow, ink, light, limb, poly, type C } from "./draw";

const IRON = "#76829b", GOLD = "#ffb52e";
export function horse(c: C, t: number, o: { gallop?: number; open?: number; front?: boolean } = {}) {
  const g = o.gallop ?? 0, w = t * 12, bob = Math.abs(Math.sin(w)) * -26 * g;
  const leg = (x: number, ph: number, col: string) => { const a = Math.sin(w + ph) * 0.75 * g, k = Math.max(0, Math.cos(w + ph)) * 1.2 * g, X = x + Math.sin(a) * 160, Y = -300 + bob + Math.cos(a) * 160; const fx = X + Math.sin(a - k) * 140, fy = Y + Math.cos(a - k) * 140; limb(c, [{ x, y: -330 + bob }, { x: X, y: Y }, { x: fx, y: fy }], 50, col); ink(c, blob([[fx - 34, fy - 14], [fx + 30, fy - 14], [fx + 44, fy + 28], [fx - 36, fy + 28]]), "#2d3344", { lw: 7 }); };
  if (o.front) { leg(150, 0.4, IRON); leg(-170, 2.6, IRON); return; }
  leg(120, 3.5, dark(IRON, 0.3)); leg(-200, 5.7, dark(IRON, 0.3));
  c.save(); c.translate(0, bob);
  for (let i = 0; i < 4; i++) ink(c, blob([[-250, -430], [-330 - i * 22, -400 + Math.sin(t * 7 + i) * 26 - g * 60], [-420 - i * 30 - g * 60, -300 + i * 34 + Math.sin(t * 7 + i) * 34 - g * 110], [-320 - i * 14, -330 + i * 20]]), i % 2 ? "#ff8a1f" : "#d8331a", { lw: 6, shade: 0 });
  ink(c, blob([[-270, -440], [-120, -480], [90, -470], [230, -480], [250, -330], [110, -250], [-120, -262], [-270, -300]]), IRON);
  for (let x = -210; x < 200; x += 62) { ink(c, ell(x, -296, 13), GOLD, { lw: 5, sx: -4 }); }
  ink(c, blob([[130, -450], [230, -640], [330, -760], [410, -720], [330, -560], [270, -350], [170, -330]]), IRON);
  // mane of fire
  for (let i = 0; i < 6; i++) { const x = 318 - i * 40, y = -770 + i * 66; ink(c, blob([[x + 20, y + 6], [x - 26, y - 34 + Math.sin(t * 9 + i) * 10], [x - 118 - g * 50, y - 26 + Math.sin(t * 9 + i) * 26], [x - 40, y + 40]]), i % 2 ? "#ffb52e" : "#ff6a1f", { lw: 6, shade: 0 }); }
  ink(c, poly([[348, -770], [392, -760], [386, -850]]), IRON, { lw: 7 });
  const op = (o.open ?? 0) * 46;
  if (op > 4) { ink(c, blob([[392, -640], [520, -596 + op], [556, -566 + op], [500, -544 + op], [396, -590]]), dark(IRON, 0.18), { lw: 7 }); glow(c, 520, -596, 170, "#ff9b2e", 0.9); }
  ink(c, blob([[330, -770], [420, -772], [540, -668], [586, -620], [560, -580], [470, -596], [370, -610], [318, -680]]), IRON);
  ink(c, poly([[352, -752], [430, -748], [536, -650], [446, -664]]), GOLD, { lw: 6, sx: -10 });
  c.fillStyle = "#ffdf5a"; const e = blob([[396, -706], [424, -722], [446, -700], [420, -690]]); c.fill(e); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(e); glow(c, 420, -706, 76, "#ff9b2e", 0.8);
  c.fillStyle = INK; c.fill(ell(560, -618, 9, 7));
  ink(c, blob([[-110, -486], [70, -484], [90, -400], [40, -340], [-90, -342], [-130, -404]]), "#b3261c"); c.strokeStyle = GOLD; c.lineWidth = 9; c.beginPath(); c.moveTo(-104, -372); c.quadraticCurveTo(-20, -330, 66, -372); c.stroke();
  c.strokeStyle = light("#b3261c", 0.1); c.lineWidth = 12; c.beginPath(); c.moveTo(470, -610); c.quadraticCurveTo(300, -520, 60, -520); c.stroke();
  c.restore();
}
