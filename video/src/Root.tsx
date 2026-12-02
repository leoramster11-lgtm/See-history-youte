import React from "react";
import { Composition } from "remotion";
import { ClipA } from "./clips/ClipA";
import { ClipB } from "./clips/ClipB";
import { ClipC } from "./clips/ClipC";
import { ClipD } from "./clips/ClipD";
import { ClipE } from "./clips/ClipE";
import { Remake } from "./remake/Remake";
import { RichShort, RS_DURATION } from "./shorts/RichShort";
import { RichDad, RD_DURATION } from "./books/RichDad";

const common = { fps: 60, width: 1920, height: 1080, durationInFrames: 600 };
export const Root: React.FC = () => (
  <>
    <Composition id="A-Surface-Dive" component={ClipA} {...common} />
    <Composition id="B-Abyss" component={ClipB} {...common} />
    <Composition id="C-Everest" component={ClipC} {...common} />
    <Composition id="D-Sonar-1960" component={ClipD} {...common} />
    <Composition id="E-Last-Dive" component={ClipE} {...common} />
    <Composition id="RS-RichShort" component={RichShort} fps={60} width={1080} height={1920} durationInFrames={RS_DURATION} />
    <Composition id="R-Remake" component={Remake} {...common} durationInFrames={650} />
    <Composition id="RD-RichDad" component={RichDad} {...common} durationInFrames={RD_DURATION} />
  </>
);
