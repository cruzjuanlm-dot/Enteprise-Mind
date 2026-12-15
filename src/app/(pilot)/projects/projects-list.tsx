import { List, ListColumns, ListGroup, ListRow } from "@/components/v2";
import { projectStageLabel, type ProjectStageGroup } from "@/lib/v2/select-work";
import { ProgressRing } from "./progress-ring";
import { StageStatusIcon } from "./stage-status-icon";

export function ProjectsList({
  groups,
  selectedId,
}: {
  groups: ProjectStageGroup[];
  selectedId: string | null;
}) {
  return (
    <div data-testid="projects-list">
      <ListColumns className="work-list-colh">
        <span style={{ width: 14 }} />
        <span className="work-col-name">Name</span>
        <span className="work-col-lead">Lead</span>
        <span className="work-col-date">Last capture</span>
        <span className="work-col-progress">Progress</span>
      </ListColumns>
      <List>
        {groups.map((group) => (
          <ListGroup
            key={group.stage}
            title={
              <>
                <StageStatusIcon stage={group.stage} />
                <span>{group.label}</span>
              </>
            }
            count={group.projects.length}
          >
            {group.projects.map((project) => {
              const href = `/projects/${encodeURIComponent(project.id)}`;
              const selected = project.id === selectedId;
              return (
                <ListRow key={project.id} href={href} selected={selected} className="work-project-row">
                  <StageStatusIcon stage={project.stage} />
                  <span className="work-row-main">
                    <span className="work-row-title">{project.name}</span>
                    <span className="work-row-meta">
                      {project.id.split(".").pop() ?? project.slug}
                      {" · "}
                      {projectStageLabel(project.stage)}
                      {" · "}
                      {project.lead}
                    </span>
                    {project.inTriage > 0 ? (
                      <span className="work-triage-lab">{project.inTriage} in triage</span>
                    ) : null}
                  </span>
                  <span className="work-col-lead work-row-lead">
                    <span className="work-av" aria-hidden="true">
                      {project.leadInitials}
                    </span>
                    <span className="work-lead-name">{project.lead}</span>
                  </span>
                  <span className="work-col-date work-row-date">{project.lastCaptureDate}</span>
                  <span className="work-col-progress work-row-progress">
                    <ProgressRing value={project.progressPercent} />
                  </span>
                </ListRow>
              );
            })}
          </ListGroup>
        ))}
      </List>
    </div>
  );
}
