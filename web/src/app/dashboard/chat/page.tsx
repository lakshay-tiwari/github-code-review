"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bug,
  Boxes,
  FolderGit2,
  Menu as MenuIcon,
  MessageSquarePlus,
  MoreHorizontal,
  PanelLeft,
  ShieldCheck,
  SquarePen,
  Trash2,
} from "lucide-react";
import { createSSEStreamAccumulator } from "@/lib/sse-parser";
import { cn } from "@/lib/utils";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { MobileNavDrawer, SidebarFooter } from "@/components/dashboard/app-shell";
import { IndexProgress } from "@/components/dashboard/index-progress";
import { ChatHistorySidebar, type Conversation, type Repository } from "@/components/chat/chat-history-sidebar";
import { RepoSwitcher } from "@/components/chat/repo-switcher";
import { CitationPanel, type Citation } from "@/components/chat/citations";
import {
  AssistantMessage,
  ErrorNotice,
  StreamingMessage,
  UserMessage,
  collapseRetriedTurns,
  friendlyError,
  type Message,
} from "@/components/chat/messages";
import { Composer } from "@/components/chat/composer";
import { Menu, MenuItem, MenuSeparator } from "@/components/ui/menu";
import { Tooltip } from "@/components/ui/tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useRegisterCommands, type Command } from "@/components/command/command-palette";
import { AppBackdrop } from "@/components/ui/backdrop";

/* ------------------------------------------------------------------ helpers */

const THREADS_KEY = "cortex_chat_threads_open_v3";
const LG = "(min-width: 1024px)";

/** Persisted "threads panel open" flag (SSR-safe) */
function useThreadsPanel(): [boolean, (open: boolean) => void] {
  const subscribe = useCallback((cb: () => void) => {
    window.addEventListener("storage", cb);
    window.addEventListener("cortex-threads", cb);
    return () => {
      window.removeEventListener("storage", cb);
      window.removeEventListener("cortex-threads", cb);
    };
  }, []);
  const open = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(THREADS_KEY) !== "0";
      } catch {
        return true;
      }
    },
    () => true
  );
  const set = useCallback((value: boolean) => {
    try {
      localStorage.setItem(THREADS_KEY, value ? "1" : "0");
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event("cortex-threads"));
  }, []);
  return [open, set];
}

const SUGGESTIONS = [
  {
    icon: Boxes,
    title: "Explain the architecture",
    prompt: "Explain the overall architecture of this codebase: the main modules, how they interact, and the request/data flow.",
  },
  {
    icon: ShieldCheck,
    title: "Where is auth handled?",
    prompt: "Where is authentication and authorization handled? Walk me through the flow with the relevant files.",
  },
  {
    icon: Bug,
    title: "Find potential bugs",
    prompt: "Review the core logic and point out potential bugs, edge cases or risky patterns, with the exact locations.",
  },
];

interface Failure {
  prompt: string;
  raw: string;
  convId: string;
  /** Message ids of the failed turn, removed on retry */
  ids: string[];
}

/* --------------------------------------------------------------------- page */

