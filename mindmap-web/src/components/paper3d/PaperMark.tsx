import type { SVGProps } from "react";

interface PaperMarkProps extends SVGProps<SVGSVGElement> {
  size?: number;
  accentCenter?: boolean;
}

/**
 * Minimal geometric hexagonal molecule mark matching the approved
 * "Paper -> Thought" editorial header. Self-hosted inline SVG, zero WebGL overhead.
 */
export function PaperMark({
  size = 26,
  accentCenter = false,
  className = "",
  ...rest
}: PaperMarkProps) {
  // Regular hexagon centered at (16, 16) with radius 11.5
  const cx = 16;
  const cy = 16;
  const pts = [
    [16, 4.5],
    [25.96, 10.25],
    [25.96, 21.75],
    [16, 27.5],
    [6.04, 21.75],
    [6.04, 10.25],
  ] as const;

  const polygonPoints = pts.map(([x, y]) => `${x},${y}`).join(" ");

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      {...rest}
    >
      <polygon
        points={polygonPoints}
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
        opacity="0.78"
      />
      {pts.map(([x, y], idx) => (
        <line
          key={`spoke-${idx}`}
          x1={cx}
          y1={cy}
          x2={x}
          y2={y}
          stroke="currentColor"
          strokeWidth="1.15"
          opacity="0.58"
        />
      ))}
      {/* Cross chords for subtle 3D polyhedral depth */}
      <line
        x1={pts[0][0]}
        y1={pts[0][1]}
        x2={pts[2][0]}
        y2={pts[2][1]}
        stroke="currentColor"
        strokeWidth="0.9"
        opacity="0.28"
      />
      <line
        x1={pts[5][0]}
        y1={pts[5][1]}
        x2={pts[3][0]}
        y2={pts[3][1]}
        stroke="currentColor"
        strokeWidth="0.9"
        opacity="0.28"
      />
      {pts.map(([x, y], idx) => (
        <circle
          key={`node-${idx}`}
          cx={x}
          cy={y}
          r="2.05"
          fill="currentColor"
        />
      ))}
      <circle
        cx={cx}
        cy={cy}
        r="2.55"
        fill={accentCenter ? "#D9432B" : "currentColor"}
      />
    </svg>
  );
}

export default PaperMark;
