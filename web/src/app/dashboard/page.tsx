"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageSquare, Plus } from "lucide-react";
import { DashboardHeader } from "@/components/dashboard/header";
import { RepoList, StatusStrip, useRepositories } from "@/components/dashboard/repo-list";
import { AddRepoDialog } from "@/components/dashboard/add-repo-dialog";
import { Button } from "@/components/ui/button";
import { useRegisterCommands, type Command } from "@/components/command/command-palette";

export default function DashboardPage() {
  const state = useRepositories();
  const [addOpen, setAddOpen] = useState(false);
  const router = useRouter();
  const { refresh, repositories } = state;
  const onAdded = useCallback(() => refresh(), [refresh]);

  const commands = useMemo<Command[]>(
    () => [
      {
        id: "add-repo",
        label: "Add repository",
        group: "Actions",
        icon: Plus,
        keywords: "new index github connect",
        run: () => setAddOpen(true),
      },
      ...repositories
        .filter((r) => r.status === "ready")
        .map<Command>((r) => ({
          id: `chat-${r.id}`,
          label: `Chat with ${r.name}`,
          hint: `${r.owner}/${r.name}`,
          group: "Repositories",
          icon: MessageSquare,
          run: () => router.push(`/dashboard/chat?repo_id=${r.id}`),
        })),
    ],
    [repositories, router]
  );
  useRegisterCommands("dashboard", commands);

  return (
    <>
      <DashboardHeader
        title="Repositories"
        subtitle="Index public GitHub codebases and chat with them"
        actions={
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Add repository</span>
            <span className="sm:hidden">Add</span>
          </Button>
        }
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {(state.isLoading || repositories.length > 0) && <StatusStrip state={state} />}
        <RepoList state={state} onAdd={() => setAddOpen(true)} />
      </main>

      <AddRepoDialog open={addOpen} onOpenChange={setAddOpen} onSuccess={onAdded} />
    </>
  );
}
