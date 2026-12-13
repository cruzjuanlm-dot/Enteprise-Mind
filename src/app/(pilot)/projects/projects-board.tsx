import type { WorkProjectFixture, ProjectStage } from "@/lib/v2/work-page-fixtures";

export function ProjectsBoard({
  columns,
}: {
  columns: { stage: ProjectStage; projects: WorkProjectFixture[] }[];
}) {
  return (
    <div className="v2-board" data-testid="projects-board" role="list" aria-label="Projects board">
      {columns.map((column) => (
        <section key={column.stage} className="v2-board-col" role="listitem" aria-label={`${column.stage} column`}>
          <div className="v2-board-col-h">
            {column.stage}
            <span>{column.projects.length}</span>
          </div>
          {column.projects.map((project) => (
            <article key={project.id} className="v2-bcard">
              <h4>{project.name}</h4>
              <div className="lead">{project.lead}</div>
              <div className="meta">
                {project.stage === "Blocked" && project.blockedBy ? (
                  <span className="v2-mini u">Blocked by {project.blockedBy}</span>
                ) : null}
                {project.units > 0 ? <span className="v2-mini">{project.units} units</span> : null}
                {project.proposed > 0 ? <span className="v2-mini w">{project.proposed} proposed</span> : null}
                {project.openQuestions > 0 ? <span className="v2-mini u">{project.openQuestions} OQ</span> : null}
                {project.openTasks > 0 ? <span className="v2-mini">{project.openTasks} tasks</span> : null}
                {project.inTriage > 0 ? <span className="v2-mini">{project.inTriage} in triage</span> : null}
                {project.stage === "Shipped" ? (
                  <span className="v2-mini">{project.lastCapture.split("·").pop()?.trim() ?? project.lastCapture}</span>
                ) : null}
              </div>
            </article>
          ))}
        </section>
      ))}
    </div>
  );
}
