"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { CornerDownLeft, FolderGit2, MessageSquare, MoonStar, Search, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/theme/theme-provider";
import { useFocusTrap } from "@/components/ui/dialog";
import { Kbd, useModKey } from "@/components/ui/kbd";

export interface Command {
  id: string;
  label: string;
  group: string;
  icon?: React.ComponentType<{ className?: string }>;
  hint?: string;
  keywords?: string;
  shortcut?: string[];
  run: () => void;
}

interface PaletteContextValue {
  open: () => void;
  close: () => void;
  register: (key: string, commands: Command[]) => void;
  unregister: (key: string) => void;
}

const PaletteContext = createContext<PaletteContextValue>({
  open: () => {},
  close: () => {},
  register: () => {},
  unregister: () => {},
});

export function useCommandPalette() {
  return useContext(PaletteContext);
}

/** Registers page-specific commands (e.g. switch repo) while mounted */
export function useRegisterCommands(key: string, commands: Command[]) {
  const { register, unregister } = useCommandPalette();
  useEffect(() => {
    register(key, commands);
    return () => unregister(key);
  }, [key, commands, register, unregister]);
}

export function CommandPaletteProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [groups, setGroups] = useState<Record<string, Command[]>>({});
  const router = useRouter();
  const { resolvedTheme, toggleTheme } = useTheme();

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const register = useCallback((key: string, commands: Command[]) => {
    setGroups((g) => ({ ...g, [key]: commands }));
  }, []);
  const unregister = useCallback((key: string) => {
    setGroups((g) => {
      const next = { ...g };
      delete next[key];
      return next;
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const builtIn = useMemo<Command[]>(
    () => [
      {
        id: "nav-repos",
        label: "Go to Repositories",
        group: "Navigate",
        icon: FolderGit2,
        keywords: "dashboard home repos",
        run: () => router.push("/dashboard"),
      },
      {
        id: "nav-chat",
        label: "Go to Code Chat",
        group: "Navigate",
        icon: MessageSquare,
        keywords: "ask conversation",
        run: () => router.push("/dashboard/chat"),
      },
      {
        id: "theme",
        label: resolvedTheme === "dark" ? "Switch to light theme" : "Switch to dark theme",
        group: "Preferences",
        icon: resolvedTheme === "dark" ? Sun : MoonStar,
        keywords: "theme dark light mode appearance",
        shortcut: ["⇧", "⌘", "T"],
        run: toggleTheme,
      },
    ],
    [router, resolvedTheme, toggleTheme]
  );

  const allCommands = useMemo(() => [...Object.values(groups).flat(), ...builtIn], [groups, builtIn]);
  const value = useMemo(() => ({ open, close, register, unregister }), [open, close, register, unregister]);

  return (
    <PaletteContext.Provider value={value}>
      {children}
      {isOpen && <PaletteDialog commands={allCommands} onClose={close} />}
    </PaletteContext.Provider>
  );
}

function PaletteDialog({ commands, onClose }: { commands: Command[]; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const mod = useModKey();
  useFocusTrap(panelRef, true, inputRef);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    const terms = q.split(/\s+/);
    return commands.filter((c) => {
      const hay = `${c.label} ${c.hint ?? ""} ${c.keywords ?? ""} ${c.group}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }, [commands, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, Command[]>();
    filtered.forEach((c) => map.set(c.group, [...(map.get(c.group) ?? []), c]));
    return Array.from(map.entries());
  }, [filtered]);

  const ordered = useMemo(() => grouped.flatMap(([, items]) => items), [grouped]);
  const activeIndex = Math.min(active, Math.max(0, ordered.length - 1));

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const runCommand = (c: Command | undefined) => {
    if (!c) return;
    onClose();
    c.run();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((activeIndex + 1) % Math.max(1, ordered.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((activeIndex - 1 + ordered.length) % Math.max(1, ordered.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      runCommand(ordered[activeIndex]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  let index = -1;

  return createPortal(
    <div
      className="fixed inset-0 flex items-start justify-center p-4 pt-[14vh]"
      style={{ zIndex: "var(--z-palette)" as unknown as number }}
    >
      <div aria-hidden className="absolute inset-0 animate-fade-in bg-black/40 backdrop-blur-[2px] dark:bg-black/60" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onKeyDown={onKeyDown}
        className="relative w-full max-w-xl animate-scale-in overflow-hidden rounded-2xl border border-line-strong bg-overlay shadow-e3"
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="h-4 w-4 shrink-0 text-fg-subtle" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            placeholder="Type a command or search…"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-list"
            aria-activedescendant={ordered[activeIndex] ? `cmd-${ordered[activeIndex].id}` : undefined}
            className="h-12 flex-1 bg-transparent text-[15px] text-fg placeholder:text-fg-subtle focus:outline-none"
          />
          <Kbd>Esc</Kbd>
        </div>

        <div ref={listRef} id="command-list" role="listbox" aria-label="Commands" className="max-h-[min(400px,55vh)] overflow-y-auto p-1.5">
          {ordered.length === 0 && (
            <p className="px-3 py-8 text-center text-sm text-fg-muted">No results for “{query}”</p>
          )}
          {grouped.map(([group, items]) => (
            <div key={group} role="group" aria-label={group} className="pb-1">
              <div className="px-2.5 pb-1 pt-2 text-xs font-medium text-fg-subtle">{group}</div>
              {items.map((c) => {
                index += 1;
                const i = index;
                const Icon = c.icon;
                const selected = i === activeIndex;
                return (
                  <div
                    key={c.id}
                    id={`cmd-${c.id}`}
                    role="option"
                    aria-selected={selected}
                    data-index={i}
                    onMouseMove={() => active !== i && setActive(i)}
                    onClick={() => runCommand(c)}
                    className={cn(
                      "flex h-10 cursor-pointer items-center gap-3 rounded-lg px-2.5 text-sm transition-colors duration-75",
                      selected ? "bg-active text-fg" : "text-fg-muted"
                    )}
                  >
                    {Icon && <Icon className={cn("h-4 w-4 shrink-0", selected ? "text-fg" : "text-fg-subtle")} />}
                    <span className="truncate text-fg">{c.label}</span>
                    {c.hint && <span className="truncate font-mono text-xs text-fg-subtle">{c.hint}</span>}
                    <span className="ml-auto flex items-center gap-1">
                      {c.shortcut?.map((k) => <Kbd key={k}>{k === "⌘" ? mod : k}</Kbd>)}
                      {selected && !c.shortcut && <CornerDownLeft className="h-3.5 w-3.5 text-fg-subtle" />}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-4 border-t border-line px-4 py-2.5 text-xs text-fg-subtle">
          <span className="flex items-center gap-1.5">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> navigate
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>↵</Kbd> select
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
}
