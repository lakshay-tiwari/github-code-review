import React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { INDEX_STAGES, stageFromStep } from "@/lib/format";

const STEPS = INDEX_STAGES.filter((s) => s !== "Queued" && s !== "Ready");

/** Thin progress bar plus "Cloning → Parsing → Embedding" step labels */
export function IndexProgress({
  progress,
  step,
  className,
}: {
  progress: number;
  step: string | null | undefined;
  className?: string;
}) {
  const stage = stageFromStep(step);
  const current = STEPS.indexOf(stage as (typeof STEPS)[number]);
  const pct = Math.max(4, Math.min(100, progress || 0));

  return (
    <div className={cn("space-y-2", className)}>
      <div
        role="progressbar"
        aria-label={`Indexing: ${stage}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress || 0)}
        className="h-1 w-full overflow-hidden rounded-full bg-active"
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
      <ol className="flex items-center gap-1.5 text-xs" aria-label="Indexing steps">
        {STEPS.map((s, i) => {
          const done = stage === "Ready" || i < current;
          const active = i === current;
          return (
            <li key={s} className="flex items-center gap-1.5">
              {i > 0 && <span aria-hidden className="h-px w-3 bg-line-strong" />}
              <span
                className={cn(
                  "flex items-center gap-1",
                  done ? "text-fg-muted" : active ? "font-medium text-fg" : "text-fg-subtle"
                )}
                aria-current={active ? "step" : undefined}
              >
                {done ? (
                  <Check className="h-3 w-3 text-success" />
                ) : active ? (
                  <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                ) : (
                  <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-line-strong" />
                )}
                {s}
              </span>
            </li>
          );
        })}
        <li className="ml-auto tabular-nums text-fg-subtle">{Math.round(progress || 0)}%</li>
      </ol>
    </div>
  );
}
