"use client";

import React, { useMemo, useState } from "react";
import { MessageSquare, PanelLeftClose, Search, SquarePen, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { relativeTime } from "@/lib/format";
import { Tooltip } from "@/components/ui/tooltip";
import { Skeleton } from "@/components/ui/skeleton";

export interface Repository {
  id: string;
  name: string;
  owner: string;
  default_branch: string;
  status: string;
  github_url?: string;
  latest_commit_sha?: string | null;
  latest_job?: { progress?: number; current_step?: string | null } | null;
}

export interface Conversation {
  id: string;
  repository_id: string;
  title: string;
  created_at: string;
  updated_at?: string;
}

export interface ChatHistorySidebarProps {
  repositories: Repository[];
  selectedRepoId: string;
  onSelectRepo?: (repoId: string) => void;
  conversations: Conversation[];
  activeConvId: string;
  onSelectConv: (convId: string) => void;
  onNewConv: () => void;
  onDeleteConv: (convId: string) => void;
  showCollapseButton?: boolean;
  onCollapse?: () => void;
  isLoading?: boolean;
  className?: string;
}

function groupLabel(iso: string, now: number): string {
  const d = new Date(iso);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.floor((today.getTime() - new Date(d).setHours(0, 0, 0, 0)) / 86_400_000);
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return "Previous 7 days";
  if (diffDays < 30) return "Previous 30 days";
  return "Older";
}

/** Collapsible list of chat threads for the selected repository */
export function ChatHistorySidebar({
  repositories,
  selectedRepoId,
  conversations,
  activeConvId,
  onSelectConv,
  onNewConv,
  onDeleteConv,
  showCollapseButton = false,
  onCollapse,
  isLoading = false,
  className,
}: ChatHistorySidebarProps) {
  const [query, setQuery] = useState("");
  const repo = repositories.find((r) => r.id === selectedRepoId);
  const [now] = useState(() => Date.now());

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = conversations.filter((c) => !q || c.title.toLowerCase().includes(q));
    const map = new Map<string, Conversation[]>();
    list.forEach((c) => {
      const key = groupLabel(c.updated_at || c.created_at, now);
      map.set(key, [...(map.get(key) ?? []), c]);
    });
    return Array.from(map.entries());
  }, [conversations, query, now]);

  return (
    <aside aria-label="Chat threads" className={cn("flex h-full w-full flex-col overflow-hidden bg-surface", className)}>
      {/* Header */}
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-[13px] font-semibold text-fg">Threads</h2>
          {repo && (
            <p className="truncate text-xs text-fg-subtle">
              {repo.owner}/{repo.name}
            </p>
          )}
        </div>
        <Tooltip content="New thread" side="bottom">
          <button
            type="button"
            onClick={onNewConv}
            aria-label="New chat thread"
            className="focus-ring rounded-md p-1.5 text-fg-muted transition-colors hover:bg-hover hover:text-fg"
          >
            <SquarePen className="h-4 w-4" />
          </button>
        </Tooltip>
        {showCollapseButton && onCollapse && (
          <Tooltip content="Hide threads" side="bottom">
            <button
              type="button"
              onClick={onCollapse}
              aria-label="Collapse Chat History"
              className="focus-ring rounded-md p-1.5 text-fg-muted transition-colors hover:bg-hover hover:text-fg"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </Tooltip>
        )}
      </div>

      {/* Search */}
      {conversations.length > 4 && (
        <div className="shrink-0 px-3 pt-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-subtle" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search threads"
              aria-label="Search threads"
              className="h-8 w-full rounded-lg border border-line bg-canvas pl-8 pr-2 text-[13px] text-fg placeholder:text-fg-subtle focus:border-accent focus:shadow-glow focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
          </div>
        </div>
      )}

      {/* List */}
      <nav aria-label="Threads" className="flex-1 overflow-y-auto px-2 py-2">
        {isLoading ? (
          <div className="space-y-1 px-1 pt-1" aria-busy="true">
            {[80, 64, 72, 56].map((w, i) => (
              <div key={i} className="flex h-9 items-center justify-between gap-3 px-2">
                <Skeleton className="h-3.5" style={{ width: `${w}%` }} />
                <Skeleton className="h-3 w-6" />
              </div>
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-10 text-center">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-raised text-fg-subtle">
              <MessageSquare className="h-4 w-4" />
            </span>
            <p className="mt-3 text-[13px] font-medium text-fg">No threads yet</p>
            <p className="mt-1 text-xs leading-relaxed text-fg-subtle">Ask a question to start your first thread.</p>
          </div>
        ) : groups.length === 0 ? (
          <p className="px-3 py-6 text-center text-xs text-fg-subtle">No threads match “{query}”</p>
        ) : (
          groups.map(([label, items]) => (
            <div key={label} className="mb-3">
              <h3 className="px-2.5 pb-1 pt-1 text-xs font-medium text-fg-subtle">{label}</h3>
              <ul className="space-y-px">
                {items.map((conv) => {
                  const active = conv.id === activeConvId;
                  return (
                    <li key={conv.id} className="group/thread relative">
                      <Tooltip content={conv.title} side="right" delay={600}>
                        <button
                          type="button"
                          onClick={() => onSelectConv(conv.id)}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "focus-ring flex h-9 w-full items-center gap-2 rounded-lg pl-2.5 pr-2 text-left text-[13px] transition-colors duration-100",
                            active ? "bg-active text-fg" : "text-fg-muted hover:bg-hover hover:text-fg"
                          )}
                        >
                          <span className="min-w-0 flex-1 truncate">{conv.title}</span>
                          <span className="shrink-0 text-[11px] tabular-nums text-fg-subtle transition-opacity group-hover/thread:opacity-0 group-focus-within/thread:opacity-0">
                            {relativeTime(conv.updated_at || conv.created_at, now).replace(" ago", "")}
                          </span>
                        </button>
                      </Tooltip>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteConv(conv.id);
                        }}
                        aria-label={`Delete thread ${conv.title}`}
                        className="focus-ring absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-fg-subtle opacity-0 transition-opacity hover:bg-active hover:text-danger focus-visible:opacity-100 group-hover/thread:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </nav>
    </aside>
  );
}
