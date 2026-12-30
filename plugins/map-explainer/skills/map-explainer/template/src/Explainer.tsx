import React from "react";
import { AbsoluteFill, Audio, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import type { FeatureCollection, Geometry } from "geojson";
import mapData from "./map-data.json";

// Data-driven map explainer: a story is a list of sections (narration + map state + overlay).
// tools/build-story.mjs turns stories/<slug>.json + the narration clips into the props below.

export type LonLat = [number, number];
export type MapSpec = {
  focus?: LonLat | "world";
  zoom?: number;
  colors?: Record<string, string>; // ISO 3166 numeric code or @GROUP -> palette key or hex
  labels?: { at: LonLat; text: string; color?: string; size?: number }[];
  arcs?: { from: LonLat; to: LonLat; kind?: "strike" | "link" | "move"; color?: string }[];
  pins?: { at: LonLat; text?: string; color?: string; left?: boolean }[];
};
export type Overlay =
  | { kind: "title"; text: string; sub?: string; kicker?: string }
  | { kind: "headline"; text: string; sub?: string; color?: string; avatar?: string }
  | { kind: "archive"; image: string; tag: string; quote?: string; sub?: string }
  | { kind: "newspaper"; headline: string; mark?: string; big?: string; date?: string; sub?: string; papers?: [string, string] }
  | { kind: "document"; title: string; lines: string[]; stamp?: string; date?: string }
  | { kind: "table"; label: string; sub?: string }
  | { kind: "crowd"; words: string[]; title?: string }
  | { kind: "feature"; images: { src: string; round?: boolean }[]; kicker?: string; text: string; sub?: string; note?: string }
  | { kind: "cards"; title?: string; items: { head: string; body?: string; color?: string }[] }
  | { kind: "timeline"; title?: string; events: { year: string; label: string; color?: string }[] }
  | { kind: "stats"; title?: string; items: { value: string; label: string; color?: string }[]; note?: string }
  | { kind: "quote"; text: string; by: string }
  | { kind: "versus"; title?: string; left: { head: string; body: string; color?: string }; right: { head: string; body: string; color?: string } }
  | { kind: "end"; text: string; sub?: string; credit?: boolean }
  | { kind: "thumb"; text: string; sub?: string; kicker?: string; color?: string; align?: "left" | "right" | "center"; size?: number };
export type Section = { text: string; map?: MapSpec; overlay?: Overlay; chip?: string; start: number; end: number };
export type Caption = { from: number; to: number; text: string };
export type Brand = { logo: string; name: string; short: string };
export type ExplainerProps = { slug: string; sections: Section[]; captions: Caption[]; duration: number; audio: string; watermark?: string; brand?: Brand };

const W = 1920;
const H = 1080;
const FPS = 30;
const FONT = "Inter, 'DejaVu Sans', sans-serif";
const DISPLAY = "'Inter Display', Inter, sans-serif";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const rise = (t: number, a: number, d = 0.5) => interpolate(t, [a, a + d], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });

const PALETTE: Record<string, string> = {
  red: "b3262c", blue: "2563eb", gold: "c99a14", gray: "4b5563", green: "15803d", purple: "7c3aed", orange: "c2410c", teal: "0f766e",
  navy: "1e3a8a", sky: "0284c7", rose: "be123c", ua: "1d4ed8", land: "1b2536",
};
const TEXT_COLOR: Record<string, string> = { red: "#ff8a82", blue: "#93b4ff", gold: "#f6d564", gray: "#cbd5e1", green: "#86efac", purple: "#c4b5fd", orange: "#fdba74", teal: "#5eead4", white: "#ffffff" };
const tc = (c?: string) => (c ? TEXT_COLOR[c] ?? c : "#ffffff");

export const GROUPS: Record<string, string[]> = {
  NATO1949: ["840", "124", "826", "250", "380", "528", "056", "442", "208", "578", "352", "620"],
  NATO1997: ["840", "124", "826", "250", "380", "528", "056", "442", "208", "578", "352", "620", "300", "792", "276", "724"],
  NATO2024: ["840", "124", "826", "250", "380", "528", "056", "442", "208", "578", "352", "620", "300", "792", "276", "724", "203", "348", "616", "100", "233", "428", "440", "642", "703", "705", "008", "191", "499", "807", "246", "752"],
  USSR: ["643", "804", "112", "498", "233", "428", "440", "268", "051", "031", "398", "860", "795", "417", "762"],
  WARSAW: ["616", "203", "703", "348", "642", "100"],
  EU: ["040", "056", "100", "191", "196", "203", "208", "233", "246", "250", "276", "300", "348", "372", "380", "428", "440", "442", "470", "528", "616", "620", "642", "703", "705", "724", "752"],
};

