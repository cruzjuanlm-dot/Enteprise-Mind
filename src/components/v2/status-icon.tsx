import type { SVGProps } from "react";

export type StatusIconKind =
  | "Confirmed"
  | "Proposed"
  | "Unresolved"
  | "Rejected"
  | "Superseded"
  | "Blocked"
  | "Done";

const COLOR: Record<StatusIconKind, string> = {
  Confirmed: "var(--st-confirmed)",
  Proposed: "var(--st-proposed)",
  Unresolved: "var(--st-unresolved)",
  Rejected: "var(--st-superseded)",
  Superseded: "var(--st-superseded)",
  Blocked: "var(--st-blocked)",
  Done: "var(--st-done)",
};

export function normalizeStatusKind(status: string): StatusIconKind | null {
  const key = status.trim().toLowerCase();
  if (key === "confirmed" || key === "accepted") return "Confirmed";
  if (key === "proposed") return "Proposed";
  if (key === "unresolved") return "Unresolved";
  if (key === "rejected") return "Rejected";
  if (key === "superseded") return "Superseded";
  if (key === "blocked") return "Blocked";
  if (key === "done" || key === "complete" || key === "completed") return "Done";
  return null;
}

type Props = SVGProps<SVGSVGElement> & {
  status: string;
  kind?: StatusIconKind;
  title?: string;
};

/** Linear-style status glyph: filled check, half circle, dashed circle, gray ×, red bar. */
export function StatusIcon({ status, kind, title, className = "v2-status-icon", ...rest }: Props) {
  const resolved = kind ?? normalizeStatusKind(status);
  if (!resolved) return null;
  const color = COLOR[resolved];
  const label = title ?? resolved;

  if (resolved === "Confirmed" || resolved === "Done") {
    return (
      <svg className={className} viewBox="0 0 14 14" aria-hidden={title ? undefined : true} aria-label={label} {...rest}>
        <circle cx="7" cy="7" r="6" fill={color} />
        <path
          d="M4.3 7.2l1.8 1.8 3.6-3.8"
          stroke="#fff"
          strokeWidth="1.5"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (resolved === "Proposed") {
    return (
      <svg className={className} viewBox="0 0 14 14" aria-hidden={title ? undefined : true} aria-label={label} {...rest}>
        <circle cx="7" cy="7" r="5.5" fill="none" stroke={color} strokeWidth="1.5" />
        <path d="M7 3.5a3.5 3.5 0 0 1 0 7z" fill={color} />
      </svg>
    );
  }

  if (resolved === "Unresolved") {
    return (
      <svg className={className} viewBox="0 0 14 14" aria-hidden={title ? undefined : true} aria-label={label} {...rest}>
        <circle
          cx="7"
          cy="7"
          r="5.5"
          fill="none"
          stroke={color}
          strokeWidth="1.5"
          strokeDasharray="2.2 1.6"
        />
      </svg>
    );
  }

  if (resolved === "Blocked") {
    return (
      <svg className={className} viewBox="0 0 14 14" aria-hidden={title ? undefined : true} aria-label={label} {...rest}>
        <circle cx="7" cy="7" r="6" fill={color} />
        <path d="M4.5 7h5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  // Rejected / Superseded — gray filled ×
  return (
    <svg className={className} viewBox="0 0 14 14" aria-hidden={title ? undefined : true} aria-label={label} {...rest}>
      <circle cx="7" cy="7" r="6" fill={color} />
      <path d="M4.8 4.8l4.4 4.4M9.2 4.8l-4.4 4.4" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
