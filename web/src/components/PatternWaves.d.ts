import type { CSSProperties, ReactElement } from "react";

type Pattern = "dot" | "square" | "plus" | "line" | "glyph";
type Wave = "silk" | "swell" | "ripple";
type Fade = "none" | "edges" | "center" | "bottom" | "top";

interface PatternWavesProps {
  pattern?: Pattern;
  wave?: Wave;
  spacing?: number;
  markSize?: number;
  depth?: number;
  speed?: number;
  color?: string;
  backgroundColor?: string;
  opacity?: number;
  fade?: Fade;
  fadeSize?: number;
  interactive?: boolean;
  intro?: boolean;
  className?: string;
  style?: CSSProperties;
}

declare function PatternWaves(props: PatternWavesProps): ReactElement;

export default PatternWaves;
