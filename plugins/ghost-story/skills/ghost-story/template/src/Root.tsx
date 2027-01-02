import React from "react";
import { Composition, Still } from "remotion";
import { CAST_SIZE, CastSheet, Film, FilmSheet, PLACES_SIZE, PlacesSheet, filmMeta, sheetMeta } from "./ghost/Ghost";
import type { Story } from "./ghost/types";
import storyJson from "../story.json";

const story = storyJson as unknown as Story;

// Every language in story.voices gets: "<lang>" (16:9), "<lang>-tall" (9:16) and "<lang>-sheet" (frames of all shots on one picture).
export const Root: React.FC = () => (
  <>
    <Still id="places" component={PlacesSheet} width={PLACES_SIZE.width} height={PLACES_SIZE.height} />
    <Still id="cast" component={CastSheet} width={CAST_SIZE.width} height={CAST_SIZE.height} />
    {Object.keys(story.voices).map((lang) => (
      <React.Fragment key={lang}>
        <Composition id={lang} component={Film} fps={30} width={1920} height={1080} durationInFrames={1} defaultProps={{ story, lang }} calculateMetadata={filmMeta} />
        <Composition id={`${lang}-tall`} component={Film} fps={30} width={1080} height={1920} durationInFrames={1} defaultProps={{ story, lang }} calculateMetadata={filmMeta} />
        <Composition id={`${lang}-sheet`} component={FilmSheet} fps={30} width={2304} height={324} durationInFrames={1} defaultProps={{ story, lang }} calculateMetadata={sheetMeta} />
      </React.Fragment>
    ))}
  </>
);
