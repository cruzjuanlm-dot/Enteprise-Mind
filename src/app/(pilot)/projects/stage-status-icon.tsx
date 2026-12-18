import { StatusIcon } from "@/components/v2";
import type { ProjectStage } from "@/lib/v2/work-page-fixtures";

/** Project-stage glyph. Planned uses gray dashes (not the red Unresolved icon). */
export function StageStatusIcon({ stage }: { stage: ProjectStage }) {
  if (stage === "Proposed") {
    return (
      <svg className="v2-status-icon" viewBox="0 0 14 14" aria-label="Planned" width="14" height="14">
        <circle
          cx="7"
          cy="7"
          r="5.5"
          fill="none"
          stroke="#7d8189"
          strokeWidth="1.5"
          strokeDasharray="2.2 1.6"
        />
      </svg>
    );
  }
  if (stage === "Active") {
    return <StatusIcon status="Active" kind="Proposed" title="Active" />;
  }
  if (stage === "Blocked") {
    return <StatusIcon status="Blocked" kind="Blocked" />;
  }
  return <StatusIcon status="Shipped" kind="Confirmed" title="Shipped" />;
}
