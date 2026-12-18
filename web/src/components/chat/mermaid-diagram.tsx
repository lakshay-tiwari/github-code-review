"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  Code2,
  Copy,
  Download,
  GitFork,
  Loader2,
  Maximize2,
  RotateCcw,
  TriangleAlert,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { diagramKind, getCachedDiagram, renderDiagram, type DiagramTheme } from "@/lib/mermaid-render";

interface MermaidDiagramProps {
  chart: string;
}

/* Current theme straight from <html class>, so the first render already
   uses the right palette (no dark→light double render). */
function subscribeTheme(cb: () => void) {
  window.addEventListener("cortex-theme-change", cb);
  const observer = new MutationObserver(cb);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => {
    window.removeEventListener("cortex-theme-change", cb);
    observer.disconnect();
  };
}
function useDiagramTheme(): DiagramTheme {
  return useSyncExternalStore<DiagramTheme>(
    subscribeTheme,
    () => (document.documentElement.classList.contains("dark") ? "dark" : "light"),
    () => "dark"
  );
}

/** Natural size of a rendered svg (from its viewBox) */
function svgSize(svg: string): { w: number; h: number } | null {
  const m = svg.match(/viewBox="[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)"/);
  return m ? { w: parseFloat(m[1]), h: parseFloat(m[2]) } : null;
}

/* Fit mode never shrinks a tall diagram below this, so labels stay readable */
const FIT_MIN_SCALE = 0.85;
const FIT_MAX_HEIGHT = 620;

type RenderState = { key: string; svg: string | null; error: string | null };

