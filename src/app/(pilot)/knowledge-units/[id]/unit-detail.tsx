import Link from "next/link";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  StatusPill,
  Table,
  TableBody,
  TableHead,
  TableRow,
} from "@/components/v2";
import { RichText } from "@/components/rich-text";
import { CORE_REQUIRED_FIELDS } from "@/lib/frontmatter";
import type { UnitIndexEntry } from "@/lib/unit-index";
import { normalizeStatus, typeCodeLabel } from "@/lib/v2/context-units";

export type UnitDetailModel = {
  entry: UnitIndexEntry;
  body: string;
  projectLabel: string;
  ownerLabel: string;
  related: Array<{
    relation: string;
    unit: UnitIndexEntry;
  }>;
  history: Array<{
    id: string;
    label: string;
    actor: string;
    when: string;
  }>;
  historyNote: string;
};

export function UnitDetailView({ model }: { model: UnitDetailModel }) {
  const { entry, body, projectLabel, ownerLabel, related, history, historyNote } = model;
  const status = normalizeStatus(entry.status);
  const criteria = entry.acceptanceCriteria === "unknown" ? [] : entry.acceptanceCriteria;
  const systems = entry.systemsTouched.length > 0 ? entry.systemsTouched : entry.entities;
  return (
    <main>
      <div className="v2-unit-hero">
        <div>
          <div className="v2-unit-hero-meta">
            <span className={`v2-ty ${String(entry.type) === "DES" ? "v2-ty-des" : ""}`}>{entry.type}</span>
            <StatusPill status={status} />
            <span className="v2-id">{entry.id}</span>
          </div>
          <h1>{entry.title}</h1>
          <p className="v2-muted" style={{ marginTop: 6 }}>
            {projectLabel}
            {entry.domain ? ` · ${entry.domain}` : ""}
            {` · ${entry.scope} scope`}
            {entry.meeting ? ` · ${entry.meeting}` : ""}
            {entry.meetingDate ? `, ${entry.meetingDate}` : ""}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button type="button" disabled>
            Copy MCP ref
          </Button>
          <Button href={`#path-${entry.id}`}>View in repo</Button>
          <Button variant="primary" disabled>
            Propose edit
          </Button>
        </div>
      </div>

      <div className="v2-unit-grid">
        <div>
          <Card>
            <CardHeader title={typeCodeLabel(entry.type)} meta="form: reference" />
            <CardBody className="v2-unit-body">
              <RichText markdown={body} />
              <div className="v2-accept">
                <div className="v2-lbl" style={{ margin: "18px 0 8px" }}>
                  Acceptance criteria
                </div>
                {criteria.length === 0 ? (
                  <p className="v2-muted">No acceptance criteria listed (or marked unknown).</p>
                ) : (
                  <ol>
                    {criteria.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ol>
                )}
              </div>
            </CardBody>
          </Card>

          <div className="v2-stack-16">
            <Card className="v2-unit-related">
              <CardHeader title="Relationships" meta={`${related.length} linked units`} />
              {related.length === 0 ? (
                <CardBody>
                  <EmptyState title="No linked units">
                    <p>Units that share systems_touched, or a supersedes link, appear here.</p>
                  </EmptyState>
                </CardBody>
              ) : (
                <Table>
                  <TableHead>
                    <tr>
                      <th scope="col">Relation</th>
                      <th scope="col">Unit</th>
                      <th scope="col">Title</th>
                      <th scope="col">Status</th>
                    </tr>
                  </TableHead>
                  <TableBody>
                    {related.map((row) => (
                      <TableRow key={`${row.relation}-${row.unit.id}`}>
                        <td className="v2-muted">{row.relation}</td>
                        <td>
                          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                            <span className={`v2-ty ${String(row.unit.type) === "DES" ? "v2-ty-des" : ""}`}>{row.unit.type}</span>
                            <Link href={`/knowledge-units/${encodeURIComponent(row.unit.id)}`} className="v2-id">
                              {row.unit.id}
                            </Link>
                          </div>
                        </td>
                        <td>
                          <Link
                            href={`/knowledge-units/${encodeURIComponent(row.unit.id)}`}
                            className="v2-ink"
                            style={{ textDecoration: "none", fontWeight: 500 }}
                          >
                            {row.unit.title}
                          </Link>
                        </td>
                        <td>
                          <StatusPill status={normalizeStatus(row.unit.status)} />
                        </td>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Card>
          </div>

          <div className="v2-stack-16">
          <Card className="v2-unit-history">
            <CardHeader title="History" meta="Git-backed · append-only" />
            <CardBody>
              <p className="v2-notice" style={{ marginBottom: 8 }}>
                {historyNote}
              </p>
              {history.length === 0 ? (
                <EmptyState title="No history rows">
                  <p>When meeting_date or supersedes is set, a derived row appears here.</p>
                </EmptyState>
              ) : (
                history.map((row) => (
                  <div key={row.id} className="v2-history-row">
                    <span className="v2-sha" style={{ color: "var(--accent)" }}>
                      {row.id}
                    </span>
                    <span className="v2-ink">{row.label}</span>
                    <span className="v2-muted">{row.actor}</span>
                    <span className="v2-muted" style={{ textAlign: "right" }}>
                      {row.when}
                    </span>
                  </div>
                ))
              )}
            </CardBody>
          </Card>
          </div>
        </div>

        <Card>
          <CardHeader title="Frontmatter" meta={`${CORE_REQUIRED_FIELDS.length} core fields`} />
          <CardBody>
            <dl className="v2-kv">
              <dt>id</dt>
              <dd className="v2-id">{entry.id}</dd>
              <dt>type</dt>
              <dd>
                <span className={`v2-ty ${String(entry.type) === "DES" ? "v2-ty-des" : ""}`}>{entry.type}</span>
              </dd>
              <dt>status</dt>
              <dd>
                <StatusPill status={status} />
              </dd>
              <dt>domain</dt>
              <dd>{entry.domain ?? "null"}</dd>
              <dt>scope</dt>
              <dd>{entry.scope}</dd>
              <dt>title</dt>
              <dd>{entry.title}</dd>
              <dt>owner</dt>
              <dd>{ownerLabel}</dd>
              <dt>meeting</dt>
              <dd>{entry.meeting ?? "null"}</dd>
              <dt>meeting_date</dt>
              <dd className="v2-id">{entry.meetingDate ?? "null"}</dd>
              <dt>source_id</dt>
              <dd className="v2-id">{entry.sourceId}</dd>
              <dt>systems_touched</dt>
              <dd>
                {systems.length === 0 ? (
                  <span className="v2-muted">[]</span>
                ) : (
                  systems.map((systemId) => (
                    <Link
                      key={systemId}
                      href={`/ontology?type=system#${encodeURIComponent(systemId)}`}
                      className="v2-tag"
                      title="Open official name in Ontology"
                    >
                      {systemId.replace(/^system\./, "")}
                    </Link>
                  ))
                )}
              </dd>
              <dt>acceptance_criteria</dt>
              <dd>
                {entry.acceptanceCriteria === "unknown"
                  ? "unknown"
                  : `${entry.acceptanceCriteria.length} item${entry.acceptanceCriteria.length === 1 ? "" : "s"}`}
              </dd>
              <dt>supersedes</dt>
              <dd>
                {entry.supersedes ? (
                  <Link href={`/knowledge-units/${encodeURIComponent(entry.supersedes)}`} className="v2-id">
                    {entry.supersedes}
                  </Link>
                ) : (
                  <span className="v2-muted">null</span>
                )}
              </dd>
            </dl>

            <div className="v2-lbl" style={{ margin: "16px 0 8px" }}>
              Path
            </div>
            <div id={`path-${entry.id}`} className="v2-code-block">
              {entry.path}
            </div>

            <div className="v2-lbl" style={{ margin: "16px 0 8px" }}>
              Served via MCP
            </div>
            <div className="v2-code-block">{`flux://units/${entry.id}`}</div>
            <p className="v2-muted" style={{ marginTop: 8, fontSize: 12 }}>
              Agents with a scoped flux token can read this unit. Propose edit stays disabled until a steward write path is
              approved.
            </p>
          </CardBody>
        </Card>
      </div>
    </main>
  );
}
