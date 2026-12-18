import { Button, EmptyState, ErrorState, List, ListGroup, ListRow, PageHeader } from "@/components/v2";
import { createAdapters } from "@/lib/adapters/config";
import { listUnits } from "@/lib/catalog";
import {
  buildChangeLog,
  CHANGE_LOG_READONLY_NOTE,
  groupChangeLogByDay,
  type ChangeLogEntry,
} from "@/lib/v2/change-log-view";
import "./change-log-v4.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Change log · Flux",
  description: "Chronological feed of unit status changes and supersessions.",
};

function ChangeRequestIcon() {
  return (
    <svg className="cl-ic" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="4" cy="3.5" r="1.6" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="4" cy="12.5" r="1.6" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="12" cy="12.5" r="1.6" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M4 5.1v5.8M12 10.9V6.5a2 2 0 0 0-2-2H7.5M9 3l-1.5 1.5L9 6"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function OntologyIcon() {
  return (
    <svg className="cl-ic" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="3.5" cy="8" r="1.8" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="12.5" cy="3.5" r="1.8" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="12.5" cy="12.5" r="1.8" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5.2 7.2l5.6-2.8M5.2 8.8l5.6 2.8" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function viewHref(entry: ChangeLogEntry): string {
  if (entry.unitId) return `/knowledge-units/${encodeURIComponent(entry.unitId)}`;
  if (entry.kind === "structural") return "/ontology";
  return "/triage/reviews";
}

function metaLabel(entry: ChangeLogEntry): string {
  const source = entry.source === "change-log" ? "Change log" : "Unit";
  return `${source} · ${entry.date}`;
}

export default async function ChangeLogPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  if (params.error === "1") {
    return (
      <main>
        <PageHeader title="Change log" />
        <ErrorState title="Change log could not be loaded" retryHref="/change-log">
          <p>Retry once the knowledge working tree is available.</p>
        </ErrorState>
      </main>
    );
  }

  try {
    const root = await createAdapters().repo.workingTree();
    const units = await listUnits();
    const { entries, note } = buildChangeLog({ root, units });
    const groups = groupChangeLogByDay(entries);

    return (
      <main>
        <PageHeader
          title="Change log"
          tabs={[
            { id: "all", label: "All", href: "/change-log", active: true },
            { id: "cr", label: "Change requests", href: "/change-log", active: false },
            { id: "onto", label: "Ontology", href: "/change-log", active: false },
          ]}
          viewBar={<span className="cl-vb-sp" />}
        />
        {note ? <p className="cl-feed-note">{note}</p> : null}
        {entries.length === 0 ? (
          <EmptyState title="No change-log entries yet">
            <p>
              Append-only files under `_control/change-logs/` and unit frontmatter (status, supersedes, meeting_date) feed
              this page when present.
            </p>
          </EmptyState>
        ) : (
          <>
            <List>
              {groups.map((group) => (
                <ListGroup key={group.dayKey} title={group.label} count={group.entries.length}>
                  {group.entries.map((entry) => (
                    <ListRow key={entry.id} className="cl-row">
                      {entry.kind === "structural" ? <OntologyIcon /> : <ChangeRequestIcon />}
                      <div className="cl-main">
                        <div className="cl-title">{entry.title}</div>
                        <div className="cl-detail">{entry.detail}</div>
                      </div>
                      <span className="cl-meta">{metaLabel(entry)}</span>
                      <Button href={viewHref(entry)} size="sm" className="cl-view">
                        View changes
                      </Button>
                    </ListRow>
                  ))}
                </ListGroup>
              ))}
            </List>
            <p className="cl-note">{CHANGE_LOG_READONLY_NOTE}</p>
          </>
        )}
      </main>
    );
  } catch (error) {
    return (
      <main>
        <PageHeader title="Change log" />
        <ErrorState title="Change log could not be loaded" retryHref="/change-log">
          <p>{error instanceof Error ? error.message : "Unknown error"}</p>
        </ErrorState>
      </main>
    );
  }
}
