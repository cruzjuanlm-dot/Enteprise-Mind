import { List, ListGroup, ListRow, StatusIcon } from "@/components/v2";
import { formatDueLabel } from "@/lib/v2/select-work";
import type { TaskBucket, WorkTaskFixture } from "@/lib/v2/work-page-fixtures";

export function TasksTable({
  groups,
}: {
  groups: { bucket: TaskBucket; label: string; tasks: WorkTaskFixture[] }[];
}) {
  return (
    <div data-testid="tasks-table">
      <List>
        {groups.map((group) => (
          <ListGroup key={group.bucket} title={group.label} count={group.tasks.length}>
            {group.tasks.map((task) => {
              const overdue = group.bucket === "overdue";
              return (
                <ListRow
                  key={task.id}
                  href={`/tasks/${encodeURIComponent(task.id)}`}
                  className="work-task-row"
                >
                  <StatusIcon status={task.statusKind} />
                  <span className="work-row-main">
                    <span className="work-row-title">{task.title}</span>
                    <span className="work-row-meta">
                      {task.fromUnit}
                      {" · "}
                      {task.projectName}
                      {" · "}
                      {task.owner ?? "No owner"}
                    </span>
                  </span>
                  <span className="work-task-unit">{task.fromUnit}</span>
                  <span className="work-task-owner">
                    {task.ownerInitials ? (
                      <span className="work-av" aria-hidden="true">
                        {task.ownerInitials}
                      </span>
                    ) : null}
                    <span className="work-lead-name">{task.owner ?? "No owner"}</span>
                  </span>
                  <span className={`work-task-due${overdue ? " is-overdue" : ""}`}>
                    {overdue ? `Overdue · ${formatDueLabel(task.due)}` : formatDueLabel(task.due)}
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
