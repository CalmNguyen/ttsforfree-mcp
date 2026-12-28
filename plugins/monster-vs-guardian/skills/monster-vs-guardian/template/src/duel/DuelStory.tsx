// Composition "duel-<id>-<lang>": a 9:16 "who hunts you, who saves you" Short. The picture is one 2D canvas;
// captions, the board of tries and titles are text layers on top; every shot plays its own voice file.
import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import "@fontsource/inter/700.css";
import "@fontsource/inter/900.css";
import { clamp, ease, lerp, out } from "./draw";
import { overlay } from "./overlay";
import { castOf, drawShot } from "./stage";
import { FPS, counts as frameCounts, locate, wordStarts } from "./timing";
import type { DuelStory as Story } from "./types";

export { duelFrames } from "./timing";
/** the picture before a whip blur */
let copy: HTMLCanvasElement | null = null;

const Picture: React.FC<{ story: Story; n: number[]; bare?: boolean }> = ({ story, n, bare }) => {
  const frame = useCurrentFrame(), ref = useRef<HTMLCanvasElement>(null);
  const { index, local } = locate(n, frame), ending = frame >= n.reduce((a, b) => a + b, 0);
  useLayoutEffect(() => {
    const h = delayRender("duel frame"), el = ref.current!, c = el.getContext("2d")!;
    const { whip } = drawShot(c, story, index, Math.min(local, n[index] + 24), n[index]);
    if (whip > 0.03) {
      copy ??= Object.assign(document.createElement("canvas"), { width: el.width, height: el.height });
      copy.getContext("2d")!.drawImage(el, 0, 0); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = `blur(${whip * 16}px)`; c.drawImage(copy, 0, 0); c.restore();
    }
    if (!bare) overlay(c, story, index, local, n[index], ending);
    continueRender(h);
  });
  return <canvas ref={ref} width={1080} height={1920} style={{ width: 1080, height: 1920 }} />;
};

export const DuelStory: React.FC<{ story: Story; bare?: boolean; audioOnly?: boolean }> = ({ story, bare, audioOnly }) => {
  const n = useMemo(() => frameCounts(story), [story]);
  const starts = useMemo(() => n.reduce<number[]>((a, _, i) => [...a, i ? a[i - 1] + n[i - 1] : 0], []), [n]);
  // every font file the story needs is loaded before the first frame: a subset that arrives late would change the letters
  const [ready, setReady] = useState(false), [font] = useState(() => delayRender("duel fonts"));
  useLayoutEffect(() => {
    const text = [...new Set("ABCabc0123?!" + JSON.stringify(story) + Object.values(castOf(story)).map((d) => (d.land ? d.land.vi + d.land.en : "")).join(""))].join("");
    Promise.all(["700", "900"].map((w) => document.fonts.load(`${w} 60px Inter`, text))).finally(() => { setReady(true); continueRender(font); });
  }, [story, font]);
  if (!ready && !audioOnly) return <AbsoluteFill style={{ background: "#05040a" }} />;
  return (
    <AbsoluteFill style={{ background: "#05040a" }}>
      {audioOnly ? null : <Picture story={story} n={n} bare={bare} />}
      {story.shots.map((x, i) => { const ws = wordStarts(x); return (
        <React.Fragment key={i}>
          {x.narration?.file ? <Sequence from={starts[i]} durationInFrames={n[i] + 6} layout="none"><Audio src={staticFile(x.narration.file)} /></Sequence> : null}
          {(x.sfx ?? []).map((q, k) => <Sequence key={k} from={starts[i] + Math.round((q.word !== undefined ? ws[q.word] ?? 0 : 0) * FPS)} durationInFrames={75} layout="none"><Audio src={staticFile(`duel/${q.name}.mp3`)} volume={q.volume ?? 0.35} /></Sequence>)}
        </React.Fragment>); })}
      {(story.music ?? []).map((m, i) => { const a = starts[m.from ?? 0], z = m.to !== undefined && m.to < n.length - 1 ? starts[m.to + 1] : starts[n.length - 1] + n[n.length - 1] + 24, v = m.volume ?? 0.13; return (
        <Sequence key={i} from={a} durationInFrames={z - a} layout="none"><Audio loop src={staticFile(m.file)} volume={(f) => v * Math.min(1, f / 8 + 0.15, Math.max(0, (z - a - f) / 14))} /></Sequence>); })}
    </AbsoluteFill>
  );
};
