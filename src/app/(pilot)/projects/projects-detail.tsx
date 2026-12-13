import { Card, CardBody, CardHeader } from "@/components/v2";
import type { WorkProjectFixture } from "@/lib/v2/work-page-fixtures";

export function ProjectsDetail({ project }: { project: WorkProjectFixture }) {
  return (
    <div className="v2-project-detail" data-testid="projects-detail">
      <Card>
        <CardHeader title={`${project.name} · overview`} meta={project.overviewSource} />
        <CardBody>
          <p className="v2-ink" style={{ lineHeight: 1.6 }}>
            {project.overview}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
            {project.typeCounts.map((item) => (
              <span key={item.code} className="v2-type-tag">
                <b>{item.code}</b>
                {item.count}
              </span>
            ))}
          </div>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Open questions" meta={String(project.questions.length)} />
        {project.questions.length === 0 ? (
          <CardBody>
            <p className="v2-muted">No open questions on this project.</p>
          </CardBody>
        ) : (
          <ul className="v2-oq-list">
            {project.questions.map((q) => (
              <li key={q.id}>
                <div className="v2-oq-id">{q.id}</div>
                <div className="v2-ink">{q.text}</div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
