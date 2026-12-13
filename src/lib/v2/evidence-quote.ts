const DEFAULT_MAX = 160;
const TIMESTAMP_RE = /(?:^|\s)(\d{1,2}:\d{2}(?::\d{2})?(?:\.\d{1,3})?)\b/;

export type EvidenceQuote = {
  /** Short quote only — never the full transcript. */
  quote: string;
  /** Media timestamp when the source line carried one; otherwise null. */
  timestamp: string | null;
};

/**
 * Build a triage evidence chip from stored transcript text (server-side only).
 * Callers must already have checked transcript read access and must not pass
 * `normalizedText` (or any larger slice) to the client — only this result.
 */
export function evidenceQuoteFromTranscript(
  normalizedText: string,
  opts?: { needle?: string | null; maxChars?: number },
): EvidenceQuote {
  const maxChars = opts?.maxChars ?? DEFAULT_MAX;
  const text = normalizedText.trim();
  if (!text) return { quote: "", timestamp: null };

  const needle = opts?.needle?.trim();
  let line = "";
  if (needle) {
    const idx = text.toLowerCase().indexOf(needle.toLowerCase().slice(0, 48));
    if (idx >= 0) {
      const start = text.lastIndexOf("\n", idx) + 1;
      const end = text.indexOf("\n", idx);
      line = text.slice(start, end === -1 ? undefined : end).trim();
    }
  }
  if (!line) {
    line = text.split(/\n+/).map((part) => part.trim()).find(Boolean) ?? text;
  }

  const stamp = line.match(TIMESTAMP_RE)?.[1] ?? null;
  let quote = line
    .replace(TIMESTAMP_RE, " ")
    .replace(/^\s*[-–—:]+\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (quote.length > maxChars) {
    quote = `${quote.slice(0, maxChars - 1).trimEnd()}…`;
  }
  return { quote, timestamp: stamp };
}

/** Format a short source hash for UI (first 8 hex chars of a SHA-256). */
export function shortSourceHash(hash: string | null | undefined): string {
  if (!hash) return "—";
  const cleaned = hash.replace(/^SHA-256:/i, "").trim();
  return cleaned.slice(0, 8) || "—";
}
