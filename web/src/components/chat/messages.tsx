"use client";

import React, { useState } from "react";
import { Check, CircleAlert, Copy, RotateCw, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import { MarkdownRenderer } from "@/components/chat/markdown-renderer";
import { CitationList, type Citation } from "@/components/chat/citations";
import { Tooltip } from "@/components/ui/tooltip";

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  status: string;
  citations?: Citation[] | null;
  created_at: string;
}

/**
 * UI-only cleanup for retried turns: when a question failed and the same
 * question was asked again right after, hide the failed attempt.
 * (The backend keeps both; we only show the successful one.)
 */
export function collapseRetriedTurns(messages: Message[]): Message[] {
  type Turn = { user?: Message; replies: Message[] };
  const turns: Turn[] = [];
  for (const m of messages) {
    if (m.role === "user" || turns.length === 0) turns.push({ user: m.role === "user" ? m : undefined, replies: m.role === "user" ? [] : [m] });
    else turns[turns.length - 1].replies.push(m);
  }
  const kept = turns.filter((turn, i) => {
    const next = turns[i + 1];
    if (!turn.user || !next?.user) return true;
    const failed = turn.replies.length === 0 || turn.replies.every((r) => r.status === "failed");
    const sameQuestion = turn.user.content.trim() === next.user.content.trim();
    return !(failed && sameQuestion);
  });
  return kept.flatMap((t) => [...(t.user ? [t.user] : []), ...t.replies]);
}

function useCopy() {
  const [copied, setCopied] = useState(false);
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };
  return { copied, copy };
}

export function UserMessage({ content }: { content: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md border border-line bg-raised px-4 py-2.5 text-[15px] leading-relaxed text-fg shadow-e1 sm:max-w-[75%]">
        {content}
      </div>
    </div>
  );
}

interface AssistantMessageProps {
  message: Message;
  activeCitation?: number | null;
  onOpenCitation: (index: number) => void;
  onRetry?: () => void;
}

export function AssistantMessage({ message, activeCitation, onOpenCitation, onRetry }: AssistantMessageProps) {
  const { copied, copy } = useCopy();
  const citations = message.citations ?? [];
  const stopped = message.status === "stopped";
  const failed = message.status === "failed";

  return (
    <article className="group/msg" aria-label="Answer">
      <div className="text-fg">
        <MarkdownRenderer content={message.content} />
      </div>

      {(stopped || failed) && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-fg-subtle">
          {stopped ? <Square className="h-3 w-3" /> : <CircleAlert className="h-3.5 w-3.5 text-warning" />}
          {stopped ? "You stopped this answer." : "This answer didn't finish."}
          {onRetry && (
            <button type="button" onClick={onRetry} className="focus-ring ml-1 rounded font-medium text-fg-muted underline-offset-2 hover:text-fg hover:underline">
              Regenerate
            </button>
          )}
        </p>
      )}

      <CitationList citations={citations} activeIndex={activeCitation} onOpen={onOpenCitation} />

      <div className="mt-3 flex items-center gap-0.5 opacity-0 transition-opacity duration-150 focus-within:opacity-100 group-hover/msg:opacity-100 [@media(hover:none)]:opacity-100">
        <Tooltip content={copied ? "Copied" : "Copy answer"}>
          <button
            type="button"
            onClick={() => copy(message.content)}
            aria-label="Copy answer as Markdown"
            className="focus-ring rounded-md p-1.5 text-fg-subtle transition-colors hover:bg-hover hover:text-fg"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        </Tooltip>
        {onRetry && !stopped && !failed && (
          <Tooltip content="Regenerate">
            <button
              type="button"
              onClick={onRetry}
              aria-label="Regenerate answer"
              className="focus-ring rounded-md p-1.5 text-fg-subtle transition-colors hover:bg-hover hover:text-fg"
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
        )}
      </div>
    </article>
  );
}

const STEPS = ["Searching codebase", "Reading sources", "Writing answer"] as const;

/** Live answer: step indicator → streamed markdown with a caret */
export function StreamingMessage({
  text,
  citations,
  onOpenCitation,
}: {
  text: string;
  citations: Citation[];
  onOpenCitation: (index: number) => void;
}) {
  const step = text ? 2 : citations.length ? 1 : 0;

  return (
    <article aria-live="polite" aria-busy="true" aria-label="Answer in progress">
      <ol className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]" aria-label="Progress">
        {STEPS.map((label, i) => {
          const done = i < step;
          const active = i === step;
          const text_ = i === 1 && citations.length ? `Reading ${citations.length} ${citations.length === 1 ? "source" : "sources"}` : label;
          return (
            <li key={label} className={cn("flex items-center gap-1.5", done ? "text-fg-subtle" : active ? "text-fg" : "text-fg-subtle/60")}>
              {done ? (
                <Check className="h-3.5 w-3.5 text-success" />
              ) : active ? (
                <span className="relative flex h-3.5 w-3.5 items-center justify-center">
                  <span className="absolute h-3 w-3 animate-ping rounded-full bg-accent/40 motion-reduce:hidden" />
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                </span>
              ) : (
                <span className="flex h-3.5 w-3.5 items-center justify-center">
                  <span className="h-1.5 w-1.5 rounded-full bg-line-strong" />
                </span>
              )}
              <span className={cn(active && !text && "shimmer-text")}>
                {text_}
                {active && !text ? "…" : ""}
              </span>
            </li>
          );
        })}
      </ol>

      {text ? (
        <div className="streaming-caret text-fg">
          <MarkdownRenderer content={text} isStreaming />
        </div>
      ) : (
        <div className="space-y-2.5" aria-hidden>
          <div className="shimmer h-3.5 w-[92%] rounded" />
          <div className="shimmer h-3.5 w-[78%] rounded" />
          <div className="shimmer h-3.5 w-[60%] rounded" />
        </div>
      )}

      {citations.length > 0 && <CitationList citations={citations} onOpen={onOpenCitation} />}
    </article>
  );
}

/** Calm inline error — never rendered as an assistant answer */
export function ErrorNotice({
  message,
  detail,
  onRetry,
  onDismiss,
}: {
  message: string;
  detail: string;
  onRetry?: () => void;
  onDismiss?: () => void;
}) {
  const { copied, copy } = useCopy();
  return (
    <div role="alert" className="flex gap-3 rounded-xl border border-line bg-raised p-4 shadow-e1">
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-warning-soft text-warning">
        <CircleAlert className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-fg">{message}</p>
        <p className="mt-0.5 text-[13px] text-fg-muted">Your question is saved — you can try again.</p>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 text-[13px] font-medium text-fg shadow-e1 transition-colors hover:bg-overlay"
            >
              <RotateCw className="h-3.5 w-3.5" />
              Retry
            </button>
          )}
          <button
            type="button"
            onClick={() => copy(detail)}
            className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] text-fg-muted transition-colors hover:bg-hover hover:text-fg"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy error details"}
          </button>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="focus-ring ml-auto inline-flex h-8 items-center rounded-lg px-2.5 text-[13px] text-fg-subtle hover:text-fg"
            >
              Dismiss
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Maps raw technical errors to calm, human wording */
export function friendlyError(raw: string): string {
  const r = raw.toLowerCase();
  if (r.includes("network") || r.includes("failed to fetch") || r.includes("connect")) return "We couldn't reach Cortex.";
  if (r.includes("401") || r.includes("unauthor")) return "Your session expired. Refresh the page to sign in again.";
  if (r.includes("429") || r.includes("rate")) return "Too many requests right now.";
  if (r.includes("timeout") || r.includes("timed out")) return "The answer took too long.";
  return "Something went wrong while answering.";
}
