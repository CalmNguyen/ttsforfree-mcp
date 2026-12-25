import React from "react";
import { Composition } from "remotion";
import { Film } from "./engine/Film";
import { filmFrames, FPS, type Cut, type FilmData } from "./engine/film";

// Every data/<id>.json (written by scripts/audio.mjs) becomes two compositions: "<id>" and "<id>-draft".
// Its pictures come from src/shots/<shots>.ts, so the same shots can carry a story in several languages.
declare const require: { context(dir: string, deep: boolean, files: RegExp): Ctx };
type Ctx = { keys(): string[]; (k: string): unknown };
const load = (c: Ctx) => c.keys().map((k) => [k.replace(/^\.\/|\.\w+$/g, ""), c(k)] as const);
const films = load(require.context("../data", false, /\.json$/)).map(([, d]) => ((d as { default?: FilmData }).default ?? d) as FilmData);
const shots = Object.fromEntries(load(require.context("./shots", false, /\.ts$/)).map(([k, m]) => [k, (m as { default: Cut[] }).default]));

const FilmOf: React.FC<{ data: FilmData; draft: boolean; bare?: boolean }> = ({ data, ...rest }) => {
  if (!shots[data.shots]) throw new Error(`src/shots/${data.shots}.ts is missing`);
  return <Film data={data} cuts={shots[data.shots]} {...rest} />;
};

export const Root: React.FC = () => (
  <>
    {films.flatMap((data) => [false, true].map((draft) => (
      <Composition key={data.id + draft} id={data.id + (draft ? "-draft" : "")} component={FilmOf} durationInFrames={filmFrames(data)} fps={FPS} width={1080} height={1920} defaultProps={{ data, draft, bare: false }} />
    )))}
  </>
);
