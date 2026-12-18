import Link from "next/link";
import { cookies } from "next/headers";
import { RefreshWhilePending } from "@/components/refresh";
import { ErrorState, PageHeader } from "@/components/v2";
import { TriageTabs } from "@/components/v2/triage-tabs";
import { canIngest } from "@/lib/authz";
import { deskSnapshot } from "@/lib/desk/store";
import { captureQueue } from "@/lib/hearthline-fixtures";
import { errorText } from "@/lib/present";
import { getContext } from "@/lib/session";
import { sampleReviewChangeRequests } from "@/lib/v2/review-fixtures";
import { sampleTriageCandidates } from "@/lib/v2/triage-fixtures";
import { changeRequestLabel, displayMode, WORKSPACE_MODE_COOKIE } from "@/lib/v2/workspace-mode";
import { ReviewsPanel } from "../_components/reviews-panel";
import "./reviews-v4.css";

export const dynamic = "force-dynamic";

export const metadata = { title: "Reviews · Triage · Flux" };

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; state?: string; unit?: string; proposal?: string; result?: string }>;
}) {
  const params = await searchParams;
  const jar = await cookies();
  const workspaceMode = displayMode(jar.get(WORKSPACE_MODE_COOKIE)?.value);
  const crLabel = changeRequestLabel(workspaceMode);
  const candidateCount = sampleTriageCandidates().length + captureQueue().length;
  const sampleCount = sampleReviewChangeRequests().length;

  try {
    const { actor, repo } = await getContext();
    const notice = errorText(params.error);
    const result =
      params.result === "accepted"
        ? "Accepted. If the unit was filed on a project, members of that project can now read it. The task was not executed."
        : params.result === "rejected"
          ? "Rejected. The unit stays out of shared context."
          : null;

    if (!actor) {
      const deskProposed = deskSnapshot().proposals.filter((proposal) => proposal.status === "proposed");
      return (
        <main className="rev-page">
          <PageHeader
            title="Reviews"
            description={
              <>
                Open a {crLabel.toLowerCase()} to review Overview, Guide and Diff.{" "}
                <Link href="/login">Sign in</Link> to accept or reject live proposals.
              </>
            }
          />
          <TriageTabs active="reviews" candidateCount={candidateCount} reviewCount={deskProposed.length || sampleCount} />
          <ReviewsPanel
            units={[]}
            deskProposals={deskProposed}
            projectName={() => null}
            crLabel={crLabel}
            state="proposed"
            pendingExtraction={false}
          />
        </main>
      );
    }

    const state = params.state === "rejected" ? "rejected" : "proposed";
    const [units, jobs, projects] = await Promise.all([
      repo.listUnits(actor, state),
      repo.listJobs(actor),
      repo.listProjects(actor),
    ]);
    const deskProposals = deskSnapshot().proposals.filter((proposal) =>
      state === "rejected" ? proposal.status === "rejected" : proposal.status === "proposed",
    );
    const pending = jobs.some((job) => job.status === "received" || job.status === "stored" || job.status === "extracting");
    const projectName = (projectId: string | null) => projects.find((project) => project.id === projectId)?.name ?? null;
    const canSubmit = actor.memberships.some((membership) => canIngest(actor, membership.tenantId));

    return (
      <main className="rev-page">
        <RefreshWhilePending pending={pending} />
        <PageHeader
          title="Reviews"
          description={
            <>
              {crLabel}s waiting for Overview / Guide / Diff review. Job status stays on <Link href="/jobs">Jobs</Link>.
              {!canSubmit ? " This role may be read-only for ingest." : null}
            </>
          }
        />
        <TriageTabs
          active="reviews"
          candidateCount={candidateCount}
          reviewCount={units.length + deskProposals.length || sampleCount}
        />

        {notice ? (
          <p className="v2-notice" data-tone="danger" role="alert">
            {notice}
          </p>
        ) : null}
        {result ? (
          <p className="v2-notice" data-tone={params.result === "rejected" ? "danger" : "success"} role="status">
            {result}
          </p>
        ) : null}
        {pending ? (
          <p className="v2-notice" data-tone="warning" role="status">
            Extraction is still running. This page checks again until the job is ready for review.
          </p>
        ) : null}

        <ReviewsPanel
          units={units}
          deskProposals={deskProposals}
          selectedUnitId={params.unit}
          selectedProposalId={params.proposal}
          projectName={projectName}
          crLabel={crLabel}
          state={state}
          pendingExtraction={pending}
        />
      </main>
    );
  } catch {
    return (
      <main className="rev-page">
        <PageHeader title="Reviews" description="Accept or reject proposed units." />
        <ErrorState title="Reviews could not load" retryHref="/triage/reviews">
          <p>
            <Link href="/triage/reviews">Retry</Link> or open <Link href="/triage">Candidates</Link>.
          </p>
        </ErrorState>
      </main>
    );
  }
}
