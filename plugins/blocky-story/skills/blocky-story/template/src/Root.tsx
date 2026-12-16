import React from "react";
import { Composition } from "remotion";
import { BlockyStory, storyFrames } from "./blocky/BlockyStory";
import type { BlockyStory as Story } from "./blocky/types";
import storyJson from "../story.json";

// One composition "story" reads story.json: edit the JSON, not the code.
const story = storyJson as unknown as Story;

export const Root: React.FC = () => (
  <Composition
    id="story"
    component={BlockyStory}
    durationInFrames={storyFrames(story)}
    fps={30}
    width={story.width ?? 1080}
    height={story.height ?? 1920}
    defaultProps={{ story }}
  />
);
