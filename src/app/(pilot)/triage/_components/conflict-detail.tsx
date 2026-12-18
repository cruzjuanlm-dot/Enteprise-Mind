"use client";

import Link from "next/link";
import { useRef } from "react";
import { Button, HeardQuote, StatusIcon } from "@/components/v2";
import type { TriageFinding } from "@/lib/v2/triage-fixtures";
import { changeRequestLabel } from "@/lib/v2/workspace-mode";

function highlightBody(text: string, highlight: { del?: string; add?: string }) {
  if (highlight.del && text.includes(highlight.del)) {
    const [before, after] = text.split(highlight.del);
    return (
      <>
        {before}
        <span className="del">{highlight.del}</span>
        {after}
      </>
    );
  }
  if (highlight.add && text.toLowerCase().includes(highlight.add.toLowerCase())) {
    const re = new RegExp(`(${highlight.add})`, "i");
    const parts = text.split(re);
    return (
      <>
        {parts.map((part, index) =>
          part.toLowerCase() === highlight.add!.toLowerCase() ? (
            <span key={index} className="add">
              {part}
            </span>
          ) : (
            <span key={index}>{part}</span>
          ),
        )}
      </>
    );
  }
  return text;
}

export function ConflictDetail({
  finding,
  crLabel,
  conflictIndex,
  conflictTotal,
  backHref,
  onAction,
}: {
  finding: TriageFinding;
  crLabel: ReturnType<typeof changeRequestLabel>;
  conflictIndex: number;
  conflictTotal: number;
  backHref?: string;
  onAction?: (index: 1 | 2 | 3) => void;
}) {
  const reasonRef = useRef<HTMLInputElement>(null);

  function runAction(index: 1 | 2 | 3) {
    onAction?.(index);
  }

  return (
    <section className="tri-detail" aria-label="Selected conflict">
      {backHref ? (
        <Link href={backHref} className="tri-back">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
            <path d="M10 4l-4 4 4 4" />
          </svg>
          Candidates
        </Link>
      ) : null}

      <div className="tri-detail-kicker">
        <StatusIcon status="Unresolved" />
        Conflict {conflictIndex} of {conflictTotal}
      </div>

      <h2 className="tri-detail-title">{finding.summary}</h2>

      <div className="tri-compare">
        <div className="tri-compare-pane">
          <div className="tri-compare-label">
            Today · {finding.existing.id.split("-").slice(-2).join("-")}
          </div>
          <div className="tri-compare-body">{highlightBody(finding.existing.body, finding.existing.titleHighlight)}</div>
        </div>
        <div className="tri-compare-pane">
          <div className="tri-compare-label">
            Proposed · {finding.candidate.id.split("-").slice(-2).join("-")}
          </div>
          <div className="tri-compare-body">{highlightBody(finding.candidate.body, finding.candidate.titleHighlight)}</div>
        </div>
      </div>

      <HeardQuote
        quote={`“${finding.candidate.evidence.quote}”`}
        meta={`Heard in Booking API design review · ${finding.quoteNote}${
          finding.candidate.evidence.timestamp ? ` · ${finding.candidate.evidence.timestamp}` : ""
        }`}
      />

      <div className="tri-reason">
        <label className="v2-flabel" htmlFor="triage-reason">
          Reason <span className="v2-muted" style={{ fontWeight: 500 }}>(required, written to the change log)</span>
        </label>
        <input
          ref={reasonRef}
          id="triage-reason"
          className="v2-input"
          name="reason"
          defaultValue="Gateway warm path raises partner capacity"
        />
      </div>

      <div className="tri-actions">
        <Button type="button" variant="primary" onClick={() => runAction(1)} data-triage-action="1">
          Use the new rule
        </Button>
        <Button type="button" onClick={() => runAction(3)} data-triage-action="3">
          Merge
        </Button>
        <Button type="button" onClick={() => runAction(1)} data-triage-action="keep">
          Keep as a question
        </Button>
        <Button type="button" variant="ghost" onClick={() => runAction(2)} data-triage-action="2">
          Reject
        </Button>
      </div>

      <div className="tri-keys" aria-hidden="true">
        <span className="tri-kbd">1</span>
        use the new rule
        <span className="tri-kbd">2</span>
        reject
        <span className="tri-kbd">3</span>
        merge
        <span className="tri-kbd">J</span>
        <span className="tri-kbd">K</span>
        next / previous
      </div>

      <p className="v2-muted" style={{ fontSize: 12, margin: 0 }}>
        Actions on sample rows are UI-only. Nothing is confirmed until a steward approves the next{" "}
        {crLabel.toLowerCase()}. Live accept/reject runs on the Reviews tab.
      </p>
    </section>
  );
}
