import React from "react";
import { Audio, Sequence, staticFile } from "remotion";

// Hiệu ứng âm thanh tự tổng hợp (scripts/make-sfx.mjs → public/sfx/*.wav), không có bản quyền bên thứ ba.
export type SfxName = "whoosh" | "pop" | "punch" | "ding" | "boom" | "click" | "cash" | "drop" | "alarm";

export const Sfx: React.FC<{ name: SfxName; at: number; volume?: number }> = ({ name, at, volume = 0.4 }) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={40} layout="none">
    <Audio src={staticFile(`sfx/${name}.wav`)} volume={volume} />
  </Sequence>
);
