// Synthesise the sound effects in code (no third-party files) -> public/sfx/*.wav.
// node scripts/sfx.mjs   (runs on npm install)
import fs from "node:fs";
import path from "node:path";

const RATE = 44100;
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const out = path.join(root, "public", "sfx");
fs.mkdirSync(out, { recursive: true });

let seed = 7;
const noise = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return (seed / 4294967296) * 2 - 1;
};

function render(seconds, sample) {
  const n = Math.round(seconds * RATE);
  const data = new Float32Array(n);
  for (let i = 0; i < n; i++) data[i] = sample(i / RATE, i);
  // Fade 5 ms đầu / cuối để không có tiếng "tách".
  const fade = Math.round(0.005 * RATE);
  for (let i = 0; i < fade; i++) {
    data[i] *= i / fade;
    data[n - 1 - i] *= i / fade;
  }
  const peak = data.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;
  const gain = 0.7 / peak; // ≈ -3 dB
  return data.map((v) => v * gain);
}

function writeWav(name, data) {
  const buffer = Buffer.alloc(44 + data.length * 2);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + data.length * 2, 4);
  buffer.write("WAVEfmt ", 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(RATE, 24);
  buffer.writeUInt32LE(RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(data.length * 2, 40);
  data.forEach((v, i) => buffer.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
  fs.writeFileSync(path.join(out, `${name}.wav`), buffer);
}

/** Bộ lọc thông dải (state-variable) với tần số cắt thay đổi theo thời gian. */
function bandNoise(seconds, cutoffAt, q, envAt) {
  let low = 0;
  let band = 0;
  return render(seconds, (t) => {
    const f = 2 * Math.sin((Math.PI * Math.min(cutoffAt(t), RATE / 6)) / RATE);
    const high = noise() - low - q * band;
    band += f * high;
    low += f * band;
    return band * envAt(t);
  });
}

const tone = (freq, t) => Math.sin(2 * Math.PI * freq * t);

// Vút: tiếng gió quét từ thấp lên cao rồi xuống (chuyển cảnh).
writeWav("whoosh", bandNoise(0.5, (t) => 300 + 3500 * Math.sin(Math.PI * (t / 0.5)), 0.6, (t) => Math.sin(Math.PI * (t / 0.5)) ** 2));

// Bụp: chữ lớn bật ra.
writeWav("pop", render(0.14, (t) => tone(900 * Math.exp(-t * 18) + 220, t) * Math.exp(-t * 32)));

// Đấm: cú thịch trầm + tiếng tách (POW).
{
  let phase = 0;
  writeWav(
    "punch",
    render(0.4, (t) => {
      phase += (2 * Math.PI * (45 + 140 * Math.exp(-t * 25))) / RATE;
      const body = Math.tanh(2.5 * Math.sin(phase)) * Math.exp(-t * 9);
      const click = noise() * Math.exp(-t * 120) * 0.8;
      return body + click;
    }),
  );
}

// Ting: lấp lánh / phần thưởng.
writeWav("ding", render(0.9, (t) => (tone(1318.5, t) + 0.6 * tone(1975.5, t) + 0.35 * tone(2637, t)) * Math.exp(-t * 5.5) * (1 + 0.08 * tone(6, t))));

// Bùm: twist, rung camera.
{
  let phase = 0;
  const rumble = bandNoise(1.1, () => 140, 0.4, (t) => Math.exp(-t * 3.2));
  const body = render(1.1, (t) => {
    phase += (2 * Math.PI * (32 + 60 * Math.exp(-t * 6))) / RATE;
    return Math.sin(phase) * Math.exp(-t * 3.5);
  });
  writeWav("boom", render(1.1, (_t, i) => body[i] + 0.8 * rumble[i]));
}

// Cạch: khoanh số liệu / nhấn mạnh nhỏ.
writeWav("click", render(0.09, (t) => (tone(2200, t) * 0.6 + noise() * 0.5) * Math.exp(-t * 70)));

// Tiền: hai tiếng ting nhanh + tiếng kim loại.
writeWav(
  "cash",
  render(0.7, (t) => {
    const a = (tone(2093, t) + 0.5 * tone(3136, t)) * Math.exp(-t * 9);
    const t2 = Math.max(0, t - 0.12);
    const b = t > 0.12 ? (tone(2637, t2) + 0.5 * tone(3951, t2)) * Math.exp(-t2 * 7) : 0;
    return a + b + noise() * 0.15 * Math.exp(-t * 40);
  }),
);

// Rơi / lo lắng: tiếng trượt xuống (fall, sweat).
writeWav("drop", render(0.55, (t) => tone(700 * Math.exp(-t * 3.2) + 120, t) * Math.exp(-t * 4) * 0.8));

// Chuông báo trộm: hai tông luân phiên.
writeWav("alarm", render(1.2, (t) => Math.tanh(1.6 * tone(Math.floor(t / 0.15) % 2 ? 740 : 988, t)) * Math.min(1, (1.2 - t) * 4)));

for (const file of fs.readdirSync(out)) console.log(file, fs.statSync(path.join(out, file)).size);
