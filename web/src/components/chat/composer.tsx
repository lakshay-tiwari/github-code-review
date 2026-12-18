"use client";

import React, { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from "react";
import { ArrowUp, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import { Kbd } from "@/components/ui/kbd";

interface ComposerProps {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  isStreaming: boolean;
  disabled?: boolean;
  placeholder?: string;
  hint?: React.ReactNode;
}

const MAX_HEIGHT = 220;

/** Floating, auto-growing message box. Enter sends, Shift+Enter adds a line. */
export const Composer = forwardRef<HTMLTextAreaElement, ComposerProps>(function Composer(
  { value, onChange, onSubmit, onStop, isStreaming, disabled, placeholder, hint },
  ref
) {
  const taRef = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => taRef.current as HTMLTextAreaElement);

  useLayoutEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, MAX_HEIGHT)}px`;
    ta.style.overflowY = ta.scrollHeight > MAX_HEIGHT ? "auto" : "hidden";
  }, [value]);

  const canSend = value.trim().length > 0 && !disabled && !isStreaming;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (canSend) onSubmit();
      }}
      className={cn(
        "group/composer relative rounded-2xl border border-line-strong bg-raised shadow-e2 transition-[border-color,box-shadow] duration-200",
        "focus-within:border-accent/60 focus-within:shadow-[var(--shadow-e2),var(--shadow-glow)]",
        disabled && "opacity-60"
      )}
    >
      <label htmlFor="chat-composer" className="sr-only">
        Message
      </label>
      <textarea
        id="chat-composer"
        ref={taRef}
        rows={1}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            if (canSend) onSubmit();
          }
        }}
        placeholder={placeholder ?? "Ask about this codebase…"}
        className="block w-full resize-none bg-transparent px-4 pb-1 pt-3.5 text-[15px] leading-6 text-fg placeholder:text-fg-subtle focus:outline-none disabled:cursor-not-allowed"
        aria-describedby="composer-hint"
      />
      <div className="flex items-center justify-between gap-3 px-3 pb-2.5 pl-4">
        <p id="composer-hint" className="flex min-w-0 items-center gap-1.5 truncate text-xs text-fg-subtle">
          {hint ?? (
            <span className="hidden items-center gap-1 sm:flex">
              <Kbd>↵</Kbd> send <span className="mx-1 text-line-strong">·</span> <Kbd>⇧</Kbd>
              <Kbd>↵</Kbd> new line
            </span>
          )}
        </p>
        {isStreaming ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop generating"
            className="focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line-strong bg-surface text-fg transition-colors hover:bg-overlay"
          >
            <Square className="h-3 w-3 fill-current" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!canSend}
            aria-label="Send message"
            className={cn(
              "focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-[background-color,opacity,filter] duration-150",
              canSend ? "bg-brand-fill text-brand-fg shadow-e1 hover:brightness-110" : "cursor-not-allowed bg-active text-fg-subtle"
            )}
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        )}
      </div>
    </form>
  );
});
