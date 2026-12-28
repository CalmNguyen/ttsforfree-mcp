// Composition "blocky-<id>-<lang>": a narrated blocky-3D world story (9:16). The 3D stage is drawn by Three.js
// on one canvas; captions, hook text, flash and whip blur are DOM layers on top; each shot plays its own audio.
import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import { Sfx } from "./Sfx";
import { fxaa } from "./fxaa";
import { LOOKS } from "./looks";
import { FPS, locate, shotFrameCounts, wordAt, wordTimes, words } from "./timing";
import type { BlockyStory as Story } from "./types";
import { buildStage, type Stage } from "./world";

export { storyFrames } from "./timing";

const ACCENT = "#ffd400";

function useStage(story: Story, counts: number[], index: number, w: number, h: number) {
  const cache = useRef(new Map<number, Stage>());
  const get = (i: number) => {
    let s = cache.current.get(i);
    if (!s) {
      s = buildStage(story, story.shots[i], i, counts[i], w / h);
      cache.current.set(i, s);
      while (cache.current.size > 3) {
        const k = [...cache.current.keys()].find((x) => x !== i)!;
        cache.current.get(k)!.dispose();
        cache.current.delete(k);
      }
    }
    return s;
  };
  return get(index);
}

// draft: the 3D stage is drawn at half size without edge smoothing (captions stay sharp), for a quick look before the final render.
export const Scene3D: React.FC<{ story: Story; counts: number[]; draft?: boolean }> = ({ story, counts, draft }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<{ r: THREE.WebGLRenderer; aa: ReturnType<typeof fxaa> | null } | null>(null);
  const drawn = useRef(-1);
  const [fx, setFx] = useState({ whip: 0, flash: 0 });
  const { index, local } = locate(counts, frame);
  const stage = useStage(story, counts, index, width, height);
  const look = LOOKS[story.shots[index].look] ?? LOOKS.day;

  useLayoutEffect(() => {
    const handle = delayRender("blocky frame");
    if (!renderer.current && canvas.current) {
      const r = new THREE.WebGLRenderer({ canvas: canvas.current, antialias: false, preserveDrawingBuffer: true });
      r.setPixelRatio(draft ? 0.5 : 1);
      r.setSize(width, height, false);
      r.shadowMap.enabled = true;
      r.shadowMap.type = THREE.PCFSoftShadowMap;
      r.outputColorSpace = THREE.SRGBColorSpace;
      r.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.current = { r, aa: draft ? null : fxaa(width, height) };
    }
    const { r, aa } = renderer.current!;
    // React re-runs this effect when fx changes: the canvas already shows this frame, so do not draw it twice.
    if (drawn.current === frame) return continueRender(handle);
    drawn.current = frame;
    r.toneMappingExposure = look.exposure;
    const res = stage.pose(Math.min(local, counts[index] - 1));
    r.render(stage.scene, stage.camera);
    aa?.(r);
    if (res.whip !== fx.whip || res.flash !== fx.flash) setFx(res);
    continueRender(handle);
  });

  return (
    <AbsoluteFill>
      <canvas ref={canvas} style={{ width, height, filter: fx.whip > 0.02 ? `blur(${Math.min(14, fx.whip * 22)}px)` : undefined }} />
      {fx.flash > 0 ? <AbsoluteFill style={{ background: "#fff", opacity: fx.flash }} /> : null}
    </AbsoluteFill>
  );
};

