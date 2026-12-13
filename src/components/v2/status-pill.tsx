import type { ReactNode } from "react";

export type StatusKind = "Confirmed" | "Proposed" | "Unresolved" | "Rejected" | "Superseded";

const ICONS: Record<StatusKind, ReactNode> = {
  Confirmed: (
    <svg className="v2-ic" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  ),
  Proposed: (
    <svg className="v2-ic" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="7" />
    </svg>
  ),
  Unresolved: (
    <svg className="v2-ic" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 8v4M12 16h.01" />
      <circle cx="12" cy="12" r="9" />
    </svg>
  ),
  Rejected: (
    <svg className="v2-ic" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  ),
  Superseded: (
    <svg className="v2-ic" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  ),
};

const CLASS: Record<StatusKind, string> = {
  Confirmed: "v2-st-confirmed",
  Proposed: "v2-st-proposed",
  Unresolved: "v2-st-unresolved",
  Rejected: "v2-st-rejected",
  Superseded: "v2-st-superseded",
};

function normalize(status: string): StatusKind | null {
  const key = status.trim().toLowerCase();
  if (key === "confirmed" || key === "accepted") return "Confirmed";
  if (key === "proposed") return "Proposed";
  if (key === "unresolved") return "Unresolved";
  if (key === "rejected") return "Rejected";
  if (key === "superseded") return "Superseded";
  return null;
}

/** Status pill — Confirmed, Proposed, Unresolved, Rejected, Superseded. */
export function StatusPill({ status, className = "" }: { status: string; className?: string }) {
  const kind = normalize(status);
  if (!kind) {
    return <span className={`v2-chip ${className}`.trim()}>{status}</span>;
  }
  return (
    <span className={`v2-chip ${CLASS[kind]} ${className}`.trim()}>
      {ICONS[kind]}
      {kind}
    </span>
  );
}

/** Alias matching the design-system name. */
export const Badge = StatusPill;
