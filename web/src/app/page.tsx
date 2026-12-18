import Link from "next/link";
import { Navbar } from "@/components/navigation/navbar";
import {
  ArrowRight,
  ArrowUpRight,
  CircleCheck,
  Database,
  FileCode,
  GitBranch,
  Layers,
  Search,
  ShieldCheck,
  Terminal,
} from "lucide-react";

const STACK = [
  "Tree-sitter",
  "Qdrant",
  "Neo4j",
  "LangGraph",
  "PostgreSQL",
  "Redis",
  "Next.js",
  "Clerk",
];

const STEPS = [
  {
    n: "01",
    title: "Submit a repository",
    body: "Paste any public GitHub URL. Cortex pins the exact commit SHA so every answer is reproducible.",
  },
  {
    n: "02",
    title: "Index the codebase",
    body: "Tree-sitter splits code along functions and classes, embeddings land in Qdrant, and Neo4j maps imports and call chains.",
  },
  {
    n: "03",
    title: "Ask with receipts",
    body: "A LangGraph agent retrieves, grades and cites. Every claim links to the file and line range it came from.",
  },
];

const FEATURES = [
  {
    icon: Terminal,
    title: "Tree-sitter syntax chunking",
    body: "AST-aware boundaries preserve functions, classes, and scopes. No arbitrary character splits that destroy context.",
  },
  {
    icon: Search,
    title: "Qdrant vector retrieval",
    body: "Dense semantic embeddings filtered strictly by repository ownership and immutable commit SHA. Zero cross-repo leakage.",
  },
  {
    icon: GitBranch,
    title: "Neo4j relationship graph",
    body: "Indexes imports, inheritance hierarchies, and function call chains to trace multi-file dependencies reliably.",
  },
  {
    icon: Layers,
    title: "LangGraph workflow",
    body: "A multi-step agent coordinating question understanding, retrieval grading, citation generation, and hallucination checks.",
  },
  {
    icon: ShieldCheck,
    title: "Line-level citations",
    body: "Every answer references exact file paths and line ranges backed by the retrieved commit SHA. Never invented.",
  },
  {
    icon: Database,
    title: "Durable history",
    body: "Conversations are stored in PostgreSQL with authorization enforced across every tenant record.",
  },
];

/* Shared button styles for the landing page links */
const primaryCta =
  "group inline-flex h-12 items-center justify-center gap-2 rounded-[var(--cta-radius)] bg-brand-fill px-6 text-sm font-semibold text-brand-fg pop-sm press hover:brightness-[1.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-50 dark:border-transparent dark:font-medium dark:shadow-[0_1px_0_0_rgb(255_255_255/0.2)_inset,0_8px_24px_-8px_rgb(74_69_245/0.6)] dark:focus-visible:ring-offset-zinc-950";
const secondaryCta =
  "inline-flex h-12 items-center justify-center gap-2 rounded-[var(--cta-radius)] bg-surface px-6 text-sm font-semibold text-slate-900 pop-sm press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-zinc-800 dark:bg-zinc-900 dark:font-medium dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:bg-zinc-850";

/* Wavy rule between sections */
function Squiggle() {
  return (
    <svg aria-hidden viewBox="0 0 80 10" className="mx-auto h-3 w-20 text-slate-900 dark:text-zinc-700">
      <path
        d="M1 5c5-5 10-5 15 0s10 5 15 0 10-5 15 0 10 5 15 0 10-5 15 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="inline-flex -rotate-1 rounded-md bg-surface px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-slate-900 pop-sm dark:rotate-0 dark:border-transparent dark:bg-transparent dark:p-0 dark:shadow-none dark:text-indigo-400">
      {children}
    </p>
  );
}

function Accent({ children }: { children: React.ReactNode }) {
  return (
    <span className="marker font-serif font-normal italic tracking-[-0.01em] text-accent-word">
      {children}
    </span>
  );
}