// ---------- map ----------
const world = mapData as unknown as FeatureCollection<Geometry, { name: string }>;
const projection = geoNaturalEarth1().fitExtent([[40, 40], [W - 40, H - 40]], { type: "Sphere" });
const geo = geoPath(projection);
const P = (ll: LonLat) => projection(ll) as [number, number];
const COUNTRIES = world.features.map((f) => ({ id: f.id === undefined ? `x-${f.properties.name}` : String(f.id), d: geo(f) ?? "" }));
const SPHERE = geo({ type: "Sphere" }) ?? "";
const hex = (h: string) => h.match(/\w\w/g)!.map((x) => parseInt(x, 16));
const mix = (a: string, b: string, k: number) => {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const pa = hex(a);
  const pb = hex(b);
  return pa.map((v, i) => Math.round(v + (pb[i] - v) * k).toString(16).padStart(2, "0")).join("");
};
const resolveColors = (colors?: Record<string, string>) => {
  const out: Record<string, string> = {};
  if (!colors) return out;
  for (const [key, value] of Object.entries(colors)) {
    const c = value.startsWith("flag:") ? (value === "flag:ua" ? "1d4ed8" : "b3262c") : PALETTE[value] ?? value.replace("#", "");
    const ids = key.startsWith("@") ? GROUPS[key.slice(1)] ?? [] : [key];
    ids.forEach((id) => (out[id] = c));
  }
  return out;
};


// Deterministic pseudo-random (same frame -> same result, so renders are stable).
const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Film grain + vignette + flicker, for the "archive" look. */
const Grain: React.FC<{ frame: number; strength?: number }> = ({ frame, strength = 0.35 }) => (
  <>
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: strength, mixBlendMode: "overlay" }}>
      <filter id={`grain-${frame % 8}`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={frame % 8} />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width={W} height={H} filter={`url(#grain-${frame % 8})`} />
    </svg>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.85) 100%)" }} />
    <AbsoluteFill style={{ background: "#000", opacity: 0.06 + 0.06 * rnd(frame) }} />
  </>
);

/** Crowd of cheering silhouettes along the bottom of the frame. */
const Crowd: React.FC<{ frame: number; color?: string; arms?: boolean }> = ({ frame, color = "#020409", arms = true }) => (
  <svg width={W} height={420} style={{ position: "absolute", left: 0, bottom: 0 }}>
    {Array.from({ length: 46 }).map((_, i) => {
      const x = (i / 45) * W + (rnd(i) - 0.5) * 30;
      const row = i % 3;
      const base = 420 - row * 34;
      const h = 150 + rnd(i + 3) * 70 - row * 20;
      const bob = Math.sin(frame / 5 + i) * (arms ? 7 : 2);
      const up = arms && rnd(i + 9) > 0.45;
      const shade = row === 0 ? color : row === 1 ? "#070b14" : "#0d1320";
      return (
        <g key={i} transform={`translate(${x} ${base - h + bob})`} fill={shade}>
          <circle cx={0} cy={0} r={24} />
          <rect x={-38} y={26} width={76} height={h} rx={30} />
          {up && <rect x={22} y={-70 + Math.sin(frame / 4 + i) * 10} width={16} height={100} rx={8} transform="rotate(18)" />}
          {up && rnd(i + 5) > 0.5 && <rect x={-38} y={-70 + Math.cos(frame / 4 + i) * 10} width={16} height={100} rx={8} transform="rotate(-18)" />}
        </g>
      );
    })}
  </svg>
);

/** Falling blue/yellow confetti. */
const Confetti: React.FC<{ frame: number; t0: number; t: number }> = ({ frame, t0, t }) => {
  const dt = Math.max(0, t - t0);
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      {Array.from({ length: 90 }).map((_, i) => {
        const x = rnd(i) * W + Math.sin(dt * 2 + i) * 30;
        const y = ((rnd(i + 50) * H + dt * (180 + rnd(i + 7) * 160)) % (H + 60)) - 40;
        return <rect key={i} x={x} y={y} width={12} height={20} rx={3} fill={i % 2 ? "#ffd700" : "#2f6fd6"} transform={`rotate(${(frame * (3 + (i % 5)) + i * 40) % 360} ${x + 6} ${y + 10})`} opacity={0.9} />;
      })}
    </svg>
  );
};

const FULLSCREEN = new Set(["title", "cards", "timeline", "stats", "quote", "versus", "end", "archive", "newspaper", "document", "table", "crowd", "feature"]);

const Card: React.FC<{ style?: React.CSSProperties; children: React.ReactNode; accent?: string }> = ({ style, children, accent }) => (
  <div style={{ background: "rgba(13, 22, 40, 0.94)", border: `1px solid ${accent ? tc(accent) + "88" : "rgba(242,194,48,0.35)"}`, borderRadius: 18, boxShadow: "0 20px 60px rgba(0,0,0,0.5)", color: "#e8edf6", ...style }}>{children}</div>
);

