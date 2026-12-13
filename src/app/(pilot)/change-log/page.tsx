import Link from "next/link";
import { Card, CardBody, CardHeader, EmptyState, ErrorState, PageHeader } from "@/components/v2";
import { createAdapters } from "@/lib/adapters/config";
import { listUnits } from "@/lib/catalog";
import { buildChangeLog } from "@/lib/v2/change-log-view";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Change log · Flux",
  description: "Chronological feed of unit status changes and supersessions.",
};

export default async function ChangeLogPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  if (params.error === "1") {
    return (
      <main>
        <PageHeader title="Change log" description="Governed edits across the Hearthline knowledge base." />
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

    return (
      <main>
        <PageHeader
          title="Change log"
          description="Chronological feed of unit status changes and supersessions for the Hearthline / Kilnwatch workspace."
        />
        {note ? <p className="v2-notice">{note}</p> : null}
        {entries.length === 0 ? (
          <EmptyState title="No change-log entries yet">
            <p>
              Append-only files under `_control/change-logs/` and unit frontmatter (status, supersedes, meeting_date) feed
              this page when present.
            </p>
          </EmptyState>
        ) : (
          <Card>
            <CardHeader title="Feed" meta={`${entries.length} events`} />
            <CardBody>
              <ol className="v2-changelog-list">
                {entries.map((entry) => (
                  <li key={entry.id} className="v2-changelog-item">
                    <span className="v2-id">{entry.date}</span>
                    <span className="v2-mini">{entry.kind}</span>
                    <div>
                      <div className="v2-ink" style={{ fontWeight: 600 }}>
                        {entry.unitId ? (
                          <Link href={`/knowledge-units/${encodeURIComponent(entry.unitId)}`} style={{ textDecoration: "none", color: "inherit" }}>
                            {entry.title}
                          </Link>
                        ) : (
                          entry.title
                        )}
                      </div>
                      <p className="v2-muted" style={{ marginTop: 4, lineHeight: 1.45 }}>
                        {entry.detail}
                      </p>
                      <p className="v2-sha" style={{ marginTop: 6 }}>
                        source · {entry.source}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        )}
      </main>
    );
  } catch (error) {
    return (
      <main>
        <PageHeader title="Change log" description="Governed edits across the Hearthline knowledge base." />
        <ErrorState title="Change log could not be loaded" retryHref="/change-log">
          <p>{error instanceof Error ? error.message : "Unknown error"}</p>
        </ErrorState>
      </main>
    );
  }
}
