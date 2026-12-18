"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, GitBranch, GitCommitHorizontal, MessageSquare, MoreHorizontal, RotateCw, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { relativeTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Menu, MenuItem, MenuSeparator } from "@/components/ui/menu";
import { GitHubIcon } from "@/components/icons/github";
import { IndexProgress } from "@/components/dashboard/index-progress";
import type { RepositoryItem } from "@/components/dashboard/repo-list";

const statusMeta: Record<
  RepositoryItem["status"],
  { label: string; variant: "success" | "indigo" | "warning" | "destructive" | "default" }
> = {
  ready: { label: "Ready", variant: "success" },
  indexing: { label: "Indexing", variant: "indigo" },
  pending: { label: "Queued", variant: "default" },
  failed: { label: "Failed", variant: "destructive" },
};

interface RepoCardProps {
  repo: RepositoryItem;
  onReindex: (repo: RepositoryItem) => void;
  onRemove: (repo: RepositoryItem) => void;
}

export function RepoCard({ repo, onReindex, onRemove }: RepoCardProps) {
  const meta = statusMeta[repo.status] ?? statusMeta.pending;
  const busy = repo.status === "indexing" || repo.status === "pending";
  const ready = repo.status === "ready";
  const chatHref = `/dashboard/chat?repo_id=${repo.id}`;

  return (
    <article
      className={cn(
        "group relative flex min-h-[136px] flex-col rounded-xl border border-line bg-raised p-4 shadow-e1",
        "transition-[border-color,box-shadow,transform] duration-200 ease-out",
        "hover:border-line-strong hover:shadow-e2 focus-within:border-line-strong"
      )}
    >
      {/* Title row */}
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-fg-muted">
          <GitHubIcon className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-semibold leading-5 tracking-[-0.01em] text-fg">
            {ready ? (
              <Link href={chatHref} className="focus-ring rounded-sm after:absolute after:inset-0 after:rounded-xl after:content-['']">
                {repo.name}
              </Link>
            ) : (
              repo.name
            )}
          </h3>
          <p className="truncate text-[13px] text-fg-subtle">{repo.owner}</p>
        </div>
        <Badge variant={meta.variant} dot className="relative">
          {meta.label}
        </Badge>
        <Menu
          trigger={
            <button
              type="button"
              aria-label={`More actions for ${repo.owner}/${repo.name}`}
              className="focus-ring relative -mr-1.5 -mt-0.5 rounded-md p-1 text-fg-subtle transition-colors hover:bg-hover hover:text-fg"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          }
        >
          {ready && (
            <MenuItem icon={MessageSquare} href={chatHref}>
              Open chat
            </MenuItem>
          )}
          <MenuItem icon={RotateCw} onSelect={() => onReindex(repo)} disabled={busy}>
            Re-index
          </MenuItem>
          <MenuItem icon={ArrowUpRight} href={repo.github_url} external>
            Open on GitHub
          </MenuItem>
          <MenuSeparator />
          <MenuItem icon={Trash2} destructive onSelect={() => onRemove(repo)}>
            Remove
          </MenuItem>
        </Menu>
      </div>

      {/* Body */}
      <div className="mt-auto pt-5">
        {busy ? (
          <IndexProgress progress={repo.latest_job?.progress ?? 0} step={repo.latest_job?.current_step ?? repo.status} />
        ) : repo.status === "failed" ? (
          <p className="line-clamp-2 text-[13px] leading-relaxed text-danger" title={repo.error_message ?? undefined}>
            {repo.error_message || "Indexing didn't finish. Try re-indexing."}
          </p>
        ) : (
          <div className="flex items-center gap-3 text-xs text-fg-subtle">
            <span className="flex min-w-0 items-center gap-1">
              <GitBranch className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate font-mono">{repo.default_branch}</span>
            </span>
            {repo.latest_commit_sha && (
              <span className="flex items-center gap-1">
                <GitCommitHorizontal className="h-3.5 w-3.5 shrink-0" />
                <span className="font-mono">{repo.latest_commit_sha.slice(0, 7)}</span>
              </span>
            )}
            <span className="ml-auto shrink-0 transition-opacity duration-150 group-hover:opacity-0">{relativeTime(repo.updated_at)}</span>
          </div>
        )}
      </div>

      {/* Hover action */}
      {ready && (
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-3.5 right-4 flex items-center gap-1 rounded-md bg-accent-soft px-2 py-1 text-xs font-medium text-accent-text opacity-0 transition-opacity duration-150 group-hover:opacity-100"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          Chat
        </span>
      )}
    </article>
  );
}
