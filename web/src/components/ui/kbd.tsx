import React from "react";
import { cn } from "@/lib/utils";

/** Keyboard key hint, e.g. <Kbd>⌘</Kbd><Kbd>K</Kbd> */
export function Kbd({ className, children, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] border border-line-strong bg-hover px-1 font-sans text-[11px] font-medium text-fg-muted",
        className
      )}
      {...props}
    >
      {children}
    </kbd>
  );
}

/** "⌘" on Apple platforms, "Ctrl" elsewhere. Safe during SSR (defaults to ⌘). */
export function useModKey(): string {
  const [mod, setMod] = React.useState("⌘");
  React.useEffect(() => {
    const platform =
      (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ||
      navigator.platform ||
      "";
    if (!/mac|iphone|ipad/i.test(platform)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- platform is only known after mount
      setMod("Ctrl");
    }
  }, []);
  return mod;
}
