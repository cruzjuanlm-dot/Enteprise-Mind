import type { ReactNode } from "react";
import { normalizeStatusKind, StatusIcon, type StatusIconKind } from "./status-icon";

export type StatusKind = Extract<
  StatusIconKind,
  "Confirmed" | "Proposed" | "Unresolved" | "Rejected" | "Superseded"
>;

const CLASS: Record<StatusKind, string> = {
  Confirmed: "v2-st-confirmed",
  Proposed: "v2-st-proposed",
  Unresolved: "v2-st-unresolved",
  Rejected: "v2-st-rejected",
  Superseded: "v2-st-superseded",
};

function normalize(status: string): StatusKind | null {
  const kind = normalizeStatusKind(status);
  if (!kind) return null;
  if (kind === "Blocked" || kind === "Done") return null;
  return kind;
}

/** Status display — Linear icon + label text, no pill background. */
export function StatusPill({ status, className = "" }: { status: string; className?: string }) {
  const kind = normalize(status);
  if (!kind) {
    return <span className={`v2-chip ${className}`.trim()}>{status}</span>;
  }
  return (
    <span className={`v2-chip ${CLASS[kind]} ${className}`.trim()}>
      <StatusIcon status={kind} kind={kind} />
      {kind}
    </span>
  );
}

/** Alias matching the design-system name. */
export const Badge = StatusPill;

/** Type label chip with a colored entity dot (22 px, 11 px radius). */
export function LabelChip({
  children,
  entity,
  suggested = false,
  className = "",
}: {
  children: ReactNode;
  entity?: "role" | "team" | "system" | "data" | "term" | "unit";
  suggested?: boolean;
  className?: string;
}) {
  return (
    <span className={`v2-label-chip${suggested ? " is-suggested" : ""} ${className}`.trim()}>
      {entity ? <span className="v2-label-dot" data-entity={entity} /> : null}
      {children}
    </span>
  );
}
