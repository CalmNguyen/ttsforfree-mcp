import React from "react";
import { Composition } from "remotion";
import { BlockyStory, storyFrames } from "./blocky/BlockyStory";
import type { BlockyStory as Story } from "./blocky/types";
import storyJson from "../story.json";

const story = storyJson as unknown as Story;

// Two compositions read story.json (edit the JSON, not the code): "story" = final, "draft" = 3D drawn at half size, much faster.
export const Root: React.FC = () => (
  <>
    {["story", "draft"].map((id) => (
      <Composition
        key={id}
        id={id}
        component={BlockyStory}
        durationInFrames={storyFrames(story)}
        fps={30}
        width={story.width ?? 1080}
        height={story.height ?? 1920}
        defaultProps={{ story, draft: id === "draft" }}
      />
    ))}
  </>
);
