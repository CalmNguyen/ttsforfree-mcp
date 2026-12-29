#!/usr/bin/env node
// Every sound of the "hunter vs guardian" Shorts, synthesised here (no third-party audio): effects, battle.mp3 (32 s loop), eerie.mp3 (16 s loop).
//   node scripts/sound.mjs [--force]   -> public/duel/<name>.mp3 (skips sounds that are already there). Needs ffmpeg.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";

const SR = 44100, DIR = "public/duel", TAU = Math.PI * 2, force = process.argv.includes("--force");
const NAMES = ["knock", "wheel", "doorbreak", "fire", "bats", "slash", "clang", "snap", "quake", "heart", "magic", "rise", "impact", "gallop", "ghost", "stake", "battle", "eerie", "rooster", "bark"];
if (!force && NAMES.every((n) => existsSync(`${DIR}/${n}.mp3`))) process.exit(0);
if (spawnSync("ffmpeg", ["-version"]).status !== 0) { console.warn("duel-sound: ffmpeg not found. Install ffmpeg, then run: node scripts/sound.mjs"); process.exit(0); }
mkdirSync(DIR, { recursive: true });

let seed = 7; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const make = (d, f) => { const o = new Float64Array(Math.floor(SR * d)); for (let i = 0; i < o.length; i++) o[i] = f(i / SR, i); return o; };
const noise = (d) => make(d, () => rnd() * 2 - 1);
const exp = Math.exp, sin = Math.sin, min = Math.min, max = Math.max;
const env = (t, a, k) => min(1, t / a) * exp(-t * k);
const hann = (i, n) => 0.5 - 0.5 * Math.cos((TAU * i) / (n - 1));
const mixin = (m, x, at, v = 1) => { const a = Math.floor(at * SR), n = min(x.length, m.length - a); for (let i = 0; i < n; i++) m[a + i] += x[i] * v; return m; };
const lay = (d, ...parts) => parts.reduce((m, [x, at, v]) => mixin(m, x, at, v), new Float64Array(Math.floor(SR * d)));
/** oscillator with a moving pitch */
const sweep = (d, f) => { let ph = 0; return make(d, (t, i) => { ph += f(t, i); return sin((TAU * ph) / SR); }); };
const mul = (x, f) => x.map((v, i) => v * f(i / SR, i));

function fft(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1, a = ((inv ? 1 : -1) * TAU) / len, cs = new Float64Array(h), sn = new Float64Array(h); for (let k = 0; k < h; k++) { cs[k] = Math.cos(a * k); sn[k] = sin(a * k); }
    for (let i = 0; i < n; i += len) for (let k = 0; k < h; k++) { const p = i + k, q = p + h, x = re[q] * cs[k] - im[q] * sn[k], y = re[q] * sn[k] + im[q] * cs[k]; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; }
  }
}
/** keep the part of a sound between two frequencies */
function band(x, lo, hi) {
  let n = 1; while (n < x.length) n <<= 1; const re = new Float64Array(n), im = new Float64Array(n); re.set(x); fft(re, im);
  for (let i = 0; i < n; i++) { const f = (min(i, n - i) * SR) / n, g = 1 / (1 + (lo / max(f, 1)) ** 4) / (1 + (f / hi) ** 4) / n; re[i] *= g; im[i] *= g; }
  fft(re, im, true); return re.slice(0, x.length);
}
function save(name, x, peak = 0.8, br = "128k", af) {
  let top = 0; for (const v of x) top = max(top, Math.abs(v)); const n = Math.floor(0.004 * SR), o = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) o[i] = (x[i] / top) * peak * min(1, i / n, (x.length - 1 - i) / (n * 4));
  const r = spawnSync("ffmpeg", ["-y", "-v", "error", "-f", "f32le", "-ar", String(SR), "-ac", "1", "-i", "-", ...(af ? ["-af", af] : []), "-b:a", br, `${DIR}/${name}.mp3`], { input: Buffer.from(o.buffer) });
  if (r.status !== 0) throw new Error(`${name}: ${r.stderr}`);
}

