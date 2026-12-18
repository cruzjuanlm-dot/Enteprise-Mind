import Link from "next/link";
import { EmptyState, List, ListGroup, ListRow, StatusIcon } from "@/components/v2";
import type { UnitListItem } from "@/lib/domain";
import type { DeskProposal } from "@/lib/desk/types";
import { UNIT_LABEL } from "@/lib/present";
import {
  countReviewed,
  defaultReviewedIds,
  sampleReviewChangeRequests,
  type ReviewCr,
} from "@/lib/v2/review-fixtures";
import { changeRequestLabel } from "@/lib/v2/workspace-mode";

export function ReviewsPanel({
  units,
  deskProposals,
  projectName,
  crLabel,
  state,
  pendingExtraction,
}: {
  units: UnitListItem[];
  deskProposals: DeskProposal[];
  selectedUnitId?: string | null;
  selectedProposalId?: string | null;
  projectName: (projectId: string | null) => string | null;
  canReviewSelected?: boolean;
  crLabel: ReturnType<typeof changeRequestLabel>;
  state: "proposed" | "rejected";
  pendingExtraction: boolean;
}) {
  const crs = sampleReviewChangeRequests();

  return (
    <div className="rev-list-page">
      <List>
        <ListGroup title={`Open ${crLabel.toLowerCase()}s`} count={crs.length}>
          {crs.map((cr) => (
            <CrRow key={cr.id} cr={cr} crLabel={crLabel} />
          ))}
        </ListGroup>

        {units.length > 0 ? (
          <ListGroup title="Live units" count={units.length}>
            {units.map((unit) => (
              <ListRow
                key={unit.id}
                href={`/triage/reviews/CR-42?tab=overview&unit=${encodeURIComponent(unit.id)}`}
                className="rev-list-row"
              >
                <StatusIcon status="Proposed" />
                <span className="rev-list-id mono">{unit.id.slice(0, 12)}</span>
                <span className="rev-list-title">{unit.title}</span>
                <span className="rev-sp" />
                <span className="rev-muted rev-sm">
                  {UNIT_LABEL[unit.unitType]} · {projectName(unit.projectId) ?? "Unassigned"}
                </span>
              </ListRow>
            ))}
          </ListGroup>
        ) : null}

        {deskProposals.length > 0 ? (
          <ListGroup title="Desk proposals" count={deskProposals.length}>
            {deskProposals.map((proposal) => (
              <ListRow
                key={proposal.id}
                href={`/triage/reviews/CR-42?tab=overview&proposal=${encodeURIComponent(proposal.id)}`}
                className="rev-list-row"
              >
                <StatusIcon status="Proposed" />
                <span className="rev-list-id mono">desk</span>
                <span className="rev-list-title">{proposal.title}</span>
                <span className="rev-sp" />
                <span className="rev-muted rev-sm">Kilnwatch compile</span>
              </ListRow>
            ))}
          </ListGroup>
        ) : null}
      </List>

      {pendingExtraction ? (
        <p className="v2-notice" data-tone="warning" role="status">
          Extraction is still running. This page checks again until the job is ready for review.
        </p>
      ) : null}

      {units.length === 0 && deskProposals.length === 0 && state === "rejected" ? (
        <EmptyState title={`No ${state} units yet`}>
          <p>Rejected proposals stay out of shared context.</p>
        </EmptyState>
      ) : null}

      {units.length === 0 && deskProposals.length === 0 ? (
        <p className="rev-fixture-note">
          Sample Hearthline queue · <Link href="/login">Sign in</Link> to review live units, or{" "}
          <Link href="/capture">start capture</Link>.
        </p>
      ) : null}
    </div>
  );
}

function CrRow({ cr, crLabel }: { cr: ReviewCr; crLabel: string }) {
  const reviewed = countReviewed(
    cr.files.map((file) => file.id),
    defaultReviewedIds(cr),
  );
  const checksOk = cr.checks.every((check) => check.ok);

  return (
    <ListRow href={`/triage/reviews/${encodeURIComponent(cr.shortId)}`} className="rev-list-row">
      <StatusIcon status={cr.status === "Open" ? "Proposed" : "Confirmed"} />
      <span className="rev-list-id mono">{cr.shortId}</span>
      <span className="rev-list-main">
        <span className="rev-list-title">{cr.title}</span>
        <span className="rev-list-sub rev-muted">
          {cr.files.length} files · {reviewed} reviewed · {crLabel}
        </span>
      </span>
      <span className="rev-sp" />
      <span className={`rev-checks${checksOk ? " is-ok" : ""}`}>
        {checksOk ? "Checks pass" : "Checks"}
      </span>
    </ListRow>
  );
}
