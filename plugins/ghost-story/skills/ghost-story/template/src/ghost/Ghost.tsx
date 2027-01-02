// The ghost story as a film (one canvas; every line and every sound its own audio track), and all its shots on one picture to look at first.
import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig, type CalculateMetadataFunction } from "remotion";
import "@fontsource/noto-serif/600.css";
import "@fontsource/noto-serif/800.css";
import { canvas } from "./kit";
import { CAST } from "../tale/cast";
import { FACES, REST, headOf, person, sizeOf } from "../tale/person";
import { soundsOf, volumeAt } from "./sound";
import { PLACES } from "./places";
import { drawFrame, type Show } from "./stage";
import { FPS, cutList, problems, totalSeconds } from "../tale/timing";
import type { Story as TaleStory, Voices } from "../tale/types";
import type { Story } from "./types";
export type FilmProps = { story: Story; lang: string; voices?: Voices; captions?: boolean };
const cutsOf = (p: FilmProps) => cutList(p.story as unknown as TaleStory, p.lang, p.voices), voicesOf = async (p: FilmProps): Promise<Voices> => { try { const r = await fetch(staticFile(`tale/voice/${p.story.id}-${p.lang}/voice.json`)); return r.ok ? await r.json() : {}; } catch { return {}; } };
export const filmMeta: CalculateMetadataFunction<FilmProps> = async ({ props }) => { const voices = props.voices ?? (await voicesOf(props)); return { props: { ...props, voices }, durationInFrames: Math.max(1, Math.round(totalSeconds(cutsOf({ ...props, voices })) * FPS)) }; };
function useFont(text: string) { const [ready, set] = useState(false), [h] = useState(() => delayRender("ghost fonts")); useLayoutEffect(() => { const s = [...new Set(`ABCabc0123?!…${text}`)].join(""); Promise.all([600, 800].map((w) => document.fonts.load(`${w} 60px 'Noto Serif'`, s))).finally(() => { set(true); continueRender(h); }); }, [h, text]); return ready; }
const Picture: React.FC<{ show: Show; captions?: boolean }> = ({ show, captions }) => { const frame = useCurrentFrame(), { width: w, height: h } = useVideoConfig(), ref = useRef<HTMLCanvasElement>(null); useLayoutEffect(() => { drawFrame(ref.current!.getContext("2d")!, { w, h }, show, frame, { captions }); }); return <canvas ref={ref} width={w} height={h} />; };
export const Film: React.FC<FilmProps> = ({ story, lang, voices, captions }) => {
  const ready = useFont(JSON.stringify(story)), show = useMemo<Show>(() => ({ story, lang, cuts: cutsOf({ story, lang, voices }) }), [story, lang, voices]), plays = useMemo(() => soundsOf(story, show.cuts), [story, show]), F = (s: number) => Math.round(s * FPS);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {ready ? <Picture show={show} captions={captions} /> : null}
      {show.cuts.flatMap((c, i) => c.lines.map((l, j) => (l.clip ? <Sequence key={`${i}.${j}`} from={F(c.from + l.at)} durationInFrames={Math.max(1, F(l.clip.seconds) + 4)} layout="none"><Audio src={staticFile(l.clip.file)} /></Sequence> : null)))}
      {plays.map((p, i) => <Sequence key={i} from={F(p.from)} durationInFrames={Math.max(2, F(p.seconds))} layout="none"><Audio loop={p.loop} loopVolumeCurveBehavior="extend" src={staticFile(`ghost/${p.name}.mp3`)} volume={(f) => volumeAt(p, f / FPS)} /></Sequence>)}
    </AbsoluteFill>
  );
};
export type SheetProps = FilmProps & { at?: number[]; tall?: boolean; cols?: number; shots?: number[] };
const cells = (p: SheetProps) => { const at = p.at ?? [0.3, 0.85], n = (p.shots?.length ?? p.story.shots.length) * at.length, cols = p.cols ?? (p.tall ? 6 : 4), w = p.tall ? 324 : 576, h = p.tall ? 576 : 324; return { at, cols, w, h, width: cols * w, height: Math.ceil(n / cols) * h }; };
export const sheetMeta: CalculateMetadataFunction<SheetProps> = async ({ props }) => { const { width, height } = cells(props); return { props: { ...props, voices: props.voices ?? (await voicesOf(props)) }, width, height }; };
export const FilmSheet: React.FC<SheetProps> = (props) => {
  const ready = useFont(JSON.stringify(props.story)), { at, cols, w, h, width, height } = cells(props), key = JSON.stringify(props);
  const draw = useCallback((el: HTMLCanvasElement | null) => {
    const c = el?.getContext("2d"); if (!c) return; const p = JSON.parse(key) as SheetProps, cuts = cutsOf(p), show: Show = { story: p.story, lang: p.lang, cuts }, cv = canvas(w * 2, h * 2), g = cv.getContext("2d")!; let n = 0; soundsOf(p.story, cuts);
    cuts.forEach((cut, i) => { if (p.shots && !p.shots.includes(i + 1)) return; for (const u of at) { const t = cut.from + Math.min(cut.seconds - 0.05, cut.seconds * u); drawFrame(g, { w: w * 2, h: h * 2 }, show, Math.round(t * FPS)); const x = (n % cols) * w, y = Math.floor(n / cols) * h; n++; c.drawImage(cv, x, y, w - 4, h - 4); c.font = "600 16px 'Noto Serif'"; c.fillStyle = "#fff"; c.fillText(`${i + 1} · ${(t - cut.from).toFixed(1)}/${cut.seconds.toFixed(1)} s`, x + 8, y + 20); } });
    [...problems].forEach((b, k) => { c.font = "800 20px 'Noto Serif'"; c.fillStyle = "#c0182c"; c.fillRect(0, k * 28, width, 28); c.fillStyle = "#fff"; c.fillText(b, 10, k * 28 + 21); });
  }, [key, at, cols, w, h, width]);
  return <AbsoluteFill style={{ background: "#000" }}>{ready ? <canvas ref={draw} width={width} height={height} /> : null}</AbsoluteFill>;
};

