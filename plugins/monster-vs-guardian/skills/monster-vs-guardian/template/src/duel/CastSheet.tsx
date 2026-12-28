// A picture of chosen characters with their ids, to pick a cast before writing the script:
//   npx remotion still src/index.ts cast out/cast.png --props='{"region":"thailand"}'   or   --props='{"ids":["krasue","giong"]}'
import React, { useCallback } from "react";
import { AbsoluteFill } from "remotion";
import { CAST } from "./cast";
import { glow } from "./draw";
import { mirror, pose } from "./poses";
import { headAt, puppet } from "./puppet";

const TALL = ["crest", "spire", "tophat", "kabuto", "crown", "witch", "feathers", "plumes"];
const CW = 300, CH = 480, COLS = 6;
export type CastSheetProps = { ids?: string[]; region?: string };
export const sheetIds = ({ ids, region }: CastSheetProps) => (ids?.length ? ids.filter((k) => CAST[k]) : Object.keys(CAST).filter((k) => CAST[k].land && (!region || CAST[k].region === region)));
export const sheetSize = (p: CastSheetProps) => ({ width: COLS * CW, height: Math.max(1, Math.ceil(sheetIds(p).length / COLS)) * CH });

export const CastSheet: React.FC<CastSheetProps> = (props) => {
  const ids = sheetIds(props), { width, height } = sheetSize(props), key = ids.join();
  const draw = useCallback((el: HTMLCanvasElement | null) => {
    const c = el?.getContext("2d"); if (!c) return;
    key.split(",").filter(Boolean).forEach((id, i) => {
      const d = CAST[id], hot = d.side === "hunter", x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH, f = i % 2 ? -0.6 : 0.6;
      c.save(); c.beginPath(); c.rect(x, y, CW, CH); c.clip(); c.fillStyle = hot ? ((i + Math.floor(i / COLS)) % 2 ? "#2a0c18" : "#33101e") : (i + Math.floor(i / COLS)) % 2 ? "#2a2010" : "#33280f"; c.fillRect(x, y, CW, CH);
      const s = Math.min(0.44 * Math.min(1.15, d.scale ?? 1), 380 / ((TALL.includes(d.hat?.style ?? "") || d.horns || d.hair?.style === "flame" ? 330 : 190) - headAt(d)[1])) * (d.form === "beast" ? 0.86 : 1), p = pose(hot ? "claws" : "idle", 0.9);
      c.translate(x + CW / 2, y + 400); glow(c, 0, -190, 220, d.aura, 0.35); c.scale(s, s); puppet(c, d, { t: 0.9, pose: f < 0 ? mirror(p) : p, expr: hot ? "grin" : "angry", face: f }); c.restore();
      c.textAlign = "center"; c.lineJoin = "round"; c.lineWidth = 7; c.strokeStyle = "#000";
      const put = (t: string, size: number, dy: number, col: string) => { c.font = `800 ${size}px Inter, Arial, sans-serif`; const w = c.measureText(t).width; c.font = `800 ${Math.min(size, (size * (CW - 20)) / w)}px Inter, Arial, sans-serif`; c.fillStyle = col; c.strokeText(t, x + CW / 2, y + dy); c.fillText(t, x + CW / 2, y + dy); };
      put(d.name.en, 22, 428, "#fff"); put(`${id}${d.land ? ` · ${d.land.en}` : ""}`, 18, 456, "#ffd23a");
    });
  }, [key]);
  return <AbsoluteFill style={{ background: "#120a14" }}><canvas ref={draw} width={width} height={height} /></AbsoluteFill>;
};
