import Link from "next/link";
import { Table, TableBody, TableHead, TableRow } from "@/components/v2";
import { formatDueLabel, readinessLabel, type TasksQuery } from "@/lib/v2/select-work";
import type { TaskBucket, WorkTaskFixture } from "@/lib/v2/work-page-fixtures";

function ReadyMark() {
  return (
    <span className="v2-ready">
      <svg className="v2-ic" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 6 9 17l-5-5" />
      </svg>
      Ready to act
    </span>
  );
}

function ReadinessCell({ task }: { task: WorkTaskFixture }) {
  if (task.readiness === "ready") return <ReadyMark />;
  if (task.readiness === "blocked_oq") return <span className="v2-mini u">{readinessLabel(task.readiness)}</span>;
  return <span className="v2-mini w">{readinessLabel(task.readiness)}</span>;
}

export function TasksTable({
  groups,
  selectedId,
  queryBase,
}: {
  groups: { bucket: TaskBucket; label: string; tasks: WorkTaskFixture[] }[];
  selectedId: string | null;
  queryBase: Record<string, string>;
}) {
  return (
    <div className="v2-card" style={{ overflow: "hidden" }} data-testid="tasks-table">
      <Table>
        <TableHead>
          <tr>
            <th style={{ width: 34 }} aria-label="Select" />
            <th>Task</th>
            <th>From unit</th>
            <th>Project</th>
            <th>Owner</th>
            <th>Due</th>
            <th>Readiness</th>
          </tr>
        </TableHead>
        <TableBody>
          {groups.map((group) => (
            <GroupRows
              key={group.bucket}
              label={group.label}
              count={group.tasks.length}
              tasks={group.tasks}
              selectedId={selectedId}
              queryBase={queryBase}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function GroupRows({
  label,
  count,
  tasks,
  selectedId,
  queryBase,
}: {
  label: string;
  count: number;
  tasks: WorkTaskFixture[];
  selectedId: string | null;
  queryBase: Record<string, string>;
}) {
  return (
    <>
      <tr className="v2-group-row">
        <td colSpan={7}>
          {label} <span>{count}</span>
        </td>
      </tr>
      {tasks.map((task) => {
        const params = new URLSearchParams({ ...queryBase, selected: task.id });
        const href = `/tasks?${params.toString()}`;
        const selected = task.id === selectedId;
        const overdue = label === "Overdue";
        return (
          <TableRow key={task.id} selected={selected}>
            <td>
              <span className="v2-cb" aria-hidden="true" />
            </td>
            <td className="t">
              <Link href={href} style={{ textDecoration: "none", color: "inherit", fontWeight: 600 }}>
                {task.title}
              </Link>
            </td>
            <td className="id">{task.fromUnit}</td>
            <td className="v2-muted" style={{ whiteSpace: "normal" }}>
              {task.projectName}
            </td>
            <td>{task.owner ?? <code>unknown</code>}</td>
            <td className={overdue ? "v2-due-bad" : undefined}>{formatDueLabel(task.due)}</td>
            <td>
              <ReadinessCell task={task} />
            </td>
          </TableRow>
        );
      })}
    </>
  );
}

export type { TasksQuery };
