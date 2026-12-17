// Procedural canvas textures (ground, walls, clothes). Deterministic: same arguments = same pixels, so frames
// rendered in parallel tabs match. Cached per key.
import * as THREE from "three";
import type { Pattern } from "./types";

export function rng(seed: number) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

const cache = new Map<string, THREE.Texture>();

function canvasTexture(key: string, size: number, draw: (g: CanvasRenderingContext2D, size: number) => void, repeat = 1) {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  draw(g, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}

function shade(hex: string, amount: number) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + amount)));
  return `#${c.getHexString()}`;
}
export { shade };

function speckle(g: CanvasRenderingContext2D, size: number, r: () => number, alpha: number, n: number) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${alpha * r()})` : `rgba(0,0,0,${alpha * r()})`;
    const s = 1 + r() * 3;
    g.fillRect(r() * size, r() * size, s, s);
  }
}

/** Rounded stones in rows (street, plaza). */
export function cobbleTexture(base: string, repeat: number) {
  return canvasTexture(`cobble-${base}-${repeat}`, 512, (g, size) => {
    const r = rng(7);
    g.fillStyle = shade(base, -0.18);
    g.fillRect(0, 0, size, size);
    const rows = 8, h = size / rows;
    for (let y = 0; y < rows; y++) {
      const off = (y % 2) * 0.5;
      const cols = 6;
      const w = size / cols;
      for (let x = -1; x <= cols; x++) {
        const px = (x + off) * w + 3, py = y * h + 3;
        g.fillStyle = shade(base, (r() - 0.5) * 0.12);
        g.beginPath();
        g.roundRect(px, py, w - 6, h - 6, 10);
        g.fill();
        g.fillStyle = "rgba(255,255,255,0.08)";
        g.fillRect(px + 4, py + 3, w - 16, 4);
      }
    }
    speckle(g, size, r, 0.12, 2500);
  }, repeat);
}

export function brickTexture(base: string, repeat: number) {
  return canvasTexture(`brick-${base}-${repeat}`, 512, (g, size) => {
    const r = rng(11);
    g.fillStyle = shade(base, 0.12);
    g.fillRect(0, 0, size, size);
    const rows = 16, h = size / rows, cols = 8, w = size / cols;
    for (let y = 0; y < rows; y++) {
      const off = (y % 2) * 0.5;
      for (let x = -1; x <= cols; x++) {
        g.fillStyle = shade(base, (r() - 0.5) * 0.1);
        g.fillRect((x + off) * w + 2, y * h + 2, w - 4, h - 4);
      }
    }
    speckle(g, size, r, 0.1, 1500);
  }, repeat);
}

export function plankTexture(base: string, repeat: number) {
  return canvasTexture(`plank-${base}-${repeat}`, 512, (g, size) => {
    const r = rng(5);
    const rows = 8, h = size / rows;
    for (let y = 0; y < rows; y++) {
      g.fillStyle = shade(base, (r() - 0.5) * 0.1);
      g.fillRect(0, y * h, size, h);
      g.fillStyle = shade(base, -0.2);
      g.fillRect(0, y * h, size, 3);
      const cut = r() * size;
      g.fillRect(cut, y * h, 3, h);
      g.strokeStyle = `rgba(0,0,0,0.06)`;
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        const yy = y * h + 8 + r() * (h - 16);
        g.moveTo(0, yy);
        g.bezierCurveTo(size * 0.3, yy + 4, size * 0.6, yy - 4, size, yy);
        g.stroke();
      }
    }
  }, repeat);
}

export function grassTexture(base: string, repeat: number) {
  return canvasTexture(`grass-${base}-${repeat}`, 512, (g, size) => {
    const r = rng(3);
    g.fillStyle = base;
    g.fillRect(0, 0, size, size);
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = shade(base, (r() - 0.5) * 0.16);
      g.fillRect(r() * size, r() * size, 2, 5 + r() * 5);
    }
  }, repeat);
}

export function sandTexture(base: string, repeat: number) {
  return canvasTexture(`sand-${base}-${repeat}`, 512, (g, size) => {
    const r = rng(9);
    g.fillStyle = base;
    g.fillRect(0, 0, size, size);
    speckle(g, size, r, 0.18, 9000);
  }, repeat);
}

export function plasterTexture(base: string, repeat: number) {
  return canvasTexture(`plaster-${base}-${repeat}`, 256, (g, size) => {
    const r = rng(13);
    g.fillStyle = base;
    g.fillRect(0, 0, size, size);
    speckle(g, size, r, 0.05, 1800);
  }, repeat);
}

export function tileTexture(base: string, repeat: number) {
  return canvasTexture(`tile-${base}-${repeat}`, 256, (g, size) => {
    const r = rng(17);
    const n = 4, w = size / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      g.fillStyle = (x + y) % 2 ? shade(base, 0.05) : shade(base, -0.05);
      g.fillRect(x * w, y * w, w, w);
    }
    g.strokeStyle = shade(base, -0.2);
    g.lineWidth = 3;
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo(i * w, 0); g.lineTo(i * w, size); g.stroke();
      g.beginPath(); g.moveTo(0, i * w); g.lineTo(size, i * w); g.stroke();
    }
    speckle(g, size, r, 0.05, 600);
  });
}

/** Shirt front/back: the pattern on a 256 canvas. */
export function shirtTexture(pattern: Pattern, a: string, b: string) {
  return canvasTexture(`shirt-${pattern}-${a}-${b}`, 256, (g, size) => {
    g.fillStyle = a;
    g.fillRect(0, 0, size, size);
    switch (pattern) {
      case "stripes":
        g.fillStyle = b;
        for (let y = 0; y < size; y += 40) g.fillRect(0, y + 14, size, 16);
        break;
      case "plaid":
        g.fillStyle = b;
        g.globalAlpha = 0.55;
        for (let x = 0; x < size; x += 64) g.fillRect(x + 20, 0, 22, size);
        for (let y = 0; y < size; y += 64) g.fillRect(0, y + 20, size, 22);
        g.globalAlpha = 1;
        break;
      case "hoodie":
        g.fillStyle = shade(a, -0.1);
        g.beginPath(); g.roundRect(size * 0.22, size * 0.58, size * 0.56, size * 0.26, 18); g.fill();
        g.strokeStyle = b; g.lineWidth = 6;
        g.beginPath(); g.moveTo(size * 0.42, 0); g.lineTo(size * 0.4, size * 0.3); g.moveTo(size * 0.58, 0); g.lineTo(size * 0.6, size * 0.3); g.stroke();
        break;
      case "star": {
        g.fillStyle = b;
        const cx = size / 2, cy = size * 0.45, R = size * 0.2, r2 = R * 0.45;
        g.beginPath();
        for (let i = 0; i < 10; i++) {
          const ang = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r2 : R;
          g.lineTo(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr);
        }
        g.closePath(); g.fill();
        break;
      }
      case "overalls":
        g.fillStyle = b;
        g.fillRect(size * 0.2, size * 0.35, size * 0.6, size * 0.65);
        g.fillRect(size * 0.2, 0, size * 0.12, size * 0.4);
        g.fillRect(size * 0.68, 0, size * 0.12, size * 0.4);
        g.fillStyle = "#e8d36a";
        g.beginPath(); g.arc(size * 0.26, size * 0.38, 9, 0, 7); g.arc(size * 0.74, size * 0.38, 9, 0, 7); g.fill();
        break;
      case "jacket":
        g.fillStyle = b;
        g.fillRect(size * 0.38, 0, size * 0.24, size);
        g.fillStyle = shade(a, -0.12);
        g.beginPath(); g.moveTo(size * 0.38, 0); g.lineTo(size * 0.5, size * 0.35); g.lineTo(size * 0.62, 0); g.fill();
        break;
      case "dress":
        g.fillStyle = b;
        g.fillRect(0, size * 0.55, size, 14);
        break;
      default:
        g.fillStyle = shade(a, 0.08);
        g.fillRect(0, 0, size, 10);
    }
  });
}

export function signTexture(text: string, bg: string) {
  return canvasTexture(`sign-${text}-${bg}`, 512, (g, size) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, size, size / 2);
    g.strokeStyle = shade(bg, -0.25);
    g.lineWidth = 16;
    g.strokeRect(8, 8, size - 16, size / 2 - 16);
    g.fillStyle = "#fff";
    g.font = `900 ${text.length > 10 ? 54 : 78}px Inter, Arial, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text.toUpperCase(), size / 2, size / 4, size - 40);
  });
}

/** Vertical sky gradient for the background sphere. */
export function skyTexture(top: string, horizon: string, bottom: string) {
  return canvasTexture(`sky-${top}-${horizon}-${bottom}`, 256, (g, size) => {
    const grad = g.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, top);
    grad.addColorStop(0.5, horizon);
    grad.addColorStop(0.56, horizon);
    grad.addColorStop(1, bottom);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  });
}
