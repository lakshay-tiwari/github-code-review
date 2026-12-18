import React, { forwardRef } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "destructive";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg" | "icon" | "icon-sm";
  isLoading?: boolean;
}

const base =
  "focus-ring inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-medium select-none cursor-pointer " +
  "rounded-[var(--cta-radius)] transition-[background-color,color,box-shadow,transform,filter] duration-150 ease-out " +
  "disabled:pointer-events-none disabled:opacity-45 active:translate-y-px";

const variants: Record<ButtonVariant, string> = {
  // Accent gradient in the app; scope-aware (lime pill on the editorial landing)
  primary: "bg-brand-fill text-brand-fg pop-sm press hover:brightness-[1.08]",
  secondary:
    "bg-raised text-fg border border-line-strong shadow-e1 hover:bg-overlay hover:border-line-strong hover:text-fg",
  outline:
    "bg-transparent text-fg border border-line-strong hover:bg-hover",
  ghost: "bg-transparent text-fg-muted hover:bg-hover hover:text-fg",
  danger:
    "bg-danger text-white shadow-e1 hover:brightness-110",
  destructive:
    "bg-danger-soft text-danger border border-transparent hover:border-danger/30",
};

const sizes = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-9 px-3.5 text-sm",
  lg: "h-11 px-5 text-[15px]",
  icon: "h-9 w-9",
  "icon-sm": "h-8 w-8",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={cn(base, variants[variant], sizes[size], className)}
      {...props}
    >
      {isLoading && (
        <svg
          className="-ml-0.5 h-4 w-4 animate-spin"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      )}
      {children}
    </button>
  )
);

Button.displayName = "Button";
