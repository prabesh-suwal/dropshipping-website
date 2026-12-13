import { cn } from "@/lib/cn";

/**
 * The still version of the globe: what shows while the 3D loads, and the
 * whole thing for devices that should not run it. Pure SVG, no assets.
 */
export function GlobePoster({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 400 400"
      aria-hidden
      className={cn("size-full", className)}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <radialGradient id="poster-body" cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#1c5a7a" />
          <stop offset="55%" stopColor="#0a3345" />
          <stop offset="100%" stopColor="#04202c" />
        </radialGradient>
        <radialGradient id="poster-glow" cx="50%" cy="50%" r="50%">
          <stop offset="78%" stopColor="#5cb8ee" stopOpacity="0" />
          <stop offset="92%" stopColor="#5cb8ee" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#5cb8ee" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="200" r="190" fill="url(#poster-glow)" />
      <circle cx="200" cy="200" r="150" fill="url(#poster-body)" />
      <g fill="none" stroke="#5cb8ee" strokeOpacity="0.35" strokeWidth="1">
        <ellipse cx="200" cy="200" rx="150" ry="52" />
        <ellipse cx="200" cy="200" rx="150" ry="104" />
        <ellipse cx="200" cy="200" rx="52" ry="150" />
        <ellipse cx="200" cy="200" rx="104" ry="150" />
      </g>
      <g fill="none" stroke="#eaf6ff" strokeOpacity="0.75" strokeWidth="1.6" strokeLinecap="round">
        <path d="M 250 150 Q 215 70 130 96" />
        <path d="M 250 150 Q 300 120 322 190" strokeOpacity="0.45" />
        <path d="M 250 150 Q 240 240 170 282" strokeOpacity="0.45" />
      </g>
      <circle cx="250" cy="150" r="5" fill="#eaf6ff" />
      <circle cx="130" cy="96" r="3.5" fill="#eaf6ff" />
      <circle cx="322" cy="190" r="3.5" fill="#eaf6ff" />
      <circle cx="170" cy="282" r="3.5" fill="#eaf6ff" />
    </svg>
  );
}
