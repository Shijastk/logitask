import * as React from "react";
import { cn } from "@/shared/lib/utils";

interface SparklineProps {
  data: number[];
  /** Stroke/fill colour — any CSS colour or var. Defaults to the primary hue. */
  color?: string;
  className?: string;
  strokeWidth?: number;
}

/**
 * A dependency-free SVG sparkline. Uses a non-scaling stroke so the line stays
 * crisp at any width, and a soft gradient fill for depth. Sized via `className`
 * (height) — width fills its container.
 */
export function Sparkline({
  data,
  color = "var(--primary)",
  className,
  strokeWidth = 2.5,
}: SparklineProps) {
  const gradientId = React.useId();
  const W = 100;
  const H = 32;
  const PAD = 3;

  if (data.length < 2) {
    return (
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className={cn("w-full", className)}
        aria-hidden="true"
      >
        <line
          x1={0}
          y1={H / 2}
          x2={W}
          y2={H / 2}
          stroke={color}
          strokeOpacity={0.3}
          strokeWidth={strokeWidth}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    );
  }

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const step = W / (data.length - 1);

  const points = data.map((value, i) => {
    const x = i * step;
    const y = H - PAD - ((value - min) / range) * (H - PAD * 2);
    return [x, y] as const;
  });

  const line = points.map(([x, y]) => `${x},${y}`).join(" ");
  const area = `${line} ${W},${H} 0,${H}`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className={cn("w-full overflow-visible", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.22} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${gradientId})`} />
      <polyline
        points={line}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
