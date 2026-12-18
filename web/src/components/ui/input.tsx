import React, { forwardRef } from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  /** Optional element rendered inside the field on the left (e.g. an icon) */
  leading?: React.ReactNode;
}

export const fieldClass =
  "w-full rounded-lg border bg-surface text-sm text-fg placeholder:text-fg-subtle " +
  "transition-[border-color,box-shadow] duration-150 ease-out " +
  "focus:outline-none focus:border-accent focus:shadow-glow " +
  "disabled:cursor-not-allowed disabled:opacity-50";

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, helperText, leading, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);
    const describedBy = error
      ? `${inputId}-error`
      : helperText
        ? `${inputId}-help`
        : undefined;

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="mb-1.5 block text-[13px] font-medium text-fg">
            {label}
          </label>
        )}
        <div className="relative">
          {leading && (
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-fg-subtle">
              {leading}
            </span>
          )}
          <input
            id={inputId}
            ref={ref}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={cn(
              fieldClass,
              "h-10 px-3",
              leading ? "pl-9" : undefined,
              error ? "border-danger focus:border-danger" : "border-line-strong hover:border-fg-subtle/40",
              className
            )}
            {...props}
          />
        </div>
        {error && (
          <p id={`${inputId}-error`} className="mt-1.5 text-xs text-danger">
            {error}
          </p>
        )}
        {helperText && !error && (
          <p id={`${inputId}-help`} className="mt-1.5 text-xs text-fg-subtle">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
