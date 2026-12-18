"use client";

import Link from "next/link";
import { Show, UserButton } from "@clerk/nextjs";
import { Code2, LayoutDashboard } from "lucide-react";
import { GitHubIcon } from "@/components/icons/github";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 dark:border-zinc-800/80 bg-slate-50/75 dark:bg-zinc-950/75 backdrop-blur-xl transition-colors">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-8">
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-md"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-white dark:text-zinc-950">
            <Code2 className="h-[18px] w-[18px]" />
          </div>
          <span className="text-[17px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-white">
            Cortex
          </span>
          <span className="hidden sm:inline rounded-md border border-slate-200 dark:border-zinc-800 px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider uppercase text-slate-500 dark:text-zinc-400">
            RAG
          </span>
        </Link>

        {/* Section links */}
        <nav aria-label="Sections" className="hidden items-center gap-1 rounded-full bg-surface p-1 text-sm font-medium text-slate-800 pop-sm md:flex dark:gap-6 dark:border-transparent dark:bg-transparent dark:p-0 dark:font-normal dark:text-zinc-400 dark:shadow-none">
          <Link href="/#how-it-works" className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:px-0 dark:py-0 dark:hover:bg-transparent dark:hover:text-white">
            How it works
          </Link>
          <Link href="/#features" className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:px-0 dark:py-0 dark:hover:bg-transparent dark:hover:text-white">
            Features
          </Link>
          <Link href="/dashboard" className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:px-0 dark:py-0 dark:hover:bg-transparent dark:hover:text-white">
            Dashboard
          </Link>
        </nav>

        {/* Links, Theme Switcher & Auth State */}
        <div className="flex items-center gap-3 sm:gap-4">
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub Repository"
            className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 transition-colors"
          >
            <GitHubIcon className="h-4 w-4" />
            <span className="hidden sm:inline">GitHub</span>
          </a>

          {/* Theme Switcher */}
          <ThemeToggle size="sm" />

          <Show when="signed-out">
            <Link href="/sign-in" className="hidden sm:block">
              <Button variant="ghost" size="sm">
                Sign In
              </Button>
            </Link>
            <Link href="/sign-up">
              <Button variant="primary" size="sm" className="whitespace-nowrap">
                Get Started
              </Button>
            </Link>
          </Show>

          <Show when="signed-in">
            <Link href="/dashboard">
              <Button variant="outline" size="sm" className="gap-2">
                <LayoutDashboard className="h-4 w-4" />
                <span>Dashboard</span>
              </Button>
            </Link>
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "h-8 w-8 ring-1 ring-slate-300 dark:ring-zinc-700",
                },
              }}
            />
          </Show>
        </div>
      </div>
    </header>
  );
}
