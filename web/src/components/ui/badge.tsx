import React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "default"
  | "secondary"
  | "success"
  | "warning"
  | "destructive"
  | "indigo"
  | "outline";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  /** Show a leading status dot in the badge colour */
  dot?: boolean;
}

const variants: Record<BadgeVariant, string> = {
  default: "bg-hover text-fg-muted border-line",
  secondary: "bg-hover text-fg-muted border-transparent",
  success: "bg-success-soft text-success border-transparent",
  warning: "bg-warning-soft text-warning border-transparent",
  destructive: "bg-danger-soft text-danger border-transparent",
  indigo: "bg-accent-soft text-accent-text border-transparent",
  outline: "bg-transparent text-fg-muted border-line-strong",
};

/** Small pill for status and metadata */
export function Badge({ className, variant = "default", dot, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center gap-1.5 whitespace-nowrap rounded-full border px-2 text-xs font-medium",
        variants[variant],
        className
      )}
      {...props}
    >
      {dot && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
