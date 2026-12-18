import Link from "next/link";
import {
  DetailLayout,
  List,
  ListGroup,
  ListRow,
  StatusIcon,
  type PropertyGroup,
} from "@/components/v2";
import { selectProjectTasks } from "@/lib/v2/select-work";
import { projectStageLabel, type WorkProjectFixture } from "@/lib/v2/work-page-fixtures";
import { ProgressRing } from "./progress-ring";
import { StageStatusIcon } from "./stage-status-icon";

export function ProjectsDetail({ project }: { project: WorkProjectFixture }) {
  const tasks = selectProjectTasks(project.id).slice(0, 6);
  const properties: PropertyGroup[] = [
    {
      id: "properties",
      label: "Properties",
      rows: [
        {
          label: "Status",
          value: (
            <span className="work-prop-status">
              <StageStatusIcon stage={project.stage} />
              {projectStageLabel(project.stage)}
            </span>
          ),
        },
        {
          label: "Lead",
          value: (
            <span className="work-prop-status">
              <span className="work-av">{project.leadInitials}</span>
              {project.lead}
            </span>
          ),
        },
        {
          label: "Last capture",
          value: project.lastCaptureDate,
        },
        {
          label: "Progress",
          value: <ProgressRing value={project.progressPercent} />,
        },
      ],
    },
    {
      id: "progress",
      label: "Progress",
      rows: [
        {
          label: "Units",
          value: `${project.units - project.proposed} of ${project.units} confirmed`,
        },
        {
          label: "In triage",
          value: project.inTriage > 0 ? `${project.inTriage} candidates` : "None",
        },
        {
          label: "Tasks",
          value: `${tasks.filter((t) => t.state === "done").length} of ${tasks.length || project.openTasks} listed`,
        },
      ],
    },
    {
      id: "context",
      label: "Context",
      rows: [
        { label: "Started", value: project.started },
        { label: "Target", value: project.target },
        {
          label: "Members",
          value: project.members.length ? project.members.join(", ") : "—",
        },
        { label: "Source", value: project.overviewSource },
      ],
    },
  ];

  const chips = (
    <>
      <span className="work-chip">
        <StageStatusIcon stage={project.stage} />
        {projectStageLabel(project.stage)}
      </span>
      <span className="work-chip">
        <span className="work-av">{project.leadInitials}</span>
        {project.lead}
      </span>
      <span className="work-chip">{project.progressPercent}%</span>
    </>
  );

  return (
    <DetailLayout properties={properties} propertyChips={chips} className="work-detail">
      <div data-testid="projects-detail">
        <h1 className="work-issue-title">{project.name}</h1>
        <p className="work-issue-blurb">{project.blurb}</p>

        <section className="work-desc">
          <h2 className="work-sec-h">What we know so far</h2>
          <p>{project.overview}</p>
          {project.questions.length > 0 ? (
            <>
              <h2 className="work-sec-h">Still open</h2>
              <p>{project.questions[0]!.text}</p>
            </>
          ) : null}
        </section>

        {project.recentCaptures.length > 0 ? (
          <ListGroup title="Recent captures" count={project.recentCaptures.length}>
            <List>
              {project.recentCaptures.map((capture) => (
                <ListRow key={capture.title} className="work-linked-row">
                  <StatusIcon status="Proposed" />
                  <span className="work-row-title">{capture.title}</span>
                  <span className="work-row-aside">{capture.meta}</span>
                </ListRow>
              ))}
            </List>
          </ListGroup>
        ) : null}

        {tasks.length > 0 ? (
          <ListGroup title="Linked tasks" count={tasks.length}>
            <List>
              {tasks.map((task) => (
                <ListRow
                  key={task.id}
                  href={`/tasks/${encodeURIComponent(task.id)}`}
                  className="work-linked-row"
                >
                  <StatusIcon status={task.statusKind} />
                  <span className="work-id">{task.fromUnit}</span>
                  <span className="work-row-title">{task.title}</span>
                  <span className="work-row-aside">{task.state === "done" ? "Done" : task.owner ?? "No owner"}</span>
                </ListRow>
              ))}
            </List>
          </ListGroup>
        ) : (
          <p className="v2-muted" style={{ marginTop: 16 }}>
            No linked tasks yet.{" "}
            <Link href="/tasks">Open Tasks</Link>
          </p>
        )}
      </div>
    </DetailLayout>
  );
}
