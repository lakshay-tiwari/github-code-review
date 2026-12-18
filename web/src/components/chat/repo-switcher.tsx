"use client";

import React from "react";
import { Check, ChevronsUpDown, GitBranch, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Menu, MenuItem, MenuLabel, MenuSeparator } from "@/components/ui/menu";
import { GitHubIcon } from "@/components/icons/github";
import type { Repository } from "@/components/chat/chat-history-sidebar";

/** Header control: current repo + branch, opens a list of repositories */
export function RepoSwitcher({
  repositories,
  selectedId,
  onSelect,
}: {
  repositories: Repository[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const repo = repositories.find((r) => r.id === selectedId);

  return (
    <Menu
      align="start"
      className="w-72"
      trigger={
        <button
          type="button"
          aria-label={repo ? `Repository: ${repo.owner}/${repo.name}. Switch repository` : "Choose repository"}
          className="focus-ring flex h-8 min-w-0 max-w-full items-center gap-2 rounded-lg px-2 text-[13px] transition-colors hover:bg-hover"
        >
          <GitHubIcon className="h-3.5 w-3.5 shrink-0 text-fg-muted" />
          <span className="truncate font-medium text-fg">{repo ? repo.name : "Choose repository"}</span>
          {repo && (
            <span className="hidden shrink-0 items-center gap-1 rounded-md border border-line bg-hover px-1.5 py-px font-mono text-[11px] text-fg-muted sm:flex">
              <GitBranch className="h-3 w-3" />
              {repo.default_branch}
            </span>
          )}
          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-fg-subtle" />
        </button>
      }
    >
      <MenuLabel>Repositories</MenuLabel>
      <div className="max-h-72 overflow-y-auto">
        {repositories.map((r) => {
          const ready = r.status === "ready";
          return (
            <MenuItem key={r.id} onSelect={() => onSelect(r.id)} disabled={!ready}>
              <span className="flex min-w-0 items-center gap-2">
                <span className={cn("truncate", r.id === selectedId && "font-medium")}>
                  <span className="text-fg-subtle">{r.owner}/</span>
                  {r.name}
                </span>
                {!ready && <span className="shrink-0 text-xs text-fg-subtle">{r.status === "failed" ? "failed" : "indexing"}</span>}
                {r.id === selectedId && <Check className="ml-auto h-3.5 w-3.5 shrink-0 text-accent-text" />}
              </span>
            </MenuItem>
          );
        })}
      </div>
      <MenuSeparator />
      <MenuItem icon={Plus} href="/dashboard">
        Add repository
      </MenuItem>
    </Menu>
  );
}
