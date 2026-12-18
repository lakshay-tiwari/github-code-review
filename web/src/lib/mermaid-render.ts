/**
 * Reliable Mermaid rendering for the chat.
 *
 * Why this exists: Mermaid is a global singleton. When several diagrams
 * mounted at once (page refresh, React Strict Mode double effects), their
 * renders raced and a failing render's DOM cleanup removed the temporary
 * nodes of other in-flight renders, so diagrams randomly showed the
 * "syntax" fallback until retried. Here every render is:
 *   - serialised through one queue (initialize + parse + render together),
 *   - given a unique id and only its own temporary nodes are cleaned up,
 *   - validated with parse() first, then retried with the sanitised source,
 *   - cached by (theme, source) so remounts/refreshes reuse the result.
 */
import type { Mermaid, MermaidConfig } from "mermaid";
import { sanitizeMermaidChart } from "@/lib/mermaid-sanitizer";

export type DiagramTheme = "light" | "dark";

let mermaidPromise: Promise<Mermaid> | null = null;
let queue: Promise<unknown> = Promise.resolve();
let counter = 0;
const cache = new Map<string, string>();
const MAX_CACHE = 60;

function loadMermaid(): Promise<Mermaid> {
  if (!mermaidPromise) {
    mermaidPromise = import("mermaid").then((m) => m.default);
    mermaidPromise.catch(() => {
      mermaidPromise = null;
    });
  }
  return mermaidPromise;
}

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

function removeOwnNodes(id: string) {
  for (const nodeId of [id, `d${id}`, `i${id}`]) {
    document.getElementById(nodeId)?.remove();
  }
}

function uiFont(): string {
  const fromVar = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-sans").trim();
  return `${fromVar ? `${fromVar}, ` : ""}ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`;
}

/* ------------------------------------------------------------------ theme */

const PALETTE = {
  light: {
    bg: "#fffdf8",
    node: "#fffdf8",
    nodeAlt: "#f5fcd6",
    border: "#2b2b27",
    text: "#121211",
    muted: "#4f4b44",
    line: "#8a8477",
    cluster: "#f4f1ea",
    clusterBorder: "#c8c0b0",
    accent: "#d5f94a",
    accentSoft: "#ebf8b0",
    labelBg: "#f4f1ea",
    shadow: "rgba(18,18,17,0.10)",
  },
  dark: {
    bg: "#111117",
    node: "#17171f",
    nodeAlt: "#1c1b3a",
    border: "#5a58c8",
    text: "#ededf2",
    muted: "#a3a3b3",
    line: "#6e6c9e",
    cluster: "#13131a",
    clusterBorder: "#2f2f3d",
    accent: "#8a8cff",
    accentSoft: "#232148",
    labelBg: "#111117",
    shadow: "rgba(0,0,0,0.45)",
  },
} as const;

