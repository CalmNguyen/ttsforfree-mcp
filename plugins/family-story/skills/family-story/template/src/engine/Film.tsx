// Draws the 3D film, the captions, the hook and the closing line. 9:16, 24 fps.
import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import "@fontsource/inter/500.css"; import "@fontsource/inter/700.css"; import "@fontsource/inter/800.css"; import "@fontsource/inter/900.css";
import { setGrain } from "./mats";
import { fxaa } from "./fxaa";
import { buildFilm, filmFrames, FPS, lineStarts, type Cut, type Film as Built, type FilmData } from "./film";
const SOLID = new THREE.MeshBasicMaterial({ colorWrite: false }), GHOST = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const swap = (roots: THREE.Object3D[], m: THREE.Material) => { const l: [THREE.Mesh, THREE.Material | THREE.Material[]][] = []; roots.forEach((r) => r.traverse((o) => { const x = o as THREE.Mesh; if (!x.isMesh) return; const k = (Array.isArray(x.material) ? x.material[0] : x.material) as THREE.Material; l.push([x, x.material]); x.material = k.transparent ? GHOST : m; })); return () => l.forEach(([x, k]) => (x.material = k)); };

/** 3D is drawn at 75 % (draft: 35 %) and scaled up under full-resolution text: on a CPU renderer this saves most of the render time. */
const Scene: React.FC<{ data: FilmData; cuts: Cut[]; draft?: boolean }> = ({ data, cuts, draft }) => {
  const Q = draft ? 0.35 : 0.75;
  const f = useCurrentFrame(), cfg = useVideoConfig(), width = Math.round((cfg.width * Q) / 2) * 2, height = Math.round((cfg.height * Q) / 2) * 2, out = useRef<HTMLCanvasElement>(null), glow = useRef<HTMLCanvasElement>(null), st = useRef<{ r: THREE.WebGLRenderer; film: Built; aa: (r: THREE.WebGLRenderer) => void; small: OffscreenCanvas } | null>(null), [tint, setTint] = useState("transparent"), [veil, setVeil] = useState(0), [font] = useState(() => delayRender("fonts")), ok = useRef(false), last = useRef(-1), [, force] = useState(0);
  useLayoutEffect(() => { Promise.all(["500", "700", "800", "900"].flatMap((w) => ["ABC 0123", "ẮỊẤĂƯẢÁ"].map((t) => document.fonts.load(`${w} 80px Inter`, t)))).finally(() => { ok.current = true; force(1); continueRender(font); }); }, [font]);
  useLayoutEffect(() => {
    if (!ok.current || last.current === f) return; last.current = f; const h = delayRender("frame", { timeoutInMilliseconds: 170000 });
    if (!st.current) { const r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, alpha: true }); r.setPixelRatio(1); r.setSize(width, height, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; setGrain(false); r.toneMapping = THREE.ACESFilmicToneMapping; const env = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; st.current = { r, aa: fxaa(width, height), film: buildFilm(data, cuts, width / height, env), small: new OffscreenCanvas(width / 2, height / 2) }; }
    const { r, film, small } = st.current; const q = film.pose(f), c = out.current!.getContext("2d")!; r.toneMappingExposure = q.exposure; c.globalCompositeOperation = "source-over";
    if (q.dof > 0.4) { const w = width / 2, hh = height / 2, bg = film.scene.background, u1 = swap(film.near, GHOST); r.setViewport(0, 0, w, hh); r.setScissor(0, 0, w, hh); r.setScissorTest(true); r.render(film.scene, film.camera); const sc = small.getContext("2d")!, b = q.dof * 0.9 * Q, e = b * 2; sc.filter = `blur(${b}px)`; sc.drawImage(r.domElement, 0, height - hh, w, hh, -e, -e, w + 2 * e, hh + 2 * e); c.imageSmoothingQuality = "high"; c.drawImage(small, 0, 0, width, height); u1();
      const u2 = swap(film.far, SOLID); film.scene.background = null; r.setScissorTest(false); r.setViewport(0, 0, width, height); r.setClearColor(0, 0); r.shadowMap.autoUpdate = false; r.render(film.scene, film.camera); st.current.aa(r); c.drawImage(r.domElement, 0, 0); u2(); film.scene.background = bg; r.shadowMap.autoUpdate = true;
    } else { r.setScissorTest(false); r.setViewport(0, 0, width, height); r.render(film.scene, film.camera); st.current.aa(r); c.drawImage(r.domElement, 0, 0); }
    const g = glow.current!.getContext("2d")!; g.filter = "brightness(.85) contrast(2.6) saturate(1.2)"; g.drawImage(out.current!, 0, 0, glow.current!.width, glow.current!.height); if (q.tint !== tint) setTint(q.tint); if (Math.abs(q.veil - veil) > 0.004) setVeil(q.veil); continueRender(h);
  });
  return (<AbsoluteFill><canvas ref={out} width={width} height={height} style={{ width: cfg.width, height: cfg.height, position: "absolute" }} /><canvas ref={glow} width={180} height={320} style={{ width: cfg.width, height: cfg.height, position: "absolute", filter: "blur(26px)", mixBlendMode: "screen", opacity: 0.2 }} /><AbsoluteFill style={{ background: tint, mixBlendMode: "soft-light" }} />{veil > 0.004 ? <AbsoluteFill style={{ background: "#fff8e8", opacity: veil }} /> : null}<AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 44%, transparent 52%, rgba(12,8,16,.55) 115%)" }} /><AbsoluteFill style={{ background: "linear-gradient(180deg, transparent 62%, rgba(10,7,12,.5) 88%)" }} /></AbsoluteFill>);
};

