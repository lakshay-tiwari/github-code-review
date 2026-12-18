"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

type Side = "top" | "right" | "bottom" | "left";

interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactElement<React.HTMLAttributes<HTMLElement>>;
  side?: Side;
  /** Hover delay in ms (focus shows immediately) */
  delay?: number;
  /** Render nothing extra when false (e.g. only show when text is truncated) */
  enabled?: boolean;
  className?: string;
}

const GAP = 8;

/**
 * Lightweight tooltip rendered in a portal so it is never clipped by
 * scrolling panels. Shows on hover (after a short delay) and on keyboard focus.
 */
export function Tooltip({ content, children, side = "top", delay = 350, enabled = true, className }: TooltipProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const anchorRef = useRef<HTMLElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const place = useCallback(() => {
    const el = anchorRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const map: Record<Side, { top: number; left: number }> = {
      top: { top: r.top - GAP, left: r.left + r.width / 2 },
      bottom: { top: r.bottom + GAP, left: r.left + r.width / 2 },
      right: { top: r.top + r.height / 2, left: r.right + GAP },
      left: { top: r.top + r.height / 2, left: r.left - GAP },
    };
    setPos(map[side]);
  }, [side]);

  const show = useCallback(
    (immediate = false) => {
      if (!enabled) return;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(
        () => {
          place();
          setOpen(true);
        },
        immediate ? 0 : delay
      );
    },
    [delay, enabled, place]
  );

  const hide = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setOpen(false);
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && hide();
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", hide, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", hide, true);
    };
  }, [open, hide]);

  const child = React.Children.only(children);
  const trigger = React.cloneElement(child, {
    ref: (node: HTMLElement | null) => {
      anchorRef.current = node;
    },
    "aria-describedby": open ? id : child.props["aria-describedby"],
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
      child.props.onMouseEnter?.(e);
      show();
    },
    onMouseLeave: (e: React.MouseEvent<HTMLElement>) => {
      child.props.onMouseLeave?.(e);
      hide();
    },
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      child.props.onFocus?.(e);
      if ((e.target as HTMLElement).matches?.(":focus-visible")) show(true);
    },
    onBlur: (e: React.FocusEvent<HTMLElement>) => {
      child.props.onBlur?.(e);
      hide();
    },
  } as React.HTMLAttributes<HTMLElement>);

  const transform: Record<Side, string> = {
    top: "translate(-50%, -100%)",
    bottom: "translate(-50%, 0)",
    right: "translate(0, -50%)",
    left: "translate(-100%, -50%)",
  };

  return (
    <>
      {trigger}
      {open &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="tooltip"
            id={id}
            style={{ top: pos.top, left: pos.left, transform: transform[side], zIndex: "var(--z-popover)" as unknown as number }}
            className={cn(
              "pointer-events-none fixed max-w-xs animate-fade-in rounded-md border border-line-strong bg-overlay px-2 py-1 text-xs font-medium text-fg shadow-e2",
              className
            )}
          >
            {content}
          </div>,
          document.body
        )}
    </>
  );
}
