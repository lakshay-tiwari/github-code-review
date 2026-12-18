"use client";

import React, { memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CodeBlock } from "@/components/chat/code-block";
import { MermaidDiagram } from "@/components/chat/mermaid-diagram";
import { ExternalLink, Hash, Loader2, GitFork } from "lucide-react";

interface MarkdownRendererProps {
  content: string;
  isStreaming?: boolean;
}

/**
 * Detects whether a markdown string has an open (unclosed) mermaid code fence.
 * Returns { cleanContent, hasOpenMermaid }.
 * - cleanContent: content with the incomplete mermaid block removed
 * - hasOpenMermaid: true if we stripped an incomplete block
 */
function stripIncompleteMermaidBlocks(content: string): {
  cleanContent: string;
  hasOpenMermaid: boolean;
} {
  const fencePattern = /```(\w*)\n/g;

  let lastMermaidStart = -1;
  let match: RegExpExecArray | null;

  while ((match = fencePattern.exec(content)) !== null) {
    if (match[1].toLowerCase() === "mermaid") {
      lastMermaidStart = match.index;
    }
  }

  if (lastMermaidStart === -1) {
    return { cleanContent: content, hasOpenMermaid: false };
  }

  // Check if this last mermaid block has a closing fence
  const afterOpenFence = content.slice(lastMermaidStart);
  const lines = afterOpenFence.split("\n");
  let hasClosure = false;
  for (let i = 1; i < lines.length; i++) {
    if (/^```\s*$/.test(lines[i])) {
      hasClosure = true;
      break;
    }
  }

  if (hasClosure) {
    return { cleanContent: content, hasOpenMermaid: false };
  }

  // Strip the incomplete mermaid block
  const cleanContent = content.slice(0, lastMermaidStart);
  return { cleanContent, hasOpenMermaid: true };
}

// Generate URL slug for heading anchor links
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 50);
}

// Check whether a link URL is safe to render
function isSafeUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim().toLowerCase();
  return (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("#") ||
    trimmed.startsWith("mailto:")
  );
}

/** Placeholder shown while a mermaid block is still being streamed */
function MermaidStreamingPlaceholder() {
  return (
    <div className="my-5 overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex h-9 items-center gap-2 border-b border-line px-3.5">
        <GitFork className="h-3.5 w-3.5 text-fg-subtle" />
        <span className="text-xs font-medium text-fg">Architecture Diagram</span>
        <span className="text-xs text-fg-subtle">Mermaid</span>
      </div>
      <div className="flex min-h-[120px] items-center justify-center gap-2 p-8 text-[13px] text-fg-muted">
        <Loader2 className="h-4 w-4 animate-spin text-fg-subtle" />
        Drawing diagram…
      </div>
    </div>
  );
}

