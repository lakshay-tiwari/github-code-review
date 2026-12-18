"use client";

import React, { useRef } from "react";
import { cn } from "@/lib/utils";

export interface TabItem<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface TabsProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onValueChange: (value: T) => void;
  "aria-label": string;
  /** id of the element these tabs control */
  controls?: string;
  className?: string;
}

/** Segmented tabs with roving focus (arrow keys move between tabs) */
export function Tabs<T extends string>({ items, value, onValueChange, controls, className, ...rest }: TabsProps<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    let next = -1;
    if (e.key === "ArrowRight") next = (index + 1) % items.length;
    if (e.key === "ArrowLeft") next = (index - 1 + items.length) % items.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = items.length - 1;
    if (next >= 0) {
      e.preventDefault();
      refs.current[next]?.focus();
      onValueChange(items[next].value);
    }
  };

  return (
    <div
      role="tablist"
      aria-label={rest["aria-label"]}
      className={cn("inline-flex items-center gap-0.5 rounded-lg border border-line bg-hover p-0.5", className)}
    >
      {items.map((item, i) => {
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={controls}
            tabIndex={selected ? 0 : -1}
            onClick={() => onValueChange(item.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              "focus-ring inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium transition-[background-color,color,box-shadow] duration-150",
              selected ? "bg-raised text-fg shadow-e1" : "text-fg-muted hover:text-fg"
            )}
          >
            {item.label}
            {typeof item.count === "number" && (
              <span className={cn("tabular-nums text-xs", selected ? "text-fg-muted" : "text-fg-subtle")}>{item.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
