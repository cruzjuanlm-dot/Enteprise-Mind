import { List, ListGroup, ListRow, StatusIcon } from "@/components/v2";
import type { TriageCandidate } from "@/lib/v2/triage-fixtures";

function shortId(id: string, type: string): string {
  const match = id.match(/([A-Z]{2,3}-\d{2})(?:-|$)/);
  if (match) return match[1]!;
  const tail = id.split("-").slice(-2).join("-");
  return tail.length <= 10 ? tail : type;
}

function statusForBucket(bucket: TriageCandidate["bucket"]): string {
  if (bucket === "conflicts") return "Unresolved";
  if (bucket === "validation") return "Proposed";
  return "Confirmed";
}

function CandidateRow({
  row,
  selected,
  tone,
}: {
  row: TriageCandidate;
  selected: boolean;
  tone: "conflict" | "fix" | "ready";
}) {
  return (
    <ListRow href={`/triage?c=${encodeURIComponent(row.id)}`} selected={selected} className="tri-cand-list-row">
      <StatusIcon status={statusForBucket(row.bucket)} />
      <span className="tri-cand-id">{shortId(row.id, row.type)}</span>
      <span className="tri-cand-main">
        <span className="tri-cand-title">{row.title}</span>
        {row.note ? <span className="tri-mobile-sub">{row.note}</span> : null}
      </span>
      {row.note ? (
        <span className={`tri-cand-note${tone === "conflict" ? " is-conflict" : ""}`}>{row.note}</span>
      ) : tone === "ready" ? (
        <span className="tri-cand-note">Ready</span>
      ) : null}
    </ListRow>
  );
}

export function CandidateList({
  conflicts,
  validation,
  ready,
  selectedId,
  readyLimit = 4,
}: {
  conflicts: TriageCandidate[];
  validation: TriageCandidate[];
  ready: TriageCandidate[];
  selectedId: string;
  readyLimit?: number;
}) {
  const shownReady = ready.slice(0, readyLimit);
  const more = ready.length - shownReady.length;

  return (
    <aside className="tri-list" aria-label="Candidates">
      <List>
        <ListGroup title="Conflicts" count={conflicts.length}>
          {conflicts.map((row) => (
            <CandidateRow key={row.id} row={row} selected={selectedId === row.id} tone="conflict" />
          ))}
        </ListGroup>
        <ListGroup title="Needs a fix" count={validation.length}>
          {validation.map((row) => (
            <CandidateRow key={row.id} row={row} selected={selectedId === row.id} tone="fix" />
          ))}
        </ListGroup>
        <ListGroup title="Ready" count={ready.length}>
          {shownReady.map((row) => (
            <CandidateRow key={row.id} row={row} selected={selectedId === row.id} tone="ready" />
          ))}
        </ListGroup>
      </List>
      {more > 0 ? <div className="tri-more">+{more} more ready</div> : null}
    </aside>
  );
}
