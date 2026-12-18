import Link from "next/link";
import { cookies } from "next/headers";
import { ErrorState, PageHeader } from "@/components/v2";
import { canReviewUnit } from "@/lib/authz";
import { deskSnapshot } from "@/lib/desk/store";
import { getContext } from "@/lib/session";
import { sampleReviewCr } from "@/lib/v2/review-fixtures";
import { changeRequestLabel, displayMode, WORKSPACE_MODE_COOKIE } from "@/lib/v2/workspace-mode";
import { ReviewDetail, type ReviewTab } from "../../_components/review-detail";
import "../reviews-v4.css";

export const dynamic = "force-dynamic";

export const metadata = { title: "Review · Triage · Flux" };

function parseTab(value: string | undefined): ReviewTab {
  if (value === "guide" || value === "diff" || value === "overview") return value;
  return "overview";
}

export default async function ReviewDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ cr: string }>;
  searchParams: Promise<{ tab?: string; unit?: string; proposal?: string }>;
}) {
  const { cr: crParam } = await params;
  const query = await searchParams;
  const jar = await cookies();
  const workspaceMode = displayMode(jar.get(WORKSPACE_MODE_COOKIE)?.value);
  const crLabel = changeRequestLabel(workspaceMode);
  const tab = parseTab(query.tab);
  const cr = sampleReviewCr(crParam);

  if (!cr) {
    return (
      <main className="rev-page">
        <PageHeader title="Review not found" />
        <ErrorState title={`${crLabel} not found`} retryHref="/triage/reviews">
          <p>
            Open <Link href="/triage/reviews">Reviews</Link> and pick a change request.
          </p>
        </ErrorState>
      </main>
    );
  }

  try {
    const { actor, repo } = await getContext();
    const deskProposed = deskSnapshot().proposals.filter((proposal) => proposal.status === "proposed");
    let units: Awaited<ReturnType<typeof repo.listUnits>> = [];
    if (actor) {
      units = await repo.listUnits(actor, "proposed");
    }
    const selected = units.find((unit) => unit.id === query.unit) ?? units[0] ?? null;
    const deskSelected =
      deskProposed.find((proposal) => proposal.id === query.proposal) ?? deskProposed[0] ?? null;
    const canReviewSelected = Boolean(
      selected && actor && canReviewUnit(actor, selected),
    );

    return (
      <main className="rev-page">
        <ReviewDetail
          cr={cr}
          tab={tab}
          crLabel={crLabel}
          canReviewSelected={canReviewSelected || Boolean(deskSelected && actor)}
          selectedUnitId={selected?.id}
          deskProposalId={deskSelected && !selected ? deskSelected.id : null}
        />
      </main>
    );
  } catch {
    return (
      <main className="rev-page">
        <PageHeader title={cr.title} />
        <ReviewDetail
          cr={cr}
          tab={tab}
          crLabel={crLabel}
          canReviewSelected={false}
        />
      </main>
    );
  }
}