/* A static preview of a Cortex answer, so the hero shows the product itself */
function AnswerPreview() {
  return (
    <div className="relative">
      {/* Halftone field (light) and accent glow (dark) behind the card */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 scale-110 rounded-full bg-indigo-500/0 blur-3xl dark:bg-indigo-500/20"
      />

      <div className="overflow-hidden rounded-2xl bg-surface text-left pop dark:rounded-xl dark:bg-zinc-900 dark:shadow-[0_24px_80px_-24px_rgb(0_0_0/0.8)]">
        {/* Window bar */}
        <div className="flex items-center justify-between border-b-2 border-slate-900 px-4 py-2.5 dark:border-b dark:border-zinc-800">
          <div className="flex items-center gap-2 font-mono text-xs text-slate-500 dark:text-zinc-400">
            <GitBranch className="h-3.5 w-3.5" />
            <span className="text-slate-800 dark:text-zinc-200">acme/payments-api</span>
            <span className="rounded border border-slate-200 px-1.5 py-px text-[10px] dark:border-zinc-700">
              main @ 9f2c1ab
            </span>
          </div>
          <span className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Indexed
          </span>
        </div>

        <div className="space-y-4 p-5 pb-12 text-[13px] leading-relaxed">
          {/* Question */}
          <div className="flex justify-end">
            <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-slate-900 px-3.5 py-2 text-slate-50 dark:rounded-xl dark:bg-zinc-100 dark:text-zinc-950">
              Where do we retry failed webhook deliveries?
            </p>
          </div>

          {/* Answer */}
          <div className="space-y-3">
            <p className="text-slate-700 dark:text-zinc-300">
              Retries are scheduled in{" "}
              <code className="rounded bg-slate-100 px-1 font-mono text-[12px] text-slate-900 dark:bg-zinc-800 dark:text-zinc-100">
                WebhookDispatcher.deliver()
              </code>
              , which re-enqueues a failed delivery with exponential backoff until{" "}
              <code className="rounded bg-slate-100 px-1 font-mono text-[12px] text-slate-900 dark:bg-zinc-800 dark:text-zinc-100">
                MAX_ATTEMPTS
              </code>{" "}
              is reached
              <sup className="ml-0.5 font-mono text-[10px] text-indigo-600 dark:text-indigo-400">[1]</sup>. The
              delay curve itself lives in the retry policy
              <sup className="ml-0.5 font-mono text-[10px] text-indigo-600 dark:text-indigo-400">[2]</sup>.
            </p>

            <div className="flex flex-wrap gap-2 font-mono text-[11px]">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-900 bg-brand px-2 py-1 text-brand-fg dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
                <FileCode className="h-3 w-3" />
                [1] src/webhooks/dispatcher.ts · L42–47
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-slate-600 dark:border-zinc-700 dark:bg-zinc-850 dark:text-zinc-400">
                <FileCode className="h-3 w-3" />
                [2] src/lib/retry-policy.ts · L8–21
              </span>
            </div>

            <p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
              <CircleCheck className="h-3.5 w-3.5 text-emerald-500" />
              Grounded in 2 sources · commit 9f2c1ab
            </p>
          </div>
        </div>

      </div>

      {/* Floating source card, like a citation popover */}
      <div className="relative -mt-6 ml-auto w-[88%] overflow-hidden rounded-2xl bg-surface font-mono text-[12px] pop sm:-mr-8 dark:rounded-xl dark:border-zinc-700/80 dark:bg-zinc-900 dark:shadow-[0_24px_60px_-16px_rgb(0_0_0/0.9)]">
        <div className="flex items-center justify-between border-b-2 border-slate-900 px-4 py-2 text-[11px] dark:border-b text-slate-500 dark:border-zinc-800 dark:text-zinc-400">
          <span className="text-slate-800 dark:text-zinc-200">src/webhooks/dispatcher.ts</span>
          <span className="text-indigo-600 dark:text-indigo-400">[1]</span>
        </div>
        <pre className="overflow-x-auto py-2 leading-6 text-slate-700 dark:text-zinc-300">
          {[
            ["42", <><span className="font-semibold text-slate-900 dark:font-normal dark:text-indigo-400">async</span> deliver(event: WebhookEvent) {"{"}</>, false],
            ["43", <>  <span className="font-semibold text-slate-900 dark:font-normal dark:text-indigo-400">const</span> res = <span className="font-semibold text-slate-900 dark:font-normal dark:text-indigo-400">await</span> this.send(event);</>, false],
            ["44", <>  <span className="font-semibold text-slate-900 dark:font-normal dark:text-indigo-400">if</span> (!res.ok &amp;&amp; event.attempt &lt; MAX_ATTEMPTS) {"{"}</>, true],
            ["45", <>    <span className="font-semibold text-slate-900 dark:font-normal dark:text-indigo-400">await</span> this.queue.enqueue(event, {"{"}</>, true],
            ["46", <>      delay: backoff(event.attempt),</>, true],
            ["47", <>    {"}"});</>, true],
          ].map(([n, code, hl]) => (
            <div
              key={n as string}
              className={`flex px-4 ${hl ? "border-l-[3px] border-slate-900 bg-indigo-100 pl-[13px] dark:border-l-2 dark:border-indigo-500 dark:bg-indigo-500/10 dark:pl-[14px]" : ""}`}
            >
              <span className="mr-4 w-5 shrink-0 select-none text-right text-slate-400 dark:text-zinc-600">{n as string}</span>
              <span className="whitespace-pre">{code}</span>
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <div className="theme-editorial isolate relative flex min-h-screen flex-col overflow-x-clip bg-background text-slate-900 antialiased dark:text-zinc-100">
      <div aria-hidden className="bg-hairline-grid pointer-events-none absolute inset-x-0 top-0 -z-10 hidden h-[760px] dark:block" />

      <Navbar />

      <main className="flex-1">
        {/* ---------- Hero ---------- */}
        <section className="mx-auto grid max-w-7xl items-center gap-16 px-6 pb-24 pt-16 lg:gap-12 lg:grid-cols-[1.2fr_1fr] lg:px-8 lg:pb-32 lg:pt-24">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full bg-surface py-1 pl-1 pr-3 text-xs font-medium text-slate-700 pop-sm dark:border-zinc-800 dark:bg-zinc-900/80 dark:font-normal dark:text-zinc-400">
              <span className="rounded-full border border-slate-900 bg-brand px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-fg dark:border-transparent">
                New
              </span>
              Graph-aware retrieval with Neo4j
            </div>

            <h1 className="mt-7 text-[clamp(2.5rem,5vw,4rem)] font-bold leading-[1.02] tracking-[-0.05em] dark:font-semibold dark:tracking-[-0.045em] text-slate-950 dark:text-white">
              Ask any GitHub repo.
              <br />
              Get answers <Accent>cited to the line.</Accent>
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600 dark:text-zinc-400">
              Cortex indexes public repositories with syntax-aware chunking, hybrid
              vector and graph retrieval, and a LangGraph agent, so every answer points
              to the exact file and lines it came from.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/dashboard" className={primaryCta}>
                Index a repository
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link href="/sign-in" className={secondaryCta}>
                Sign in
              </Link>
            </div>

            <dl className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500 dark:text-zinc-400">
              {[
                ["AST", "aware chunking"],
                ["Hybrid", "vector + graph"],
                ["SHA", "pinned citations"],
              ].map(([k, v], i) => (
                <div key={k} className="flex items-center gap-5">
                  {i > 0 && <span aria-hidden className="hidden h-4 w-px bg-slate-300 sm:block dark:bg-zinc-700" />}
                  <div className="flex items-baseline gap-1.5">
                    <dt className="font-semibold text-slate-900 dark:text-zinc-100">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>

          <div className="min-w-0">
            <AnswerPreview />
          </div>
        </section>

        {/* ---------- Stack strip ---------- */}
        <section
          aria-label="Technology stack"
          className="overflow-hidden border-y-[length:var(--pop-w)] border-band-edge bg-band py-4"
        >
          <div className="marquee-track flex w-max">
            {[0, 1].map((copy) => (
              <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center">
                {STACK.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-10 pr-10 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-band-fg dark:font-normal"
                  >
                    {item}
                    <span aria-hidden className="text-band-star">✦</span>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </section>

        {/* ---------- How it works ---------- */}
        <section id="how-it-works" className="mx-auto max-w-7xl scroll-mt-20 px-6 py-24 lg:px-8 lg:py-32">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <Eyebrow>01 · How it works</Eyebrow>
              <h2 className="mt-5 max-w-2xl text-4xl font-bold tracking-[-0.045em] text-slate-950 sm:text-5xl dark:font-semibold dark:tracking-[-0.035em] dark:text-white">
                From URL to <Accent>grounded</Accent> answers in three steps.
              </h2>
            </div>
            <p className="max-w-sm text-slate-600 dark:text-zinc-400">
              No setup scripts, no copying code into a chat window. Point Cortex at a
              repo and start asking.
            </p>
          </div>

          <ol className="mt-14 grid gap-6 md:grid-cols-3 dark:gap-0 dark:overflow-hidden dark:rounded-xl dark:border dark:border-zinc-800">
            {STEPS.map((s) => (
              <li
                key={s.n}
                className="relative rounded-2xl bg-surface p-8 pop dark:rounded-none dark:border-0 dark:border-b dark:border-zinc-800 dark:bg-zinc-900/60 dark:shadow-none dark:last:border-b-0 md:dark:border-b-0 md:dark:border-r md:dark:last:border-r-0"
              >
                <span className="inline-flex items-center gap-3"><span className="font-mono text-3xl font-medium text-slate-900 dark:text-sm dark:font-normal dark:text-indigo-400">{s.n}</span><span aria-hidden className="h-2.5 w-2.5 rounded-full border-2 border-slate-900 bg-brand dark:hidden" /></span>
                <h3 className="mt-6 text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                  {s.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ---------- Capabilities ---------- */}
        <section id="features" className="scroll-mt-20 dark:border-t dark:border-zinc-800/80">
          <div className="dark:hidden"><Squiggle /></div>
          <div className="mx-auto max-w-7xl px-6 py-24 lg:px-8 lg:py-32">
            <div className="max-w-2xl">
              <Eyebrow>02 · Capabilities</Eyebrow>
              <h2 className="mt-5 text-4xl font-bold tracking-[-0.045em] text-slate-950 sm:text-5xl dark:font-semibold dark:tracking-[-0.035em] dark:text-white">
                Built for answers you can <Accent>verify.</Accent>
              </h2>
            </div>

            <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 dark:gap-0 dark:border-l dark:border-t dark:border-zinc-800">
              {FEATURES.map(({ icon: Icon, title, body }) => (
                <div
                  key={title}
                  className="group rounded-2xl bg-surface p-8 pop press dark:rounded-none dark:border-0 dark:border-b dark:border-r dark:border-zinc-800 dark:bg-transparent dark:shadow-none dark:hover:bg-zinc-900/70 dark:hover:shadow-none"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-slate-900 bg-brand text-brand-fg shadow-[2px_2px_0_0_#121211] transition-colors dark:h-10 dark:w-10 dark:rounded-lg dark:border dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:shadow-none dark:group-hover:border-indigo-500/40 dark:group-hover:text-indigo-400">
                    <Icon className="h-[18px] w-[18px]" />
                  </div>
                  <h3 className="mt-6 text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Closing CTA ---------- */}
        <section className="mx-auto max-w-7xl px-6 pb-24 lg:px-8 lg:pb-32">
          <div className="relative overflow-hidden rounded-3xl bg-panel px-8 py-16 text-center text-panel-fg pop sm:py-20 dark:rounded-2xl dark:shadow-none">
            <div
              aria-hidden
              className="bg-halftone absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_bottom,black_10%,transparent_65%)] dark:opacity-50"
            />
            <div aria-hidden className="absolute -bottom-40 left-1/2 h-80 w-[40rem] -translate-x-1/2 rounded-full bg-brand/20 blur-3xl dark:bg-indigo-500/25" />

            <div className="relative">
              <h2 className="mx-auto max-w-3xl text-4xl font-bold tracking-[-0.045em] sm:text-6xl dark:font-semibold dark:tracking-[-0.04em]">
                Stop grepping.{" "}
                <span className="font-serif font-normal italic tracking-[-0.01em] text-panel-accent">Start asking.</span>
              </h2>
              <p className="mx-auto mt-5 max-w-lg text-panel-muted">
                Index your first repository in minutes and get answers your whole team
                can check line by line.
              </p>
              <div className="mt-9 flex flex-wrap justify-center gap-3">
                <Link href="/dashboard" className={primaryCta}>
                  Open the dashboard
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href="/sign-up"
                  className="inline-flex h-12 items-center justify-center rounded-[var(--cta-radius)] border-2 border-panel-fg/25 px-6 text-sm font-semibold text-panel-fg transition-colors hover:border-panel-fg/60 hover:bg-white/5 dark:border dark:border-zinc-700 dark:font-medium"
                >
                  Create an account
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ---------- Footer ---------- */}
      <footer className="border-t-2 border-slate-900 dark:border-t dark:border-zinc-800/80">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-10 text-sm text-slate-500 sm:flex-row lg:px-8 dark:text-zinc-400">
          <p>© 2026 Cortex Codebase RAG</p>
          <div className="flex items-center gap-6">
            <Link href="/sign-in" className="transition-colors hover:text-slate-900 dark:hover:text-zinc-100">
              Sign in
            </Link>
            <Link href="/dashboard" className="transition-colors hover:text-slate-900 dark:hover:text-zinc-100">
              Dashboard
            </Link>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 transition-colors hover:text-slate-900 dark:hover:text-zinc-100"
            >
              GitHub
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