const thump = (f = 70, d = 0.6, k = 9) => { const hit = band(noise(d), 200, 1800); return mul(sweep(d, (t) => f * (1 + 1.4 * exp(-t * 34))), (t) => env(t, 0.002, k)).map((v, i) => v + hit[i] * env(i / SR, 0.001, 45) * 0.5); };
const knock = () => { const hit = band(noise(0.22), 500, 3000); return make(0.22, (t, i) => sin(TAU * 190 * t) * exp(-t * 38) + sin(TAU * 410 * t) * 0.5 * exp(-t * 55) + hit[i] * 0.7 * exp(-t * 120)); };
const metal = (d, fs, k) => make(d, (t) => fs.reduce((s, f, i) => s + (sin(TAU * f * t + i) * exp(-t * k * (1 + i * 0.35))) / (1 + i * 0.3), 0));
const many = (n, f) => { for (let i = 0; i < n; i++) f(i); };
let m;

m = new Float64Array(SR * 1.1); for (const [a, v] of [[0, 1], [0.27, 0.85], [0.54, 1]]) mixin(m, knock(), a, v); save("knock", m, 0.85, "128k", "aecho=0.8:0.5:60:0.25");
m = new Float64Array(SR * 1.05); for (let a = 0, g = 0.034; a < 1; a += g, g *= 1.115) mixin(m, mul(band(noise(0.03), 1500, 7000), (t) => exp(-t * 170)), a, 0.9); save("wheel", m, 0.55);
m = lay(1.6, [thump(52, 1.6, 3.2), 0, 1], [mul(band(noise(1.6), 60, 900), (t) => env(t, 0.002, 4)), 0, 1.2]); many(16, () => mixin(m, knock(), 0.03 + rnd() * 0.6, 0.25 * rnd() + 0.1)); save("doorbreak", m, 0.95);
save("fire", mul(band(noise(1.7), 70, 1500), (t) => min(1, t / 0.12) * exp(-max(0, t - 0.8) * 4) * (1 + 0.45 * sin(TAU * 9 * t + 2 * sin(17 * t)))));
m = new Float64Array(SR * 1.7);
many(120, () => { const s = rnd() * 1.45, x = band(noise(0.035), 500, 5200); mixin(m, mul(x, (_, i) => hann(i, x.length)), s, (0.4 + rnd()) * min(1, s * 5 + 0.3)); });
many(12, () => { const x = sweep(0.07, (t) => 5200 - (1800 * t) / 0.07); mixin(m, mul(x, (_, i) => hann(i, x.length)), rnd() * 1.4, 0.22); }); save("bats", m, 0.7);
save("slash", lay(0.42, [mul(band(noise(0.42), 900, 7000), (t) => exp(-(((t - 0.13) / 0.07) ** 2))), 0, 1], [mul(sweep(0.42, (t) => 2400 - 3400 * t), (t) => exp(-(((t - 0.15) / 0.06) ** 2))), 0, 0.25]));
save("clang", lay(1.5, [metal(1.5, [523, 1187, 1741, 2466, 3312, 4410], 3.4), 0, 1], [thump(110, 0.4, 14), 0, 0.6]));
m = lay(0.9, [metal(0.9, [740, 1660, 2790, 3920], 9), 0, 0.6], [mul(band(noise(0.9), 700, 9000), (t) => exp(-t * 30)), 0, 1.3]); many(9, () => mixin(m, metal(0.25, [2100 + rnd() * 2600, 5200], 22), 0.08 + rnd() * 0.5, 0.18)); save("snap", m, 0.9);
m = lay(2.2, [mul(band(noise(2.2), 22, 170), (t) => min(1, t / 0.05) * exp(-t * 1.5)), 0, 3], [make(2.2, (t) => sin(TAU * 41 * t) * exp(-t * 2)), 0, 0.8]); many(14, () => mixin(m, mul(band(noise(0.08), 200, 1600), (t) => exp(-t * 50)), rnd() * 1.3, 0.4)); save("quake", m, 0.95);
m = new Float64Array(SR * 1.3); for (const [a, v] of [[0, 1], [0.2, 0.7], [0.72, 1], [0.92, 0.7]]) mixin(m, thump(48, 0.4, 13), a, v); save("heart", m, 0.9);
m = make(1.5, (t) => [[1046, 0.5], [1318, 0.4], [1568, 0.4], [2093, 0.3]].reduce((s, [f, v]) => s + sin(TAU * f * t) * v, 0) * env(t, 0.01, 3.2)); many(26, () => { const f = 2000 + rnd() * 4200; mixin(m, make(0.2, (t) => sin(TAU * f * t) * exp(-t * 24)), rnd() * 0.9, 0.18); }); save("magic", m, 0.6);
{ const cut = (t) => (t > 1.16 ? (1.2 - t) / 0.04 : 1); save("rise", lay(1.2, [mul(band(noise(1.2), 300, 4000), (t) => (t / 1.2) ** 2 * cut(t)), 0, 1], [mul(sweep(1.2, (t) => 130 * 2 ** ((t / 1.2) * 2.2)), (t) => (t / 1.2) ** 1.6 * cut(t)), 0, 0.4]), 0.75); }
save("impact", lay(1.5, [thump(46, 1.5, 3.4), 0, 1.3], [mul(band(noise(1.5), 50, 2600), (t) => env(t, 0.001, 7)), 0, 1], [metal(0.7, [330, 790], 9), 0, 0.35]), 0.97);
m = new Float64Array(SR * 1.5); many(4, (i) => { for (const j of [0, 0.1, 0.2]) { mixin(m, knock(), i * 0.36 + j, 0.8 - j); mixin(m, thump(90, 0.18, 30), i * 0.36 + j, 0.5); } }); save("gallop", m, 0.7);
m = lay(1.9, [sweep(1.9, (t) => 330 + 60 * sin(TAU * 0.6 * t) + 18 * sin(TAU * 5.5 * t)), 0, 1], [sweep(1.9, (t) => 392 + 70 * sin(TAU * 0.5 * t + 1)), 0, 0.6], [band(noise(1.9), 300, 1400), 0, 0.5]); save("ghost", mul(m, (_, i) => hann(i, m.length)), 0.45, "128k", "aecho=0.8:0.6:120|210:0.4|0.25");
save("stake", lay(0.8, [mul(band(noise(0.8), 600, 5000), (t) => exp(-(((t - 0.09) / 0.05) ** 2))), 0, 1], [knock(), 0.2, 1], [thump(120, 0.22, 20), 0.2, 0.8]), 0.85);

