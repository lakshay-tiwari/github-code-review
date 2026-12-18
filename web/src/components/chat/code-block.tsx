"use client";

import { useMemo, useState } from "react";
import { Check, Copy, FileCode2 } from "lucide-react";
import hljs from "highlight.js";
import { cn } from "@/lib/utils";

interface CodeBlockProps {
  language?: string;
  code: string;
  /** Optional file path shown in the header (from ```ts:path/to/file.ts fences) */
  filename?: string;
  /** First line number; when set, a line-number gutter is shown */
  startLine?: number;
  className?: string;
  /** Hide the header bar (used inside the citation panel) */
  bare?: boolean;
}

const EXT_LANG: Record<string, string> = {
  ts: "typescript",
  tsx: "typescript",
  js: "javascript",
  jsx: "javascript",
  mjs: "javascript",
  py: "python",
  rb: "ruby",
  go: "go",
  rs: "rust",
  java: "java",
  kt: "kotlin",
  cs: "csharp",
  php: "php",
  sh: "bash",
  yml: "yaml",
  yaml: "yaml",
  json: "json",
  md: "markdown",
  css: "css",
  html: "xml",
  sql: "sql",
  toml: "ini",
};

/** Guesses a highlight.js language from a file path */
export function languageFromPath(path: string): string | undefined {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  return EXT_LANG[ext];
}

function highlight(code: string, lang: string): string {
  try {
    if (lang && hljs.getLanguage(lang)) {
      return hljs.highlight(code, { language: lang, ignoreIllegals: true }).value;
    }
    return hljs.highlightAuto(code).value;
  } catch {
    return code.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
}

export function CodeBlock({ language, code, filename, startLine, className, bare }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const cleanCode = code.replace(/\n$/, "");
  const lang = (language ?? "").toLowerCase().trim() || (filename ? languageFromPath(filename) ?? "" : "");
  const html = useMemo(() => highlight(cleanCode, lang), [cleanCode, lang]);
  const lineCount = cleanCode.split("\n").length;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cleanCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div
      className={cn(
        "group/code relative my-4 overflow-hidden rounded-xl border border-line bg-[#0d0d12] text-zinc-200 dark:bg-[#09090d]",
        className
      )}
    >
      {!bare && (
        <div className="flex h-9 items-center justify-between gap-3 border-b border-white/[0.06] bg-white/[0.02] pl-3.5 pr-1.5">
          <span className="flex min-w-0 items-center gap-2 text-xs text-zinc-400">
            {filename ? (
              <>
                <FileCode2 className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                <span className="truncate font-mono text-zinc-300" title={filename}>
                  {filename}
                </span>
              </>
            ) : (
              <span className="font-mono">{lang || "code"}</span>
            )}
          </span>
          <button
            onClick={handleCopy}
            type="button"
            aria-label="Copy code"
            className="focus-ring flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-zinc-100"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      )}

      <div className="flex overflow-x-auto">
        {startLine !== undefined && (
          <div
            aria-hidden
            className="select-none border-r border-white/[0.06] py-3.5 pl-3.5 pr-3 text-right font-mono text-[12px] leading-[1.7] text-zinc-600"
          >
            {Array.from({ length: lineCount }, (_, i) => (
              <div key={i}>{startLine + i}</div>
            ))}
          </div>
        )}
        <pre className="flex-1 p-3.5 font-mono text-[12.5px] leading-[1.7] selection:bg-indigo-500/30">
          <code className={`hljs ${lang ? `language-${lang}` : ""}`} dangerouslySetInnerHTML={{ __html: html }} />
        </pre>
      </div>
    </div>
  );
}
