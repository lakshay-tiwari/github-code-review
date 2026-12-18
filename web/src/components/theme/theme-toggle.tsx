"use client";

import React from "react";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/components/theme/theme-provider";
import { useMounted } from "@/lib/use-mounted";
import { cn } from "@/lib/utils";

export interface ThemeToggleProps {
  className?: string;
  size?: "sm" | "md";
}

export function ThemeToggle({ className = "", size = "md" }: ThemeToggleProps) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const mounted = useMounted();
  const isDark = mounted ? resolvedTheme === "dark" : true;
  const iconSize = size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme (Ctrl+Shift+T)" : "Switch to dark theme (Ctrl+Shift+T)"}
      className={cn(
        "focus-ring relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center rounded-[var(--cta-radius)] transition-colors duration-150",
        "bg-surface text-fg-muted hover:text-fg pop-sm press",
        size === "sm" ? "h-8 w-8" : "h-9 w-9",
        className
      )}
    >
      <span className="sr-only">Toggle theme</span>
      <Sun
        className={cn(
          iconSize,
          "transition-all duration-200",
          isDark ? "rotate-0 scale-100 opacity-100" : "absolute -rotate-90 scale-0 opacity-0"
        )}
      />
      <Moon
        className={cn(
          iconSize,
          "transition-all duration-200",
          isDark ? "absolute rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"
        )}
      />
    </button>
  );
}
