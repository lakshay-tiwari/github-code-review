"use client";

import { useState } from "react";
import { DashboardHeader } from "@/components/dashboard/header";
import { RepoList } from "@/components/dashboard/repo-list";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Database, GitFork, ShieldCheck } from "lucide-react";

export default function DashboardPage() {
  const [activeCount, setActiveCount] = useState<number | null>(null);

  return (
    <>
      <DashboardHeader
        title="Repositories"
        subtitle="Manage and index your public GitHub codebases"
      />

      <main className="flex-1 p-6 lg:p-8 space-y-10 max-w-7xl w-full">
        {/* Metric / Status Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <Card className="p-5">
            <CardContent className="p-0 flex items-start justify-between">
              <div>
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500 dark:text-zinc-500">
                  Active Repositories
                </p>
                <p className="text-4xl font-bold tracking-[-0.04em] text-slate-900 dark:font-semibold dark:text-white mt-2">
                  {activeCount !== null ? activeCount : "..."}
                </p>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1.5">
                  Phase 4 Ingestion Pipeline
                </p>
              </div>
              <div className="h-11 w-11 rounded-xl border-2 border-slate-900 bg-brand text-brand-fg shadow-[2px_2px_0_0_#121211] dark:h-10 dark:w-10 dark:rounded-lg dark:border dark:border-zinc-800 dark:bg-zinc-900 dark:text-indigo-400 dark:shadow-none flex items-center justify-center shrink-0">
                <GitFork className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="p-5">
            <CardContent className="p-0 flex items-start justify-between">
              <div>
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500 dark:text-zinc-500">
                  Vector Store (Qdrant)
                </p>
                <div className="flex items-center gap-2 mt-3">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">Online</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1.5">
                  Port 6333 / Local Docker
                </p>
              </div>
              <div className="h-11 w-11 rounded-xl border-2 border-slate-900 bg-brand text-brand-fg shadow-[2px_2px_0_0_#121211] dark:h-10 dark:w-10 dark:rounded-lg dark:border dark:border-zinc-800 dark:bg-zinc-900 dark:text-indigo-400 dark:shadow-none flex items-center justify-center shrink-0">
                <Database className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="p-5">
            <CardContent className="p-0 flex items-start justify-between">
              <div>
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500 dark:text-zinc-500">
                  Authentication &amp; Scope
                </p>
                <div className="flex items-center gap-1.5 mt-3">
                  <Badge variant="success" className="text-[11px] py-0 px-2">
                    Clerk Verified
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1.5">
                  Server-side token protection
                </p>
              </div>
              <div className="h-11 w-11 rounded-xl border-2 border-slate-900 bg-brand text-brand-fg shadow-[2px_2px_0_0_#121211] dark:h-10 dark:w-10 dark:rounded-lg dark:border dark:border-zinc-800 dark:bg-zinc-900 dark:text-indigo-400 dark:shadow-none flex items-center justify-center shrink-0">
                <ShieldCheck className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Repository List Section */}
        <div>
          <RepoList onCountChange={setActiveCount} />
        </div>
      </main>
    </>
  );
}