function RawMarkdownRenderer({ content, isStreaming }: MarkdownRendererProps) {
  // During streaming, strip incomplete mermaid blocks to avoid failed renders
  const { cleanContent, hasOpenMermaid } = isStreaming
    ? stripIncompleteMermaidBlocks(content)
    : { cleanContent: content, hasOpenMermaid: false };

  return (
    <>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // ── Code & Diagrams ───────────────────────────────────────
          pre: ({ children }) => <>{children}</>,
          code({ className, children, ...props }) {
            const isInline = !className;
            const rawLang = className?.replace("language-", "") ?? "";
            const [language, filename] = rawLang.includes(":")
              ? [rawLang.slice(0, rawLang.indexOf(":")), rawLang.slice(rawLang.indexOf(":") + 1)]
              : [rawLang, undefined];
            const codeStr = String(children).replace(/\n$/, "");

            if (isInline) {
              return (
                <code
                  className="rounded-[5px] border border-line bg-hover px-1.5 py-[1px] font-mono text-[0.86em] text-fg [overflow-wrap:anywhere]"
                  {...props}
                >
                  {children}
                </code>
              );
            }

            // Render Mermaid diagrams for mermaid-fenced blocks
            if (language.toLowerCase() === "mermaid") {
              return <MermaidDiagram chart={codeStr} />;
            }

            // Syntax-highlighted code block for programming languages
            return <CodeBlock language={language} code={codeStr} filename={filename} />;
          },

          // ── Headings with Visual Hierarchy & Anchor IDs ──────────
          h1: ({ children }) => {
            const text = String(children);
            const slug = slugify(text);
            return (
              <h1
                id={slug}
                className="group mb-3 mt-8 flex scroll-mt-20 items-center gap-2 text-xl font-semibold tracking-[-0.02em] text-fg first:mt-0"
              >
                <span>{children}</span>
                <a
                  href={`#${slug}`}
                  aria-label={`Link to ${text}`}
                  className="text-fg-subtle opacity-0 transition-opacity hover:text-fg focus-visible:opacity-100 group-hover:opacity-100"
                >
                  <Hash className="h-4 w-4" />
                </a>
              </h1>
            );
          },
          h2: ({ children }) => {
            const text = String(children);
            const slug = slugify(text);
            return (
              <h2
                id={slug}
                className="group mb-2.5 mt-7 flex scroll-mt-20 items-center gap-2 text-[17px] font-semibold tracking-[-0.015em] text-fg first:mt-0"
              >
                <span>{children}</span>
                <a
                  href={`#${slug}`}
                  aria-label={`Link to ${text}`}
                  className="text-fg-subtle opacity-0 transition-opacity hover:text-fg focus-visible:opacity-100 group-hover:opacity-100"
                >
                  <Hash className="h-3.5 w-3.5" />
                </a>
              </h2>
            );
          },
          h3: ({ children }) => (
            <h3 className="mb-2 mt-6 text-[15px] font-semibold tracking-[-0.01em] text-fg first:mt-0">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="mb-1.5 mt-5 text-sm font-semibold text-fg first:mt-0">
              {children}
            </h4>
          ),

          // ── Paragraphs & Spacing ──────────────────────────────────
          p: ({ children }) => (
            <p className="mb-4 text-[15px] leading-7 text-fg/90 last:mb-0">
              {children}
            </p>
          ),

          // ── Lists with Proper Nesting and Indentation ────────────
          ul: ({ children }) => (
            <ul className="my-4 list-disc space-y-1.5 pl-6 text-[15px] text-fg/90">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="my-4 list-decimal space-y-1.5 pl-6 text-[15px] text-fg/90">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="pl-1 leading-7 marker:text-fg-subtle">
              {children}
            </li>
          ),

          // ── Blockquotes ───────────────────────────────────────────
          blockquote: ({ children }) => (
            <blockquote className="my-4 border-l-2 border-line-strong pl-4 text-[15px] text-fg-muted">
              {children}
            </blockquote>
          ),

          // ── Tables ────────────────────────────────────────────────
          table: ({ children }) => (
            <div className="my-5 w-full overflow-x-auto rounded-xl border border-line">
              <table className="w-full border-collapse text-left text-[13px] leading-normal">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="border-b border-line bg-hover text-fg-muted">
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-line text-fg/90">
              {children}
            </tbody>
          ),
          tr: ({ children }) => (
            <tr>
              {children}
            </tr>
          ),
          th: ({ children, style }) => (
            <th
              style={style}
              className="whitespace-nowrap px-3.5 py-2.5 font-medium"
            >
              {children}
            </th>
          ),
          td: ({ children, style }) => (
            <td
              style={style}
              className="whitespace-normal break-words px-3.5 py-2.5 align-top"
            >
              {children}
            </td>
          ),

          // ── Dividers ──────────────────────────────────────────────
          hr: () => <hr className="my-8 border-line" />,

          // ── Links ─────────────────────────────────────────────────
          a: ({ href, children }) => {
            const safe = isSafeUrl(href);
            if (!safe) {
              return <span>{children}</span>;
            }
            const isExternal = href?.startsWith("http://") || href?.startsWith("https://");
            return (
              <a
                href={href}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noopener noreferrer" : undefined}
                className="inline-flex items-center gap-0.5 font-medium text-accent-text underline decoration-accent-text/30 underline-offset-[3px] transition-colors hover:decoration-accent-text"
              >
                <span>{children}</span>
                {isExternal && <ExternalLink className="h-3 w-3 shrink-0" />}
              </a>
            );
          },

          // ── Emphasis & Strong ─────────────────────────────────────
          strong: ({ children }) => (
            <strong className="font-semibold text-fg">{children}</strong>
          ),
          em: ({ children }) => (
            <em className="italic">{children}</em>
          ),
        }}
      >
        {cleanContent}
      </ReactMarkdown>
      {isStreaming && hasOpenMermaid && <MermaidStreamingPlaceholder />}
    </>
  );
}

export const MarkdownRenderer = memo(RawMarkdownRenderer);
