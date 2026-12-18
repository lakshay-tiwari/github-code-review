"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Code2, FolderGit2, MessageSquare, PanelLeftClose, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip } from "@/components/ui/tooltip";
import { Kbd, useModKey } from "@/components/ui/kbd";
import { useCommandPalette } from "@/components/command/command-palette";

export interface DashboardSidebarProps {
  className?: string;
  /** "full" (labels) or "rail" (icons only, used on the chat screen) */
  variant?: "full" | "rail";
  showCollapseButton?: boolean;
  onCollapse?: () => void;
  onItemClick?: () => void;
  /** Bottom area: status, theme, account (wired by the app shell) */
  footer?: React.ReactNode;
}

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  match: (path: string) => boolean;
}

const navItems: NavItem[] = [
  {
    name: "Repositories",
    href: "/dashboard",
    icon: FolderGit2,
    match: (p) => p === "/dashboard",
  },
  {
    name: "Code Chat",
    href: "/dashboard/chat",
    icon: MessageSquare,
    match: (p) => p.startsWith("/dashboard/chat"),
  },
];

export function DashboardSidebar({
  className,
  variant = "full",
  showCollapseButton = false,
  onCollapse,
  onItemClick,
  footer,
}: DashboardSidebarProps) {
  const pathname = usePathname() ?? "";
  const { open: openPalette } = useCommandPalette();
  const mod = useModKey();
  const rail = variant === "rail";

  return (
    <aside
      aria-label="Main navigation"
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-line bg-surface",
        rail ? "w-[60px] items-center px-2 py-3" : "w-60 p-3",
        className
      )}
    >
      {/* Brand */}
      <div className={cn("flex items-center", rail ? "justify-center pb-3" : "justify-between px-1.5 pb-3")}>
        <Link
          href="/"
          onClick={onItemClick}
          aria-label="Cortex home"
          className="focus-ring flex min-w-0 items-center gap-2.5 rounded-lg"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-fg text-canvas shadow-e1">
            <Code2 className="h-4 w-4" />
          </span>
          <span className={cn("truncate text-[15px] font-semibold tracking-[-0.02em] text-fg", rail && "sr-only")}>
            Cortex
          </span>
        </Link>

        {!rail && showCollapseButton && onCollapse && (
          <Tooltip content="Collapse sidebar" side="right">
            <button
              type="button"
              onClick={onCollapse}
              aria-label="Collapse Main Sidebar"
              className="focus-ring rounded-md p-1.5 text-fg-subtle transition-colors hover:bg-hover hover:text-fg"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </Tooltip>
        )}
      </div>

      {/* Search / command palette */}
      {rail ? (
        <Tooltip content={`Search  ${mod} K`} side="right">
          <button
            type="button"
            onClick={() => openPalette()}
            aria-label="Open command palette"
            className="focus-ring mb-2 flex h-9 w-9 items-center justify-center rounded-lg text-fg-muted transition-colors hover:bg-hover hover:text-fg"
          >
            <Search className="h-[18px] w-[18px]" />
          </button>
        </Tooltip>
      ) : (
        <button
          type="button"
          onClick={() => openPalette()}
          className="focus-ring mb-3 flex h-9 w-full items-center gap-2 rounded-lg border border-line bg-canvas px-2.5 text-[13px] text-fg-subtle shadow-e1 transition-colors hover:border-line-strong hover:text-fg-muted"
        >
          <Search className="h-4 w-4" />
          <span className="flex-1 truncate text-left">Search…</span>
          <span className="flex items-center gap-0.5">
            <Kbd>{mod}</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>
      )}

      {/* Navigation */}
      <nav className={cn("flex flex-col gap-0.5", rail && "items-center")} aria-label="Dashboard">
        {navItems.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          const link = (
            <Link
              key={item.name}
              href={item.href}
              onClick={onItemClick}
              aria-current={active ? "page" : undefined}
              aria-label={rail ? item.name : undefined}
              className={cn(
                "focus-ring group relative flex items-center rounded-lg text-[13px] font-medium transition-colors duration-150",
                rail ? "h-9 w-9 justify-center" : "h-8 gap-2.5 px-2.5",
                active ? "bg-active text-fg" : "text-fg-muted hover:bg-hover hover:text-fg"
              )}
            >
              {active && !rail && (
                <span aria-hidden className="absolute -left-3 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-accent" />
              )}
              <Icon className={cn("shrink-0", rail ? "h-[18px] w-[18px]" : "h-4 w-4", active ? "text-accent-text" : "")} />
              <span className={cn(rail && "sr-only")}>{item.name}</span>
            </Link>
          );
          return rail ? (
            <Tooltip key={item.name} content={item.name} side="right">
              {link}
            </Tooltip>
          ) : (
            link
          );
        })}
      </nav>

      {footer && <div className={cn("mt-auto flex flex-col gap-1 pt-3", rail && "items-center")}>{footer}</div>}
    </aside>
  );
}