export default function ChatWorkspacePage() {
  const toast = useToast();

  // Data
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [reposLoading, setReposLoading] = useState(true);
  const [selectedRepoId, setSelectedRepoId] = useState("");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [convsLoadedFor, setConvsLoadedFor] = useState("");
  const [activeConvId, setActiveConvId] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [msgsLoadedFor, setMsgsLoadedFor] = useState("");
  const msgsLoadedRef = useRef("");

  // Composer & streaming
  const [inputPrompt, setInputPrompt] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [streamingCitations, setStreamingCitations] = useState<Citation[]>([]);
  const [failure, setFailure] = useState<Failure | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Layout
  const [threadsOpen, setThreadsOpen] = useThreadsPanel();
  const [mobileThreadsOpen, setMobileThreadsOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [citationView, setCitationView] = useState<{ messageId: string; index: number } | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const nearBottomRef = useRef(true);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);

  const activeRepo = repositories.find((r) => r.id === selectedRepoId);
  const activeConv = conversations.find((c) => c.id === activeConvId);
  const repoReady = activeRepo?.status === "ready";
  const convsLoading = !!selectedRepoId && convsLoadedFor !== selectedRepoId;
  const messagesLoading = !!activeConvId && msgsLoadedFor !== activeConvId;

  /* ------------------------------------------------------------- loading */

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const res = await fetch("/api/repositories");
        if (res.ok && !ignore) {
          const data = await res.json();
          const items: Repository[] = data.repositories || data.items || [];
          setRepositories(items);
          if (items.length > 0) {
            const target = new URLSearchParams(window.location.search).get("repo_id");
            const matched =
              items.find((r) => r.id === target) ?? items.find((r) => r.status === "ready") ?? items[0];
            setSelectedRepoId(matched.id);
          }
        }
      } catch (err) {
        if (!ignore) console.error("Failed to load repositories:", err);
      } finally {
        if (!ignore) setReposLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedRepoId) return;
    let ignore = false;
    (async () => {
      try {
        const res = await fetch(`/api/conversations?repository_id=${encodeURIComponent(selectedRepoId)}`);
        if (res.ok && !ignore) {
          const data = await res.json();
          const items: Conversation[] = data.items || [];
          setConversations(items);
          if (items.length > 0) {
            setActiveConvId(items[0].id);
          } else {
            setActiveConvId("");
            setMessages([]);
          }
        }
      } catch (err) {
        if (!ignore) console.error("Failed to load conversations:", err);
      } finally {
        if (!ignore) setConvsLoadedFor(selectedRepoId);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [selectedRepoId]);

  useEffect(() => {
    if (!activeConvId || msgsLoadedRef.current === activeConvId) return;
    let ignore = false;
    (async () => {
      try {
        const res = await fetch(`/api/conversations/${activeConvId}`);
        if (res.ok && !ignore) {
          const data = await res.json();
          setMessages(collapseRetriedTurns(data.messages || []));
        }
      } catch (err) {
        if (!ignore) console.error("Failed to load conversation messages:", err);
      } finally {
        if (!ignore) {
          msgsLoadedRef.current = activeConvId;
          setMsgsLoadedFor(activeConvId);
          nearBottomRef.current = true;
          requestAnimationFrame(() => {
            if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
          });
        }
      }
    })();
    return () => {
      ignore = true;
    };
  }, [activeConvId]);

  /* ----------------------------------------------------------- scrolling */

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    nearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight <= 140;
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el && nearBottomRef.current) el.scrollTop = el.scrollHeight;
  }, [messages, streamingText, failure]);

  /* -------------------------------------------------------------- actions */

  const selectConversation = useCallback((id: string) => {
    if (isStreaming) abortRef.current?.abort();
    setFailure(null);
    setCitationView(null);
    setActiveConvId(id);
    setMobileThreadsOpen(false);
  }, [isStreaming]);

  const selectRepo = useCallback(
    (id: string) => {
      if (id === selectedRepoId) return;
      if (isStreaming) abortRef.current?.abort();
      setFailure(null);
      setCitationView(null);
      setMessages([]);
      setSelectedRepoId(id);
      try {
        window.history.replaceState(null, "", `/dashboard/chat?repo_id=${id}`);
      } catch {
        /* ignore */
      }
    },
    [selectedRepoId, isStreaming]
  );

  /** Starts a fresh, empty thread (created on the server when the first question is sent) */
  const newThread = useCallback(() => {
    if (isStreaming) abortRef.current?.abort();
    setFailure(null);
    setCitationView(null);
    setActiveConvId("");
    setMessages([]);
    setInputPrompt("");
    setMobileThreadsOpen(false);
    requestAnimationFrame(() => composerRef.current?.focus());
  }, [isStreaming]);

  const deleteConversation = useCallback(
    async (convId: string) => {
      const conv = conversations.find((c) => c.id === convId);
      try {
        const res = await fetch(`/api/conversations/${convId}`, { method: "DELETE" });
        if (!res.ok) throw new Error();
        const remaining = conversations.filter((c) => c.id !== convId);
        setConversations(remaining);
        if (activeConvId === convId) {
          setActiveConvId(remaining[0]?.id ?? "");
          setMessages([]);
          setFailure(null);
          setCitationView(null);
        }
        toast({ title: "Thread deleted", description: conv?.title });
      } catch {
        toast({ variant: "error", title: "Couldn't delete thread", description: "Please try again." });
      }
    },
    [conversations, activeConvId, toast]
  );

  const send = useCallback(
    async (rawPrompt: string) => {
      const prompt = rawPrompt.trim();
      if (!prompt || isStreaming) return;
      setFailure(null);
      setInputPrompt("");
      nearBottomRef.current = true;

      let convId = activeConvId;
      if (!convId) {
        if (!selectedRepoId) return;
        try {
          const res = await fetch("/api/conversations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ repository_id: selectedRepoId, title: prompt.slice(0, 60) }),
          });
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.detail || data.error || `Could not create thread (HTTP ${res.status})`);
          }
          const created: Conversation = await res.json();
          msgsLoadedRef.current = created.id;
          setMsgsLoadedFor(created.id);
          setConversations((prev) => [created, ...prev]);
          setActiveConvId(created.id);
          setMessages([]);
          convId = created.id;
        } catch (err) {
          setFailure({ prompt, raw: err instanceof Error ? err.message : String(err), convId: "", ids: [] });
          return;
        }
      }

      const userId = `temp-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        { id: userId, role: "user", content: prompt, status: "completed", created_at: new Date().toISOString() },
      ]);
      setIsStreaming(true);
      setStreamingText("");
      setStreamingCitations([]);

      const controller = new AbortController();
      abortRef.current = controller;
      let collected: Citation[] = [];
      let streamError: string | null = null;
      let finished = false;
      const accumulator = createSSEStreamAccumulator<Citation>({
        onCitations: (c) => {
          collected = c;
          setStreamingCitations(c);
        },
        onChunk: (_chunk, text) => setStreamingText(text),
        onDone: (done, fullText) => {
          finished = true;
          setMessages((prev) => [
            ...prev,
            {
              id: done.message_id || `asst-${Date.now()}`,
              role: "assistant",
              content: fullText,
              status: "completed",
              citations: collected,
              created_at: new Date().toISOString(),
            },
          ]);
        },
        onError: (err) => {
          streamError = err;
        },
      });

      try {
        const res = await fetch(`/api/conversations/${convId}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: prompt }),
          signal: controller.signal,
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.detail || data.error || `HTTP ${res.status}`);
        }
        const reader = res.body?.getReader();
        if (!reader) throw new Error("No readable stream response");
        const decoder = new TextDecoder("utf-8");
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) accumulator.push(value, decoder);
          if (streamError) break;
        }
        accumulator.flush(decoder);
        if (streamError) throw new Error(streamError);
        if (!finished) {
          const text = accumulator.getAccumulatedText();
          if (!text) throw new Error("The stream ended before an answer was produced");
          setMessages((prev) => [
            ...prev,
            { id: `asst-${Date.now()}`, role: "assistant", content: text, status: "completed", citations: collected, created_at: new Date().toISOString() },
          ]);
        }
      } catch (err) {
        const partial = accumulator.getAccumulatedText();
        if (controller.signal.aborted) {
          if (partial) {
            setMessages((prev) => [
              ...prev,
              { id: `asst-${Date.now()}`, role: "assistant", content: partial, status: "stopped", citations: collected, created_at: new Date().toISOString() },
            ]);
          }
        } else {
          const ids = [userId];
          if (partial) {
            const partialId = `asst-failed-${Date.now()}`;
            ids.push(partialId);
            setMessages((prev) => [
              ...prev,
              { id: partialId, role: "assistant", content: partial, status: "failed", citations: collected, created_at: new Date().toISOString() },
            ]);
          }
          setFailure({ prompt, raw: err instanceof Error ? err.message : String(err), convId, ids });
        }
      } finally {
        setIsStreaming(false);
        setStreamingText("");
        setStreamingCitations([]);
        abortRef.current = null;
      }
    },
    [isStreaming, activeConvId, selectedRepoId]
  );

  /** Retry replaces the failed turn instead of duplicating it */
  const retry = useCallback(() => {
    if (!failure) return;
    const { prompt, ids } = failure;
    setMessages((prev) => prev.filter((m) => !ids.includes(m.id)));
    send(prompt);
  }, [failure, send]);

  /** Regenerate a stopped / unfinished answer from history */
  const regenerate = useCallback(
    (assistantId: string) => {
      const idx = messages.findIndex((m) => m.id === assistantId);
      const question = [...messages.slice(0, idx)].reverse().find((m) => m.role === "user");
      if (!question) return;
      setMessages((prev) => prev.filter((m) => m.id !== assistantId && m.id !== question.id));
      send(question.content);
    },
    [messages, send]
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const toggleThreads = useCallback(() => {
    if (window.matchMedia(LG).matches) setThreadsOpen(!threadsOpen);
    else setMobileThreadsOpen((o) => !o);
  }, [threadsOpen, setThreadsOpen]);

  /* ------------------------------------------------------------ shortcuts */

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggleThreads();
      }
      if (e.key === "Escape" && mobileThreadsOpen) setMobileThreadsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleThreads, mobileThreadsOpen]);

  const commands = useMemo<Command[]>(
    () => [
      { id: "new-thread", label: "New thread", group: "Chat", icon: SquarePen, keywords: "conversation chat new", run: newThread },
      {
        id: "toggle-threads",
        label: threadsOpen ? "Hide threads panel" : "Show threads panel",
        group: "Chat",
        icon: PanelLeft,
        shortcut: ["⌘", "B"],
        run: toggleThreads,
      },
      ...repositories
        .filter((r) => r.status === "ready" && r.id !== selectedRepoId)
        .map<Command>((r) => ({
          id: `switch-${r.id}`,
          label: `Switch to ${r.name}`,
          hint: `${r.owner}/${r.name}`,
          group: "Switch repository",
          icon: FolderGit2,
          run: () => selectRepo(r.id),
        })),
    ],
    [newThread, toggleThreads, threadsOpen, repositories, selectedRepoId, selectRepo]
  );
  useRegisterCommands("chat", commands);

  /* -------------------------------------------------------------- render */

  const closeNav = useCallback(() => setNavOpen(false), []);

  const citationSource =
    citationView?.messageId === "live"
      ? streamingCitations
      : messages.find((m) => m.id === citationView?.messageId)?.citations ?? [];

  const errorDetails = failure
    ? [
        `Error: ${failure.raw}`,
        `Repository: ${activeRepo ? `${activeRepo.owner}/${activeRepo.name}` : "—"}`,
        `Thread: ${failure.convId || "—"}`,
        `Time: ${new Date().toISOString()}`,
      ].join("\n")
    : "";

  const threadsPanel = (
    <ChatHistorySidebar
      repositories={repositories}
      selectedRepoId={selectedRepoId}
      onSelectRepo={selectRepo}
      conversations={conversations}
      activeConvId={activeConvId}
      onSelectConv={selectConversation}
      onNewConv={newThread}
      onDeleteConv={deleteConversation}
      isLoading={reposLoading || convsLoading}
      showCollapseButton
      onCollapse={() => (window.matchMedia(LG).matches ? setThreadsOpen(false) : setMobileThreadsOpen(false))}
    />
  );

  const showHero =
    !reposLoading && !messagesLoading && repositories.length > 0 && !!repoReady && messages.length === 0 && !isStreaming && !failure;

  let body: React.ReactNode;
  if (reposLoading || (messagesLoading && messages.length === 0)) {
    body = <ConversationSkeleton />;
  } else if (repositories.length === 0) {
    body = (
      <CenteredState
        icon={<FolderGit2 className="h-5 w-5" />}
        title="No repositories yet"
        description="Add a public GitHub repository first. Once it's indexed you can ask questions about it here."
        action={
          <Link
            href="/dashboard"
            className="focus-ring inline-flex h-9 items-center gap-2 rounded-lg bg-brand-fill px-3.5 text-sm font-medium text-brand-fg pop-sm hover:brightness-105"
          >
            Add a repository
          </Link>
        }
      />
    );
  } else if (activeRepo && !repoReady && messages.length === 0) {
    body = (
      <CenteredState
        icon={<FolderGit2 className="h-5 w-5" />}
        title={activeRepo.status === "failed" ? `${activeRepo.name} couldn't be indexed` : `${activeRepo.name} is still indexing`}
        description={
          activeRepo.status === "failed"
            ? "Re-index it from the Repositories page, or pick another repository."
            : "You can start asking questions as soon as indexing finishes."
        }
        action={
          activeRepo.status !== "failed" && activeRepo.latest_job ? (
            <IndexProgress
              className="w-72 text-left"
              progress={activeRepo.latest_job.progress ?? 0}
              step={activeRepo.latest_job.current_step}
            />
          ) : (
            <Link href="/dashboard" className="focus-ring text-sm font-medium text-accent-text hover:underline">
              Go to Repositories
            </Link>
          )
        }
      />
    );
  } else if (messages.length === 0 && !isStreaming && !failure) {
    body = (
      <div className="flex min-h-full flex-col justify-center pb-16 pt-6">
        <div className="animate-fade-in-up">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-raised text-fg-muted shadow-e1">
            <MessageSquarePlus className="h-5 w-5" />
          </span>
          <h2 className="mt-5 text-2xl font-semibold tracking-[-0.025em] text-fg">
            Ask anything about {activeRepo?.name ?? "this codebase"}
          </h2>
          <p className="mt-1.5 max-w-lg text-[15px] text-fg-muted">
            Answers come from the indexed code and cite the exact files and lines they rely on.
          </p>
          <ul className="mt-7 grid gap-2 sm:grid-cols-3">
            {SUGGESTIONS.map((s) => (
              <li key={s.title}>
                <button
                  type="button"
                  onClick={() => send(s.prompt)}
                  disabled={!repoReady}
                  className="focus-ring group flex h-full w-full flex-col items-start gap-3 rounded-xl border border-line glass p-3.5 text-left shadow-e1 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-e2 disabled:pointer-events-none disabled:opacity-50"
                >
                  <s.icon className="h-4 w-4 text-fg-subtle transition-colors group-hover:text-accent-text" />
                  <span className="text-[13px] font-medium text-fg">{s.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  } else {
    body = (
      <div className="space-y-8 pb-6">
        {messages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className="animate-fade-in-up">
              <UserMessage content={m.content} />
            </div>
          ) : (
            <div key={m.id} className="animate-fade-in-up">
              <AssistantMessage
                message={m}
                activeCitation={citationView?.messageId === m.id ? citationView.index : null}
                onOpenCitation={(index) => setCitationView({ messageId: m.id, index })}
                onRetry={
                  (m.status === "failed" || m.status === "stopped") && !failure?.ids.includes(m.id) && !isStreaming
                    ? () => regenerate(m.id)
                    : undefined
                }
              />
            </div>
          )
        )}
        {isStreaming && (
          <StreamingMessage
            text={streamingText}
            citations={streamingCitations}
            onOpenCitation={(index) => setCitationView({ messageId: "live", index })}
          />
        )}
        {failure && (
          <div className="animate-fade-in-up">
            <ErrorNotice
              message={friendlyError(failure.raw)}
              detail={errorDetails}
              onRetry={retry}
              onDismiss={() => setFailure(null)}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0">
      {/* Icon rail (md+) */}
      <DashboardSidebar variant="rail" footer={<SidebarFooter compact />} className="hidden md:flex" />

      {/* Threads: static panel on lg+, drawer below */}
      {mobileThreadsOpen && (
        <div aria-hidden className="fixed inset-0 animate-fade-in bg-black/40 lg:hidden dark:bg-black/60" style={{ zIndex: 39 }} onClick={() => setMobileThreadsOpen(false)} />
      )}
      <div
        className={cn(
          "w-[280px] shrink-0 border-r border-line",
          "fixed inset-y-0 left-0 animate-slide-in-left shadow-e3 lg:static lg:w-[264px] lg:animate-none lg:shadow-none",
          mobileThreadsOpen ? "block" : "hidden",
          threadsOpen ? "lg:block" : "lg:hidden"
        )}
        style={{ zIndex: "var(--z-drawer)" as unknown as number }}
      >
        {threadsPanel}
      </div>

      {/* Conversation */}
      <section className="relative isolate flex min-w-0 flex-1 flex-col" aria-label="Conversation">
        <AppBackdrop variant={showHero ? "chat-empty" : "chat"} />
        <header className="flex h-14 shrink-0 items-center gap-1 border-b border-line bg-canvas/55 px-2 backdrop-blur-xl sm:px-3">
          <button
            type="button"
            onClick={() => setNavOpen(true)}
            aria-label="Open navigation"
            className="focus-ring rounded-md p-1.5 text-fg-muted hover:bg-hover hover:text-fg md:hidden"
          >
            <MenuIcon className="h-[18px] w-[18px]" />
          </button>
          <Tooltip content={threadsOpen ? "Hide threads" : "Show threads"} side="bottom">
            <button
              type="button"
              onClick={toggleThreads}
              aria-label="Toggle threads panel"
              className={cn(
                "focus-ring rounded-md p-1.5 text-fg-muted hover:bg-hover hover:text-fg",
                threadsOpen && "lg:hidden"
              )}
            >
              <PanelLeft className="h-[18px] w-[18px]" />
            </button>
          </Tooltip>

          <div className="flex min-w-0 flex-1 items-center gap-1">
            {repositories.length > 0 && (
              <div className="min-w-0 shrink">
                <RepoSwitcher repositories={repositories} selectedId={selectedRepoId} onSelect={selectRepo} />
              </div>
            )}
            {repositories.length > 0 && (
              <>
                <span aria-hidden className="hidden text-line-strong sm:inline">/</span>
                <h1 className="hidden min-w-0 truncate px-1.5 text-[13px] text-fg-muted sm:block" title={activeConv?.title}>
                  {activeConv?.title ?? "New thread"}
                </h1>
              </>
            )}
          </div>

          <Tooltip content="New thread" side="bottom">
            <button
              type="button"
              onClick={newThread}
              aria-label="New thread"
              className="focus-ring rounded-md p-1.5 text-fg-muted hover:bg-hover hover:text-fg"
            >
              <SquarePen className="h-[18px] w-[18px]" />
            </button>
          </Tooltip>
          <Menu
            trigger={
              <button
                type="button"
                aria-label="Thread options"
                className="focus-ring rounded-md p-1.5 text-fg-muted hover:bg-hover hover:text-fg"
              >
                <MoreHorizontal className="h-[18px] w-[18px]" />
              </button>
            }
          >
            <MenuItem icon={SquarePen} onSelect={newThread}>
              New thread
            </MenuItem>
            <MenuItem icon={PanelLeft} onSelect={toggleThreads}>
              Toggle threads
            </MenuItem>
            {activeRepo?.github_url && (
              <MenuItem icon={ArrowUpRight} href={activeRepo.github_url} external>
                Open repository on GitHub
              </MenuItem>
            )}
            {activeConvId && (
              <>
                <MenuSeparator />
                <MenuItem icon={Trash2} destructive onSelect={() => deleteConversation(activeConvId)}>
                  Delete thread
                </MenuItem>
              </>
            )}
          </Menu>
        </header>

        <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto min-h-full w-full max-w-[760px] px-4 pb-44 pt-8 sm:px-6">{body}</div>
        </div>

        {/* Floating composer */}
        {repositories.length > 0 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-canvas from-55% to-transparent pt-10">
            <div className="pointer-events-auto mx-auto w-full max-w-[760px] px-3 pb-3 sm:px-6 sm:pb-4">
              <Composer
                ref={composerRef}
                value={inputPrompt}
                onChange={setInputPrompt}
                onSubmit={() => send(inputPrompt)}
                onStop={stop}
                isStreaming={isStreaming}
                disabled={!repoReady}
                placeholder={
                  repoReady ? `Ask about ${activeRepo?.name ?? "this codebase"}…` : "Waiting for this repository to finish indexing…"
                }
              />
              <p className="mt-2 hidden text-center text-[11px] text-fg-subtle sm:block">
                Answers are generated from indexed code. Check cited sources for important decisions.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Sources: column on xl+, drawer below */}
      {citationView && citationSource.length > 0 && (
        <>
          <div aria-hidden className="fixed inset-0 animate-fade-in bg-black/30 xl:hidden" style={{ zIndex: 39 }} onClick={() => setCitationView(null)} />
          <div
            className="fixed inset-y-0 right-0 w-[min(440px,100vw)] animate-slide-in-right border-l border-line shadow-e3 xl:static xl:w-[400px] xl:shrink-0 xl:animate-none xl:shadow-none"
            style={{ zIndex: "var(--z-drawer)" as unknown as number }}
          >
            <CitationPanel
              citations={citationSource}
              index={Math.min(citationView.index, citationSource.length - 1)}
              onIndexChange={(index) => setCitationView((v) => (v ? { ...v, index } : v))}
              onClose={() => setCitationView(null)}
              repoUrl={activeRepo?.github_url}
              fallbackRef={activeRepo?.latest_commit_sha || activeRepo?.default_branch}
            />
          </div>
        </>
      )}

      <MobileNavDrawer open={navOpen} onClose={closeNav} />
    </div>
  );
}

/* ------------------------------------------------------------ sub-views */

function CenteredState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center pb-20 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-raised text-fg-muted shadow-e2">{icon}</span>
      <h2 className="mt-5 text-lg font-semibold tracking-[-0.02em] text-fg">{title}</h2>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-fg-muted">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

function ConversationSkeleton() {
  return (
    <div className="space-y-10 pt-2" aria-busy="true" aria-label="Loading conversation">
      <div className="flex justify-end">
        <Skeleton className="h-10 w-2/5 rounded-2xl" />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-4 w-[90%]" />
        <Skeleton className="h-4 w-[82%]" />
        <Skeleton className="h-4 w-[64%]" />
        <Skeleton className="mt-5 h-28 w-full rounded-xl" />
      </div>
    </div>
  );
}
