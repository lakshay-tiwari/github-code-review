import React from "react";
import { cn } from "@/lib/utils";

/*
 * Decorative page background for the app (dashboard + chat).
 * Layers, back to front:
 *   1. colour washes (lime/peach in light, indigo/violet in dark)
 *   2. a dot grid (light) / hairline grid (dark), faded out from the top
 *   3. "code graph" line art: a repository drawn as a constellation of
 *      files, functions and modules, with orbit rings around the core
 *   4. fine grain
 * Lines use non-scaling strokes so they stay hairline-thin at any size.
 * Purely visual: aria-hidden, pointer-events-none, motion respects
 * prefers-reduced-motion (handled globally).
 */

type Variant = "dashboard" | "chat" | "chat-empty";
type Kind = "file" | "fn" | "hub" | "core";

// Repo-graph nodes (x, y, kind) in a 1200×800 viewBox
const NODES: [number, number, Kind][] = [
  [600, 400, "core"], // 0
  [430, 250, "hub"], // 1
  [790, 270, "hub"], // 2
  [470, 580, "hub"], // 3
  [790, 560, "hub"], // 4
  [250, 150, "file"], // 5
  [330, 330, "fn"], // 6
  [560, 140, "file"], // 7
  [690, 120, "fn"], // 8
  [950, 160, "file"], // 9
  [980, 360, "fn"], // 10
  [1080, 250, "file"], // 11
  [180, 420, "file"], // 12
  [290, 600, "fn"], // 13
  [140, 690, "file"], // 14
  [600, 690, "file"], // 15
  [420, 730, "fn"], // 16
  [960, 650, "file"], // 17
  [1110, 520, "fn"], // 18
  [860, 740, "fn"], // 19
  [1100, 720, "file"], // 20
  [90, 260, "fn"], // 21
  [380, 60, "fn"], // 22
  [1150, 90, "fn"], // 23
];

const EDGES: [number, number][] = [
  [0, 1], [0, 2], [0, 3], [0, 4],
  [1, 5], [1, 6], [1, 7], [5, 22], [7, 22], [5, 21],
  [2, 8], [2, 9], [2, 10], [9, 11], [11, 23], [9, 23], [8, 7],
  [3, 12], [3, 13], [3, 15], [3, 16], [12, 6], [12, 21], [13, 14], [13, 16],
  [4, 17], [4, 18], [4, 19], [17, 20], [18, 10], [19, 15], [17, 19],
];

/** Accent nodes that gently pulse */
const PULSE = [0, 2, 3, 10];

/** Short code labels floating near some nodes */
const GLYPHS: [number, number, string][] = [
  [228, 112, "auth.py"],
  [930, 122, "router.ts"],
  [1052, 212, "</>"],
  [112, 652, "schema.sql"],
  [576, 652, "#L42-58"],
  [1074, 684, "index.ts"],
  [352, 30, "fn()"],
  [1000, 330, "def"],
  [640, 470, "{ … }"],
];

const RINGS = [130, 250, 380, 520];

function curve(a: [number, number], b: [number, number]) {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  // bend perpendicular to the edge for an organic, hand-drawn feel
  return `M${a[0]},${a[1]} Q${mx - dy * 0.16},${my + dx * 0.16} ${b[0]},${b[1]}`;
}

function Node({ x, y, kind }: { x: number; y: number; kind: Kind }) {
  switch (kind) {
    case "file":
      return (
        <g>
          <path
            d={`M${x - 11},${y - 14} h15 l7,7 v21 a3,3 0 0 1 -3,3 h-19 a3,3 0 0 1 -3,-3 v-25 a3,3 0 0 1 3,-3 z`}
            className="art-node"
            stroke="currentColor"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={`M${x - 6},${y - 1} h11 M${x - 6},${y + 4} h7 M${x - 6},${y + 9} h9`}
            className="art-edge"
            stroke="currentColor"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      );
    case "hub":
      return (
        <g>
          <circle cx={x} cy={y} r="20" className="art-node" stroke="currentColor" vectorEffect="non-scaling-stroke" />
          <text x={x} y={y + 4.5} textAnchor="middle" fontSize="13" fontFamily="var(--font-geist-mono), monospace" className="art-label" fill="currentColor">
            {"{}"}
          </text>
        </g>
      );
    case "core":
      return (
        <g>
          <rect x={x - 30} y={y - 30} width="60" height="60" rx="16" className="art-node" stroke="currentColor" vectorEffect="non-scaling-stroke" />
          <rect x={x - 20} y={y - 20} width="40" height="40" rx="10" className="art-edge" stroke="currentColor" fill="none" vectorEffect="non-scaling-stroke" />
          <text x={x} y={y + 5} textAnchor="middle" fontSize="15" fontFamily="var(--font-geist-mono), monospace" className="art-label" fill="currentColor">
            {"</>"}
          </text>
        </g>
      );
    default:
      return <circle cx={x} cy={y} r="5" className="art-node" stroke="currentColor" vectorEffect="non-scaling-stroke" />;
  }
}

