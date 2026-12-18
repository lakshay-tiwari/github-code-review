"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

interface MenuContextValue {
  close: () => void;
}

const MenuContext = createContext<MenuContextValue>({ close: () => {} });

interface MenuProps {
  /** The trigger element (usually a Button). Receives aria + click wiring. */
  trigger: React.ReactElement<React.ButtonHTMLAttributes<HTMLButtonElement>>;
  children: React.ReactNode;
  align?: "start" | "end";
  className?: string;
}

/**
 * Accessible dropdown menu (role="menu"): opens on click / Enter / ArrowDown,
 * arrow keys move between items, Escape and outside clicks close it and
 * return focus to the trigger. Rendered in a portal so it is never clipped.
 */
export function Menu({ trigger, children, align = "end", className }: MenuProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left?: number; right?: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();

  const close = useCallback((refocus = true) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  }, []);

  const place = useCallback(() => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    setPos(
      align === "end"
        ? { top: r.bottom + 6, right: window.innerWidth - r.right }
        : { top: r.bottom + 6, left: r.left }
    );
  }, [align]);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const items = () =>
      Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? []);
    requestAnimationFrame(() => items()[0]?.focus());

    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!menuRef.current?.contains(t) && !triggerRef.current?.contains(t)) close(false);
    };
    const onKey = (e: KeyboardEvent) => {
      const list = items();
      const idx = list.indexOf(document.activeElement as HTMLElement);
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        list[(idx + 1) % list.length]?.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        list[(idx - 1 + list.length) % list.length]?.focus();
      } else if (e.key === "Home") {
        e.preventDefault();
        list[0]?.focus();
      } else if (e.key === "End") {
        e.preventDefault();
        list[list.length - 1]?.focus();
      } else if (e.key === "Tab") {
        close(false);
      }
    };
    const onResize = () => close(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [open, close]);

  const child = React.Children.only(trigger);
  const triggerEl = React.cloneElement(child, {
    ref: (node: HTMLButtonElement | null) => {
      triggerRef.current = node;
    },
    "aria-haspopup": "menu",
    "aria-expanded": open,
    "aria-controls": open ? menuId : undefined,
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
      child.props.onClick?.(e);
      e.stopPropagation();
      setOpen((o) => !o);
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>) => {
      child.props.onKeyDown?.(e);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setOpen(true);
      }
    },
  } as React.ButtonHTMLAttributes<HTMLButtonElement>);

  return (
    <MenuContext.Provider value={{ close: () => close() }}>
      {triggerEl}
      {open &&
        pos &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            style={{ ...pos, zIndex: "var(--z-popover)" as unknown as number }}
            onClick={(e) => e.stopPropagation()}
            className={cn(
              "fixed min-w-48 animate-scale-in rounded-xl border border-line-strong bg-overlay p-1 shadow-e3",
              align === "end" ? "origin-top-right" : "origin-top-left",
              className
            )}
          >
            {children}
          </div>,
          document.body
        )}
    </MenuContext.Provider>
  );
}

interface MenuItemProps {
  children: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  onSelect?: () => void;
  href?: string;
  external?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  shortcut?: React.ReactNode;
}

export function MenuItem({ children, icon: Icon, onSelect, href, external, destructive, disabled, shortcut }: MenuItemProps) {
  const { close } = useContext(MenuContext);
  const cls = cn(
    "focus-ring flex h-8 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] outline-none transition-colors duration-100",
    "focus:bg-hover hover:bg-hover",
    destructive ? "text-danger" : "text-fg",
    disabled && "pointer-events-none opacity-45"
  );
  const content = (
    <>
      {Icon && <Icon className={cn("h-4 w-4 shrink-0", destructive ? "text-danger" : "text-fg-muted")} />}
      <span className="flex-1 truncate">{children}</span>
      {shortcut && <span className="ml-4 text-xs text-fg-subtle">{shortcut}</span>}
    </>
  );

  if (href) {
    return (
      <a
        role="menuitem"
        tabIndex={-1}
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        aria-disabled={disabled || undefined}
        className={cls}
        onClick={() => close()}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      aria-disabled={disabled || undefined}
      className={cls}
      onClick={() => {
        if (disabled) return;
        close();
        onSelect?.();
      }}
    >
      {content}
    </button>
  );
}

export function MenuSeparator() {
  return <div role="separator" className="my-1 h-px bg-line" />;
}

export function MenuLabel({ children }: { children: React.ReactNode }) {
  return <div className="px-2.5 pb-1 pt-1.5 text-xs font-medium text-fg-subtle">{children}</div>;
}
