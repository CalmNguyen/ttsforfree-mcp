// The film (picture on one canvas, every line and sound its own audio track), and two pictures to work with: "sheet" = frames of every shot, "cast" = everybody to choose from.
import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig, type CalculateMetadataFunction } from "remotion";
import "@fontsource/baloo-2/800.css";
import { BEASTS, beast, type BeastId } from "./animals";
import { FONT } from "./captions";
import { CAST } from "./cast";
import { canvas } from "./kit";
import { FACES, REST, faults, headOf, lit, person, sizeOf } from "./person";
import { PLACES, type Place, type PlaceId } from "./places";
import { drawFrame, type Show } from "./stage";
import { soundsOf } from "./sound";
import { FPS, cutList, problems, totalSeconds } from "./timing";
import type { Story, Voices } from "./types";

export type FilmProps = { story: Story; lang: string; voices?: Voices; captions?: boolean };
/** the clips made by scripts/audio.mjs; without them the film runs silently at the speed the words would take */
const voicesOf = async (p: FilmProps): Promise<Voices> => { try { const r = await fetch(staticFile(`tale/voice/${p.story.id}-${p.lang}/voice.json`)); return r.ok ? await r.json() : {}; } catch { return {}; } };
export const filmMeta: CalculateMetadataFunction<FilmProps> = async ({ props }) => { const voices = props.voices ?? (await voicesOf(props)); return { props: { ...props, voices }, durationInFrames: Math.max(1, Math.round(totalSeconds(cutList(props.story, props.lang, voices)) * FPS)) }; };

/** every letter the film needs is loaded before the first frame */
function useFont(text: string) {
  const [ready, set] = useState(false), [h] = useState(() => delayRender("tale fonts")); useLayoutEffect(() => { document.fonts.load("800 60px 'Baloo 2'", [...new Set(`ABCabc0123?!${text}`)].join("")).finally(() => { set(true); continueRender(h); }); }, [h, text]); return ready;
}
const Picture: React.FC<{ show: Show; captions?: boolean }> = ({ show, captions }) => {
  const frame = useCurrentFrame(), { width: w, height: h } = useVideoConfig(), ref = useRef<HTMLCanvasElement>(null); useLayoutEffect(() => { drawFrame(ref.current!.getContext("2d")!, { w, h }, show, frame, { captions }); }); return <canvas ref={ref} width={w} height={h} />;
};
export const Film: React.FC<FilmProps> = ({ story, lang, voices, captions }) => {
  const ready = useFont(JSON.stringify(story)), show = useMemo<Show>(() => ({ story, lang, cuts: cutList(story, lang, voices) }), [story, lang, voices]), plays = useMemo(() => soundsOf(story, show.cuts), [story, show]), F = (s: number) => Math.round(s * FPS);
  return (
    <AbsoluteFill style={{ background: "#1a0a1c" }}>
      {ready ? <Picture show={show} captions={captions} /> : null}
      {show.cuts.flatMap((c, i) => c.lines.map((l, j) => (l.clip ? <Sequence key={`${i}.${j}`} from={F(c.from + l.at)} durationInFrames={Math.max(1, F(l.clip.seconds) + 4)} layout="none"><Audio src={staticFile(l.clip.file)} /></Sequence> : null)))}
      {plays.map((p, i) => { const n = Math.max(2, F(p.seconds)), soft = p.fade ? 9 : 2; return <Sequence key={i} from={F(p.from)} durationInFrames={n} layout="none"><Audio loop={p.loop} src={staticFile(`tale/${p.name}.mp3`)} volume={p.loop ? (f) => p.volume * Math.max(0, Math.min(1, (f + 1) / soft, (n - f) / soft)) : p.volume} /></Sequence>; })}
    </AbsoluteFill>
  );
};

