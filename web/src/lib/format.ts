/** "just now", "5m ago", "3h ago", "2d ago", or a short date */
export function relativeTime(iso: string | null | undefined, now: number = Date.now()): string {
  if (!iso) return "";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** User-facing indexing stages, in order */
export const INDEX_STAGES = ["Queued", "Cloning", "Parsing", "Embedding", "Ready"] as const;
export type IndexStage = (typeof INDEX_STAGES)[number];

/** Maps backend job steps (queued, downloading, chunking_code...) to a stage */
export function stageFromStep(step: string | null | undefined): IndexStage {
  switch (step) {
    case "validating":
    case "downloading":
      return "Cloning";
    case "discovering_files":
    case "chunking_code":
      return "Parsing";
    case "generating_embeddings":
    case "upserting_vectors":
    case "building_graph":
      return "Embedding";
    case "completed":
    case "indexing_completed":
      return "Ready";
    default:
      return "Queued";
  }
}

/** Builds a GitHub blob URL for a file / line range when the repo URL is known */
export function githubBlobUrl(
  repoUrl: string | null | undefined,
  ref: string | null | undefined,
  path: string,
  start?: number,
  end?: number
): string | null {
  if (!repoUrl) return null;
  const base = repoUrl.replace(/\.git$/, "").replace(/\/$/, "");
  const lines = start ? `#L${start}${end && end !== start ? `-L${end}` : ""}` : "";
  return `${base}/blob/${ref || "HEAD"}/${path.replace(/^\/+/, "")}${lines}`;
}