/** every place with a figure in it, to choose from */
const PIDS = Object.keys(PLACES).filter((id) => id !== "black"), PW = 640, PH = 360;
export const PLACES_SIZE = { width: 3 * PW, height: Math.ceil(PIDS.length / 3) * PH };
export const PlacesSheet: React.FC = () => {
  const ready = useFont(PIDS.join("")), draw = useCallback((el: HTMLCanvasElement | null) => { const c = el?.getContext("2d"); if (!c) return; const cv = canvas(PW * 2, PH * 2), g = cv.getContext("2d")!;
    PIDS.forEach((id, i) => { const p = PLACES[id], story = { id: "places", title: "", voices: { en: {} }, cast: {}, shots: [{ place: id, hold: 4, cam: [0, 0, 1], to: [0, 0, 1], ...(p.floor ? { actors: [{ id: "granny", at: [-160, 0], size: 0.74 }], lamps: [{ at: [-330, p.floor - 60], size: 34 }] } : {}) }] } as unknown as Story; drawFrame(g, { w: PW * 2, h: PH * 2 }, { story, lang: "en", cuts: cutsOf({ story, lang: "en" }) }, 60); const x = (i % 3) * PW, y = Math.floor(i / 3) * PH; c.drawImage(cv, x, y, PW - 6, PH - 6); c.font = "600 22px 'Noto Serif'"; c.fillStyle = "#f2ead0"; c.fillText(id, x + 14, y + 32); }); }, []);
  return <AbsoluteFill style={{ background: "#000" }}>{ready ? <canvas ref={draw} width={PLACES_SIZE.width} height={PLACES_SIZE.height} /> : null}</AbsoluteFill>;
};

/** everybody who can play, by lamplight */
const WHO = Object.keys(CAST) as (keyof typeof CAST)[], CW = 190, CH = 270;
export const CAST_SIZE = { width: 10 * CW, height: Math.ceil(WHO.length / 10) * CH };
export const CastSheet: React.FC = () => {
  const ready = useFont(WHO.join("")), draw = useCallback((el: HTMLCanvasElement | null) => { const c = el?.getContext("2d"); if (!c) return;
    WHO.forEach((id, i) => { const p = CAST[id], x = (i % 10) * CW, y = Math.floor(i / 10) * CH, q = { ...REST, face: FACES.calm }, top = -headOf(p, q)[1] * sizeOf(p) + 130; c.save(); c.beginPath(); c.rect(x, y, CW, CH); c.clip(); c.fillStyle = (i + Math.floor(i / 10)) % 2 ? "#22343a" : "#1b2a30"; c.fillRect(x, y, CW, CH); person(c, p, q, { x: x + CW / 2, y: y + 228, k: Math.min(0.48, 205 / top) }, { from: [-0.6, -0.5], warm: "#ffb060", cool: "#050a12", rim: "#ffb872", rimW: 4, amount: 0.25 }); c.restore(); c.font = "600 21px 'Noto Serif'"; c.textAlign = "center"; c.fillStyle = "#f2ead0"; c.fillText(id, x + CW / 2, y + 256); }); }, []);
  return <AbsoluteFill style={{ background: "#0b1216" }}>{ready ? <canvas ref={draw} width={CAST_SIZE.width} height={CAST_SIZE.height} /> : null}</AbsoluteFill>;
};
