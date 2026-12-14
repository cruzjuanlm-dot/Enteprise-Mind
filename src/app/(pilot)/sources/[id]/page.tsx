import Link from "next/link";
import { Button, EmptyState, ErrorState, PageHeader, StatusPill, Table, TableBody, TableHead, TableRow } from "@/components/v2";
import { UNIT_LABEL } from "@/lib/present";
import { getContext } from "@/lib/session";
import { loadSourceDetail } from "@/lib/v2/sources-index";
import type { UnitType } from "@/lib/domain";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: `Source · ${id.slice(0, 8)} · Flux` };
}

export default async function SourceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  try {
    const { actor, repo } = await getContext();
    if (!actor) {
      return (
        <main>
          <PageHeader title="Source" description="Sign in to open a stored source." />
          <EmptyState title="Sign in required" action={<Link href="/login">Sign in</Link>}>
            <p>Source detail reads transcript metadata through the server for your account only.</p>
          </EmptyState>
        </main>
      );
    }

    const detail = await loadSourceDetail(repo, actor, id);
    if (!detail) {
      return (
        <main>
          <PageHeader title="Source" description="That source is not available." />
          <EmptyState title="Source not found" action={<Link href="/sources">Back to sources</Link>}>
            <p>It may be outside this workspace, or transcript read access is required.</p>
          </EmptyState>
        </main>
      );
    }

    return (
      <main>
        <PageHeader
          title={detail.title}
          description={
            <>
              source_id <span className="v2-sha">{detail.hash}</span>
              {detail.dateLabel ? ` · ${detail.dateLabel}` : ""} · {detail.unitCount} units · {detail.sourceSystem}
            </>
          }
          actions={
            <div style={{ display: "flex", gap: 8 }}>
              <Button href="/sources">All sources</Button>
              <Button href="/triage" variant="primary">
                Open triage
              </Button>
            </div>
          }
        />

        <section className="v2-card">
          <div className="v2-card-h">
            <h2>Units from this source</h2>
            <span className="v2-muted">{detail.jobStatus ? `Job · ${detail.jobStatus}` : "No job"}</span>
          </div>
          {detail.units.length === 0 ? (
            <div style={{ padding: 16 }}>
              <p className="v2-muted">No units extracted yet.</p>
            </div>
          ) : (
            <Table>
              <TableHead>
                <tr>
                  <th>Type</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </TableHead>
              <TableBody>
                {detail.units.map((unit) => (
                  <TableRow key={unit.id}>
                    <td>
                      <span className="v2-ty">{unit.unitType}</span>
                    </td>
                    <td className="v2-ink" style={{ fontWeight: 500 }}>
                      {unit.title}
                    </td>
                    <td>
                      <StatusPill status={unit.reviewState === "proposed" ? "Proposed" : unit.reviewState === "accepted" ? "Confirmed" : unit.reviewState} />
                    </td>
                    <td>
                      <Link href={`/units/${unit.id}`}>
                        {UNIT_LABEL[(unit.unitType as UnitType) ?? "DEC"] ?? unit.unitType}
                      </Link>
                    </td>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>
      </main>
    );
  } catch {
    return (
      <main>
        <PageHeader title="Source" description="Could not load this source." />
        <ErrorState title="Source detail failed" retryHref={`/sources/${id}`}>
          <p>
            <Link href="/sources">Back to sources</Link>
          </p>
        </ErrorState>
      </main>
    );
  }
}
