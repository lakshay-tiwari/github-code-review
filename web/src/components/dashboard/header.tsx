"use client";

import { UserButton } from "@clerk/nextjs";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme/theme-toggle";

interface HeaderProps {
  title: string;
  subtitle?: string;
}

export function DashboardHeader({ title, subtitle }: HeaderProps) {
  return (
    <header className="h-20 border-b-2 border-slate-900 dark:border-b dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-950/80 px-6 lg:px-8 flex items-center justify-between backdrop-blur-md sticky top-0 z-40 transition-colors">
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.04em] text-slate-900 dark:font-semibold dark:tracking-[-0.03em] dark:text-white">
          {title}
        </h1>
        {subtitle && <p className="mt-0.5 text-[13px] text-slate-600 dark:text-zinc-400">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        <Badge variant="outline" className="hidden sm:inline-flex">
          V1 Foundation Shell
        </Badge>
        <ThemeToggle size="sm" />
        <UserButton
          appearance={{
            elements: {
              avatarBox: "h-8 w-8 ring-2 ring-slate-900 dark:ring-1 dark:ring-zinc-700",
            },
          }}
        />
      </div>
    </header>
  );
}
