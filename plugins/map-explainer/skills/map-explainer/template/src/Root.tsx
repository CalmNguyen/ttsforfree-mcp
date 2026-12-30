import React from "react";
import { Composition } from "remotion";
import { Explainer, type ExplainerProps } from "./Explainer";

// Props come from out/props-<slug>.json (written by tools/build-story.mjs): pass them with --props.
export const RemotionRoot: React.FC = () => (
  <Composition
    id="Explainer"
    component={Explainer as unknown as React.FC<Record<string, unknown>>}
    durationInFrames={300}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{ slug: "", sections: [{ text: "", start: 0, end: 10 }], captions: [], duration: 10, audio: "narration.mp3" } as unknown as Record<string, unknown>}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil((props as unknown as ExplainerProps).duration * 30) })}
  />
);
