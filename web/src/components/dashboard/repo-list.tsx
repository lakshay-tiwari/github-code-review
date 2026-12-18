"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CircleAlert, FolderGit2, Plus, RefreshCw, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs } from "@/components/ui/tabs";
import { Dialog } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { useToast } from "@/components/ui/toast";
import { fieldClass } from "@/components/ui/input";
import { RepoCard } from "@/components/dashboard/repo-card";
import { relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface RepositoryItem {
  id: string;
  owner_id: string;
  github_url: string;
  owner: string;
  name: string;
  default_branch: string;
  latest_commit_sha?: string | null;
  status: "pending" | "indexing" | "ready" | "failed";
  error_message?: string | null;
  created_at: string;
  updated_at: string;
  latest_job?: {
    id: string;
    status: string;
    progress: number;
    current_step?: string | null;
  } | null;
}

type Filter = "all" | "ready" | "indexing" | "failed";

/** Loads the user's repositories; refreshes while any repo is indexing */
export function useRepositories() {
  const [repositories, setRepositories] = useState<RepositoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState<Date | null>(null);

  const refresh = useCallback(async (manual = false) => {
    if (manual) setIsRefreshing(true);
    try {
      const res = await fetch("/api/repositories", { cache: "no-store" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.detail || data.error || "We couldn't load your repositories.");
        return;
      }
      const data = await res.json();
      setRepositories(data.repositories || data.items || []);
      setError(null);
      setLastSynced(new Date());
    } catch {
      setError("We couldn't reach Cortex. Check that the engine is running.");
    } finally {
      setIsLoading(false);
      if (manual) setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => refresh(), 0);
    return () => clearTimeout(t);
  }, [refresh]);

  const hasActive = repositories.some((r) => r.status === "indexing" || r.status === "pending");
  useEffect(() => {
    if (!hasActive) return;
    const id = setInterval(() => refresh(), 4000);
    return () => clearInterval(id);
  }, [hasActive, refresh]);

  return { repositories, setRepositories, isLoading, error, isRefreshing, lastSynced, refresh };
}

type RepoState = ReturnType<typeof useRepositories>;

/* ------------------------------------------------------------ Status strip */

export function StatusStrip({ state }: { state: RepoState }) {
  const { repositories, isLoading, lastSynced } = state;
  const ready = repositories.filter((r) => r.status === "ready").length;
  const indexing = repositories.filter((r) => r.status === "indexing" || r.status === "pending").length;
  const failed = repositories.filter((r) => r.status === "failed").length;

  const health = failed > 0 ? "Needs attention" : indexing > 0 ? "Indexing" : repositories.length ? "Healthy" : "—";
  const healthDot = failed > 0 ? "bg-danger" : indexing > 0 ? "bg-accent animate-pulse" : repositories.length ? "bg-success" : "bg-fg-subtle";
  const healthDetail =
    failed > 0
      ? `${failed} failed${indexing ? ` · ${indexing} indexing` : ""}`
      : indexing > 0
        ? `${indexing} in progress`
        : repositories.length
          ? "All repositories up to date"
          : "No repositories yet";

  const items = [
    {
      label: "Repositories indexed",
      value: (
        <>
          {ready}
          <span className="text-fg-subtle"> / {repositories.length}</span>
        </>
      ),
      detail: repositories.length ? `${Math.round((ready / Math.max(1, repositories.length)) * 100)}% ready to chat` : "Add one to get started",
    },
    {
      label: "Index health",
      value: (
        <span className="flex items-center gap-2">
          <span aria-hidden className={cn("h-2 w-2 rounded-full", healthDot)} />
          {health}
        </span>
      ),
      detail: healthDetail,
    },
    {
      label: "Last sync",
      value: lastSynced ? relativeTime(lastSynced.toISOString()) : "—",
      detail: lastSynced ? lastSynced.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "Not synced yet",
    },
  ];

  return (
    <section
      aria-label="Workspace overview"
      className="grid grid-cols-3 divide-x divide-line overflow-hidden rounded-xl border border-line bg-raised shadow-e1"
    >
      {items.map((item) => (
        <div key={item.label} className="min-w-0 px-3 py-3 sm:px-5 sm:py-4">
          <p className="truncate text-xs text-fg-muted sm:text-[13px]">{item.label}</p>
          {isLoading ? (
            <>
              <Skeleton className="mt-2 h-6 w-20" />
              <Skeleton className="mt-2 h-3.5 w-28" />
            </>
          ) : (
            <>
              <p className="mt-1 truncate text-base font-semibold tabular-nums tracking-[-0.02em] text-fg sm:text-xl">{item.value}</p>
              <p className="mt-0.5 truncate text-xs text-fg-subtle">{item.detail}</p>
            </>
          )}
        </div>
      ))}
    </section>
  );
}

/* --------------------------------------------------------- Repository list */

interface RepoListProps {
  state: RepoState;
  onAdd: () => void;
}

export function RepoList({ state, onAdd }: RepoListProps) {
  const { repositories, setRepositories, isLoading, error, isRefreshing, refresh } = state;
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [pendingRemove, setPendingRemove] = useState<RepositoryItem | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  // "/" focuses search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !/input|textarea|select/i.test(t.tagName) && !t.isContentEditable) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const counts = useMemo(
    () => ({
      all: repositories.length,
      ready: repositories.filter((r) => r.status === "ready").length,
      indexing: repositories.filter((r) => r.status === "indexing" || r.status === "pending").length,
      failed: repositories.filter((r) => r.status === "failed").length,
    }),
    [repositories]
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return repositories.filter((r) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "indexing" ? r.status === "indexing" || r.status === "pending" : r.status === filter);
      const matchesQuery = !q || `${r.owner}/${r.name}`.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [repositories, query, filter]);

  const handleReindex = async (repo: RepositoryItem) => {
    try {
      const res = await fetch(`/api/repositories/${repo.id}/reindex`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({
          variant: "error",
          title: "Couldn't start re-indexing",
          description: typeof data.detail === "string" ? data.detail : "Please try again in a moment.",
        });
        return;
      }
      toast({ title: "Re-indexing started", description: `${repo.owner}/${repo.name} will be refreshed shortly.` });
      refresh();
    } catch {
      toast({ variant: "error", title: "Couldn't reach Cortex", description: "Check that the engine is running." });
    }
  };

  const confirmRemove = async () => {
    if (!pendingRemove) return;
    setIsRemoving(true);
    const repo = pendingRemove;
    try {
      const res = await fetch(`/api/repositories/${repo.id}`, { method: "DELETE" });
      if (!res.ok && res.status !== 204) {
        const data = await res.json().catch(() => ({}));
        throw new Error(typeof data.detail === "string" ? data.detail : "Please try again.");
      }
      setRepositories((list) => list.filter((r) => r.id !== repo.id));
      toast({ variant: "success", title: "Repository removed", description: `${repo.owner}/${repo.name}` });
      setPendingRemove(null);
    } catch (err) {
      toast({
        variant: "error",
        title: "Couldn't remove repository",
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setIsRemoving(false);
    }
  };

  /* Loading */
  if (isLoading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading repositories">
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-full max-w-xs rounded-lg" />
          <Skeleton className="ml-auto h-8 w-64 rounded-lg" />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[136px] rounded-xl border border-line bg-raised p-4">
              <div className="flex gap-3">
                <Skeleton className="h-8 w-8 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
              <Skeleton className="mt-12 h-3 w-40" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* Error */
  if (error && repositories.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-line bg-raised px-6 py-14 text-center shadow-e1">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-danger-soft text-danger">
          <CircleAlert className="h-5 w-5" />
        </span>
        <h3 className="mt-4 text-[15px] font-semibold text-fg">We couldn&apos;t load your repositories</h3>
        <p className="mt-1 max-w-sm text-sm text-fg-muted">{error}</p>
        <Button variant="secondary" size="sm" className="mt-5" onClick={() => refresh(true)} isLoading={isRefreshing}>
          {!isRefreshing && <RefreshCw className="h-3.5 w-3.5" />}
          Try again
        </Button>
      </div>
    );
  }

  /* Empty */
  if (repositories.length === 0) {
    return (
      <div className="relative overflow-hidden rounded-xl border border-dashed border-line-strong px-6 py-16 text-center">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-48 w-96 rounded-full bg-accent/10 blur-3xl" />
        <span className="relative mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-raised text-fg-muted shadow-e2">
          <FolderGit2 className="h-5 w-5" />
        </span>
        <h3 className="relative mt-5 text-base font-semibold tracking-[-0.01em] text-fg">Connect your first repository</h3>
        <p className="relative mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-fg-muted">
          Paste a public GitHub link. Cortex indexes the code so you can ask questions and get answers cited to the exact line.
        </p>
        <Button className="relative mt-6" onClick={onAdd}>
          <Plus className="h-4 w-4" />
          Add repository
        </Button>
        <ol className="relative mx-auto mt-8 flex max-w-md flex-col justify-center gap-2 text-left text-[13px] text-fg-muted sm:flex-row sm:gap-6">
          {["Paste a GitHub URL", "We index the code", "Ask anything"].map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-line-strong text-[11px] font-medium text-fg-subtle">
                {i + 1}
              </span>
              {s}
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder="Filter repositories"
            aria-label="Filter repositories"
            className={cn(fieldClass, "h-9 border-line-strong pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden")}
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear filter"
              className="focus-ring absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-fg-subtle hover:text-fg"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <Kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2">/</Kbd>
          )}
        </div>
        <div className="flex items-center gap-2 overflow-x-auto sm:ml-auto">
          <Tabs<Filter>
            aria-label="Filter by status"
            controls="repo-grid"
            value={filter}
            onValueChange={setFilter}
            items={[
              { value: "all", label: "All", count: counts.all },
              { value: "ready", label: "Ready", count: counts.ready },
              { value: "indexing", label: "Indexing", count: counts.indexing },
              { value: "failed", label: "Failed", count: counts.failed },
            ]}
          />
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => refresh(true)}
            aria-label="Refresh repositories"
            title="Refresh"
          >
            <RefreshCw className={cn("h-4 w-4", isRefreshing && "animate-spin")} />
          </Button>
        </div>
      </div>

      {/* Grid */}
      <div id="repo-grid" role="tabpanel" aria-label="Repositories">
        {visible.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line-strong px-6 py-12 text-center">
            <p className="text-sm font-medium text-fg">No repositories match</p>
            <p className="mt-1 text-[13px] text-fg-muted">Try a different name or status filter.</p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
            >
              Clear filters
            </Button>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((repo) => (
              <li key={repo.id} className="animate-fade-in-up">
                <RepoCard repo={repo} onReindex={handleReindex} onRemove={setPendingRemove} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog
        open={!!pendingRemove}
        onClose={() => !isRemoving && setPendingRemove(null)}
        dismissible={!isRemoving}
        size="sm"
        title="Remove repository?"
        description={
          pendingRemove ? (
            <>
              <span className="font-medium text-fg">
                {pendingRemove.owner}/{pendingRemove.name}
              </span>{" "}
              and its index will be removed. Chat threads for this repository will no longer be available.
            </>
          ) : null
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setPendingRemove(null)} disabled={isRemoving}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmRemove} isLoading={isRemoving}>
              Remove
            </Button>
          </>
        }
      />
    </div>
  );
}
