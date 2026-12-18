"use client";

import { Menu as MenuIcon } from "lucide-react";
import { useShell } from "@/components/dashboard/app-shell";

interface HeaderProps {
  title: string;
  subtitle?: string;
  /** Right-aligned page actions */
  actions?: React.ReactNode;
}

export function DashboardHeader({ title, subtitle, actions }: HeaderProps) {
  const { openNav } = useShell();

  return (
    <header
      className="sticky top-0 flex h-14 items-center gap-3 border-b border-line bg-canvas/55 px-4 backdrop-blur-xl sm:px-6 lg:px-8"
      style={{ zIndex: "var(--z-sticky)" as unknown as number }}
    >
      <button
        type="button"
        onClick={openNav}
        aria-label="Open navigation"
        className="focus-ring -ml-1 rounded-md p-1.5 text-fg-muted hover:bg-hover hover:text-fg lg:hidden"
      >
        <MenuIcon className="h-5 w-5" />
      </button>
      <div className="flex min-w-0 flex-1 items-baseline gap-3">
        <h1 className="truncate text-[15px] font-semibold tracking-[-0.01em] text-fg">{title}</h1>
        {subtitle && <p className="hidden truncate text-[13px] text-fg-subtle sm:block">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}
