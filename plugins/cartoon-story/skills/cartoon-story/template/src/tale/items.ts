// Things people hold. One hand: drawn at the fist, up = the way the thing points. Two hands: drawn between the hands, the fingers go on top.
import { blob, box, curve, ell, line, mix, paint, poly, rgba, stroke, type C, type V } from "./kit";
import { jar, plateOf, rice, rock } from "./props";
export const ONE = ["staff", "cane", "spear", "sword", "wand", "broom", "hoe", "torch", "lantern", "umbrella", "fan", "scroll", "letter", "book", "pen", "cup", "bottle", "bowl", "chopsticks", "spoon", "ladle", "knife", "phone", "bag", "coins", "flower", "apple", "fish", "key", "bell", "magnifier", "brush", "axe", "net", "mic"] as const;
export const TWO = ["jar", "plate", "chicken", "fishplate", "ricebowl", "tray", "box", "gift", "basket", "stonebasket", "bigbook", "sack", "pot", "laptop", "baby", "sign", "chest", "cake", "rock"] as const;
export type Item = (typeof ONE)[number] | (typeof TWO)[number];
export const isTwo = (i?: Item) => !!i && (TWO as readonly string[]).includes(i);
const WOOD = "#8a5a34", GOLD = "#e9b64a", STEEL = "#c8d0dc";
const pole = (c: C, up: number, down: number, w = 11, col = WOOD) => { stroke(c, curve([0, -up], [0, down]), line(col), w + 5); stroke(c, curve([0, -up], [0, down]), col, w); stroke(c, curve([-w * 0.2, -up + 6], [-w * 0.2, down - 6]), mix(col, "#ffffff", 0.35), w * 0.25, 0.7); };
/** ang = where the hand points; s = side the person looks to */
export function item(c: C, id: Item, at: V, ang: number, s: number, label?: string[]) {
  c.save(); c.translate(at[0] + Math.cos(ang) * 11, at[1] + Math.sin(ang) * 11); const tilt = (r: number) => c.rotate(r * s);
  switch (id) {
    case "staff": pole(c, 250, 230, 12); paint(c, ell(0, -256, 15), WOOD, { shade: 0.3 }); break;
    case "cane": pole(c, 14, 170, 11); stroke(c, curve([0, -10], [s * 4, -30], [s * 26, -32], [s * 32, -14]), line(WOOD), 16); stroke(c, curve([0, -10], [s * 4, -30], [s * 26, -32], [s * 32, -14]), WOOD, 11); break;
    case "spear": pole(c, 270, 220, 10); paint(c, poly([0, -346], [17, -290], [0, -262], [-17, -290]), STEEL, { shade: 0.3 }); paint(c, blob([-12, -262], [12, -262], [16, -226], [0, -236], [-16, -226]), "#c8342c", { lw: 2.4 }); break;
    case "sword": tilt(0.55); pole(c, 8, 30, 12, "#5a2c22"); paint(c, poly([-9, -14], [9, -14], [8, -170], [0, -192], [-8, -170]), STEEL, { shade: 0.35, dx: 6, dy: 0 }); paint(c, box(-30, -20, 60, 12, 6), GOLD, { shade: 0.2 }); break;
    case "axe": tilt(0.4); pole(c, 120, 60, 12); paint(c, blob([4, -126], [s * 60, -146], [s * 70, -108], [s * 58, -72], [4, -88]), STEEL, { shade: 0.35 }); break;
    case "wand": tilt(0.5); pole(c, 84, 12, 7, "#5a2c22"); paint(c, ell(0, -90, 9), "#fff0b0", { lw: 2.4 }); break;
    case "broom": tilt(-0.18); pole(c, 130, 130, 10); paint(c, blob([-12, 126], [12, 126], [40, 214], [0, 222], [-40, 214]), "#d8b060", { shade: 0.3 }); for (const u of [-18, 0, 18]) stroke(c, curve([u * 0.4, 134], [u, 212]), "#a87c3c", 3, 0.7); break;
    case "hoe": tilt(0.3); pole(c, 190, 90, 11); paint(c, blob([0, -196], [s * 62, -182], [s * 74, -140], [s * 52, -150], [0, -172]), "#8a8f9c", { shade: 0.35 }); break;
    case "torch": tilt(0.12); pole(c, 60, 50, 14); break;
    case "lantern": stroke(c, curve([0, 0], [0, 26]), "#3a1c18", 4); paint(c, blob([-24, 30], [24, 30], [38, 66], [24, 104], [-24, 104], [-38, 66]), "#ff8a3a", { shade: 0.1, line: "#7a1a14" }); c.fillStyle = rgba("#fff0b0", 0.7); c.fill(ell(0, 68, 20, 26)); for (const y of [30, 104]) paint(c, box(-22, y - 5, 44, 10, 4), GOLD, { lw: 2.4 }); break;
    case "umbrella": pole(c, 190, 30, 8, "#5a3a2a"); paint(c, blob([-150, -170], [-96, -240], [0, -272], [96, -240], [150, -170], [100, -186], [50, -168], [0, -186], [-50, -168], [-100, -186]), "#d8453a", { shade: 0.3 }); for (const u of [-50, 50]) stroke(c, curve([u, -170], [u * 0.6, -230], [0, -270]), line("#d8453a"), 3, 0.6); break;
    case "fan": c.rotate(ang + Math.PI / 2); paint(c, new Path2D("M0 8 L-74 -52 C-50 -112 50 -112 74 -52 Z"), "#f6e8c8", { shade: 0.15 }); for (const u of [-0.8, -0.4, 0, 0.4, 0.8]) stroke(c, curve([0, 8], [u * 72, -62 - 26 * (1 - Math.abs(u))]), "#8a5a34", 3.4); stroke(c, curve([-66, -56], [0, -90], [66, -56]), "#c8342c", 6, 0.8); break;
    case "scroll": tilt(0.1); paint(c, box(-34, -88, 68, 108, 3), "#fbf0d4", { shade: 0.15 }); for (let i = 0; i < 5; i++) stroke(c, curve([-20, -70 + i * 17], [20 - (i % 2) * 12, -70 + i * 17]), "#4a2a30", 4, 0.7); for (const y of [-92, 22]) paint(c, box(-44, y - 7, 88, 14, 7), WOOD, { shade: 0.3 }); break;
    case "letter": tilt(0.12); paint(c, box(-46, -66, 92, 62, 5), "#fbf6ea", { shade: 0.15 }); stroke(c, curve([-44, -62], [0, -30], [44, -62]), "#a88a78", 3); paint(c, ell(0, -34, 9), "#d8343a", { lw: 2 }); break;
    case "book": tilt(0.1); paint(c, box(-38, -96, 76, 102, 5), "#2f6f8f", { shade: 0.3 }); paint(c, box(-26, -80, 52, 24, 3), "#f7e8c8", { lw: 2, shade: 0 }); stroke(c, curve([-30, -94], [-30, 4]), GOLD, 4); break;
    case "pen": case "brush": tilt(0.4); pole(c, 66, 20, 7, id === "pen" ? "#2a3a6a" : "#a8743e"); paint(c, poly([-5, 18], [5, 18], [0, 36]), "#1a1218", { lw: 1.6 }); break;
    case "cup": paint(c, blob([-24, -50], [24, -50], [20, 4], [0, 10], [-20, 4]), "#f6f0e4", { shade: 0.28 }); stroke(c, curve([-22, -26], [0, -20], [22, -26]), "#3a62a8", 4, 0.8); stroke(c, curve([s * 23, -38], [s * 42, -28], [s * 22, -8]), "#cfc4b0", 7); break;
    case "bottle": paint(c, blob([-9, -120], [9, -120], [10, -84], [24, -62], [22, 6], [-22, 6], [-24, -62], [-10, -84]), "#3f7a4e", { shade: 0.35 }); paint(c, box(-20, -48, 40, 34, 3), "#fbf0d4", { lw: 2, shade: 0.1 }); break;
    case "bowl": paint(c, new Path2D("M-46 -36 L46 -36 C43 -4 24 12 0 12 C-24 12 -43 -4 -46 -36 Z"), "#f6f0e4", { shade: 0.3 }); stroke(c, curve([-39, -18], [0, -10], [39, -18]), "#3a62a8", 4, 0.85); paint(c, ell(0, -36, 46, 9), "#e8dcc8", { lw: 2, shade: 0 }); break;
    case "chopsticks": for (const d of [-5, 6]) { stroke(c, curve([s * 30, 14 + d], [-s * 88, -46 + d * 0.6]), "#5a2a1a", 9); stroke(c, curve([s * 30, 14 + d], [-s * 88, -46 + d * 0.6]), "#d8a05a", 5); } break;
    case "spoon": tilt(0.4); pole(c, 60, 16, 7, "#b8c0cc"); paint(c, ell(0, -74, 14, 19), STEEL, { shade: 0.3 }); break;
    case "ladle": tilt(0.2); pole(c, 40, 120, 11, "#a8743e"); paint(c, blob([-30, 112], [30, 112], [22, 140], [0, 148], [-22, 140]), "#c08a4c", { shade: 0.35 }); break;
    case "knife": tilt(0.9); pole(c, 4, 26, 13, "#5a2c22"); paint(c, blob([-6, -10], [10, -10], [14, -76], [-2, -96], [-6, -60]), STEEL, { shade: 0.35 }); break;
    case "phone": tilt(0.1); paint(c, box(-24, -72, 48, 88, 9), "#20222e", { shade: 0.2 }); paint(c, box(-19, -64, 38, 70, 4), "#8ad0f0", { lw: 0, shade: 0.12 }); break;
    case "bag": stroke(c, curve([0, 0], [-16, 30], [-26, 44]), line("#a8743e"), 6); stroke(c, curve([0, 0], [16, 30], [26, 44]), line("#a8743e"), 6); paint(c, blob([-38, 42], [38, 42], [48, 110], [30, 128], [-30, 128], [-48, 110]), "#a8743e", { shade: 0.32 }); paint(c, box(-10, 38, 20, 24, 4), GOLD, { lw: 2.4 }); break;
    case "coins": paint(c, blob([-30, 10], [-34, -20], [-12, -46], [12, -46], [34, -20], [30, 10], [0, 18]), "#b8843c", { shade: 0.35 }); paint(c, blob([-16, -44], [-22, -64], [0, -56], [22, -64], [16, -44]), "#b8843c", { lw: 2.6 }); stroke(c, curve([-16, -44], [16, -44]), "#7a2a1a", 6); paint(c, ell(0, -12, 13), GOLD, { lw: 2.6 }); break;
    case "flower": tilt(0.2); stroke(c, curve([0, 24], [2, -30], [0, -64]), "#4d8a3e", 6); paint(c, blob([2, -20], [26, -40], [30, -24]), "#5f9a40", { lw: 2.2 }); for (let i = 0; i < 6; i++) paint(c, ell(Math.cos(i * 1.047) * 16, -74 + Math.sin(i * 1.047) * 16, 13), "#e86a8a", { lw: 2.2, shade: 0.2 }); paint(c, ell(0, -74, 9), "#ffd65a", { lw: 2 }); break;
    case "apple": paint(c, blob([-24, -28], [0, -34], [24, -28], [22, 2], [0, 12], [-22, 2]), "#d8343a", { shade: 0.32 }); stroke(c, curve([0, -32], [5, -48]), "#5a3a2a", 5); paint(c, blob([4, -40], [24, -54], [22, -38]), "#5f9a40", { lw: 2 }); break;
    case "fish": tilt(0.3); paint(c, blob([0, -104], [22, -70], [18, -20], [4, 0], [26, 30], [-26, 30], [-4, 0], [-18, -20], [-22, -70]), "#8ab0c8", { shade: 0.35 }); c.fillStyle = "#fff"; c.fill(ell(6, -82, 5)); c.fillStyle = "#1a1218"; c.fill(ell(6, -82, 2.6)); break;
    case "key": tilt(0.3); stroke(c, ell(0, -14, 15), line(GOLD), 13); stroke(c, ell(0, -14, 15), GOLD, 8); stroke(c, curve([0, -30], [0, -92]), line(GOLD), 13); stroke(c, curve([0, -30], [0, -92]), GOLD, 8); for (const y of [-88, -72]) stroke(c, curve([0, y], [18, y]), GOLD, 8); break;
    case "bell": stroke(c, curve([0, 0], [0, 18]), WOOD, 8); paint(c, blob([-14, 20], [14, 20], [24, 54], [36, 66], [-36, 66], [-24, 54]), GOLD, { shade: 0.32 }); paint(c, ell(0, 72, 8), "#8a5a18", { lw: 2 }); break;
    case "magnifier": tilt(0.4); pole(c, 10, 44, 12, "#5a2c22"); c.fillStyle = "rgba(200,232,250,.45)"; c.fill(ell(0, -50, 38)); stroke(c, ell(0, -50, 38), line(GOLD), 14); stroke(c, ell(0, -50, 38), GOLD, 9); break;
    case "net": tilt(0.4); pole(c, 150, 60, 8); paint(c, blob([-36, -160], [36, -160], [22, -96], [0, -84], [-22, -96]), "rgba(240,240,230,1)", { shade: 0.2 }); break;
    case "mic": tilt(0.2); pole(c, 6, 40, 15, "#2a2a36"); paint(c, ell(0, -22, 18, 20), "#8a8f9c", { shade: 0.3 }); break;
    default: void label;
  }
  c.restore();
}
/** m = middle between the hands, w = how far they are apart */
export function twoHanded(c: C, id: Item, m: V, w: number, label?: string[]) {
  c.save(); c.translate(...m);
  switch (id) {
    case "jar": jar(c, 0, -22, Math.max(0.6, w / 168), label ?? []); break;
    case "plate": plateOf(c, 0, -12, 0.95, "fruit"); break; case "chicken": plateOf(c, 0, -12, 1, "chicken"); break; case "fishplate": plateOf(c, 0, -12, 1, "fish"); break;
    case "ricebowl": rice(c, 0, -46, 0.95); paint(c, new Path2D("M-58 -46 L58 -46 C54 -8 30 12 0 12 C-30 12 -54 -8 -58 -46 Z"), "#f6f0e4", { shade: 0.3 }); stroke(c, curve([-50, -24], [0, -14], [50, -24]), "#3a62a8", 5, 0.85); break;
    case "tray": plateOf(c, -40, -20, 0.62, "greens"); plateOf(c, 42, -20, 0.62, "soup"); paint(c, blob([-106, -14], [0, -24], [106, -14], [92, 6], [0, 12], [-92, 6]), "#8a2229", { shade: 0.25 }); plateOf(c, 0, -14, 0.6, "fish"); break;
    case "box": paint(c, box(-w * 0.46, -78, w * 0.92, 84, 5), "#c89a62", { shade: 0.3 }); paint(c, box(-w * 0.46, -78, w * 0.92, 18, 4), "#dcb47e", { shade: 0.15 }); stroke(c, curve([0, -60], [0, 4]), "#a87c44", 12, 0.6); break;
    case "gift": paint(c, box(-w * 0.44, -76, w * 0.88, 82, 5), "#d8343a", { shade: 0.3 }); paint(c, box(-10, -78, 20, 84, 2), GOLD, { lw: 2 }); paint(c, box(-w * 0.48, -88, w * 0.96, 20, 4), "#c02a32", { shade: 0.2 }); for (const k of [-1, 1]) paint(c, blob([0, -88], [k * 36, -118], [k * 46, -94], [k * 22, -86]), GOLD, { lw: 2.6 }); break;
    case "basket": case "stonebasket": if (id === "stonebasket") for (const [x, y, k, n] of [[-36, -56, 0.72, 2], [36, -56, 0.7, 5], [0, -68, 0.8, 7], [4, -48, 0.7, 9]]) rock(c, x, y, k, n, n); else for (const [x, y, col] of [[-34, -52, "#d8453a"], [2, -60, "#e8b13a"], [36, -52, "#6fa548"], [-14, -46, "#e8813a"]] as [number, number, string][]) paint(c, ell(x, y, 21), col, { shade: 0.3 }); paint(c, blob([-78, -48], [78, -48], [62, 8], [0, 16], [-62, 8]), "#c89a52", { shade: 0.3 }); for (let j = 0; j < 3; j++) stroke(c, curve([-72 + j * 5, -32 + j * 15], [0, -26 + j * 15], [72 - j * 5, -32 + j * 15]), "#8a5e28", 4, 0.6); break;
    case "bigbook": for (const k of [-1, 1]) { paint(c, blob([0, -8], [k * 46, -22], [k * 96, -14], [k * 96, 8], [k * 46, 2], [0, 14]), "#8a2a30", { shade: 0.2 }); paint(c, blob([0, -20], [k * 46, -34], [k * 90, -24], [k * 90, -4], [k * 46, -12], [0, 4]), "#fbf3e0", { shade: 0.12, lw: 2.4 }); } break;
    case "sack": paint(c, blob([-46, 12], [-64, -40], [-34, -96], [34, -96], [64, -40], [46, 12], [0, 20]), "#d0b080", { shade: 0.35 }); paint(c, blob([-30, -94], [-40, -122], [0, -112], [40, -122], [30, -94]), "#d0b080", { shade: 0.2 }); stroke(c, curve([-32, -94], [0, -90], [32, -94]), "#7a4a2a", 8); break;
    case "pot": paint(c, blob([-70, -60], [70, -60], [66, -4], [34, 16], [-34, 16], [-66, -4]), "#3a3844", { shade: 0.35 }); paint(c, ell(0, -62, 76, 15), "#565364", { shade: 0.2 }); paint(c, ell(0, -76, 11, 8), "#2a2834", {}); break;
    case "laptop": paint(c, poly([-74, -96], [74, -96], [80, -4], [-80, -4]), "#3a3c4a", { shade: 0.25 }); paint(c, poly([-64, -88], [64, -88], [68, -12], [-68, -12]), "#8ad0f0", { lw: 0, shade: 0.1 }); paint(c, poly([-84, -4], [84, -4], [96, 12], [-96, 12]), "#b0b6c4", { shade: 0.2 }); break;
    case "baby": paint(c, blob([-64, -14], [-40, -46], [30, -44], [70, -10], [48, 22], [-30, 26]), "#f4e2c0", { shade: 0.28 }); paint(c, ell(-38, -34, 30, 28), "#f5c9a4", { shade: 0.2 }); for (const x of [-48, -28]) stroke(c, curve([x - 5, -34], [x, -30], [x + 5, -34]), "#2a1218", 3.4); stroke(c, curve([-43, -22], [-38, -19], [-33, -22]), "#8a3a30", 3.4); break;
    case "sign": paint(c, box(-88, -74, 176, 92, 6), "#f4e2b8", { shade: 0.2, line: "#7a4a2a", lw: 6 }); c.fillStyle = "#3a1a20"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "800 34px 'Baloo 2', Inter, sans-serif"; (label ?? []).forEach((q, i, l) => c.fillText(q, 0, -28 + (i - (l.length - 1) / 2) * 36, 160)); break;
    case "chest": paint(c, box(-86, -58, 172, 72, 6), "#8a5230", { shade: 0.35 }); paint(c, blob([-86, -56], [-80, -92], [0, -106], [80, -92], [86, -56]), "#9a6038", { shade: 0.3 }); for (const x of [-58, 58]) paint(c, box(x - 8, -96, 16, 110, 3), GOLD, { shade: 0.2, lw: 2.4 }); paint(c, box(-13, -66, 26, 28, 4), GOLD, { lw: 2.6 }); break;
    case "cake": paint(c, blob([-70, -34], [70, -34], [66, 6], [0, 14], [-66, 6]), "#f4c0a0", { shade: 0.25 }); paint(c, blob([-72, -48], [0, -60], [72, -48], [72, -26], [48, -14], [24, -28], [0, -12], [-24, -28], [-48, -14], [-72, -26]), "#fff6ee", { shade: 0.15 }); for (const x of [-36, 0, 36]) { stroke(c, curve([x, -56], [x, -84]), "#e86a8a", 8); paint(c, blob([x - 5, -86], [x, -102], [x + 5, -86], [x, -80]), "#ffb43a", { lw: 1.6, shade: 0 }); } break;
    case "rock": paint(c, blob([-58, 4], [-66, -36], [-30, -70], [26, -72], [64, -38], [56, 6], [0, 18]), "#8f939c", { shade: 0.45, dx: 14, dy: -14 }); stroke(c, curve([-28, -52], [-4, -60], [20, -54]), "#d6dae0", 6, 0.8); break;
  }
  c.restore();
}
export const lineCol = line;