function configFor(theme: DiagramTheme): MermaidConfig {
  const p = PALETTE[theme];
  const font = uiFont();
  return {
    startOnLoad: false,
    securityLevel: "strict",
    suppressErrorRendering: true,
    theme: "base",
    fontFamily: font,
    themeVariables: {
      darkMode: theme === "dark",
      background: p.bg,
      fontFamily: font,
      fontSize: "14px",
      primaryColor: p.node,
      primaryTextColor: p.text,
      primaryBorderColor: p.border,
      secondaryColor: p.nodeAlt,
      secondaryTextColor: p.text,
      secondaryBorderColor: p.border,
      tertiaryColor: p.cluster,
      tertiaryTextColor: p.text,
      tertiaryBorderColor: p.clusterBorder,
      lineColor: p.line,
      textColor: p.text,
      mainBkg: p.node,
      nodeBorder: p.border,
      clusterBkg: p.cluster,
      clusterBorder: p.clusterBorder,
      titleColor: p.text,
      edgeLabelBackground: p.labelBg,
      // sequence
      actorBkg: p.node,
      actorBorder: p.border,
      actorTextColor: p.text,
      actorLineColor: p.line,
      signalColor: p.muted,
      signalTextColor: p.text,
      labelBoxBkgColor: p.nodeAlt,
      labelBoxBorderColor: p.border,
      labelTextColor: p.text,
      loopTextColor: p.muted,
      noteBkgColor: p.accentSoft,
      noteTextColor: p.text,
      noteBorderColor: p.clusterBorder,
      activationBkgColor: p.nodeAlt,
      activationBorderColor: p.border,
      sequenceNumberColor: theme === "dark" ? "#0b0b10" : "#fffdf8",
      // class / state / er
      classText: p.text,
      altBackground: p.cluster,
      attributeBackgroundColorOdd: p.node,
      attributeBackgroundColorEven: p.cluster,
      // pie / misc
      pie1: p.accent,
      pieStrokeColor: p.bg,
      pieOuterStrokeColor: p.clusterBorder,
      pieTitleTextColor: p.text,
      pieSectionTextColor: theme === "dark" ? "#0b0b10" : "#121211",
    },
    themeCSS: `
      .node rect, .node polygon, .node circle, .node ellipse, .node path.basic, .node .label-container {
        stroke-width: 1.25px;
        filter: drop-shadow(0 1px 2px ${p.shadow});
      }
      .node rect, .node .label-container { rx: 10px; ry: 10px; }
      .nodeLabel, .node .label { font-weight: 500; letter-spacing: -0.005em; }
      .cluster rect { rx: 14px; ry: 14px; stroke-dasharray: 5 4; stroke-width: 1px; }
      .cluster .nodeLabel, .cluster-label .nodeLabel, .cluster text {
        font-size: 12px; font-weight: 600; letter-spacing: 0.02em; fill: ${p.muted}; color: ${p.muted};
      }
      .flowchart-link, .edgePath .path, .relation, .transition { stroke-width: 1.4px; }
      .edgeLabel, .edgeLabel p, .edgeLabel span, .labelBkg {
        background-color: ${p.labelBg} !important; color: ${p.muted}; font-size: 12px;
      }
      .edgeLabel p, .edgeLabel span { padding: 1px 6px; border-radius: 6px; }
      .arrowheadPath, marker path { fill: ${p.line}; stroke: ${p.line}; }
      .actor { stroke-width: 1.25px; filter: drop-shadow(0 1px 2px ${p.shadow}); }
      rect.actor { rx: 10px; ry: 10px; }
      .note { rx: 8px; ry: 8px; }
      .messageText { font-size: 13px; }
      .loopLine { stroke-dasharray: 4 3; }
    `,
    flowchart: {
      curve: "basis",
      padding: 14,
      nodeSpacing: 42,
      rankSpacing: 54,
      diagramPadding: 12,
      htmlLabels: true,
      useMaxWidth: true,
    },
    sequence: {
      useMaxWidth: true,
      mirrorActors: false,
      actorMargin: 56,
      boxMargin: 8,
      messageMargin: 36,
      noteMargin: 10,
    },
    er: { useMaxWidth: true },
    class: { useMaxWidth: true },
    state: { useMaxWidth: true },
  };
}

/* ----------------------------------------------------------------- render */

export function getCachedDiagram(source: string, theme: DiagramTheme): string | undefined {
  return cache.get(`${theme}::${source}`);
}

export function renderDiagram(source: string, theme: DiagramTheme): Promise<string> {
  const key = `${theme}::${source}`;
  const hit = cache.get(key);
  if (hit) return Promise.resolve(hit);

  return enqueue(async () => {
    const cached = cache.get(key);
    if (cached) return cached;

    const mermaid = await loadMermaid();
    mermaid.initialize(configFor(theme));

    const sanitized = sanitizeMermaidChart(source);
    const candidates = sanitized !== source ? [source, sanitized] : [source];
    let lastError: unknown = new Error("Invalid diagram syntax");

    for (const text of candidates) {
      let valid = false;
      try {
        valid = Boolean(await mermaid.parse(text, { suppressErrors: true }));
      } catch (err) {
        lastError = err;
      }
      if (!valid) continue;

      const id = `cortex-mermaid-${++counter}`;
      try {
        const { svg } = await mermaid.render(id, text);
        if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value as string);
        cache.set(key, svg);
        return svg;
      } catch (err) {
        lastError = err;
      } finally {
        removeOwnNodes(id);
      }
    }
    throw lastError instanceof Error ? lastError : new Error(String(lastError));
  });
}

/** Human label for the diagram type, from its first statement */
export function diagramKind(source: string): string {
  const first =
    source
      .split("\n")
      .map((l) => l.trim())
      .find((l) => l && !l.startsWith("%%") && l !== "---") ?? "";
  const word = first.split(/\s|:/)[0].toLowerCase();
  const map: Record<string, string> = {
    graph: "Architecture Diagram",
    flowchart: "Architecture Diagram",
    "flowchart-elk": "Architecture Diagram",
    sequencediagram: "Sequence Diagram",
    classdiagram: "Class Diagram",
    "classdiagram-v2": "Class Diagram",
    statediagram: "State Diagram",
    "statediagram-v2": "State Diagram",
    erdiagram: "Entity Relationship",
    gantt: "Timeline",
    pie: "Pie Chart",
    mindmap: "Mind Map",
    gitgraph: "Git Graph",
    journey: "User Journey",
    timeline: "Timeline",
    architecture: "Architecture Diagram",
    "architecture-beta": "Architecture Diagram",
  };
  return map[word] ?? "Diagram";
}
