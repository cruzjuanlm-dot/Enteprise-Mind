import Link from "next/link";
import { Table, TableBody, TableHead, TableRow } from "@/components/v2";
import type { WorkProjectFixture } from "@/lib/v2/work-page-fixtures";
import { StagePill } from "./stage-pill";

function numClass(value: number, warn = false): string {
  if (value === 0) return "v2-num muted";
  if (warn) return "v2-num warn";
  return "v2-num ink";
}

export function ProjectsList({
  projects,
  selectedId,
  queryBase,
}: {
  projects: WorkProjectFixture[];
  selectedId: string | null;
  queryBase: Record<string, string>;
}) {
  return (
    <div className="v2-card" data-testid="projects-list">
      <Table>
        <TableHead>
          <tr>
            <th>Project</th>
            <th>Stage</th>
            <th>Lead</th>
            <th className="v2-num">Units</th>
            <th className="v2-num">Proposed</th>
            <th className="v2-num">Open questions</th>
            <th className="v2-num">Open tasks</th>
            <th className="v2-num">In triage</th>
            <th>Last capture</th>
          </tr>
        </TableHead>
        <TableBody>
          {projects.map((project) => {
            const params = new URLSearchParams({ ...queryBase, selected: project.id });
            const href = `/projects?${params.toString()}`;
            const selected = project.id === selectedId;
            return (
              <TableRow key={project.id} selected={selected}>
                <td className="t">
                  <Link href={href} className="v2-ink" style={{ textDecoration: "none", fontWeight: 600 }}>
                    {project.name}
                  </Link>
                </td>
                <td>
                  <StagePill stage={project.stage} />
                </td>
                <td>{project.lead}</td>
                <td className={numClass(project.units)}>{project.units}</td>
                <td className={numClass(project.proposed, true)}>{project.proposed}</td>
                <td className={numClass(project.openQuestions)}>{project.openQuestions}</td>
                <td className="v2-num">{project.openTasks}</td>
                <td className={`${numClass(project.inTriage)}${project.inTriage > 0 ? " strong" : ""}`}>
                  {project.inTriage}
                </td>
                <td className="v2-muted">{project.lastCapture}</td>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
