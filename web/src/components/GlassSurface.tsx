import type { CSSProperties, HTMLAttributes } from "react";

type GlassSurfaceStyle = CSSProperties & {
  [key: `--${string}`]: string | number | undefined;
};

interface GlassSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  backgroundOpacity?: number;
  blur?: number;
  saturation?: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function GlassSurface({
  children,
  width = "100%",
  height = "auto",
  borderRadius = 30,
  backgroundOpacity = 0.28,
  blur = 16,
  saturation = 1.15,
  className = "",
  style,
  ...rest
}: GlassSurfaceProps) {
  const surfaceStyle: GlassSurfaceStyle = {
    width: typeof width === "number" ? `${width}px` : width,
    height: typeof height === "number" ? `${height}px` : height,
    "--glass-surface-radius": `${Math.max(0, borderRadius)}px`,
    "--glass-surface-fill": `${clamp(backgroundOpacity, 0, 1) * 100}%`,
    "--glass-surface-blur": `${Math.max(0, blur)}px`,
    "--glass-surface-saturation": Math.max(0, saturation),
    ...style,
  };

  return (
    <div {...rest} className={`glass-surface ${className}`.trim()} style={surfaceStyle}>
      <div className="glass-surface__content">{children}</div>
    </div>
  );
}
