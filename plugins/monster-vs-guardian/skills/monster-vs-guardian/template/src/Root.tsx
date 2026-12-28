import React from "react";
import { Composition } from "remotion";
import { CastSheet, sheetSize } from "./duel/CastSheet";
import { DuelStory, duelFrames } from "./duel/DuelStory";
import type { DuelStory as Story } from "./duel/types";
import storyJson from "../story.json";

const story = storyJson as unknown as Story;

// "story" reads story.json (add --scale=0.5 for a quick draft); "cast" is a picture of the characters to choose from.
export const Root: React.FC = () => (
  <>
    <Composition id="story" component={DuelStory} durationInFrames={duelFrames(story)} fps={30} width={1080} height={1920} defaultProps={{ story }} />
    <Composition id="cast" component={CastSheet} durationInFrames={1} fps={30} width={1800} height={1920} defaultProps={{}} calculateMetadata={({ props }) => sheetSize(props)} />
  </>
);
