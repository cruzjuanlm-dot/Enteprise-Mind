import Link from "next/link";
import { Button, EmptyState, ErrorState, List, ListColumns, ListRow, PageHeader } from "@/components/v2";
import { getContext } from "@/lib/session";
import {
  fixtureSourceRows,
  listSourceRows,
  SOURCES_PRIVACY_NOTE,
  type SourceKind,
  type SourceListRow,
} from "@/lib/v2/sources-index";
import "./sources-v4.css";

export const dynamic = "force-dynamic";

export const metadata = { title: "Sources · Flux" };

function MeetingIcon() {
  return (
    <svg className="src-kind-ic" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="5.5" y="1.8" width="5" height="8" rx="2.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3 8a5 5 0 0 0 10 0M8 13v1.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function DocumentIcon() {
  return (
    <svg className="src-kind-ic" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 1.8h8v12.4H4z" stroke="currentColor" strokeWidth="1.4" />
      <path d="M6 5h4M6 8h4M6 11h2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function KindIcon({ kind }: { kind: SourceKind }) {
  return kind === "Document" ? <DocumentIcon /> : <MeetingIcon />;
}

function unitsLabel(count: number): string {
  return count === 0 ? "Pending" : String(count);
}

function SourcesList({ rows }: { rows: SourceListRow[] }) {
  return (
    <>
      <List>
        <ListColumns className="src-colh">
          <span className="src-spacer" />
          <span className="src-c-source">Source</span>
          <span className="src-c-kind">Kind</span>
          <span className="src-c-units">Units</span>
          <span className="src-c-id">ID</span>
          <span className="src-c-date">Date</span>
        </ListColumns>
        {rows.map((row) => (
          <ListRow key={row.id} href={`/sources/${encodeURIComponent(row.id)}`} className="src-row">
            <KindIcon kind={row.kind} />
            <span className="src-title-wrap">
              <span className="src-title">{row.title}</span>
              <span className="src-row-meta">
                {row.hash} · {row.kind} · {unitsLabel(row.unitCount)}
              </span>
            </span>
            <span className="src-kind">{row.kind}</span>
            <span className="src-units">{unitsLabel(row.unitCount)}</span>
            <span className="src-id">{row.hash}</span>
            <span className="src-date">{row.dateLabel ?? "—"}</span>
          </ListRow>
        ))}
      </List>
      <p className="src-privacy">{SOURCES_PRIVACY_NOTE}</p>
    </>
  );
}

export default async function SourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await searchParams;

  try {
    const { actor, repo } = await getContext();
    const sampleRows = fixtureSourceRows();

    if (!actor) {
      return (
        <main>
          <PageHeader
            title="Sources"
            tabs={[
              { id: "all", label: "All", href: "/sources", active: true },
              { id: "meetings", label: "Meetings", href: "/sources", active: false },
              { id: "documents", label: "Documents", href: "/sources", active: false },
            ]}
            viewBar={<span className="src-vb-sp" />}
          />
          <SourcesList rows={sampleRows} />
          <EmptyState title="Sign in for live sources" action={<Link href="/login">Sign in</Link>}>
            <p>The list above shows Hearthline sample meetings. Live sources appear after you capture a transcript.</p>
          </EmptyState>
        </main>
      );
    }

    const jobs = await repo.listJobs(actor);
    const liveRows = await listSourceRows(repo, actor, jobs);
    const rows = liveRows.length > 0 ? liveRows : sampleRows;

    return (
      <main>
        <PageHeader
          title="Sources"
          tabs={[
            { id: "all", label: "All", href: "/sources", active: true },
            { id: "meetings", label: "Meetings", href: "/sources", active: false },
            { id: "documents", label: "Documents", href: "/sources", active: false },
          ]}
          viewBar={<span className="src-vb-sp" />}
          actions={
            <Button href="/capture" variant="primary">
              New capture
            </Button>
          }
        />
        <SourcesList rows={rows} />
        {liveRows.length === 0 ? (
          <EmptyState title="No live sources yet" action={<Link href="/capture">Open capture</Link>}>
            <p>Sample Hearthline rows are shown above until you ingest a transcript in this workspace.</p>
          </EmptyState>
        ) : null}
      </main>
    );
  } catch {
    return (
      <main>
        <PageHeader title="Sources" />
        <ErrorState title="Sources could not load" retryHref="/sources">
          <p>
            <Link href="/sources">Retry</Link> or return to <Link href="/capture">Capture</Link>.
          </p>
        </ErrorState>
      </main>
    );
  }
}