const OverlayView: React.FC<{ o: Overlay; t: number; start: number; frame: number }> = ({ o, t, start, frame }) => {
  const r = (i: number, step = 0.35, base = 0.25) => rise(t, start + base + i * step, 0.45);
  const heading = (text?: string, top = 110) =>
    text ? <div style={{ position: "absolute", top, left: 80, right: 80, textAlign: "center", fontFamily: DISPLAY, fontWeight: 800, fontSize: 58, letterSpacing: 2, color: "#fff", opacity: rise(t, start + 0.1), textShadow: "0 4px 24px #000" }}>{text}</div> : null;
  switch (o.kind) {
    case "title":
      return (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", background: "rgba(5,8,15,0.82)" }}>
          {o.kicker && <div style={{ fontSize: 30, letterSpacing: 10, color: "#ff6b5e", fontWeight: 700, opacity: r(0) }}>{o.kicker}</div>}
          <div style={{ marginTop: 18, maxWidth: 1600, textAlign: "center", fontFamily: DISPLAY, fontWeight: 900, fontSize: 104, lineHeight: 1.05, color: "#fff", opacity: r(1), transform: `translateY(${(1 - r(1)) * 20}px)` }}>{o.text}</div>
          <div style={{ marginTop: 26, height: 5, width: 520 * r(2), background: "#ff4433" }} />
          {o.sub && <div style={{ marginTop: 26, fontSize: 38, color: "#aab4c6", opacity: r(3) }}>{o.sub}</div>}
        </AbsoluteFill>
      );
    case "headline":
      return (
        <div style={{ position: "absolute", top: 70, left: 0, right: 0, display: "flex", justifyContent: "center", alignItems: "center", gap: 26, opacity: rise(t, start + 0.1) }}>
          {o.avatar && <Img src={staticFile(o.avatar)} style={{ width: 120, height: 120, borderRadius: 60, objectFit: "cover", border: "4px solid #f2c230", boxShadow: "0 8px 30px rgba(0,0,0,0.6)" }} />}
          <div style={{ textAlign: o.avatar ? "left" : "center" }}>
            <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 56, color: tc(o.color ?? "white"), textShadow: "0 4px 24px #000, 0 0 2px #000" }}>{o.text}</div>
            {o.sub && <div style={{ marginTop: 8, fontSize: 30, color: "#cfd8e6", textShadow: "0 2px 12px #000" }}>{o.sub}</div>}
          </div>
        </div>
      );
    case "feature":
      return (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", background: "rgba(5,8,15,0.85)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 70, maxWidth: 1700 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
              {o.images.map((im, i) => (
                <Img
                  key={i}
                  src={staticFile(im.src)}
                  style={{
                    height: im.round ? 340 : 520,
                    width: im.round ? 340 : undefined,
                    borderRadius: im.round ? 170 : 10,
                    objectFit: "cover",
                    border: im.round ? "6px solid #f2c230" : "none",
                    boxShadow: "0 24px 60px rgba(0,0,0,0.7)",
                    opacity: r(i, 0.4, 0.15),
                    transform: `translateY(${(1 - r(i, 0.4, 0.15)) * 30}px) rotate(${im.round ? 0 : -2}deg)`,
                  }}
                />
              ))}
            </div>
            <div style={{ maxWidth: 760 }}>
              {o.kicker && <div style={{ fontSize: 28, letterSpacing: 8, color: "#ff6b5e", fontWeight: 700, opacity: r(1) }}>{o.kicker}</div>}
              <div style={{ marginTop: 14, fontFamily: DISPLAY, fontWeight: 900, fontSize: 70, lineHeight: 1.08, color: "#fff", opacity: r(2) }}>{o.text}</div>
              {o.sub && <div style={{ marginTop: 18, fontSize: 34, lineHeight: 1.35, color: "#cfd8e6", opacity: r(3) }}>{o.sub}</div>}
              {o.note && <div style={{ marginTop: 26, fontSize: 26, color: "#f6d564", opacity: r(4) }}>{o.note}</div>}
            </div>
          </div>
        </AbsoluteFill>
      );
    case "cards": {
      const n = o.items.length;
      const cols = n <= 3 ? n : n === 4 ? 2 : 3;
      const width = cols === 1 ? 1100 : cols === 2 ? 760 : 520;
      return (
        <AbsoluteFill style={{ background: "rgba(5,8,15,0.55)" }}>
          {heading(o.title)}
          <div style={{ position: "absolute", top: o.title ? 240 : 180, left: 0, right: 0, bottom: 170, display: "flex", flexWrap: "wrap", justifyContent: "center", alignContent: "center", gap: 30 }}>
            {o.items.map((it, i) => (
              <Card key={i} accent={it.color} style={{ width, padding: "28px 34px", opacity: r(i), transform: `translateY(${(1 - r(i)) * 30}px)` }}>
                <div style={{ fontFamily: DISPLAY, fontSize: 40, fontWeight: 800, color: tc(it.color ?? "white") }}>{it.head}</div>
                {it.body && <div style={{ marginTop: 10, fontSize: 28, lineHeight: 1.35, color: "#cfd8e6" }}>{it.body}</div>}
              </Card>
            ))}
          </div>
        </AbsoluteFill>
      );
    }
    case "timeline": {
      const n = o.events.length;
      const x0 = 220;
      const x1 = W - 220;
      return (
        <AbsoluteFill style={{ background: "rgba(5,8,15,0.5)" }}>
          {heading(o.title, 150)}
          <div style={{ position: "absolute", left: x0, width: x1 - x0, top: 560, height: 4, background: "rgba(255,255,255,0.15)" }}>
            <div style={{ height: 4, width: `${rise(t, start + 0.2, 0.4 + 0.35 * n) * 100}%`, background: "linear-gradient(90deg,#f2c230,#ff4433)" }} />
          </div>
          {o.events.map((e, i) => {
            const x = n === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / (n - 1);
            const up = i % 2 === 0;
            return (
              <div key={i} style={{ position: "absolute", left: x, top: 560, opacity: r(i, 0.45, 0.4) }}>
                <div style={{ position: "absolute", left: -13, top: -13, width: 26, height: 26, borderRadius: 13, background: tc(e.color ?? "gold"), boxShadow: `0 0 18px ${tc(e.color ?? "gold")}` }} />
                <div style={{ position: "absolute", left: 0, top: up ? -150 : 40, transform: "translateX(-50%)", width: 300, textAlign: "center" }}>
                  <div style={{ fontFamily: DISPLAY, fontSize: 46, fontWeight: 900, color: tc(e.color ?? "gold") }}>{e.year}</div>
                  <div style={{ marginTop: 4, fontSize: 25, lineHeight: 1.25, color: "#dfe6f2" }}>{e.label}</div>
                </div>
              </div>
            );
          })}
        </AbsoluteFill>
      );
    }
    case "stats":
      return (
        <AbsoluteFill style={{ background: "rgba(5,8,15,0.6)" }}>
          {heading(o.title, 170)}
          <div style={{ position: "absolute", top: 330, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 40 }}>
            {o.items.map((it, i) => (
              <Card key={i} accent={it.color} style={{ width: o.items.length > 3 ? 380 : 480, padding: "34px 30px", textAlign: "center", opacity: r(i, 0.5), transform: `scale(${0.9 + 0.1 * r(i, 0.5)})` }}>
                <div style={{ fontFamily: DISPLAY, fontSize: 92, fontWeight: 900, color: tc(it.color ?? "gold") }}>{it.value}</div>
                <div style={{ marginTop: 8, fontSize: 28, lineHeight: 1.3, color: "#dfe6f2" }}>{it.label}</div>
              </Card>
            ))}
          </div>
          {o.note && <div style={{ position: "absolute", top: 720, left: 0, right: 0, textAlign: "center", fontSize: 24, color: "#94a3b8", opacity: r(o.items.length, 0.5) }}>{o.note}</div>}
        </AbsoluteFill>
      );
    case "quote":
      return (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", background: "rgba(5,8,15,0.88)" }}>
          <div style={{ fontFamily: "Georgia, 'DejaVu Serif', serif", fontSize: 200, lineHeight: 0.6, color: "#f2c230", height: 90, opacity: r(0) }}>“</div>
          <div style={{ maxWidth: 1450, textAlign: "center", fontFamily: DISPLAY, fontWeight: 800, fontSize: 66, lineHeight: 1.25, color: "#fff", opacity: r(1) }}>{o.text}</div>
          <div style={{ marginTop: 30, fontSize: 32, color: "#aab4c6", opacity: r(2) }}>— {o.by}</div>
        </AbsoluteFill>
      );
    case "versus":
      return (
        <AbsoluteFill style={{ background: "rgba(5,8,15,0.6)" }}>
          {heading(o.title, 150)}
          <div style={{ position: "absolute", top: 320, left: 0, right: 0, display: "flex", justifyContent: "center", alignItems: "stretch", gap: 50 }}>
            {[o.left, o.right].map((s, i) => (
              <Card key={i} accent={s.color} style={{ width: 700, padding: "34px 40px", opacity: r(i * 2), transform: `translateX(${(1 - r(i * 2)) * (i ? 40 : -40)}px)` }}>
                <div style={{ fontFamily: DISPLAY, fontSize: 46, fontWeight: 900, color: tc(s.color ?? "gold") }}>{s.head}</div>
                <div style={{ marginTop: 14, fontSize: 30, lineHeight: 1.4, color: "#dfe6f2" }}>{s.body}</div>
              </Card>
            ))}
          </div>
          <div style={{ position: "absolute", top: 470, left: W / 2 - 40, width: 80, textAlign: "center", fontFamily: DISPLAY, fontWeight: 900, fontSize: 40, color: "#ff6b5e", opacity: r(1) }}>VS</div>
        </AbsoluteFill>
      );
    case "thumb": {
      const align = o.align ?? "left";
      return (
        <AbsoluteFill style={{ justifyContent: "center", alignItems: align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center", padding: "0 90px", background: align === "left" ? "linear-gradient(90deg, rgba(5,8,15,0.85) 0%, rgba(5,8,15,0.35) 55%, transparent 80%)" : align === "right" ? "linear-gradient(270deg, rgba(5,8,15,0.85) 0%, rgba(5,8,15,0.35) 55%, transparent 80%)" : "rgba(5,8,15,0.35)" }}>
          <div style={{ maxWidth: 1200, textAlign: align }}>
            {o.kicker && <div style={{ fontSize: 46, fontWeight: 800, letterSpacing: 8, color: "#ff6b5e", textShadow: "0 4px 18px #000" }}>{o.kicker}</div>}
            <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: o.size ?? 210, lineHeight: 0.95, color: tc(o.color ?? "white"), WebkitTextStroke: "4px #05080f", textShadow: "0 10px 40px rgba(0,0,0,0.9)" }}>{o.text}</div>
            {o.sub && <div style={{ marginTop: 22, fontSize: Math.min(64, Math.round((o.size ?? 210) * 0.42)), whiteSpace: "nowrap", fontWeight: 800, color: "#ffffff", textShadow: "0 4px 18px #000", WebkitTextStroke: "1px #05080f" }}>{o.sub}</div>}
          </div>
        </AbsoluteFill>
      );
    }
    case "archive": {
      const k = interpolate(t, [start, start + 8], [1.0, 1.1], clamp);
      return (
        <AbsoluteFill style={{ background: "#050505" }}>
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
            <Img src={staticFile(o.image)} style={{ height: "100%", objectFit: "cover", filter: "grayscale(1) contrast(1.2) brightness(0.85) sepia(0.15)", transform: `scale(${k})` }} />
          </AbsoluteFill>
          <Grain frame={frame} />
          <div style={{ position: "absolute", left: 60, top: 54, display: "flex", alignItems: "center", gap: 14, background: "rgba(0,0,0,0.55)", padding: "10px 18px", borderRadius: 6 }}>
            <div style={{ width: 16, height: 16, borderRadius: 8, background: "#ff2d2d", opacity: 0.55 + 0.45 * Math.sin(frame / 5) }} />
            <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: 4, color: "#fff" }}>{o.tag}</div>
          </div>
          {o.quote && (
            <div style={{ position: "absolute", left: 120, right: 120, bottom: 190, textAlign: "center", opacity: r(0, 0, 0.4) }}>
              <div style={{ display: "inline-block", fontFamily: "Georgia, 'DejaVu Serif', serif", fontStyle: "italic", fontSize: 50, lineHeight: 1.3, color: "#fff", textShadow: "0 3px 14px #000, 0 0 3px #000" }}>“{o.quote}”</div>
              {o.sub && <div style={{ marginTop: 14, fontSize: 28, color: "#d6d6d6", textShadow: "0 2px 8px #000" }}>{o.sub}</div>}
            </div>
          )}
        </AbsoluteFill>
      );
    }
    case "newspaper": {
      const sheet = (i: number, rot: number, x: number, y: number, children: React.ReactNode) => {
        const rr = r(i, 0.5, 0.15);
        return (
          <div style={{ position: "absolute", left: x, top: y, width: 720, height: 560, background: "#f3eedf", color: "#111", borderRadius: 4, boxShadow: "0 30px 70px rgba(0,0,0,0.6)", padding: "26px 34px", transform: `rotate(${rot}deg) scale(${0.8 + 0.2 * rr}) translateY(${(1 - rr) * 60}px)`, opacity: rr, fontFamily: "Georgia, 'DejaVu Serif', serif" }}>
            {children}
          </div>
        );
      };
      const bars = (n: number, w = 100) => Array.from({ length: n }).map((_, i) => <div key={i} style={{ height: 10, margin: "9px 0", background: "#b9b3a4", width: `${w - (i % 3) * 9}%` }} />);
      const parts = o.mark ? o.headline.split(o.mark) : [o.headline];
      return (
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 30%, #1b2a4a 0%, #070b14 75%)" }}>
          {sheet(1, 4, 980, 150, (
            <>
              <div style={{ borderBottom: "3px double #111", paddingBottom: 8, fontSize: 30, fontWeight: 900, letterSpacing: 6, textAlign: "center" }}>{o.papers?.[1] ?? "WORLD NEWS"}</div>
              <div style={{ marginTop: 18, fontSize: 40, fontWeight: 900, lineHeight: 1.1 }}>{o.sub ?? ""}</div>
              {bars(9)}
            </>
          ))}
          {sheet(0, -4, 200, 110, (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "3px double #111", paddingBottom: 8 }}>
                <span style={{ fontSize: 30, fontWeight: 900, letterSpacing: 6 }}>{o.papers?.[0] ?? "THE BULLETIN"}</span>
                <span style={{ fontSize: 20 }}>{o.date ?? ""}</span>
              </div>
              <div style={{ marginTop: 18, fontSize: 58, fontWeight: 900, lineHeight: 1.05 }}>
                {parts.map((p, i) => (
                  <React.Fragment key={i}>
                    {p}
                    {i < parts.length - 1 && <span style={{ background: `linear-gradient(transparent 55%, #ffd700 55%)`, backgroundSize: `${100 * r(2, 0, 0.9)}% 100%`, backgroundRepeat: "no-repeat" }}>{o.mark}</span>}
                  </React.Fragment>
                ))}
              </div>
              <div style={{ display: "flex", gap: 24, marginTop: 14 }}>
                {o.big && <div style={{ fontFamily: DISPLAY, fontSize: 120, fontWeight: 900, color: "#0057b7", lineHeight: 1 }}>{o.big}</div>}
                <div style={{ flex: 1 }}>{bars(6)}</div>
              </div>
            </>
          ))}
          <Confetti frame={frame} t0={start + 1.2} t={t} />
          <Crowd frame={frame} />
        </AbsoluteFill>
      );
    }
    case "document": {
      const stampT = rise(t, start + 1.6, 0.25);
      return (
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #2a2420 0%, #0b0907 80%)", alignItems: "center", justifyContent: "center" }}>
          <div style={{ position: "relative", width: 1000, minHeight: 640, background: "#f1ead8", color: "#1a1a1a", padding: "56px 70px", boxShadow: "0 40px 90px rgba(0,0,0,0.7)", transform: `rotate(-1.5deg) translateY(${(1 - r(0)) * 40}px)`, opacity: r(0), fontFamily: "Georgia, 'DejaVu Serif', serif" }}>
            {o.date && <div style={{ fontSize: 24, color: "#555", textAlign: "right" }}>{o.date}</div>}
            <div style={{ marginTop: 10, fontSize: 46, fontWeight: 900, textAlign: "center", lineHeight: 1.2 }}>{o.title}</div>
            <div style={{ margin: "26px auto 0", width: 160, height: 3, background: "#1a1a1a" }} />
            {o.lines.map((line, i) => (
              <div key={i} style={{ marginTop: 22, fontSize: 32, lineHeight: 1.45, opacity: r(i + 1, 0.4, 0.4) }}>{line}</div>
            ))}
            {o.stamp && (
              <div style={{ position: "absolute", right: 60, bottom: 50, border: "7px solid #c0262d", color: "#c0262d", borderRadius: 14, padding: "8px 24px", fontFamily: DISPLAY, fontWeight: 900, fontSize: 46, letterSpacing: 6, opacity: stampT * 0.9, transform: `rotate(-14deg) scale(${2 - stampT})` }}>{o.stamp}</div>
            )}
          </div>
          <Grain frame={frame} strength={0.18} />
        </AbsoluteFill>
      );
    }
    case "table": {
      return (
        <AbsoluteFill style={{ background: "linear-gradient(#e9e4da 0%, #cfc6b6 55%, #b8ad99 100%)" }}>
          <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
            <path d="M 760 440 L 1160 440 L 1700 980 L 220 980 Z" fill="#fbfaf6" stroke="#d8d2c4" strokeWidth={3} />
            <rect x={600} y={330} width={720} height={14} fill="#b8962f" opacity={0.6} />
            <g transform="translate(960 400)" fill="#2a2a2a"><circle r={28} cy={-30} /><rect x={-40} y={0} width={80} height={70} rx={18} /></g>
            <g transform="translate(960 1010)" fill="#1f2a44"><circle r={52} cy={-80} /><rect x={-80} y={-30} width={160} height={120} rx={30} /></g>
          </svg>
          <Grain frame={frame} strength={0.22} />
          <div style={{ position: "absolute", top: 70, left: 0, right: 0, textAlign: "center", opacity: r(0) }}>
            <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 56, color: "#1a1a1a" }}>{o.label}</div>
            {o.sub && <div style={{ marginTop: 10, fontSize: 30, color: "#3a3a3a" }}>{o.sub}</div>}
          </div>
        </AbsoluteFill>
      );
    }
    case "crowd": {
      return (
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 85%, #f2c94c 0%, #3a6fd0 30%, #142a55 65%, #0a1222 100%)" }}>
          {o.title && <div style={{ position: "absolute", top: 120, left: 0, right: 0, textAlign: "center", fontFamily: DISPLAY, fontWeight: 900, fontSize: 64, color: "#fff", opacity: r(0) }}>{o.title}</div>}
          <div style={{ position: "absolute", top: o.title ? 260 : 220, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 50 }}>
            {o.words.map((w, i) => (
              <div key={w} style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 72, color: i % 2 ? "#ffd700" : "#ffffff", opacity: r(i + 1, 0.6), transform: `translateY(${(1 - r(i + 1, 0.6)) * 30}px)`, textShadow: "0 6px 24px rgba(0,0,0,0.6)" }}>{w}</div>
            ))}
          </div>
          <Crowd frame={frame} arms />
        </AbsoluteFill>
      );
    }
    case "end":
      return (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", background: "rgba(5,8,15,0.9)" }}>
          <div style={{ maxWidth: 1500, textAlign: "center", fontFamily: DISPLAY, fontWeight: 800, fontSize: 64, lineHeight: 1.2, color: "#fff", opacity: r(0) }}>{o.text}</div>
          {o.sub && <div style={{ marginTop: 26, fontSize: 32, color: "#aab4c6", opacity: r(1) }}>{o.sub}</div>}
          {o.credit !== false && <div style={{ marginTop: 70, fontSize: 26, color: "#94a3b8", letterSpacing: 2, opacity: r(2) * (0.7 + 0.3 * Math.sin(frame / 8)) }}>AI narration · TTSForFree.com</div>}
        </AbsoluteFill>
      );
  }
};

