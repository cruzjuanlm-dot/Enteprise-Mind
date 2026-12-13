import { Button, Card, CardBody, CardHeader } from "@/components/v2";
import type { WorkTaskFixture } from "@/lib/v2/work-page-fixtures";
import { readinessLabel } from "@/lib/v2/select-work";

export function TaskDetail({ task }: { task: WorkTaskFixture }) {
  const readyNote =
    task.readiness === "ready"
      ? "All six fields are set, so this task is ready to act. A field marked unknown keeps it out of Ready."
      : `Readiness: ${readinessLabel(task.readiness)}. Fill missing execution fields before acting.`;

  return (
    <Card data-testid="task-detail">
      <CardHeader title={task.title} />
      <CardBody className="v2-task-detail-body">
        <div className="v2-lbl">Execution fields</div>
        <dl className="v2-kv">
          <dt>owner</dt>
          <dd>{task.owner ?? <code>unknown</code>}</dd>
          <dt>due</dt>
          <dd>{task.due ?? <code>unknown</code>}</dd>
          <dt>dependencies</dt>
          <dd>{task.dependencies ?? <code>unknown</code>}</dd>
          <dt>acceptance_criteria</dt>
          <dd>
            {task.acceptanceCount > 0 ? `${task.acceptanceCount} items` : <code>unknown</code>}
          </dd>
          <dt>systems_touched</dt>
          <dd>
            {task.systemsTouched.length === 0
              ? <code>unknown</code>
              : task.systemsTouched.map((sys) => (
                  <span key={sys} className="v2-sys">
                    {sys}
                  </span>
                ))}
          </dd>
          <dt>approval</dt>
          <dd>{task.approval ?? <code>unknown</code>}</dd>
        </dl>
        <p className="v2-muted" style={{ marginTop: 12, fontSize: "12.5px" }}>
          {readyNote}
        </p>
        <div className="v2-task-actions">
          <Button href={task.unitHref}>Open unit</Button>
          <Button variant="primary">Mark done</Button>
        </div>
      </CardBody>
    </Card>
  );
}