// ---- battle loop: low drums, a drone and a plucked line in D minor pentatonic ----
{
  const b = 0.5, bars = 16, L = SR * b * 4 * bars, mus = new Float64Array(L + SR * 3);
  const pluck = (f, d) => { const p = Math.floor(SR / f); let q = noise(p / SR + 1e-6).slice(0, p); q = q.map((v, i) => 0.25 * (q[i - 1] ?? 0) + 0.5 * v + 0.25 * (q[i + 1] ?? 0)); const o = new Float64Array(Math.floor(SR * d)); for (let k = 0; k < o.length; k += q.length) { o.set(q.subarray(0, min(q.length, o.length - k)), k); q = q.map((v, i) => 0.4972 * (v + q[(i + 1) % q.length])); } return o; };
  const big = thump(58, 1.1, 5), mid = thump(104, 0.5, 11), tick = mul(band(noise(0.05), 3000, 9000), (t) => exp(-t * 90));
  const N = { D: 146.83, F: 174.61, G: 196, A: 220, C: 261.63, d: 293.66, f: 349.23, g: 392, a: 440 }, line = ["D.D.A.C.", "d..C.A.G", "F.F.A.C.", "A..G.F.D", "D.D.A.C.", "d..f.d.C", "G.A.C.d.", "A......."];
  many(bars, (r) => {
    const s = r * 4 * b; for (const [x, v] of [[0, 1], [1.5, 0.6], [2.5, 0.75]]) mixin(mus, big, s + x * b, 0.62 * v);
    for (const x of [1, 3, 3.5]) mixin(mus, mid, s + x * b, 0.34);
    if (r % 4 === 3) many(8, (i) => mixin(mus, mid, s + (2 + i * 0.25) * b, 0.2 + 0.04 * i));
    many(8, (x) => mixin(mus, tick, s + x * 0.5 * b, x % 2 ? 0.07 : 0.12));
    [...line[r % 8]].forEach((c, i) => { if (c === ".") return; mixin(mus, pluck(N[c], 0.95), s + i * 0.5 * b, i % 4 === 0 ? 0.34 : 0.25); if (r >= 8) mixin(mus, pluck(N[c] * 2, 0.6), s + i * 0.5 * b, 0.13); });
    const f = [73.42, 73.42, 87.31, 65.41][r % 4], d = 4 * b + 0.3; mixin(mus, make(d, (t) => (sin(TAU * f * t) + 0.5 * sin(TAU * f * 1.503 * t) + 0.22 * Math.sign(sin(TAU * f * 1.004 * t))) * min(1, t / 0.3, (d - t) / 0.3)), s, 0.1);
  });
  for (let i = 0; i < SR * 3; i++) mus[i] += mus[L + i]; save("battle", mus.slice(0, L), 0.85, "160k", "lowpass=f=7500");
}
// ---- eerie loop for the quiet scenes ----
{
  const L = SR * 16, wind = band(noise(20), 180, 700), low = [[55, 0.5], [55.4, 0.4], [82.4, 0.22], [110.6, 0.16], [116.5, 0.1]].map(([f, v]) => [Math.round(f * 16) / 16, v]);
  const e = make(20, (t, i) => wind[i] * (1 + 0.8 * sin((TAU * t) / 8)) * 0.5 * min(1, t / 4, (20 - t) / 4) + (i < L ? low.reduce((s, [f, v], k) => s + sin(TAU * f * t + k) * v * (1 + 0.3 * sin((TAU * t * (k + 1)) / 16)), 0) : 0));
  for (const [a, f] of [[1, 587], [4.5, 554], [6, 440], [9, 587], [12.5, 622], [14, 415]]) mixin(e, make(3.2, (t) => (sin(TAU * f * t) + 0.4 * sin(TAU * f * 2.76 * t) * exp(-t * 4)) * exp(-t * 1.7)), a, 0.26);
  for (let i = 0; i < SR * 4; i++) e[i] += e[L + i]; save("eerie", e.slice(0, L), 0.7, "128k", "aecho=0.8:0.6:180|320:0.3|0.2");
}
// ---- a rooster: four notes, the last one long and falling ----
{
  const notes = [[0, 0.16, 520, 640], [0.2, 0.13, 640, 720], [0.37, 0.3, 700, 980], [0.7, 0.85, 1010, 560]], voice = new Float64Array(Math.floor(SR * 1.7));
  for (const [at, d, a, b] of notes) { let ph = 0; mixin(voice, make(d, (t) => { const u = t / d, f = a + (b - a) * (d > 0.5 ? u * u : u) + 16 * sin(TAU * 27 * t); ph += (TAU * f) / SR; let v = 0; for (let k = 1; k < 9; k++) v += (sin(ph * k) * (k === 2 || k === 3 ? 1 : 0.55)) / Math.sqrt(k); return v * min(1, t / 0.02, (d - t) / (d * 0.35)) * (1 + 0.25 * sin(TAU * 62 * t)); }), at); }
  save("rooster", band(voice, 700, 4200), 0.7, "128k", "aecho=0.8:0.5:90|170:0.25|0.15");
}
// ---- a big dog: two deep barks ----
{
  const m = new Float64Array(Math.floor(SR * 1.5));
  for (const [at, v] of [[0, 1], [0.42, 0.9]]) { let ph = 0; mixin(m, make(0.3, (t) => { const f = 120 + 190 * exp(-(((t - 0.05) / 0.06) ** 2)); ph += (TAU * f) / SR; let s = 0; for (let k = 1; k < 14; k++) s += sin(ph * k) / Math.sqrt(k); return s * min(1, t / 0.012) * exp(-t * 13); }), at, v); mixin(m, mul(band(noise(0.3), 350, 2400), (t) => min(1, t / 0.01) * exp(-t * 16)), at, 1.4 * v); mixin(m, thump(95, 0.25, 16), at, 0.8 * v); }
  save("bark", band(m, 90, 3600), 0.9, "128k", "aecho=0.8:0.5:70|140:0.3|0.2");
}
console.log(`sounds: ${NAMES.length} files in ${DIR}`);
