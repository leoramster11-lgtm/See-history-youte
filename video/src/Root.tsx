import React from "react";
import { Composition } from "remotion";
import { ClipA } from "./clips/ClipA";
import { ClipB } from "./clips/ClipB";
import { ClipC } from "./clips/ClipC";
import { ClipD } from "./clips/ClipD";
import { ClipE } from "./clips/ClipE";
import { Movie, MOVIE_SECONDS, PreviewSheet, SHOT_COUNT } from "./movie/Movie";

const common = { fps: 60, width: 1920, height: 1080, durationInFrames: 600 };
export const Root: React.FC = () => (
  <>
    <Composition id="A-Surface-Dive" component={ClipA} {...common} />
    <Composition id="B-Abyss" component={ClipB} {...common} />
    <Composition id="C-Everest" component={ClipC} {...common} />
    <Composition id="D-Sonar-1960" component={ClipD} {...common} />
    <Composition id="E-Last-Dive" component={ClipE} {...common} />
    <Composition id="Mariana" component={Movie} fps={60} width={1920} height={1080} durationInFrames={Math.ceil(MOVIE_SECONDS * 60)} />
    <Composition id="Preview" component={PreviewSheet} fps={60} width={1920} height={1080} durationInFrames={SHOT_COUNT} />
  </>
);
