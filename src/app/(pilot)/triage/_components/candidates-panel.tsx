import Link from "next/link";
import { Button, Card, CardHeader, EmptyState, StatusPill } from "@/components/v2";
import type { EvidenceQuote } from "@/lib/v2/evidence-quote";
import { sampleTriageCandidates, sampleTriageFinding, type TriageCandidate, type TriageFinding } from "@/lib/v2/triage-fixtures";
import { changeRequestLabel } from "@/lib/v2/workspace-mode";

export function CandidatesPanel({
  selectedId,
  liveEvidence,
  crLabel,
}: {
  selectedId?: string | null;
  liveEvidence?: EvidenceQuote | null;
  crLabel: ReturnType<typeof changeRequestLabel>;
}) {
  const candidates = sampleTriageCandidates();
  if (candidates.length === 0) {
    return (
      <EmptyState title="No candidates in triage" action={<Link href="/capture">Open capture</Link>}>
        <p>When capture proposes overlapping units, they appear here.</p>
      </EmptyState>
    );
  }

  const selected = candidates.find((row) => row.id === selectedId) ?? candidates.find((row) => row.bucket === "conflicts") ?? candidates[0]!;
  const baseFinding = sampleTriageFinding();
  const finding: TriageFinding = liveEvidence?.quote
    ? {
        ...baseFinding,
        candidate: {
          ...baseFinding.candidate,
          evidence: {
            ...baseFinding.candidate.evidence,
            quote: liveEvidence.quote,
            timestamp: liveEvidence.timestamp ?? baseFinding.candidate.evidence.timestamp,
          },
        },
      }
    : baseFinding;

  const conflicts = candidates.filter((row) => row.bucket === "conflicts");
  const validation = candidates.filter((row) => row.bucket === "validation");
  const ready = candidates.filter((row) => row.bucket === "ready");

  return (
    <div className="v2-triage-split">
      <Card className="v2-cand-list">
        <Bucket label="Conflicts" count={conflicts.length} tone="unres" rows={conflicts} selectedId={selected.id} />
        <Bucket label="Validation errors" count={validation.length} tone="bad" rows={validation} selectedId={selected.id} />
        <Bucket label="Ready" count={ready.length} tone="ok" rows={ready.slice(0, 4)} selectedId={selected.id} />
        {ready.length > 4 ? (
          <div style={{ padding: "10px 14px", borderTop: "1px solid var(--line-soft)" }} className="v2-muted">
            + {ready.length - 4} more ready
          </div>
        ) : null}
      </Card>

      <FindingDetail finding={finding} crLabel={crLabel} />
    </div>
  );
}

function Bucket({
  label,
  count,
  tone,
  rows,
  selectedId,
}: {
  label: string;
  count: number;
  tone: "unres" | "bad" | "ok";
  rows: TriageCandidate[];
  selectedId: string;
}) {
  return (
    <>
      <div className="v2-cand-group v2-lbl">
        <span className={`v2-${tone}`}>{label}</span>
        <span>{count}</span>
      </div>
      {rows.map((row) => (
        <Link
          key={row.id}
          href={`/triage?c=${encodeURIComponent(row.id)}`}
          className={`v2-cand-row${selectedId === row.id ? " on" : ""}`}
        >
          <span className="v2-ty">{row.type}</span>
          <div style={{ minWidth: 0 }}>
            <div className="v2-cand-title">{row.title}</div>
            {row.note ? <div className={`v2-cand-note v2-${tone === "ok" ? "muted" : tone}`}>{row.note}</div> : null}
          </div>
        </Link>
      ))}
    </>
  );
}