// ---- the whole film on one picture: look at it before rendering ----
export type SheetProps = FilmProps & { at?: number[]; tall?: boolean; cols?: number; shots?: number[] };
const cells = (p: SheetProps) => { const at = p.at ?? [0.2, 0.75], n = (p.shots?.length ?? p.story.shots.length) * at.length, cols = p.cols ?? (p.tall ? 6 : 4), w = p.tall ? 324 : 576, h = p.tall ? 576 : 324; return { at, cols, w, h, width: cols * w, height: Math.ceil(n / cols) * h }; };
export const sheetMeta: CalculateMetadataFunction<SheetProps> = async ({ props }) => { const { width, height } = cells(props); return { props: { ...props, voices: props.voices ?? (await voicesOf(props)) }, width, height }; };
export const FilmSheet: React.FC<SheetProps> = (props) => {
  const ready = useFont(JSON.stringify(props.story)), { at, cols, w, h, width, height } = cells(props), key = JSON.stringify(props);
  const draw = useCallback((el: HTMLCanvasElement | null) => {
    const c = el?.getContext("2d"); if (!c) return; const p = JSON.parse(key) as SheetProps, cuts = cutList(p.story, p.lang, p.voices), show: Show = { story: p.story, lang: p.lang, cuts }, cv = canvas(w * 2, h * 2), g = cv.getContext("2d")!; let n = 0; soundsOf(p.story, cuts);
    const loose = [...problems];
    cuts.forEach((cut, i) => { if (p.shots && !p.shots.includes(i + 1)) return; for (const u of at) { faults.length = 0; problems.clear(); const t = cut.from + Math.min(cut.seconds - 0.05, cut.seconds * u); drawFrame(g, { w: w * 2, h: h * 2 }, show, Math.round(t * FPS)); const x = (n % cols) * w, y = Math.floor(n / cols) * h, bad = [...new Set([...faults, ...problems])]; n++; c.drawImage(cv, x, y, w - 4, h - 4); const put = (s: string, py: number, col: string, size = 20) => { c.font = `800 ${size}px ${FONT}`; const tw = c.measureText(s).width; c.fillStyle = col; c.fillRect(x + 4, y + py, tw + 12, size + 6); c.fillStyle = "#fff"; c.textBaseline = "top"; c.fillText(s, x + 10, y + py + 4); }; put(`${i + 1} · ${(t - cut.from).toFixed(1)}/${cut.seconds.toFixed(1)} s`, 4, "#000000aa", 16); bad.forEach((b, k) => put(b, 28 + k * 24, "#c0182c", 15)); } });
    if (loose.length) { c.font = `800 22px ${FONT}`; c.fillStyle = "#c0182c"; c.fillRect(0, height - 30 * loose.length, width, 30 * loose.length); c.fillStyle = "#fff"; c.textBaseline = "top"; loose.forEach((b, k) => c.fillText(b, 10, height - 30 * (loose.length - k) + 5)); }
  }, [key, at, cols, w, h, width, height]);
  return <AbsoluteFill style={{ background: "#120a14" }}>{ready ? <canvas ref={draw} width={width} height={height} /> : null}</AbsoluteFill>;
};

// ---- everybody, with the ids for story.json ----
const CW = 190, CH = 300, PER = 10, ids = [...Object.keys(CAST), ...Object.keys(BEASTS)], PW = 475, PH = 290;
export const CAST_SIZE = { width: CW * PER, height: Math.ceil(ids.length / PER) * CH + Math.ceil(Object.keys(PLACES).length / 4) * PH };
export const CastSheet: React.FC = () => {
  const ready = useFont("áàảãạăắằẳẵặâấầẩẫậđéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵ");
  const draw = useCallback((el: HTMLCanvasElement | null) => {
    const c = el?.getContext("2d"); if (!c) return; const li = PLACES.village.light("day"), put = (s: string, x: number, y: number, size: number, col: string, max: number) => { c.font = `800 ${size}px ${FONT}`; const w = c.measureText(s).width; c.font = `800 ${Math.min(size, (size * max) / w)}px ${FONT}`; c.textAlign = "center"; c.lineJoin = "round"; c.lineWidth = 5; c.strokeStyle = "#2a0e26"; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); };
    ids.forEach((id, i) => { const x = (i % PER) * CW, y = Math.floor(i / PER) * CH; c.save(); c.beginPath(); c.rect(x, y, CW, CH); c.clip(); c.fillStyle = (i + Math.floor(i / PER)) % 2 ? "#8a7898" : "#97859f"; c.fillRect(x, y, CW, CH); let name = "";
      if (id in BEASTS) { const b = BEASTS[id as BeastId], big = Math.max(b.k, 0.62), k = 0.36 / big; name = b.name.en; lit(c, { x: x + CW / 2, y: y + 236, k: b.k * k, wide: 900, tall: 900 }, li, (g) => beast(g, id as BeastId, { gait: 0, face: FACES.smile, talk: 0, blink: 0, nod: 0, bob: 0, t: 1, sit: 0, down: 0, fly: 0, wag: 1 })); }
      else { const p = CAST[id as keyof typeof CAST]; name = p.name?.en ?? id; const q = { ...REST, face: FACES.smile }, top = -headOf(p, q)[1] * sizeOf(p) + 130; person(c, p, q, { x: x + CW / 2, y: y + 240, k: Math.min(0.5, 214 / top) }, li); }
      c.restore(); put(id, x + CW / 2, y + 266, 21, "#ffd84a", CW - 12); put(name, x + CW / 2, y + 287, 15, "#fff", CW - 12); });
    const y0 = Math.ceil(ids.length / PER) * CH, cv = canvas(1920, 1080), g = cv.getContext("2d")!; (Object.entries(PLACES) as [PlaceId, Place][]).forEach(([id, pl], i) => { const x = (i % 4) * PW, y = y0 + Math.floor(i / 4) * PH; g.setTransform(1, 0, 0, 1, 0, 0); pl.back(g, { x: 960, y: 540, z: 1 }, "day", 1); pl.front?.(g, { x: 960, y: 540, z: 1 }, "day", 1); c.drawImage(cv, x + 2, y + 2, PW - 4, PH - 22); put(`${id} · ${pl.name.en}`, x + PW / 2, y + PH - 28, 22, "#ffd84a", PW - 20); });
  }, []);
  return <AbsoluteFill style={{ background: "#2a0e26" }}>{ready ? <canvas ref={draw} width={CAST_SIZE.width} height={CAST_SIZE.height} /> : null}</AbsoluteFill>;
};
