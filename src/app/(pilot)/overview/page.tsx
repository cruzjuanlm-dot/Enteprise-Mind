import Link from "next/link";
import { listComps, listUnits } from "@/lib/catalog";
import { CORE_AREAS, loadVisibleUnits, projectsIn } from "@/lib/desk/read";
import { deskSnapshot } from "@/lib/desk/store";
import { SAMPLE_ITEMS, captureQueue } from "@/lib/hearthline-fixtures";
import { loadSeedEntities } from "@/lib/ontology";

export const dynamic = "force-dynamic";

export default async function KnowledgePage() {
  const state = deskSnapshot();
  const { units } = await loadVisibleUnits(state);
  const names = new Map(loadSeedEntities().map((entity) => [entity.id, entity.name]));
  const projects = projectsIn(units, names);
  const company = units.filter((unit) => unit.scope === "company");
  const proposed = state.proposals.filter((proposal) => proposal.status === "proposed").length;
  const waiting = captureQueue().length;
  const governed = (await listUnits()).length;

  return (
    <main>
      <header className="page-heading">
        <div>
          <h2>Hearthline Instruments</h2>
          <p>
            One unit per file. Core routes are the company view. Project files stay where they were written. This demo reads the committed Kilnwatch seed, the Hearthline sample, and any unit you approve in this session.
          </p>
        </div>
      </header>
      <section className="metric-grid" aria-label="Overview">
        <Link className="mini-metric" href="/knowledge-units">
          <span>Governed units</span>
          <strong>{governed}</strong>
          <small>Git files</small>
        </Link>
        <Link className="mini-metric" href="/knowledge-units">
          <span>Sample items</span>
          <strong>{SAMPLE_ITEMS.length}</strong>
          <small>Not stored</small>
        </Link>
        <Link className="mini-metric" href="/triage/reviews">
          <span>Waiting review</span>
          <strong>{proposed}</strong>
          <small>This session</small>
        </Link>
        <Link className="mini-metric" href="/capture">
          <span>Capture queue</span>
          <strong>{waiting}</strong>
          <small>Sample</small>
        </Link>
        <Link className="mini-metric" href="/projects">
          <span>Projects</span>
          <strong>{projects.length}</strong>
          <small>With visible units</small>
        </Link>
        <Link className="mini-metric" href="/knowledge-units">
          <span>Compositions</span>
          <strong>{(await listComps()).length}</strong>
          <small>Readings</small>
        </Link>
      </section>
      <div className="split-panels">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Due in review</h2>
              <p>Proposed units are not shared until you accept them.</p>
            </div>
          </div>
          {proposed > 0 ? (
            <p className="panel-body">
              {proposed} proposed {proposed === 1 ? "unit is" : "units are"} waiting.{" "}
              <Link href="/triage/reviews">Open review</Link>
            </p>
          ) : (
            <div className="empty-state">
              <p>Nothing is waiting in this session.</p>
              <p>
                <Link href="/capture/compile">Compile a transcript</Link> to propose units. The sample queue on Capture is
                separate and is not stored.
              </p>
            </div>
          )}
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Projects</h2>
              <p>Units live in projects/{"{id}"}/units/.</p>
            </div>
          </div>
          {projects.length === 0 ? (
            <div className="empty-state">
              <p>No project units yet.</p>
            </div>
          ) : (
            <ul className="queue">
              {projects.map((project) => (
                <li key={project.id}>
                  <Link href={`/work/${project.slug}`}>
                    <span className="queue-title">{project.name}</span>
                    <span className="meta">
                      {project.units.length} {project.units.length === 1 ? "unit" : "units"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <section className="panel follow" aria-labelledby="core-heading">
        <div className="panel-heading">
          <div>
            <h2 id="core-heading">Company routes</h2>
            <p>Company scope is a tag. The file does not move. Empty routes stay in the tree.</p>
          </div>
        </div>
        <ul className="queue">
          {CORE_AREAS.map((area) => {
            const count = company.filter((unit) => unit.domain === area.slug).length;
            return (
              <li key={area.slug}>
                <Link href={`/areas/${area.slug}`}>
                  <span className="queue-title">{area.group === area.title ? area.title : `${area.group} · ${area.title}`}</span>
                  <span className="meta">
                    {count} company {count === 1 ? "unit" : "units"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