export const Explainer: React.FC<ExplainerProps> = ({ sections, captions, duration, audio, watermark, brand }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  let idx = sections.findIndex((s) => t >= s.start && t < s.end);
  if (idx < 0) idx = t < sections[0].start ? 0 : sections.length - 1;
  const sec = sections[idx];

  // Map state: each section inherits the previous map unless it defines its own.
  const mapAt = (i: number): MapSpec => {
    for (let k = i; k >= 0; k--) if (sections[k].map) return sections[k].map!;
    return { focus: "world", zoom: 1 };
  };
  const mapIndexAt = (i: number) => {
    for (let k = i; k >= 0; k--) if (sections[k].map) return k;
    return -1;
  };
  const curMapIdx = mapIndexAt(idx);
  const cur = mapAt(idx);
  const prev = curMapIdx > 0 ? mapAt(curMapIdx - 1) : cur;
  const mapStart = curMapIdx >= 0 ? sections[curMapIdx].start : 0;
  const k = interpolate(t, [mapStart, mapStart + 1.6], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const focusXY = (m: MapSpec) => (m.focus && m.focus !== "world" ? P(m.focus) : [W / 2, H / 2]) as [number, number];
  const [ax, ay] = focusXY(prev);
  const [bx, by] = focusXY(cur);
  const za = prev.zoom ?? 1;
  const zb = cur.zoom ?? 1;
  const s = Math.exp(Math.log(za) + (Math.log(zb) - Math.log(za)) * k) * (1 + 0.012 * Math.sin(t / 6));
  const fx = ax + (bx - ax) * k;
  const fy = ay + (by - ay) * k;
  const toScreen = (ll: LonLat): [number, number] => {
    const [x, y] = P(ll);
    return [(x - fx) * s + W / 2, (y - fy) * s + H / 2];
  };
  const colPrev = resolveColors(prev.colors);
  const colCur = resolveColors(cur.colors);
  // "flag:ua" / "flag:ru" colors fill a country with its flag.
  const FLAGS: Record<string, string> = {};
  for (const [id, v] of Object.entries(cur.colors ?? {})) if (v.startsWith("flag:")) FLAGS[id] = `flag-${v.slice(5)}`;
  const ck = interpolate(t, [mapStart, mapStart + 1.0], [0, 1], clamp);

  const overlayFull = sec.overlay && FULLSCREEN.has(sec.overlay.kind);
  const nextFull = sections[idx + 1]?.overlay && FULLSCREEN.has(sections[idx + 1].overlay!.kind);
  const dimTarget = overlayFull ? 0.28 : 1;
  const prevDim = idx > 0 && sections[idx - 1].overlay && FULLSCREEN.has(sections[idx - 1].overlay!.kind) ? 0.28 : 1;
  const mapLight = interpolate(t, [sec.start, sec.start + 0.6], [prevDim, dimTarget], clamp);
  const overlayO = interpolate(t, [sec.start, sec.start + 0.35, sec.end - (nextFull ? 0.15 : 0.35), sec.end], [0, 1, 1, 0], clamp);
  const mapItemsO = interpolate(t, [mapStart + 0.4, mapStart + 1.2], [0, 1], clamp) * interpolate(t, [sec.end - 0.4, sec.end], [1, sections[idx + 1]?.map ? 0 : 1], clamp);

  const chip = (() => {
    for (let k2 = idx; k2 >= 0; k2--) if (sections[k2].chip !== undefined) return sections[k2].chip;
    return undefined;
  })();
  const cap = captions.find((c) => t >= c.from && t < c.to);
  const fadeIn = interpolate(t, [0, 0.6], [1, 0], clamp);
  const fadeOut = interpolate(t, [duration - 1.2, duration - 0.05], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 55% 45%, #0d182c 0%, #060b16 70%)", fontFamily: FONT }}>
      <Audio src={staticFile(audio)} />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: mapLight }}>
        <g transform={`translate(${W / 2} ${H / 2}) scale(${s}) translate(${-fx} ${-fy})`}>
          <defs>
            <pattern id="flag-ua" patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width={1} height={1}>
              <rect width={1} height={0.5} fill="#0057b7" />
              <rect y={0.5} width={1} height={0.5} fill="#ffd700" />
            </pattern>
            <pattern id="flag-ru" patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width={1} height={1}>
              <rect width={1} height={0.334} fill="#f4f4f4" />
              <rect y={0.333} width={1} height={0.334} fill="#1c3f94" />
              <rect y={0.666} width={1} height={0.334} fill="#d52b1e" />
            </pattern>
          </defs>
          <path d={SPHERE} fill="#0a1426" stroke="#16243d" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          {COUNTRIES.map((c, i) => {
            const flag = FLAGS[c.id];
            if (flag && ck > 0.5) return <path key={i} d={c.d} fill={`url(#${flag})`} stroke="#0b1120" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />;
            const a = colPrev[c.id] ?? PALETTE.land;
            const b = colCur[c.id] ?? PALETTE.land;
            const f = mix(a, b, ck);
            const lit = f !== PALETTE.land;
            return <path key={i} d={c.d} fill={`#${f}`} stroke={lit ? "#9fb3d1" : "#2d3b55"} strokeOpacity={lit ? 0.55 : 1} strokeWidth={lit ? 1 : 0.7} vectorEffect="non-scaling-stroke" />;
          })}
        </g>
        {(cur.arcs ?? []).map((arc, i) => {
          const [x1, y1] = toScreen(arc.from);
          const [x2, y2] = toScreen(arc.to);
          const st = mapStart + 0.8 + i * 0.3;
          const p = rise(t, st, arc.kind === "strike" ? 0.8 : 1.1);
          const color = arc.color ? tc(arc.color) : arc.kind === "strike" ? "#ff4433" : arc.kind === "move" ? "#93b4ff" : "#f2c230";
          const cx = (x1 + x2) / 2 + (y2 - y1) * 0.2;
          const cy = (y1 + y2) / 2 - Math.abs(x2 - x1) * 0.25 - 30;
          const hitDt = (t - (st + 0.8)) * FPS;
          return (
            <g key={i} opacity={mapItemsO}>
              <path d={`M${x1},${y1} Q${cx},${cy} ${x2},${y2}`} fill="none" stroke={color} strokeWidth={arc.kind === "strike" ? 3.5 : 2.5} strokeLinecap="round" pathLength={1} strokeDasharray={`${p} 1`} opacity={0.9} />
              {arc.kind === "strike" && hitDt >= 0 && (
                <>
                  <circle cx={x2} cy={y2} r={interpolate(hitDt, [0, 24], [0, 70], clamp)} fill="none" stroke="#ff7a3d" strokeWidth={3} opacity={interpolate(hitDt, [0, 24], [0.9, 0], clamp)} />
                  <circle cx={x2} cy={y2} r={6 * (1 + 0.25 * Math.sin(frame / 4 + i))} fill="#ff5a36" style={{ filter: "drop-shadow(0 0 10px #ff3b1f)" }} />
                </>
              )}
              {arc.kind !== "strike" && <circle cx={x2} cy={y2} r={6 * p} fill={color} />}
            </g>
          );
        })}
        {(cur.pins ?? []).map((pin, i) => {
          const [x, y] = toScreen(pin.at);
          return <circle key={i} cx={x} cy={y} r={8 * rise(t, mapStart + 0.6 + i * 0.2)} fill={tc(pin.color ?? "gold")} opacity={mapItemsO} style={{ filter: `drop-shadow(0 0 8px ${tc(pin.color ?? "gold")})` }} />;
        })}
      </svg>
      {(cur.labels ?? []).map((l, i) => {
        const [x, y] = toScreen(l.at);
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", opacity: mapItemsO * rise(t, mapStart + 0.7 + i * 0.15) * mapLight, color: tc(l.color ?? "white"), fontWeight: 800, letterSpacing: 4, fontSize: l.size ?? 30, textShadow: "0 2px 12px #000, 0 0 2px #000", whiteSpace: "nowrap" }}>{l.text}</div>
        );
      })}
      {(cur.pins ?? []).filter((p) => p.text).map((pin, i) => {
        const [x, y] = toScreen(pin.at);
        return (
          <div key={i} style={{ position: "absolute", left: pin.left ? undefined : x + 16, right: pin.left ? W - x + 16 : undefined, top: y - 20, opacity: mapItemsO * mapLight, color: "#fff", fontSize: 28, fontWeight: 700, textShadow: "0 2px 10px #000, 0 0 2px #000", whiteSpace: "nowrap" }}>{pin.text}</div>
        );
      })}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.65) 100%)" }} />
      {sec.overlay && (
        <AbsoluteFill style={{ opacity: overlayO }}>
          <OverlayView o={sec.overlay} t={t} start={sec.start} frame={frame} />
        </AbsoluteFill>
      )}
      {chip && (
        <div style={{ position: "absolute", left: 70, top: 56, display: "flex", alignItems: "center", gap: 16, color: "#e8edf6" }}>
          <div style={{ width: 14, height: 14, borderRadius: 7, background: "#ff4433", boxShadow: "0 0 14px #ff4433", opacity: 0.6 + 0.4 * Math.sin(frame / 6) }} />
          <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: 3 }}>{chip}</div>
        </div>
      )}
      {cap && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 56, display: "flex", justifyContent: "center", opacity: interpolate(t, [cap.from, cap.from + 0.1, cap.to - 0.1, cap.to], [0, 1, 1, 0], clamp) }}>
          <div style={{ maxWidth: 1560, padding: "10px 26px", borderRadius: 10, background: "rgba(0,0,0,0.6)", color: "#fff", fontSize: 42, fontWeight: 600, lineHeight: 1.25, textAlign: "center" }}>{cap.text}</div>
        </div>
      )}
      {brand && (
        <>
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 14, opacity: 0.1, pointerEvents: "none" }}>
            <Img src={staticFile(brand.logo)} style={{ height: 260 }} />
            <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 64, letterSpacing: 4, color: "#ffffff" }}>{brand.name}</div>
          </AbsoluteFill>
          <div style={{ position: "absolute", top: 40, right: 56, display: "flex", alignItems: "center", gap: 12, opacity: 0.85 }}>
            <Img src={staticFile(brand.logo)} style={{ height: 64, filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.6))" }} />
            <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 34, letterSpacing: 3, color: "#ffffff", textShadow: "0 2px 8px #000" }}>{brand.short}</div>
          </div>
        </>
      )}
      {watermark && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
          <div style={{ transform: "rotate(-24deg)", fontFamily: DISPLAY, fontWeight: 900, fontSize: 150, letterSpacing: 16, color: "rgba(255,255,255,0.16)", WebkitTextStroke: "2px rgba(0,0,0,0.18)", whiteSpace: "nowrap" }}>{watermark}</div>
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ background: "#000", opacity: Math.max(fadeIn, fadeOut) }} />
    </AbsoluteFill>
  );
};
