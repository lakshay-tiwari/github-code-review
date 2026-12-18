"use client";

import { usePathname } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/app-shell";
import { CommandPaletteProvider } from "@/components/command/command-palette";
import { ToastProvider } from "@/components/ui/toast";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isChatRoute =
    pathname === "/dashboard/chat" || pathname?.startsWith("/dashboard/chat/");

  return (
    <ToastProvider>
      <CommandPaletteProvider>
        {isChatRoute ? (
          // Chat workspace manages its own rail + threads + conversation layout
          <div className="flex h-dvh w-full flex-col overflow-hidden bg-canvas text-fg">{children}</div>
        ) : (
          <DashboardShell>{children}</DashboardShell>
        )}
      </CommandPaletteProvider>
    </ToastProvider>
  );
}
