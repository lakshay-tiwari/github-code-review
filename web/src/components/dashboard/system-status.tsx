"use client";

import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Popover } from "@/components/ui/popover";

type Health = "checking" | "ok" | "down";

interface HealthResponse {
  backend?: { reachable?: boolean; info?: { version?: string } | null };
}

/** Polls /api/health and reports overall engine health */
export function useSystemHealth(intervalMs = 60_000) {
  const [state, setState] = useState<{ health: Health; version?: string; checkedAt?: Date }>({
    health: "checking",
  });

  const check = useCallback(async () => {
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const data: HealthResponse = await res.json();
      setState({
        health: data.backend?.reachable ? "ok" : "down",
        version: data.backend?.info?.version,
        checkedAt: new Date(),
      });
    } catch {
      setState({ health: "down", checkedAt: new Date() });
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(check, 0);
    const id = setInterval(check, intervalMs);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [check, intervalMs]);

  return { ...state, recheck: check };
}

const copy: Record<Health, { label: string; detail: string; dot: string }> = {
  checking: {
    label: "Checking status…",
    detail: "Connecting to the indexing engine.",
    dot: "bg-fg-subtle",
  },
  ok: {
    label: "All systems normal",
    detail: "Indexing and chat are available.",
    dot: "bg-success",
  },
  down: {
    label: "Engine unreachable",
    detail: "Indexing and chat are paused until the engine is back online. Your data is safe.",
    dot: "bg-warning",
  },
};

/** Small status dot that opens a friendly status popover */
export function SystemStatus({ compact = false }: { compact?: boolean }) {
  const { health, version, checkedAt, recheck } = useSystemHealth();
  const c = copy[health];

  const trigger = (
    <button
      type="button"
      aria-label={`System status: ${c.label}`}
      title={compact ? c.label : undefined}
      className={cn(
        "focus-ring flex items-center rounded-lg text-[13px] text-fg-muted transition-colors hover:bg-hover hover:text-fg",
        compact ? "h-9 w-9 justify-center" : "h-8 w-full gap-2.5 px-2.5"
      )}
    >
      <span className="relative flex h-4 w-4 items-center justify-center">
        {health === "ok" && (
          <span aria-hidden className="absolute h-2 w-2 animate-ping rounded-full bg-success opacity-30 motion-reduce:hidden" />
        )}
        <span aria-hidden className={cn("relative h-2 w-2 rounded-full", c.dot)} />
      </span>
      {!compact && <span className="truncate">{health === "ok" ? "Operational" : c.label}</span>}
    </button>
  );

  return (
    <Popover
      label="System status"
      placement={compact ? "right-end" : "top-start"}
      trigger={trigger}
    >
      <div className="p-4">
        <div className="flex items-center gap-2">
          <span aria-hidden className={cn("h-2 w-2 rounded-full", c.dot)} />
          <p className="text-sm font-medium text-fg">{c.label}</p>
        </div>
        <p className="mt-1.5 text-[13px] leading-relaxed text-fg-muted">{c.detail}</p>
      </div>
      <dl className="space-y-2 border-t border-line px-4 py-3 text-[13px]">
        <Row label="Indexing engine" ok={health === "ok"} pending={health === "checking"} />
        <Row label="Vector search" ok={health === "ok"} pending={health === "checking"} />
        <Row label="Sign-in" ok pending={false} />
      </dl>
      <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-xs text-fg-subtle">
        <span>
          {checkedAt ? `Checked ${checkedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : "—"}
          {version ? ` · v${version}` : ""}
        </span>
        <button
          type="button"
          onClick={recheck}
          className="focus-ring flex items-center gap-1 rounded-md px-1.5 py-1 hover:bg-hover hover:text-fg"
        >
          <RefreshCw className="h-3 w-3" />
          Recheck
        </button>
      </div>
    </Popover>
  );
}

function Row({ label, ok, pending }: { label: string; ok: boolean; pending: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-fg-muted">{label}</dt>
      <dd className={cn("font-medium", pending ? "text-fg-subtle" : ok ? "text-success" : "text-warning")}>
        {pending ? "…" : ok ? "Available" : "Offline"}
      </dd>
    </div>
  );
}
