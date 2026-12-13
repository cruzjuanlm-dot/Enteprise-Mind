import Link from "next/link";
import { Button, EmptyState, ErrorState, PageHeader, Table, TableBody, TableHead, TableRow } from "@/components/v2";
import { getContext } from "@/lib/session";
import { listSourceRows } from "@/lib/v2/sources-index";
import { SAMPLE_ITEMS, SAMPLE_MEETINGS } from "@/lib/hearthline-fixtures";

export const dynamic = "force-dynamic";

export const metadata = { title: "Sources · Flux" };

export default async function SourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await searchParams;

  try {
    const { actor, repo } = await getContext();

    if (!actor) {
      return (
        <main>
          <PageHeader
            title="Sources"
            description="Ingested meetings and documents. Each row links to the units extracted from that source."
          />
          <SampleSourcesTable />
          <EmptyState title="Sign in for live sources" action={<Link href="/login">Sign in</Link>}>
            <p>The table above shows Hearthline sample meetings. Live sources appear after you capture a transcript.</p>
          </EmptyState>
        </main>
      );
    }

    const jobs = await repo.listJobs(actor);
    const rows = await listSourceRows(repo, actor, jobs);

    return (
      <main>
        <PageHeader
          title="Sources"
          description="Ingested meetings and documents. Title, date, short source_id hash, unit count, and a link to units."
          actions={<Button href="/capture" variant="primary">New capture</Button>}
        />

        {rows.length === 0 ? (
          <>
            <SampleSourcesTable />
            <EmptyState title="No live sources yet" action={<Link href="/capture">Open capture</Link>}>
              <p>Sample Hearthline rows are shown above until you ingest a transcript in this workspace.</p>
            </EmptyState>
          </>
        ) : (
          <section className="v2-card">
            <Table>
              <TableHead>
                <tr>
                  <th>Meeting title</th>
                  <th>Date</th>
                  <th>source_id</th>
                  <th>Units</th>
                  <th>Kind</th>
                  <th></th>
                </tr>
              </TableHead>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <td className="v2-ink" style={{ fontWeight: 500 }}>
                      {row.title}
                    </td>
                    <td className="v2-muted">{row.dateLabel ?? "—"}</td>
                    <td className="v2-sha">{row.hash}</td>
                    <td>{row.unitCount}</td>
                    <td className="v2-muted">{row.sourceSystem}</td>
                    <td>
                      <Link href={`/sources/${row.id}`}>Open</Link>
                      {" · "}
                      <Link href="/knowledge-units">Units</Link>
                    </td>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
        )}
      </main>
    );
  } catch {
    return (
      <main>
        <PageHeader title="Sources" description="Ingested meetings and documents." />
        <ErrorState title="Sources could not load" retryHref="/sources">
          <p>
            <Link href="/sources">Retry</Link> or return to <Link href="/capture">Capture</Link>.
          </p>
        </ErrorState>
      </main>
    );
  }
}

function SampleSourcesTable() {
  const rows = SAMPLE_MEETINGS.map((meeting) => {
    const items = SAMPLE_ITEMS.filter((item) => item.meeting === meeting.title);
    const hash = items[0]?.sourceId.replace(/^SHA-256:/i, "").slice(0, 8) ?? "————————";
    return {
      id: meeting.id,
      title: meeting.title,
      date: meeting.startsAt,
      hash,
      units: items.length,
    };
  });

  return (
    <section className="v2-card" style={{ marginBottom: 16 }}>
      <div className="v2-card-h">
        <h2>Sample sources</h2>
        <span className="v2-muted">Hearthline · not stored</span>
      </div>
      <Table>
        <TableHead>
          <tr>
            <th>Meeting title</th>
            <th>Date</th>
            <th>source_id</th>
            <th>Units</th>
            <th></th>
          </tr>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <td className="v2-ink" style={{ fontWeight: 500 }}>
                {row.title}
              </td>
              <td className="v2-muted">{row.date}</td>
              <td className="v2-sha">{row.hash}</td>
              <td>{row.units}</td>
              <td>
                <Link href={`/triage`}>Open triage</Link>
              </td>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}
