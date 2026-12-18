"use client";

import React from "react";
import { Plus, Trash2, MessageSquare, PanelLeftClose } from "lucide-react";

export interface Repository {
  id: string;
  name: string;
  owner: string;
  default_branch: string;
  status: string;
}

export interface Conversation {
  id: string;
  repository_id: string;
  title: string;
  created_at: string;
}

export interface ChatHistorySidebarProps {
  repositories: Repository[];
  selectedRepoId: string;
  onSelectRepo: (repoId: string) => void;
  conversations: Conversation[];
  activeConvId: string;
  onSelectConv: (convId: string) => void;
  onNewConv: () => void;
  onDeleteConv: (convId: string) => void;
  showCollapseButton?: boolean;
  onCollapse?: () => void;
}

export function ChatHistorySidebar({
  repositories,
  selectedRepoId,
  onSelectRepo,
  conversations,
  activeConvId,
  onSelectConv,
  onNewConv,
  onDeleteConv,
  showCollapseButton = false,
  onCollapse,
}: ChatHistorySidebarProps) {
  return (
    <aside className="w-full h-full flex flex-col bg-slate-100/50 dark:bg-zinc-950/80 overflow-hidden select-none transition-colors">
      {/* Active Repo selector */}
      <div className="p-4 border-b-2 border-slate-900 dark:border-b dark:border-zinc-800/80 shrink-0">
        <label
          htmlFor="active-repo-select"
          className="font-mono text-[10px] font-medium text-slate-500 dark:text-zinc-500 uppercase tracking-[0.2em] block mb-2"
        >
          Active Repository
        </label>
        <select
          id="active-repo-select"
          className="w-full rounded-xl bg-surface dark:bg-zinc-900 border-2 border-slate-900 shadow-[2px_2px_0_0_#121211] dark:border dark:border-zinc-800 dark:shadow-none px-3 py-2 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-300 dark:focus:ring-1 dark:focus:ring-indigo-500 dark:focus:border-indigo-500 transition-colors appearance-none cursor-pointer"
          value={selectedRepoId}
          onChange={(e) => onSelectRepo(e.target.value)}
        >
          {repositories.length === 0 ? (
            <option value="">No repositories indexed</option>
          ) : (
            repositories.map((repo) => (
              <option key={repo.id} value={repo.id}>
                {repo.owner}/{repo.name}
              </option>
            ))
          )}
        </select>
      </div>

      {/* Conversations header */}
      <div className="flex items-center justify-between px-4 py-3 shrink-0 border-b border-slate-300 dark:border-zinc-800/40">
        <span className="font-mono text-[10px] font-medium text-slate-500 dark:text-zinc-500 uppercase tracking-[0.2em]">
          Threads
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onNewConv}
            disabled={!selectedRepoId}
            aria-label="New chat thread"
            className="flex items-center gap-1.5 text-[11px] font-semibold text-brand-fg dark:font-normal dark:text-zinc-400 dark:hover:text-white disabled:opacity-40 transition-colors bg-brand hover:bg-brand-hover dark:bg-zinc-800/60 dark:hover:bg-zinc-700/60 border-[1.5px] border-slate-900 dark:border dark:border-zinc-700/60 rounded-full dark:rounded-lg px-2.5 py-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-indigo-500 cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="h-3 w-3" />
            <span>New</span>
          </button>

          {showCollapseButton && onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              aria-label="Collapse Chat History"
              title="Collapse Chat History"
              className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-500 dark:hover:text-zinc-200 dark:hover:bg-zinc-900 border border-transparent hover:border-slate-200 dark:hover:border-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-indigo-500 cursor-pointer"
            >
              <PanelLeftClose className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Conversations list (independent scroll container) */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-0.5 min-h-0">
        {conversations.length === 0 ? (
          <div className="text-center py-8 px-4">
            <MessageSquare className="h-6 w-6 text-slate-300 dark:text-zinc-700 mx-auto mb-2" />
            <p className="text-xs text-slate-500 dark:text-zinc-600">No threads yet. Start a new chat.</p>
          </div>
        ) : (
          conversations.map((conv) => (
            <div
              key={conv.id}
              role="button"
              tabIndex={0}
              className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-xs cursor-pointer transition-all ${
                activeConvId === conv.id
                  ? "bg-surface text-slate-900 border-[1.5px] border-slate-900 font-semibold shadow-[2px_2px_0_0_#121211] dark:bg-indigo-600/15 dark:text-indigo-200 dark:border dark:border-indigo-500/25 dark:font-medium dark:shadow-none"
                  : "text-slate-700 dark:text-zinc-400 hover:bg-slate-900/5 hover:text-slate-900 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-200 border-[1.5px] dark:border border-transparent"
              }`}
              onClick={() => onSelectConv(conv.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectConv(conv.id);
                }
              }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <MessageSquare
                  className={`h-3 w-3 shrink-0 ${
                    activeConvId === conv.id ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400 dark:text-zinc-600"
                  }`}
                />
                <span className="truncate">{conv.title}</span>
              </div>
              <button
                type="button"
                className="opacity-0 group-hover:opacity-100 p-1 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-all shrink-0 focus:opacity-100 cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteConv(conv.id);
                }}
                title="Delete thread"
                aria-label={`Delete thread ${conv.title}`}
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
