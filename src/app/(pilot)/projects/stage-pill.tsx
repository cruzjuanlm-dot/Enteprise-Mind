import type { ProjectStage } from "@/lib/v2/work-page-fixtures";
import { projectStageLabel } from "@/lib/v2/work-page-fixtures";

const CLASS: Record<ProjectStage, string> = {
  Active: "v2-stage-active",
  Proposed: "v2-stage-proposed",
  Blocked: "v2-stage-blocked",
  Shipped: "v2-stage-shipped",
};

export function StagePill({ stage }: { stage: ProjectStage }) {
  return <span className={`v2-stage ${CLASS[stage]}`}>{projectStageLabel(stage)}</span>;
}