export function CodeGraphArt({ className }: { className?: string }) {
  const core = NODES[0];
  return (
    <svg viewBox="0 0 1200 800" fill="none" aria-hidden className={cn("text-[var(--art-ink)]", className)}>
      {/* orbit rings around the core */}
      <g className="art-orbit" stroke="currentColor" strokeWidth="1" strokeDasharray="2 8">
        {RINGS.map((r) => (
          <circle key={r} cx={core[0]} cy={core[1]} r={r} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      {/* a slow sweep along the second ring */}
      <circle
        cx={core[0]}
        cy={core[1]}
        r={RINGS[1]}
        className="art-sweep"
        stroke="var(--art-accent-solid)"
        strokeWidth="1.5"
        strokeLinecap="round"
        pathLength={100}
        strokeDasharray="6 94"
        vectorEffect="non-scaling-stroke"
      />

      {/* edges */}
      <g className="art-edge" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
        {EDGES.map(([a, b]) => (
          <path
            key={`${a}-${b}`}
            d={curve([NODES[a][0], NODES[a][1]], [NODES[b][0], NODES[b][1]])}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>

      {/* accent halos (behind nodes) */}
      {PULSE.map((i) => (
        <circle
          key={`p-${i}`}
          cx={NODES[i][0]}
          cy={NODES[i][1]}
          r={NODES[i][2] === "core" ? 64 : 36}
          className="art-pulse"
          style={{ animationDelay: `${i * 0.8}s` }}
        />
      ))}

      {/* nodes */}
      {NODES.map(([x, y, kind], i) => (
        <Node key={i} x={x} y={y} kind={kind} />
      ))}

      {/* accent dots */}
      {PULSE.map((i) => (
        <circle
          key={`d-${i}`}
          cx={NODES[i][0] + (NODES[i][2] === "core" ? 30 : NODES[i][2] === "fn" ? 0 : 17)}
          cy={NODES[i][1] - (NODES[i][2] === "core" ? 30 : NODES[i][2] === "fn" ? 0 : 17)}
          r={NODES[i][2] === "fn" ? 5 : 5.5}
          className="art-dot"
        />
      ))}

      {/* floating glyphs */}
      <g fontFamily="var(--font-geist-mono), monospace" fontSize="11" className="art-glyph" fill="currentColor">
        {GLYPHS.map(([x, y, s]) => (
          <text key={`${x}-${y}`} x={x} y={y}>
            {s}
          </text>
        ))}
      </g>
    </svg>
  );
}

export function AppBackdrop({ variant = "dashboard", className }: { variant?: Variant; className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}>
      {/* 1. washes */}
      <div className="app-wash absolute inset-0" />

      {/* 2. grid, faded from the top */}
      <div className={cn("app-grid absolute inset-x-0 top-0", variant === "dashboard" ? "h-[560px]" : "h-[420px]")} />

      {/* 3. line art */}
      {variant === "dashboard" && (
        <CodeGraphArt className="app-art art-mask-corner absolute -bottom-[220px] -right-[260px] w-[1320px] max-w-none max-md:-right-[380px] max-md:w-[900px]" />
      )}
      {variant === "chat" && (
        <CodeGraphArt className="app-art art-mask-gutters absolute left-1/2 top-[-40px] hidden w-[1500px] max-w-none -translate-x-1/2 lg:block" />
      )}
      {variant === "chat-empty" && (
        <CodeGraphArt className="app-art art-mask-center absolute left-1/2 top-[170px] w-[1280px] max-w-none -translate-x-1/2 max-md:top-[380px] max-md:w-[820px]" />
      )}

      {/* 4. grain */}
      <div className="app-grain absolute inset-0" />
    </div>
  );
}
