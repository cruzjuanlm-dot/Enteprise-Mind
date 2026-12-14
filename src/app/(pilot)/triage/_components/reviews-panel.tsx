import Link from "next/link";
import { ReviewDecision } from "@/components/review-decision";
import { PendingForm } from "@/components/pending-form";
import { Button, Card, CardBody, CardHeader, EmptyState, StatusPill, Table, TableBody, TableHead } from "@/components/v2";
import type { UnitListItem } from "@/lib/domain";
import type { DeskProposal } from "@/lib/desk/types";
import { DOMAINS, TYPE_CODES, TYPE_LABEL } from "@/lib/frontmatter";
import { UNIT_LABEL } from "@/lib/present";
import { sampleReviewDiffUnits } from "@/lib/v2/triage-fixtures";
import { changeRequestLabel } from "@/lib/v2/workspace-mode";

export function ReviewsPanel({
  units,
  deskProposals,
  selectedUnitId,
  selectedProposalId,
  projectName,
  canReviewSelected,
  crLabel,
  state,
  pendingExtraction,
}: {
  units: UnitListItem[];
  deskProposals: DeskProposal[];
  selectedUnitId?: string | null;
  selectedProposalId?: string | null;
  projectName: (projectId: string | null) => string | null;
  canReviewSelected: boolean;
  crLabel: ReturnType<typeof changeRequestLabel>;
  state: "proposed" | "rejected";
  pendingExtraction: boolean;
}) {
  const selected = units.find((unit) => unit.id === selectedUnitId) ?? units[0] ?? null;
  const deskSelected = deskProposals.find((proposal) => proposal.id === selectedProposalId) ?? deskProposals[0] ?? null;
  const diffs = sampleReviewDiffUnits();
  const reviewed = diffs.filter((diff) => diff.reviewed).length;

  if (units.length === 0 && deskProposals.length === 0) {
    return (
      <>
        <SampleReviewChrome crLabel={crLabel} reviewed={reviewed} total={diffs.length} />
        <div className="v2-review-split">
          <div>
            {diffs.map((diff) => (
              <DiffFile key={diff.path} diff={diff} />
            ))}
            <p className="v2-muted" style={{ textAlign: "center", padding: "4px 0" }}>
              Sample Hearthline diff · sign in and capture to review live units
            </p>
          </div>
          <ReviewSidebar crLabel={crLabel} />
        </div>
        {pendingExtraction ? (
          <p className="v2-notice" data-tone="warning" role="status">
            Extraction is still running. This page checks again until the job is ready for review.
          </p>
        ) : (
          <EmptyState title={`No ${state} units yet`} action={<Link href="/capture">Start capture</Link>}>
            <p>
              {state === "proposed" ? (
                <>
                  <Link href="/capture">Submit a transcript</Link> to create proposals, or compile the Kilnwatch sample
                  for desk proposals.
                </>
              ) : (
                "Rejected proposals stay out of shared context."
              )}
            </p>
          </EmptyState>
        )}
      </>
    );
  }

  return (
    <>
      <div className="v2-review-head">
        <div>
          <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8, flexWrap: "wrap" }}>
            <span className="v2-id">
              {crLabel} · {units.length + deskProposals.length} items
            </span>
            <span className="v2-muted" style={{ fontSize: 12 }}>
              Opened from Capture · Hearthline / Kilnwatch
            </span>
          </div>
          <h1 style={{ font: "650 22px/1.25 var(--font-sans)", color: "var(--ink)", letterSpacing: "-0.015em" }}>
            Capture review{" "}
            <span style={{ marginLeft: 8, font: "600 12px/1 var(--font-mono)" }}>
              <span className="v2-ok">+{units.length + deskProposals.length}</span>{" "}
              <span className="v2-bad">−0</span>
            </span>
          </h1>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <span className="v2-muted" style={{ marginRight: 6 }}>
            {units.filter((unit) => unit.reviewState !== "proposed").length} of {units.length || deskProposals.length} reviewed
          </span>
          <Button type="button">Request changes</Button>
          {selected && canReviewSelected ? (
            <form action="/api/review" method="post">
              <input type="hidden" name="unitId" value={selected.id} />
              <input type="hidden" name="action" value="accept" />
              <Button type="submit" variant="primary">
                Approve {units.length || 1} units
              </Button>
            </form>
          ) : (
            <Button href="/triage/reviews" variant="primary">
              Approve units
            </Button>
          )}
        </div>
      </div>

      <nav className="v2-tabs" aria-label="Review filters">
        <Link href="/triage/reviews" className={state === "proposed" ? "on" : undefined}>
          Proposed
        </Link>
        <Link href="/triage/reviews?state=rejected" className={state === "rejected" ? "on" : undefined}>
          Rejected
        </Link>
        <span className="v2-muted" style={{ marginLeft: "auto", fontWeight: 500 }}>
          Units {units.length} · Desk {deskProposals.length}
        </span>
      </nav>

      <div className="v2-review-split">
        <div className="v2-stack-gap">
          {selected ? (
            <Card>
              <CardHeader
                title={selected.title}
                meta={
                  <span className="v2-muted">
                    {UNIT_LABEL[selected.unitType]} · {projectName(selected.projectId) ?? "Unassigned"}
                  </span>
                }
              />
              <CardBody className="stack">
                <p>{selected.body || selected.proposedBody}</p>
                {selected.sourceExcerpt ? (
                  <blockquote className="v2-evidence" style={{ margin: "12px 0" }}>
                    “{selected.sourceExcerpt.slice(0, 160)}”
                  </blockquote>
                ) : null}
                <dl className="v2-kv">
                  <dt>id</dt>
                  <dd className="v2-id">{selected.id}</dd>
                  <dt>owner</dt>
                  <dd>{selected.ownerName ?? "unknown"}</dd>
                  <dt>systems</dt>
                  <dd>{selected.systemsTouched.join(", ") || "unknown"}</dd>
                </dl>
                {state === "proposed" && canReviewSelected ? (
                  <div className="stack-tight" style={{ marginTop: 12 }}>
                    <p className="v2-muted" id={`review-effect-${selected.id}`}>
                      Accept publishes this unit
                      {selected.projectId ? ` to ${projectName(selected.projectId) ?? "its project"}` : " without a project"}. Reject
                      keeps it out. Neither action runs the task.
                    </p>
                    <ReviewDecision
                      unitId={selected.id}
                      unitTitle={selected.title}
                      describedBy={`review-effect-${selected.id}`}
                    />
                  </div>
                ) : null}
              </CardBody>
            </Card>
          ) : null}

          {deskSelected && state === "proposed" ? (
            <Card>
              <CardHeader title={`Desk proposal · ${deskSelected.title}`} meta="Kilnwatch compile" />
              <CardBody>
                <PendingForm action="/api/desk/review" className="stack">
                  <input type="hidden" name="proposalId" value={deskSelected.id} />
                  <label>
                    <span className="v2-flabel">Title</span>
                    <input className="v2-input" name="title" defaultValue={deskSelected.title} required />
                  </label>
                  <label>
                    <span className="v2-flabel">Type</span>
                    <select className="v2-select" name="type" defaultValue={deskSelected.type}>
                      {TYPE_CODES.map((code) => (
                        <option key={code} value={code}>
                          {TYPE_LABEL[code]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className="v2-flabel">Body</span>
                    <textarea className="v2-textarea" name="body" rows={5} defaultValue={deskSelected.body} required />
                  </label>
                  <label>
                    <span className="v2-flabel">Scope</span>
                    <select className="v2-select" name="scope" defaultValue={deskSelected.scope}>
                      <option value="project">Project</option>
                      <option value="company">Company</option>
                    </select>
                  </label>
                  <label>
                    <span className="v2-flabel">Domain</span>
                    <select className="v2-select" name="domain" defaultValue={deskSelected.domain ?? ""}>
                      <option value="">None until promotion</option>
                      {DOMAINS.map((domain) => (
                        <option key={domain} value={domain}>
                          {domain}
                        </option>
                      ))}
                    </select>
                  </label>
                  {deskSelected.excerpt ? (
                    <blockquote className="v2-evidence" style={{ margin: "8px 0" }}>
                      “{deskSelected.excerpt.slice(0, 160)}”
                    </blockquote>
                  ) : null}
                  <div className="v2-actions-row">
                    <button className="v2-btn" type="submit" name="action" value="save">
                      <span className="idle-label">Save</span>
                      <span className="busy-label">Saving</span>
                    </button>
                    <button className="v2-btn v2-btn-danger" type="submit" name="action" value="reject">
                      <span className="idle-label">Reject</span>
                      <span className="busy-label">Rejecting</span>
                    </button>
                    <button className="v2-btn v2-btn-primary" type="submit" name="action" value="approve">
                      <span className="idle-label">Approve into knowledge tree</span>
                      <span className="busy-label">Approving</span>
                    </button>
                  </div>
                </PendingForm>
              </CardBody>
            </Card>
          ) : null}

          <Card>
            <CardHeader title="Queue" meta={`${units.length} live · ${deskProposals.length} desk`} />
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {units.map((unit) => (
                <li key={unit.id} style={{ borderTop: "1px solid var(--line-soft)" }}>
                  <Link
                    href={
                      state === "rejected"
                        ? `/triage/reviews?state=rejected&unit=${unit.id}`
                        : `/triage/reviews?unit=${unit.id}`
                    }
                    className="v2-cand-row"
                    aria-current={selected?.id === unit.id ? "true" : undefined}
                  >
                    <span className="v2-ty">{unit.unitType}</span>
                    <div>
                      <div className="v2-cand-title">{unit.title}</div>
                      <div className="v2-cand-note v2-muted">
                        {UNIT_LABEL[unit.unitType]} · {projectName(unit.projectId) ?? "Unassigned"}
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
              {deskProposals.map((proposal) => (
                <li key={proposal.id} style={{ borderTop: "1px solid var(--line-soft)" }}>
                  <Link
                    href={`/triage/reviews?proposal=${proposal.id}`}
                    className="v2-cand-row"
                    aria-current={deskSelected?.id === proposal.id ? "true" : undefined}
                  >
                    <span className="v2-ty">{proposal.type}</span>
                    <div>
                      <div className="v2-cand-title">{proposal.title}</div>
                      <div className="v2-cand-note v2-muted">Desk · {TYPE_LABEL[proposal.type]}</div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <ReviewSidebar crLabel={crLabel} />
      </div>
    </>
  );
}

function SampleReviewChrome({ crLabel, reviewed, total }: { crLabel: string; reviewed: number; total: number }) {
  return (
    <div className="v2-review-head">
      <div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8, flexWrap: "wrap" }}>
          <span className="v2-id">{crLabel} #sample</span>
          <span className="v2-muted" style={{ fontSize: 12 }}>
            Qwedia managed store · opened from Booking API design review
          </span>
        </div>
        <h1 style={{ font: "650 22px/1.25 var(--font-sans)", color: "var(--ink)", letterSpacing: "-0.015em" }}>
          Capture: Booking API design review{" "}
          <span style={{ marginLeft: 8, font: "600 12px/1 var(--font-mono)" }}>
            <span className="v2-ok">+17</span> <span className="v2-bad">−1</span>
          </span>
        </h1>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <span className="v2-muted" style={{ marginRight: 6 }}>
          {reviewed} of {total} units reviewed
        </span>
        <Button type="button">Request changes</Button>
        <Button href="/login" variant="primary">
          Approve {total} units
        </Button>
      </div>
    </div>
  );
}

function DiffFile({
  diff,
}: {
  diff: {
    path: string;
    meta: string;
    plus: number;
    minus: number;
    reviewed: boolean;
    lines: { kind: "add" | "del" | "ctx" | "fold"; n: number; text: string }[];
  };
}) {
  return (
    <div className="v2-dfile">
      <div className="v2-dfile-h">
        <svg className="v2-ic" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M8 13h8M8 17h5" />
        </svg>
        <span className="path">{diff.path}</span>
        <span className="mini">{diff.meta}</span>
        <span style={{ font: "600 12px/1 var(--font-mono)" }}>
          <span className="v2-ok">+{diff.plus}</span> <span className="v2-bad">−{diff.minus}</span>
        </span>
        <span className="rv">
          <span
            aria-hidden="true"
            style={{
              width: 16,
              height: 16,
              borderRadius: 3,
              border: "1px solid var(--line)",
              background: diff.reviewed ? "var(--ok-bg)" : "#fff",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {diff.reviewed ? (
              <svg className="v2-ic" viewBox="0 0 24 24" style={{ width: 12, height: 12 }}>
                <path d="M20 6 9 17l-5-5" />
              </svg>
            ) : null}
          </span>
          Reviewed
        </span>
      </div>
      {diff.lines.map((line, index) =>
        line.kind === "fold" ? (
          <div key={`${diff.path}-fold-${index}`} className="v2-dl fold">
            {line.text}
          </div>
        ) : (
          <div key={`${diff.path}-${index}`} className={`v2-dl ${line.kind === "ctx" ? "" : line.kind}`}>
            <span className="v2-muted">{line.n || ""}</span>
            <span>{line.kind === "add" ? "+" : line.kind === "del" ? "−" : ""}</span>
            <span style={{ whiteSpace: "pre-wrap" }}>{line.text}</span>
          </div>
        ),
      )}
    </div>
  );
}

function ReviewSidebar({ crLabel }: { crLabel: string }) {
  return (
    <div className="v2-stack-gap">
      <Card>
        <CardHeader title="Extractor summary" meta="hosted · metered" />
        <CardBody style={{ color: "var(--ink)", lineHeight: 1.6 }}>
          <p>
            The Booking API design review produced sample candidates for Hearthline. The main open item is the partner
            rate limit; key rotation stays an open question with no guessed owner.
          </p>
          <Table>
            <TableHead>
              <tr>
                <th>Unit</th>
                <th>Before</th>
                <th>After</th>
              </tr>
            </TableHead>
            <TableBody>
              <tr>
                <td className="v2-id">REQ-01</td>
                <td>
                  <StatusPill status="Confirmed" />
                </td>
                <td>
                  <StatusPill status="Confirmed" />
                </td>
              </tr>
              <tr>
                <td className="v2-id">REQ-02</td>
                <td className="v2-muted">—</td>
                <td>
                  <StatusPill status="Proposed" />
                </td>
              </tr>
              <tr>
                <td className="v2-id">OQ-01</td>
                <td className="v2-muted">—</td>
                <td>
                  <StatusPill status="Unresolved" />
                </td>
              </tr>
            </TableBody>
          </Table>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Findings" meta="1 of 1 addressed" />
        <CardBody>
          <div className="v2-finding">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="v2-kind v2-unres">Contradiction</span>
              <span className="v2-ok" style={{ display: "inline-flex", gap: 6, alignItems: "center", fontWeight: 600 }}>
                <svg className="v2-ic" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                Addressed
              </span>
            </div>
            <div className="v2-ink" style={{ margin: "8px 0 10px", fontWeight: 500, lineHeight: 1.4 }}>
              Conflicts with a confirmed reservation rule. Resolve in Candidates, then approve here.
            </div>
            <span className="v2-muted" style={{ fontSize: 12.5 }}>
              Where it breaks: HRT-BKG-aaeaa2d6-REQ-01
            </span>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Checks" meta={<span className="v2-ok" style={{ fontWeight: 600 }}>4 passing</span>} />
        <CardBody style={{ display: "flex", flexWrap: "wrap", gap: "10px 18px" }}>
          {["validate-units", "schema 2.0.0", "pin-unit-commits", "ontology refs"].map((check) => (
            <span key={check} className="v2-ok" style={{ display: "flex", gap: 6, alignItems: "center", fontWeight: 600 }}>
              <svg className="v2-ic" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              <code>{check}</code>
            </span>
          ))}
          <span className="v2-muted" style={{ width: "100%", fontSize: 12.5 }}>
            Approving confirms the units, writes one commit, and syncs the Context DB. Mode label: {crLabel}.
          </span>
        </CardBody>
      </Card>
    </div>
  );
}
