import {
  Button,
  DetailLayout,
  HeardQuote,
  List,
  ListGroup,
  PageHeader,
  StatusIcon,
} from "@/components/v2";
import type { UnitIndexEntry } from "@/lib/unit-index";
import {
  normalizeStatus,
  unitDisplayId,
  unitHeardQuote,
} from "@/lib/v2/context-units";
import {
  buildUnitPropertyGroups,
  ConnectedUnitRow,
  unitPropertyChips,
} from "./unit-properties";
import { UnitMobileChips } from "./unit-mobile-chips";
import "../../work-pages.css";
import "../knowledge-units-v4.css";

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
  const { entry, body, projectLabel, ownerLabel, related, history } = model;
  const status = normalizeStatus(entry.status);
  const criteria = entry.acceptanceCriteria === "unknown" ? [] : entry.acceptanceCriteria;
  const systems = entry.systemsTouched.length > 0 ? entry.systemsTouched : entry.entities;
  const sourceDate = entry.meetingDate
    ? new Date(`${entry.meetingDate}T12:00:00Z`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      })
    : null;
  const sourceLabel = [entry.meeting, sourceDate].filter(Boolean).join(" · ") || "—";
  const heard = unitHeardQuote(entry, body, ownerLabel);
  const description = firstDescription(body);

  const properties = buildUnitPropertyGroups({
    entry,
    status,
    ownerLabel,
    projectLabel,
    systems,
    sourceLabel,
  });
  const chips = unitPropertyChips({
    entry,
    status,
    ownerLabel,
    projectLabel,
    systems,
    sourceLabel,
  });

  return (
    <main>
      <PageHeader
        title={unitDisplayId(entry.id)}
        actions={
          <>
            <Button type="button" disabled>
              Copy link for AI tools
            </Button>
            <TranscriptLink />
          </>
        }
      />
      <DetailLayout properties={properties} propertyChips={chips} className="ku-detail work-detail">
        <div data-testid="unit-detail">
          <h1 className="ku-issue-title">{entry.title}</h1>
          <UnitMobileChips chips={chips} groups={properties} />
          {description ? <p className="ku-issue-blurb">{description}</p> : null}
          {heard && !sameQuote(heard.quote, description) ? (
            <HeardQuote quote={heard.quote} meta={heard.meta} />
          ) : heard ? (
            <HeardQuote meta={heard.meta} />
          ) : null}

          <section className="ku-sec" style={{ borderTop: 0, paddingTop: 12 }}>
            <h2 className="ku-sec-h">Done when</h2>
            {criteria.length === 0 ? (
              <p className="v2-muted">No acceptance criteria listed (or marked unknown).</p>
            ) : (
              <ul className="ku-done-when">
                {criteria.map((item) => (
                  <li key={item}>
                    <span className="ku-cbx" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="ku-sec ku-connected">
            <ListGroup
              title={
                <>
                  Connected to <span className="t2">{related.length}</span>
                </>
              }
            >
              <List>
                {related.length === 0 ? (
                  <div className="v2-muted" style={{ padding: "8px 16px" }}>
                    Units that share systems or a supersedes link appear here.
                  </div>
                ) : (
                  related.map((row) => (
                    <ConnectedUnitRow key={`${row.relation}-${row.unit.id}`} unit={row.unit} relation={row.relation} />
                  ))
                )}
              </List>
            </ListGroup>
          </section>

          <section className="ku-sec" style={{ border: 0, paddingTop: 4 }}>
            <h2 className="ku-sec-h">Activity</h2>
            <div className="ku-activity">
              {history.length === 0 ? (
                <p className="v2-muted">When meeting_date or supersedes is set, a derived row appears here.</p>
              ) : (
                history.map((row) => (
                  <div key={row.id} className="ku-ai">
                    <span className="ku-ai-ic" aria-hidden="true">
                      <StatusIcon status={status} />
                    </span>
                    <span>
                      <b>{row.actor}</b> {row.label} · {row.when}
                    </span>
                  </div>
                ))
              )}
            </div>
            <div className="ku-comment" role="textbox" aria-disabled="true" aria-label="Leave a comment">
              Leave a comment…
            </div>
          </section>
        </div>
      </DetailLayout>
    </main>
  );
}

function firstDescription(body: string): string | null {
  const paragraph = body
    .split(/\n+/)
    .map((line) => line.replace(/^#+\s*/, "").trim())
    .find((line) => line.length > 12 && !line.startsWith("|") && !line.startsWith("- "));
  return paragraph ?? null;
}

function sameQuote(quote: string, description: string | null): boolean {
  if (!description) return false;
  const norm = (value: string) => value.replace(/[“”"]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
  return norm(quote).startsWith(norm(description).slice(0, 80));
}

/** Full-transcript control stays disabled (flags F11, F14). */
function TranscriptLink() {
  return (
    <button type="button" className="v2-btn ku-transcript" aria-disabled="true" disabled title="Full transcript access is not enabled">
      Open full transcript
      <span className="ku-tip" role="tooltip">
        Transcripts stay private. Units show a short quote only until transcript access (F11, F14) is approved.
      </span>
    </button>
  );
}