const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function MermaidDiagram({ chart }: MermaidDiagramProps) {
  const source = chart.trim();
  const theme = useDiagramTheme();
  const key = `${theme}::${source}`;
  const kind = useMemo(() => diagramKind(source), [source]);

  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<RenderState>(() => {
    const cached = typeof document !== "undefined" ? getCachedDiagram(source, theme) : undefined;
    return { key, svg: cached ?? null, error: null };
  });
  const [showSource, setShowSource] = useState(false);
  const [zoomIndex, setZoomIndex] = useState<number | null>(null); // null = fit
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const autoRetried = useRef<string | null>(null);

  useEffect(() => {
    if (!source) return;
    let alive = true;
    renderDiagram(source, theme).then(
      (svg) => alive && setState({ key, svg, error: null }),
      (err: unknown) => {
        if (!alive) return;
        // one silent retry before showing the fallback
        if (autoRetried.current !== key) {
          autoRetried.current = key;
          setTimeout(() => alive && setAttempt((a) => a + 1), 250);
          return;
        }
        setState({ key, svg: null, error: err instanceof Error ? err.message : String(err) });
      }
    );
    return () => {
      alive = false;
    };
  }, [source, theme, key, attempt]);

  const current = state.key === key ? state : { key, svg: null, error: null };
  // keep showing the previous svg while a theme switch re-renders
  const svg = current.svg ?? (state.svg && !state.error ? state.svg : null);
  const error = current.error;
  const loading = !svg && !error;

  const natural = useMemo(() => (svg ? svgSize(svg) : null), [svg]);
  const naturalWidth = natural?.w ?? null;
  const fitHeight = natural ? Math.max(FIT_MAX_HEIGHT, Math.round(natural.h * FIT_MIN_SCALE)) : FIT_MAX_HEIGHT;
  const zoom = zoomIndex === null ? null : ZOOMS[zoomIndex];

  const retry = useCallback(() => {
    autoRetried.current = key;
    setState({ key, svg: null, error: null });
    setAttempt((a) => a + 1);
  }, [key]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(source);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  };

  const download = () => {
    if (!svg) return;
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${kind.toLowerCase().replace(/\s+/g, "-")}.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const stepZoom = (dir: 1 | -1) => {
    const base = zoomIndex ?? ZOOMS.indexOf(1);
    setZoomIndex(Math.min(ZOOMS.length - 1, Math.max(0, base + dir)));
  };

  const toolButton =
    "focus-ring flex h-7 items-center gap-1 rounded-md px-1.5 text-xs text-fg-muted transition-colors hover:bg-hover hover:text-fg disabled:pointer-events-none disabled:opacity-40";

  return (
    <figure className="not-prose group/diagram my-5 overflow-hidden rounded-xl border border-line bg-raised shadow-e1">
      {/* Toolbar */}
      <figcaption className="flex items-center justify-between gap-2 border-b border-line py-1 pl-3.5 pr-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <GitFork className="h-3.5 w-3.5 shrink-0 text-fg-subtle" />
          <span className="truncate text-xs font-medium text-fg">{kind}</span>
          <span className="text-xs text-fg-subtle">Mermaid</span>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {svg && !showSource && (
            <div className="mr-1 hidden items-center gap-0.5 border-r border-line pr-1.5 sm:flex">
              <button type="button" onClick={() => stepZoom(-1)} aria-label="Zoom out" className={toolButton} disabled={zoomIndex === 0}>
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoomIndex(null)}
                aria-label="Fit to width"
                title="Fit to width"
                className={cn(toolButton, "min-w-11 justify-center font-mono tabular-nums")}
              >
                {zoom === null ? "Fit" : `${Math.round(zoom * 100)}%`}
              </button>
              <button
                type="button"
                onClick={() => stepZoom(1)}
                aria-label="Zoom in"
                className={toolButton}
                disabled={zoomIndex === ZOOMS.length - 1}
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <button type="button" onClick={() => setShowSource((s) => !s)} className={toolButton} aria-pressed={showSource}>
            <Code2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{showSource ? "Diagram" : "Source"}</span>
          </button>
          <button type="button" onClick={copy} className={toolButton} aria-label="Copy diagram source">
            {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
          {svg && (
            <>
              <button type="button" onClick={download} className={toolButton} aria-label="Download as SVG">
                <Download className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => setExpanded(true)} className={toolButton} aria-label="Expand diagram">
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </figcaption>

      {/* Body */}
      {showSource ? (
        <pre className="max-h-[420px] overflow-auto bg-[#0d0d12] p-4 font-mono text-[12.5px] leading-relaxed text-zinc-300">
          <code>{source}</code>
        </pre>
      ) : error ? (
        <div className="p-4">
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-warning-soft px-3 py-2.5 text-[13px]">
            <TriangleAlert className="h-4 w-4 shrink-0 text-warning" />
            <span className="flex-1 text-fg">This diagram couldn&apos;t be drawn. Showing its source instead.</span>
            <button
              type="button"
              onClick={retry}
              className="focus-ring inline-flex h-7 items-center gap-1.5 rounded-md border border-line-strong bg-surface px-2.5 text-xs font-medium text-fg hover:bg-overlay"
            >
              <RotateCcw className="h-3 w-3" />
              Retry
            </button>
          </div>
          <pre className="mt-3 max-h-[320px] overflow-auto rounded-lg bg-[#0d0d12] p-4 font-mono text-[12.5px] leading-relaxed text-zinc-300">
            <code>{source}</code>
          </pre>
        </div>
      ) : loading ? (
        <div className="diagram-canvas flex min-h-[220px] flex-col items-center justify-center gap-2.5 text-[13px] text-fg-muted" aria-busy="true">
          <Loader2 className="h-4 w-4 animate-spin text-fg-subtle" />
          Drawing diagram…
        </div>
      ) : (
        <div
          className={cn("diagram-canvas relative overflow-auto px-4 py-6 sm:px-6", zoom !== null && "max-h-[720px]")}
          onDoubleClick={() => setExpanded(true)}
        >
          <div
            className={cn(
              "diagram-svg mx-auto transition-[width] duration-200 ease-out",
              zoom === null ? "diagram-fit" : "[&_svg]:!max-w-none"
            )}
            style={
              zoom !== null && naturalWidth
                ? { width: naturalWidth * zoom }
                : ({ "--fit-h": `${fitHeight}px` } as React.CSSProperties)
            }
            dangerouslySetInnerHTML={{ __html: svg ?? "" }}
          />
        </div>
      )}

      {expanded && svg && <DiagramLightbox svg={svg} title={kind} onClose={() => setExpanded(false)} onDownload={download} />}
    </figure>
  );
}

/* --------------------------------------------------------------- lightbox */

function DiagramLightbox({
  svg,
  title,
  onClose,
  onDownload,
}: {
  svg: string;
  title: string;
  onClose: () => void;
  onDownload: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 flex p-3 sm:p-6" style={{ zIndex: "var(--z-modal)" as unknown as number }}>
      <div aria-hidden className="absolute inset-0 animate-fade-in bg-black/50 backdrop-blur-[2px] dark:bg-black/70" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex w-full animate-scale-in flex-col overflow-hidden rounded-2xl border border-line-strong bg-overlay shadow-e3"
      >
        <div className="flex h-12 shrink-0 items-center gap-2 border-b border-line pl-4 pr-2">
          <GitFork className="h-4 w-4 text-fg-subtle" />
          <h2 className="flex-1 text-sm font-medium text-fg">{title}</h2>
          <button
            type="button"
            onClick={onDownload}
            className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] text-fg-muted hover:bg-hover hover:text-fg"
          >
            <Download className="h-3.5 w-3.5" />
            Download SVG
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="focus-ring rounded-lg p-2 text-fg-muted hover:bg-hover hover:text-fg"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="diagram-canvas flex-1 overflow-auto p-6">
          <div
            className="diagram-svg diagram-fill h-full w-full"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        </div>
      </div>
    </div>,
    document.body
  );
}
