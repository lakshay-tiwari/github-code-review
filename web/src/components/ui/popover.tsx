"use client";

import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

type Placement = "bottom-start" | "bottom-end" | "top-start" | "top-end" | "right-end";

interface PopoverProps {
  trigger: React.ReactElement<React.ButtonHTMLAttributes<HTMLButtonElement>>;
  children: React.ReactNode;
  placement?: Placement;
  className?: string;
  label?: string;
}

/** Click-to-open floating panel (non-modal dialog). Escape / outside click closes it. */
export function Popover({ trigger, children, placement = "bottom-end", className, label }: PopoverProps) {
  const [open, setOpen] = useState(false);
  const [style, setStyle] = useState<React.CSSProperties | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const id = useId();

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const map: Record<Placement, React.CSSProperties> = {
      "bottom-start": { top: r.bottom + 8, left: r.left },
      "bottom-end": { top: r.bottom + 8, right: vw - r.right },
      "top-start": { bottom: vh - r.top + 8, left: r.left },
      "top-end": { bottom: vh - r.top + 8, right: vw - r.right },
      "right-end": { bottom: vh - r.bottom, left: r.right + 8 },
    };
    setStyle(map[placement]);
  }, [open, placement]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !triggerRef.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  const child = React.Children.only(trigger);
  const triggerEl = React.cloneElement(child, {
    ref: (node: HTMLButtonElement | null) => {
      triggerRef.current = node;
    },
    "aria-expanded": open,
    "aria-controls": open ? id : undefined,
    "aria-haspopup": "dialog",
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
      child.props.onClick?.(e);
      setOpen((o) => !o);
    },
  } as React.ButtonHTMLAttributes<HTMLButtonElement>);

  return (
    <>
      {triggerEl}
      {open &&
        style &&
        createPortal(
          <div
            ref={panelRef}
            id={id}
            role="dialog"
            aria-label={label}
            style={{ ...style, zIndex: "var(--z-popover)" as unknown as number }}
            className={cn(
              "fixed w-72 animate-scale-in rounded-xl border border-line-strong bg-overlay shadow-e3",
              className
            )}
          >
            {children}
          </div>,
          document.body
        )}
    </>
  );
}
