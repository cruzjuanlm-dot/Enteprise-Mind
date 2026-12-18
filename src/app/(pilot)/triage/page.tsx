import Link from "next/link";
import { cookies } from "next/headers";
import { Button, ErrorState, PageHeader } from "@/components/v2";
import { TriageTabs } from "@/components/v2/triage-tabs";
import { canReadTranscript } from "@/lib/authz";
import { deskSnapshot } from "@/lib/desk/store";
import { captureQueue } from "@/lib/hearthline-fixtures";
import { getContext } from "@/lib/session";
import { evidenceQuoteFromTranscript } from "@/lib/v2/evidence-quote";
import { sampleResolvedCount, sampleTriageCandidates } from "@/lib/v2/triage-fixtures";
import { changeRequestLabel, displayMode, WORKSPACE_MODE_COOKIE } from "@/lib/v2/workspace-mode";
import { CandidatesPanel } from "./_components/candidates-panel";
import { ResolvedList } from "./_components/resolved-list";
import "./triage-v4.css";

export const dynamic = "force-dynamic";

export const metadata = { title: "Triage & conflicts · Flux" };

export default async function TriagePage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string; tab?: string; error?: string }>;
}) {
  const params = await searchParams;
  const jar = await cookies();
  const workspaceMode = displayMode(jar.get(WORKSPACE_MODE_COOKIE)?.value);
  const crLabel = changeRequestLabel(workspaceMode);
  const active = params.tab === "resolved" ? "resolved" : "candidates";

  try {
    const { actor, repo } = await getContext();
    const proposedDesk = deskSnapshot().proposals.filter((proposal) => proposal.status === "proposed").length;
    const liveProposed = actor ? (await repo.listUnits(actor, "proposed")).length : 0;
    const reviewCount = proposedDesk + liveProposed;
    const candidates = sampleTriageCandidates();
    const candidateCount = candidates.length + captureQueue().length;
    const resolvedCount = sampleResolvedCount();

    let liveEvidence = null;
    if (actor) {
      const units = await repo.listUnits(actor, "proposed");
      const withExcerpt = units.find((unit) => unit.sourceExcerpt);
      if (withExcerpt) {
        const transcript = await repo.getTranscript(withExcerpt.transcriptId);
        if (transcript && canReadTranscript(actor, transcript)) {
          liveEvidence = evidenceQuoteFromTranscript(transcript.normalizedText, {
            needle: withExcerpt.sourceExcerpt,
          });
        } else if (withExcerpt.sourceExcerpt) {
          liveEvidence = {
            quote: withExcerpt.sourceExcerpt.slice(0, 160),
            timestamp: null as string | null,
          };
        }
      }
    }

    const readyCount = candidates.filter((row) => row.bucket === "ready").length;

    return (
      <main className="tri-page">
        <PageHeader
          title={active === "resolved" ? "Resolved" : "Candidates"}
          actions={
            active === "candidates" ? (
              <Button href="/triage/reviews">Send {readyCount} ready to review</Button>
            ) : undefined
          }
        />
        <TriageTabs
          active={active}
          candidateCount={candidateCount}
          reviewCount={reviewCount}
          resolvedCount={resolvedCount}
        />

        {active === "resolved" ? (
          <ResolvedList />
        ) : (
          <CandidatesPanel selectedId={params.c} liveEvidence={liveEvidence} crLabel={crLabel} />
        )}
      </main>
    );
  } catch {
    return (
      <main className="tri-page">
        <PageHeader title="Triage & conflicts" description="Resolve conflicts before units become governed." />
        <ErrorState title="Triage could not load" retryHref="/triage">
          <p>
            <Link href="/triage">Retry</Link> or return to <Link href="/capture">Capture</Link>.
          </p>
        </ErrorState>
      </main>
    );
  }
}
