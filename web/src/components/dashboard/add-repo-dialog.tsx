"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, CircleAlert, CircleCheck } from "lucide-react";
import { GitHubIcon } from "@/components/icons/github";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { IndexProgress } from "@/components/dashboard/index-progress";

interface AddRepoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

interface SubmittedRepo {
  id: string;
  owner: string;
  name: string;
  default_branch: string;
  status: string;
  latest_job?: { id: string; status: string; progress?: number; current_step?: string | null } | null;
}

interface JobState {
  status: string;
  progress: number;
  current_step: string | null;
  error_details?: string | null;
}

const GITHUB_RE = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+?)(?:\.git)?\/?$/;

/** Accepts full URLs, github.com/owner/repo, or owner/repo shorthand */
function normalizeRepoUrl(input: string): string | null {
  const v = input.trim();
  if (/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(v)) return `https://github.com/${v}`;
  const m = v.match(GITHUB_RE);
  return m ? `https://github.com/${m[1]}/${m[2]}` : null;
}

const EXAMPLES = ["fastapi/fastapi", "psf/requests", "vercel/next.js"];

export function AddRepoDialog({ open, onOpenChange, onSuccess }: AddRepoDialogProps) {
  const [repoUrl, setRepoUrl] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<SubmittedRepo | null>(null);
  const [job, setJob] = useState<JobState | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setRepoUrl("");
    setError("");
    setIsSubmitting(false);
    setSubmitted(null);
    setJob(null);
  };

  const close = () => {
    onOpenChange(false);
    setTimeout(reset, 200);
  };

  // Poll the ingestion job once a repo has been submitted
  const jobId = submitted?.latest_job?.id;
  useEffect(() => {
    if (!open || !jobId) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch(`/api/jobs/${jobId}`, { cache: "no-store" });
        if (!res.ok) return;
        const data: JobState = await res.json();
        if (cancelled) return;
        setJob(data);
        if (data.status === "completed" || data.status === "failed") {
          clearInterval(id);
          onSuccess?.();
        }
      } catch {
        /* keep polling */
      }
    };
    const id = setInterval(poll, 2000);
    poll();
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [open, jobId, onSuccess]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!repoUrl.trim()) {
      setError("Paste a GitHub repository link to continue.");
      return;
    }
    const url = normalizeRepoUrl(repoUrl);
    if (!url) {
      setError("That doesn't look like a GitHub repository. Try github.com/owner/repo.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/repositories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ github_url: url }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          typeof data.detail === "string"
            ? data.detail
            : data.error || "We couldn't add this repository. Please try again."
        );
        return;
      }
      setSubmitted(data);
      onSuccess?.();
    } catch {
      setError("We couldn't reach Cortex. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const done = job?.status === "completed" || submitted?.status === "ready";
  const failed = job?.status === "failed";

  // ----------------------------------------------------------- Submitted view
  if (submitted) {
    return (
      <Dialog
        open={open}
        onClose={close}
        icon={done ? <CircleCheck className="h-4 w-4 text-success" /> : failed ? <CircleAlert className="h-4 w-4 text-danger" /> : <GitHubIcon className="h-4 w-4" />}
        title={done ? "Repository ready" : failed ? "Indexing didn't finish" : "Indexing repository"}
        description={
          done
            ? "Everything is indexed. You can start asking questions."
            : failed
              ? "Something went wrong while indexing. You can retry from the repository menu."
              : "This usually takes a minute or two. You can close this window — indexing continues in the background."
        }
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              {done || failed ? "Close" : "Continue in background"}
            </Button>
            {done && (
              <Link
                href={`/dashboard/chat?repo_id=${submitted.id}`}
                className="focus-ring inline-flex h-9 items-center gap-2 rounded-[var(--cta-radius)] bg-brand-fill px-3.5 text-sm font-medium text-brand-fg shadow-e1 hover:brightness-110"
              >
                Start chatting
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </>
        }
      >
        <div className="rounded-xl border border-line bg-surface p-4">
          <div className="mb-3 flex items-center gap-2 text-sm">
            <GitHubIcon className="h-4 w-4 text-fg-muted" />
            <span className="truncate font-medium text-fg">
              <span className="text-fg-muted">{submitted.owner} / </span>
              {submitted.name}
            </span>
            <span className="ml-auto truncate font-mono text-xs text-fg-subtle">{submitted.default_branch}</span>
          </div>
          {failed ? (
            <p className="text-[13px] text-danger">{job?.error_details || "Indexing failed."}</p>
          ) : (
            <IndexProgress
              progress={done ? 100 : (job?.progress ?? submitted.latest_job?.progress ?? 0)}
              step={done ? "completed" : (job?.current_step ?? submitted.latest_job?.current_step ?? "queued")}
            />
          )}
        </div>
      </Dialog>
    );
  }

  // --------------------------------------------------------------- Form view
  return (
    <Dialog
      open={open}
      onClose={close}
      dismissible={!isSubmitting}
      initialFocus={inputRef}
      icon={<GitHubIcon className="h-4 w-4" />}
      title="Add a repository"
      description="Cortex will clone, parse and embed a public GitHub repository so you can ask questions about it."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          ref={inputRef}
          id="repo-url"
          label="Repository URL"
          placeholder="https://github.com/owner/repository"
          value={repoUrl}
          onChange={(e) => {
            setRepoUrl(e.target.value);
            if (error) setError("");
          }}
          error={error}
          disabled={isSubmitting}
          autoComplete="off"
          spellCheck={false}
          leading={<GitHubIcon className="h-4 w-4" />}
        />
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-fg-subtle">
          <span>Try</span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setRepoUrl(`https://github.com/${ex}`);
                setError("");
              }}
              className="focus-ring rounded-md border border-line bg-surface px-1.5 py-0.5 font-mono text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
            >
              {ex}
            </button>
          ))}
        </div>
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button variant="ghost" onClick={close} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting} disabled={!repoUrl.trim()}>
            {isSubmitting ? "Adding…" : "Add repository"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
