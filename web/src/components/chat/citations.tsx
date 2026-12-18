"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, Copy, FileCode2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { githubBlobUrl } from "@/lib/format";
import { CodeBlock } from "@/components/chat/code-block";
import { Tooltip } from "@/components/ui/tooltip";

export interface Citation {
  file_path: string;
  start_line: number;
  end_line: number;
  commit_sha?: string;
  symbol_name?: string | null;
  snippet?: string | null;
}

function fileName(path: string) {
  return path.split("/").pop() || path;
}

/** Numbered source chips shown under an answer */
export function CitationList({
  citations,
  activeIndex,
  onOpen,
}: {
  citations: Citation[];
  activeIndex?: number | null;
  onOpen: (index: number) => void;
}) {
  if (!citations.length) return null;
  return (
    <div className="mt-5">
      <p className="mb-2 text-xs font-medium text-fg-subtle">
        {citations.length} {citations.length === 1 ? "source" : "sources"}
      </p>
      <ol className="flex flex-wrap gap-1.5">
        {citations.map((c, i) => (
          <li key={`${c.file_path}-${c.start_line}-${i}`}>
            <Tooltip content={<span className="font-mono">{`${c.file_path}:${c.start_line}-${c.end_line}`}</span>} delay={500}>
              <button
                type="button"
                onClick={() => onOpen(i)}
                aria-label={`Source ${i + 1}: ${c.file_path} lines ${c.start_line} to ${c.end_line}`}
                aria-pressed={activeIndex === i}
                className={cn(
                  "focus-ring group inline-flex h-7 max-w-[260px] items-center gap-1.5 rounded-lg border pl-1 pr-2 text-xs transition-colors duration-150",
                  activeIndex === i
                    ? "border-accent/40 bg-accent-soft text-fg"
                    : "border-line bg-surface text-fg-muted hover:border-line-strong hover:text-fg"
                )}
              >
                <span
                  className={cn(
                    "flex h-5 min-w-5 items-center justify-center rounded-[5px] px-1 text-[11px] font-semibold tabular-nums",
                    activeIndex === i ? "bg-accent text-accent-fg" : "bg-hover text-fg-muted"
                  )}
                >
                  {i + 1}
                </span>
                <span className="truncate font-mono">{fileName(c.file_path)}</span>
                <span className="shrink-0 font-mono text-fg-subtle">
                  :{c.start_line}
                  {c.end_line !== c.start_line ? `-${c.end_line}` : ""}
                </span>
              </button>
            </Tooltip>
          </li>
        ))}
      </ol>
    </div>
  );
}

interface CitationPanelProps {
  citations: Citation[];
  index: number;
  onIndexChange: (i: number) => void;
  onClose: () => void;
  repoUrl?: string;
  fallbackRef?: string;
  className?: string;
}

/** Side panel with file, line range, code preview and a GitHub link */
export function CitationPanel({ citations, index, onIndexChange, onClose, repoUrl, fallbackRef, className }: CitationPanelProps) {
  const cite = citations[index];
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      const t = e.target as HTMLElement;
      if (/input|textarea/i.test(t.tagName)) return;
      if (e.key === "ArrowRight" || e.key === "j") onIndexChange(Math.min(citations.length - 1, index + 1));
      if (e.key === "ArrowLeft" || e.key === "k") onIndexChange(Math.max(0, index - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [citations.length, index, onClose, onIndexChange]);

  if (!cite) return null;

  const href = githubBlobUrl(repoUrl, cite.commit_sha || fallbackRef, cite.file_path, cite.start_line, cite.end_line);
  const dir = cite.file_path.includes("/") ? cite.file_path.slice(0, cite.file_path.lastIndexOf("/") + 1) : "";

  const copyRef = async () => {
    try {
      await navigator.clipboard.writeText(`${cite.file_path}:${cite.start_line}-${cite.end_line}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  return (
    <aside aria-label="Source preview" className={cn("flex h-full flex-col bg-surface", className)}>
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-line pl-4 pr-2">
        <h2 className="flex-1 text-[13px] font-semibold text-fg">
          Source {index + 1}
          <span className="font-normal text-fg-subtle"> of {citations.length}</span>
        </h2>
        <button
          type="button"
          onClick={() => onIndexChange(index - 1)}
          disabled={index === 0}
          aria-label="Previous source"
          className="focus-ring rounded-md p-1.5 text-fg-muted hover:bg-hover hover:text-fg disabled:opacity-35"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onIndexChange(index + 1)}
          disabled={index >= citations.length - 1}
          aria-label="Next source"
          className="focus-ring rounded-md p-1.5 text-fg-muted hover:bg-hover hover:text-fg disabled:opacity-35"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <span aria-hidden className="mx-0.5 h-4 w-px bg-line" />
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close source preview"
          className="focus-ring rounded-md p-1.5 text-fg-muted hover:bg-hover hover:text-fg"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex items-start gap-2.5">
          <FileCode2 className="mt-0.5 h-4 w-4 shrink-0 text-fg-subtle" />
          <div className="min-w-0">
            <p className="break-all font-mono text-[13px] leading-5">
              <span className="text-fg-subtle">{dir}</span>
              <span className="font-medium text-fg">{fileName(cite.file_path)}</span>
            </p>
            <p className="mt-1 text-xs text-fg-muted">
              Lines {cite.start_line}–{cite.end_line}
              {cite.symbol_name && (
                <>
                  {" · "}
                  <span className="font-mono text-fg">{cite.symbol_name}</span>
                </>
              )}
              {cite.commit_sha && (
                <>
                  {" · "}
                  <span className="font-mono">{cite.commit_sha.slice(0, 7)}</span>
                </>
              )}
            </p>
          </div>
        </div>

        {cite.snippet ? (
          <CodeBlock code={cite.snippet} filename={cite.file_path} startLine={cite.start_line} bare className="mt-4 text-[12px]" />
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-line-strong px-4 py-8 text-center text-[13px] text-fg-muted">
            No preview available for this source.
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {href && (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border border-line-strong bg-raised px-3 text-[13px] font-medium text-fg shadow-e1 transition-colors hover:bg-overlay"
            >
              Open on GitHub
              <ArrowUpRight className="h-3.5 w-3.5 text-fg-subtle" />
            </a>
          )}
          <button
            type="button"
            onClick={copyRef}
            className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] text-fg-muted transition-colors hover:bg-hover hover:text-fg"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy reference"}
          </button>
        </div>
      </div>
    </aside>
  );
}