/** Phrases of a line: split at punctuation, long ones again near their middle (never right after a small word). */
const WEAK = /^(a|an|the|of|to|for|and|or|in|on|at|my|her|his|had|was|i|we|she|he|if|that|một|cái|những|các|của|và|với|là|đã|cho|cũng|mà|thì|chỉ|không)$/i;
export const phrases = (text: string, starts: number[]) => {
  const ws = text.split(/\s+/), seg: [number, number][] = []; let a = 0;
  ws.forEach((w, i) => { const len = ws.slice(a, i + 1).join(" ").length, rest = ws.slice(i + 1).join(" ").length; if (i === ws.length - 1 || /[.?!:]$/.test(w) || (/,$/.test(w) && len > 9 && rest > 7)) { seg.push([a, i + 1]); a = i + 1; } });
  const cut = ([p, q]: [number, number]): [number, number][] => { const L = (i: number, j: number) => ws.slice(i, j).join(" ").length; if (L(p, q) <= 40 || q - p < 4) return [[p, q]]; let best = p + 1, score = 1e9; for (let i = p + 2; i < q - 1; i++) { const v = Math.abs(L(p, i) - L(i, q)) + (WEAK.test(ws[i - 1]) ? 14 : 0) - (/,$/.test(ws[i - 1]) ? 10 : 0); if (v < score) { score = v; best = i; } } return [...cut([p, best]), ...cut([best, q])]; };
  return seg.flatMap(cut).map(([p, q]) => ({ t: ws.slice(p, q).join(" "), a: starts[p], n: q - p }));
};
const SH = "0 2px 4px rgba(0,0,0,.75), 0 0 26px rgba(0,0,0,.55)";
const Captions: React.FC<{ data: FilmData }> = ({ data }) => {
  const f = useCurrentFrame(), S = useMemo(() => lineStarts(data), [data]); let i = 0; while (i + 1 < S.length && S[i + 1] <= f) i++; const l = data.lines[i], t = (f - S[i]) / FPS; if (t > l.durationSec + 0.25) return null;
  const ps = phrases(l.text, l.starts); let k = 0; while (k + 1 < ps.length && ps[k + 1].a - 0.06 <= t) k++; const p = Math.min(1, Math.max(0, (t - ps[k].a + 0.1) / 0.16)), said = l.who !== "N";
  return <div style={{ position: "absolute", left: 70, right: 70, bottom: 440, textAlign: "center", fontFamily: "Inter", fontWeight: 800, fontSize: 66, lineHeight: 1.22, color: said ? "#ffe08a" : "#fff", textShadow: SH, WebkitTextStroke: "7px rgba(20,12,14,.78)", paintOrder: "stroke fill", opacity: p, transform: `translateY(${(1 - p) * 10}px)`, textWrap: "balance" } as React.CSSProperties}>{said ? `“${ps[k].t}”` : ps[k].t}</div>;
};
export const Film: React.FC<{ data: FilmData; cuts: Cut[]; bare?: boolean; draft?: boolean }> = ({ data, cuts, bare, draft }) => {
  const f = useCurrentFrame(), S = useMemo(() => lineStarts(data), [data]), N = filmFrames(data), l0 = data.lines[0], hookEnd = Math.round((l0.durationSec + 0.1) * FPS), last = data.lines.length - 1, e0 = S[last] + Math.round((data.lines[last].durationSec + 0.7) * FPS), ek = Math.min(1, Math.max(0, (f - e0) / 18)), e2 = Math.min(1, Math.max(0, (f - e0 - 30) / 18)), fade = Math.min(1, Math.max(0, (N - f) / 14));
  return (<AbsoluteFill style={{ background: "#000" }}><AbsoluteFill style={{ opacity: fade }}><Scene data={data} cuts={cuts} draft={draft} />
    {bare ? null : <><Captions data={data} />
      {f < hookEnd && data.hook ? <div style={{ position: "absolute", left: 50, right: 50, top: data.lang === "vi" ? 190 : 210, textAlign: "center", fontFamily: "Inter", fontWeight: 900, fontSize: data.hook.length > 10 ? 124 : 150, letterSpacing: -3, lineHeight: data.lang === "vi" ? 1.26 : 1.08, color: "#fff", WebkitTextStroke: "14px rgba(24,12,12,.85)", paintOrder: "stroke fill", textShadow: "0 8px 30px rgba(0,0,0,.45)", opacity: Math.min(1, (hookEnd - f) / 6) }}>{data.hook}</div> : null}
      <div style={{ position: "absolute", left: 70, right: 70, bottom: 455, textAlign: "center", fontFamily: "Inter", fontWeight: 700, fontSize: 64, color: "#fff", textShadow: SH, opacity: ek }}>{data.end}</div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 385, textAlign: "center", fontFamily: "Inter", fontWeight: 500, fontSize: 28, letterSpacing: 0.5, color: "rgba(225,225,225,.72)", opacity: e2 }}>{data.credit ?? "Made with TTSForFree"}</div></>}
  </AbsoluteFill>{data.lines.map((l, i) => l.file ? <Sequence key={i} from={S[i]} durationInFrames={Math.ceil(l.durationSec * FPS) + 6} layout="none"><Audio src={staticFile(l.file)} /></Sequence> : null)}{data.music ? <Audio src={staticFile(data.music)} volume={0.9} /> : null}</AbsoluteFill>);
};
