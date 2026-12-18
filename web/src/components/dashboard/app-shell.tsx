"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { SystemStatus } from "@/components/dashboard/system-status";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { useFocusTrap } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { AppBackdrop } from "@/components/ui/backdrop";

interface ShellContextValue {
  openNav: () => void;
}

const ShellContext = createContext<ShellContextValue>({ openNav: () => {} });

/** Opens the mobile navigation drawer */
export function useShell() {
  return useContext(ShellContext);
}

/** Status, theme and account controls shown at the bottom of the sidebar */
export function SidebarFooter({ compact = false }: { compact?: boolean }) {
  return (
    <>
      <SystemStatus compact={compact} />
      <div
        className={cn(
          "flex items-center border-t border-line pt-3",
          compact ? "flex-col gap-2 border-t-0 pt-1" : "mt-1 justify-between px-1"
        )}
      >
        <UserButton
          appearance={{
            elements: { avatarBox: "h-7 w-7 ring-1 ring-[var(--line-strong)]" },
          }}
        />
        <ThemeToggle size="sm" className={compact ? "" : "shadow-none"} />
      </div>
    </>
  );
}

/** Off-canvas navigation for small screens */
export function MobileNavDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const lastPath = useRef(pathname);
  useFocusTrap(ref, open);

  useEffect(() => {
    if (lastPath.current !== pathname) {
      lastPath.current = pathname;
      onClose();
    }
  }, [pathname, onClose]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 lg:hidden" style={{ zIndex: "var(--z-drawer)" as unknown as number }}>
      <div aria-hidden className="absolute inset-0 animate-fade-in bg-black/40 dark:bg-black/60" onClick={onClose} />
      <div ref={ref} role="dialog" aria-modal="true" aria-label="Navigation" className="absolute inset-y-0 left-0 animate-slide-in-left shadow-e3">
        <DashboardSidebar onItemClick={onClose} footer={<SidebarFooter />} className="w-[272px]" />
      </div>
    </div>,
    document.body
  );
}

/** Layout for non-chat dashboard pages: sidebar on desktop, drawer on mobile */
export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);
  const openNav = useCallback(() => setNavOpen(true), []);
  const closeNav = useCallback(() => setNavOpen(false), []);

  return (
    <ShellContext.Provider value={{ openNav }}>
      <div className="flex min-h-dvh bg-canvas text-fg">
        <div className="sticky top-0 hidden h-dvh lg:block">
          <DashboardSidebar footer={<SidebarFooter />} />
        </div>
        <div className="relative isolate flex min-w-0 flex-1 flex-col">
          <AppBackdrop variant="dashboard" />
          {children}
        </div>
      </div>
      <MobileNavDrawer open={navOpen} onClose={closeNav} />
    </ShellContext.Provider>
  );
}

export { ShellContext };