const clean = (w: string, names: string[]) => {
  const bare = w.replace(/[^\p{L}\p{N}'’-]/gu, "");
  return names.some((n) => n.toLowerCase() === bare.toLowerCase()) ? bare : bare.toUpperCase();
};

const Caption: React.FC<{ story: Story; index: number; local: number }> = ({ story, index, local }) => {
  const shot = story.shots[index];
  const ws = words(shot.text);
  const { starts, end } = wordTimes(shot);
  const t = local / FPS;
  const wi = wordAt(starts, t);
  if (wi < 0 || t > end + 0.25) return null;
  const word = clean(ws[wi], story.names ?? []);
  if (!word) return null;
  const hl = (shot.highlight ?? []).some((h) => h.toLowerCase() === ws[wi].replace(/[^\p{L}\p{N}'’-]/gu, "").toLowerCase());
  const pop = Math.min(1, (t - starts[wi]) / 0.09);
  const size = Math.min(150, 1500 / Math.max(4, [...word].length));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: "66%", textAlign: "center", transform: `scale(${0.82 + 0.18 * pop})` }}>
      <span style={{ fontFamily: "Inter", fontWeight: 900, fontSize: size, color: hl ? ACCENT : "#fff", WebkitTextStroke: "14px #000", paintOrder: "stroke fill", letterSpacing: -1, textShadow: "0 8px 0 rgba(0,0,0,.55)" }}>{word}</span>
    </div>
  );
};

const Hook: React.FC<{ text: string; frames: number; local: number }> = ({ text, frames, local }) => {
  if (local > frames) return null;
  const inT = Math.min(1, local / 6);
  const size = Math.min(130, (text.includes("\n") ? 1500 : 1700) / Math.max(8, text.includes("\n") ? Math.max(...text.split("\n").map((l) => [...l].length)) * 1.05 : [...text].length * 0.75));
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top: "11%", textAlign: "center", transform: `scale(${0.7 + 0.3 * inT})`, opacity: inT }}>
      <span style={{ fontFamily: "Inter", fontWeight: 900, fontSize: size, lineHeight: 1.05, color: ACCENT, WebkitTextStroke: "16px #000", paintOrder: "stroke fill", textTransform: "uppercase", whiteSpace: "pre-line" }}>{text}</span>
    </div>
  );
};

export const BlockyStory: React.FC<{ story: Story; bare?: boolean; draft?: boolean; audioOnly?: boolean }> = ({ story, bare, draft, audioOnly }) => {
  const frame = useCurrentFrame();
  const counts = useMemo(() => shotFrameCounts(story), [story]);
  const { index, local } = locate(counts, frame);
  const starts = useMemo(() => counts.reduce<number[]>((a, c, i) => [...a, i === 0 ? 0 : a[i - 1] + counts[i - 1]], []), [counts]);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {audioOnly ? null : <Scene3D story={story} counts={counts} draft={draft} />}
      {!bare && frame < counts.reduce((a, b) => a + b, 0) ? <Caption story={story} index={index} local={local} /> : null}
      {!bare && story.hookText ? <Hook text={story.hookText} frames={counts[0] + (counts[1] ?? 0)} local={frame} /> : null}
      {!bare && story.shots[index].badge && !(story.hookText && index < 2) ? (
        <div style={{ position: "absolute", left: 50, right: 50, top: "13%", textAlign: "center" }}>
          <span style={{ display: "inline-block", fontFamily: "Inter", fontWeight: 900, fontSize: 60, color: ACCENT, background: "rgba(15,18,30,.88)", borderRadius: 28, padding: "18px 42px 22px", transform: `scale(${0.8 + 0.2 * Math.min(1, local / 5)})` }}>{story.shots[index].badge}</span>
        </div>
      ) : null}
      {story.shots.map((s, i) => {
        const file = s.narration?.file;
        const { starts: ws } = wordTimes(s);
        return (
          <React.Fragment key={i}>
            {file ? (
              <Sequence from={starts[i]} durationInFrames={counts[i] + 6} layout="none">
                <Audio src={staticFile(file)} />
              </Sequence>
            ) : null}
            {(s.sfx ?? []).map((x, k) => (
              <Sfx key={k} name={x.name} at={starts[i] + Math.round((x.word !== undefined ? ws[x.word] ?? 0 : 0) * FPS)} volume={x.volume ?? 0.35} />
            ))}
          </React.Fragment>
        );
      })}
      {story.music ? <Audio src={staticFile(story.music)} volume={0.12} loop /> : null}
    </AbsoluteFill>
  );
};
