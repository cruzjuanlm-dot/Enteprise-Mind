import Link from "next/link";
import type { ProjectStage, WorkProjectFixture } from "@/lib/v2/work-page-fixtures";
import { ProgressRing } from "./progress-ring";
import { StageStatusIcon } from "./stage-status-icon";

function boardMeta(project: WorkProjectFixture): string {
  if (project.stage === "Blocked" && project.blockedBy) {
    return `Waiting on an answer (${project.blockedBy})`;
  }
  if (project.stage === "Shipped") {
    return `Shipped ${project.lastCaptureDate}`;
  }
  if (project.inTriage > 0) {
    return `${project.inTriage} waiting in triage`;
  }
  if (project.openQuestions > 0) {
    return `${project.openQuestions} open question${project.openQuestions === 1 ? "" : "s"}`;
  }
  return "All caught up";
}

export function ProjectsBoard({
  columns,
}: {
  columns: { stage: ProjectStage; label: string; projects: WorkProjectFixture[] }[];
}) {
  return (
    <div className="work-board" data-testid="projects-board" role="list" aria-label="Projects board">
      {columns.map((column) => (
        <section
          key={column.stage}
          className="work-board-col"
          role="listitem"
          aria-label={`${column.label} column`}
        >
          <div className="work-board-col-h">
            <StageStatusIcon stage={column.stage} />
            <span>{column.label}</span>
            <span className="v2-muted">{column.projects.length}</span>
          </div>
          {column.projects.map((project) => (
            <Link key={project.id} href={`/projects/${encodeURIComponent(project.id)}`} className="work-bcard">
              <div className="work-bcard-title">
                <StageStatusIcon stage={project.stage} />
                <span>{project.name}</span>
              </div>
              <div className="work-bcard-lead">
                <span className="work-av" aria-hidden="true">
                  {project.leadInitials}
                </span>
                {project.lead}
                <span className="work-bcard-progress">
                  <ProgressRing value={project.progressPercent} size={12} showLabel={false} />
                </span>
              </div>
              <div className="work-bcard-meta">{boardMeta(project)}</div>
            </Link>
          ))}
        </section>
      ))}
    </div>
  );
}
