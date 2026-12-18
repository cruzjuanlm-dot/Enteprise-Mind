import Link from "next/link";
import { Button, EmptyState, ErrorState, LabelChip, List, ListRow, PageHeader, StatusIcon } from "@/components/v2";
import { UNIT_LABEL } from "@/lib/present";
import { getContext } from "@/lib/session";
import { loadSourceDetail } from "@/lib/v2/sources-index";
import type { UnitType } from "@/lib/domain";
import "../sources-v4.css";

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
          actions={
            <div style={{ display: "flex", gap: 8 }}>
              <Button href="/sources">All sources</Button>
              <Button href="/triage" variant="primary">
                Open triage
              </Button>
            </div>
          }
        />

        <div className="src-detail-meta">
          <span className="src-id">{detail.hash}</span>
          <span>{detail.kind}</span>
          {detail.dateLabel ? <span>{detail.dateLabel}</span> : null}
          <span>
            {detail.unitCount} {detail.unitCount === 1 ? "unit" : "units"}
          </span>
          {detail.jobStatus ? <span>Job · {detail.jobStatus}</span> : null}
        </div>

        {detail.units.length === 0 ? (
          <EmptyState title="No units from this source yet">
            <p>Units appear here after extraction finishes for this transcript.</p>
          </EmptyState>
        ) : (
          <List>
            {detail.units.map((unit) => {
              const status =
                unit.reviewState === "proposed"
                  ? "Proposed"
                  : unit.reviewState === "accepted"
                    ? "Confirmed"
                    : unit.reviewState;
              return (
                <ListRow key={unit.id} href={`/units/${unit.id}`} className="src-unit-row">
                  <StatusIcon status={status} />
                  <span className="src-unit-title">{unit.title}</span>
                  <LabelChip entity="unit">{UNIT_LABEL[(unit.unitType as UnitType) ?? "DEC"] ?? unit.unitType}</LabelChip>
                </ListRow>
              );
            })}
          </List>
        )}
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