function FindingDetail({ finding, crLabel }: { finding: TriageFinding; crLabel: string }) {
  return (
    <div>
      <Card>
        <CardHeader
          title={
            <div>
              <div className="v2-kind v2-unres" style={{ marginBottom: 6 }}>
                Finding 1 of 2 · {finding.kind}
              </div>
              <h2 style={{ font: "650 16px/1.35 var(--font-sans)" }}>{finding.summary}</h2>
            </div>
          }
          meta={
            <span className="v2-muted" style={{ fontSize: 12.5 }}>
              Where it breaks: {finding.whereItBreaks}
            </span>
          }
        />
        <div className="v2-compare">
          <div className="v2-compare-pane">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="v2-lbl">Existing</span>
              <StatusPill status={finding.existing.status} />
            </div>
            <div className="v2-id" style={{ margin: "12px 0 6px" }}>
              {finding.existing.id}
            </div>
            <div className="v2-ink" style={{ font: "600 15px/1.35 var(--font-sans)" }}>
              {highlightTitle(finding.existing.title, finding.existing.titleHighlight)}
            </div>
            <p style={{ marginTop: 10 }}>{finding.existing.body}</p>
            <dl className="v2-kv" style={{ gridTemplateColumns: "120px 1fr", marginTop: 12 }}>
              <dt>owner</dt>
              <dd>{finding.existing.owner}</dd>
              <dt>systems_touched</dt>
              <dd>
                {finding.existing.systems.map((system) => (
                  <code key={system} style={{ marginRight: 4 }}>
                    {system}
                  </code>
                ))}
              </dd>
              <dt>commit</dt>
              <dd className="v2-sha">{finding.existing.commit}</dd>
            </dl>
          </div>
          <div className="v2-compare-pane">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="v2-lbl">Candidate</span>
              <StatusPill status={finding.candidate.status} />
            </div>
            <div className="v2-id" style={{ margin: "12px 0 6px" }}>
              {finding.candidate.id} <span className="v2-muted">new</span>
            </div>
            <div className="v2-ink" style={{ font: "600 15px/1.35 var(--font-sans)" }}>
              {highlightTitle(finding.candidate.title, finding.candidate.titleHighlight)}
            </div>
            <p style={{ marginTop: 10 }}>{finding.candidate.body}</p>
            <dl className="v2-kv" style={{ gridTemplateColumns: "120px 1fr", marginTop: 12 }}>
              <dt>owner</dt>
              <dd>{finding.candidate.owner}</dd>
              <dt>systems_touched</dt>
              <dd>
                {finding.candidate.systems.map((system) => (
                  <code key={system} style={{ marginRight: 4 }}>
                    {system}
                  </code>
                ))}
              </dd>
              <dt>evidence</dt>
              <dd>
                <span className="v2-sha">
                  {finding.candidate.evidence.hash}
                  {finding.candidate.evidence.timestamp ? ` @ ${finding.candidate.evidence.timestamp}` : ""}
                </span>{" "}
                <span className="v2-muted">· quoted by extractor</span>
              </dd>
            </dl>
          </div>
        </div>

        <div className="v2-evidence">
          “{finding.candidate.evidence.quote}”
          <span className="v2-muted" style={{ fontStyle: "normal" }}>
            {" "}
            — {finding.quoteNote}
          </span>
        </div>

        <div style={{ padding: "16px 16px 10px" }}>
          <label className="v2-flabel" htmlFor="triage-reason">
            Reason <span className="v2-muted" style={{ fontWeight: 500 }}>(required, written to the change log)</span>
          </label>
          <input id="triage-reason" className="v2-input" name="reason" defaultValue="Gateway warm path raises partner capacity" />
          <div className="v2-actions-row">
            <Button type="button">Mark unresolved + open OQ</Button>
            <Button type="button">Merge into existing</Button>
            <Button type="button" variant="danger">
              Reject candidate
            </Button>
            <Button type="button" variant="primary">
              Supersede existing
            </Button>
          </div>
        </div>
        <div style={{ padding: "0 16px 14px" }} className="v2-muted">
          Supersede keeps the existing unit in history and adds both to the next {crLabel.toLowerCase()}. Nothing is
          confirmed until a steward approves. Conflict actions on sample rows are UI-only; live accept/reject runs on the
          Reviews tab.
        </div>
      </Card>

      <div style={{ marginTop: 16 }}>
        <Card>
          <CardHeader
            title={
              <>
                Validation · <span className="v2-id">@valueflux/standard 2.0.0</span>
              </>
            }
            meta="Candidate REQ-02"
          />
          <div className="v2-check-grid">
            {finding.checks.map((check) => (
              <div key={check.label} className="v2-check-item">
                <span className={check.ok ? "v2-ok" : "v2-bad"} aria-hidden="true">
                  <svg className="v2-ic" viewBox="0 0 24 24">
                    {check.ok ? <path d="M20 6 9 17l-5-5" /> : <path d="M18 6 6 18M6 6l12 12" />}
                  </svg>
                </span>
                <span className="v2-ink">{check.label}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function highlightTitle(title: string, highlight: { del?: string; add?: string }) {
  if (highlight.del && title.includes(highlight.del)) {
    const [before, after] = title.split(highlight.del);
    return (
      <>
        {before}
        <span className="v2-diff-del">{highlight.del}</span>
        {after}
      </>
    );
  }
  if (highlight.add && title.toLowerCase().includes(highlight.add.toLowerCase())) {
    const re = new RegExp(`(${highlight.add})`, "i");
    const parts = title.split(re);
    return (
      <>
        {parts.map((part, index) =>
          part.toLowerCase() === highlight.add!.toLowerCase() ? (
            <span key={index} className="v2-diff-add">
              {part}
            </span>
          ) : (
            <span key={index}>{part}</span>
          ),
        )}
      </>
    );
  }
  return title;
}
