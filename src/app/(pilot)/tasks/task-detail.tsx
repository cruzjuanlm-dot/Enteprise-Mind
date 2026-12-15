import Link from "next/link";
import {
  Button,
  DetailLayout,
  List,
  ListGroup,
  ListRow,
  StatusIcon,
  type PropertyGroup,
} from "@/components/v2";
import { formatDueLong } from "@/lib/v2/select-work";
import type { WorkTaskFixture } from "@/lib/v2/work-page-fixtures";

function statusLabel(task: WorkTaskFixture): string {
  if (task.state === "done") return "Done";
  if (task.statusKind === "Proposed") return "In progress";
  return "Todo";
}

export function TaskDetail({ task }: { task: WorkTaskFixture }) {
  const properties: PropertyGroup[] = [
    {
      id: "properties",
      label: "Properties",
      rows: [
        {
          label: "Status",
          value: (
            <span className="work-prop-status">
              <StatusIcon status={task.statusKind} />
              {statusLabel(task)}
            </span>
          ),
        },
        {
          label: "Owner",
          value: task.owner ? (
            <span className="work-prop-status">
              <span className="work-av">{task.ownerInitials}</span>
              {task.owner}
            </span>
          ) : (
            <code>unknown</code>
          ),
        },
        {
          label: "Due",
          value: formatDueLong(task.due),
        },
        {
          label: "Project",
          value: (
            <Link href={`/projects/${encodeURIComponent(task.projectId)}`}>{task.projectName}</Link>
          ),
        },
      ],
    },
    {
      id: "app-layer",
      label: "App-layer fields",
      rows: [
        {
          label: "Depends on",
          value: task.dependencies ?? <code>unknown</code>,
        },
        {
          label: "Approval",
          value: task.approval ?? <code>unknown</code>,
        },
      ],
    },
    {
      id: "unit",
      label: "Unit",
      rows: [
        {
          label: "From",
          value: (
            <Link href={task.unitHref} className="work-prop-status">
              <StatusIcon status="Confirmed" />
              {task.fromUnit}
            </Link>
          ),
        },
        {
          label: "Systems",
          value:
            task.systemsTouched.length === 0 ? (
              <code>unknown</code>
            ) : (
              <span className="work-sys-row">
                {task.systemsTouched.map((sys) => (
                  <span key={sys} className="work-sys">
                    {sys}
                  </span>
                ))}
              </span>
            ),
        },
      ],
    },
  ];

  const chips = (
    <>
      <span className="work-chip">
        <StatusIcon status={task.statusKind} />
        {statusLabel(task)}
      </span>
      <span className="work-chip">{task.owner ?? "No owner"}</span>
      <span className="work-chip">{formatDueLong(task.due)}</span>
    </>
  );

  return (
    <DetailLayout properties={properties} propertyChips={chips} className="work-detail">
      <div data-testid="task-detail">
        <h1 className="work-issue-title">{task.title}</h1>
        <p className="work-issue-blurb">{task.description}</p>

        <section className="work-desc">
          <h2 className="work-sec-h">Done when</h2>
          <ul className="work-done-when">
            {task.doneWhen.map((line, index) => (
              <li key={line}>
                <span className={`work-cbx${index === 0 && task.statusKind === "Proposed" ? " on" : ""}`} aria-hidden="true" />
                {line}
              </li>
            ))}
          </ul>
        </section>

        <ListGroup title="From the unit">
          <List>
            <ListRow href={task.unitHref} className="work-linked-row">
              <StatusIcon status="Confirmed" />
              <span className="work-id">{task.fromUnit}</span>
              <span className="work-row-title">{task.title}</span>
              <span className="work-row-aside">Source unit</span>
            </ListRow>
            {task.dependencies ? (
              <ListRow className="work-linked-row">
                <StatusIcon status="Confirmed" />
                <span className="work-row-title">{task.dependencies}</span>
                <span className="work-row-aside">Depends on</span>
              </ListRow>
            ) : null}
          </List>
        </ListGroup>

        <div className="work-task-actions">
          <Button href={task.unitHref}>Open unit</Button>
          <Button variant="primary">Mark done</Button>
        </div>
      </div>
    </DetailLayout>
  );
}
