"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/v2";
import {
  allFilesReviewed,
  approveChangesLabel,
  reviewedProgressText,
} from "@/lib/v2/review-fixtures";

export function ReviewActions({
  reviewed,
  total,
  canReviewSelected,
  selectedUnitId,
  deskProposalId,
  variant = "desktop",
  className = "",
}: {
  reviewed: number;
  total: number;
  canReviewSelected: boolean;
  selectedUnitId?: string | null;
  deskProposalId?: string | null;
  variant?: "desktop" | "mobile";
  className?: string;
}) {
  const progress = reviewedProgressText(reviewed, total);
  const approveLabel = approveChangesLabel(total);
  const complete = allFilesReviewed(reviewed, total);
  const progressPct = total > 0 ? Math.min(100, Math.round((reviewed / total) * 1000) / 10) : 0;

  const requestBtn = <Button type="button">Request changes</Button>;

  let approveBtn: ReactNode;
  if (selectedUnitId && canReviewSelected) {
    approveBtn = (
      <form action="/api/review" method="post" className="rev-action-form">
        <input type="hidden" name="unitId" value={selectedUnitId} />
        <input type="hidden" name="action" value="accept" />
        <Button type="submit" variant="primary">
          <CheckIcon />
          {approveLabel}
        </Button>
      </form>
    );
  } else if (deskProposalId && canReviewSelected) {
    approveBtn = (
      <form action="/api/desk/review" method="post" className="rev-action-form">
        <input type="hidden" name="proposalId" value={deskProposalId} />
        <button className="v2-btn v2-btn-primary" type="submit" name="action" value="approve">
          <span className="idle-label">
            <CheckIcon />
            {approveLabel}
          </span>
          <span className="busy-label">Approving</span>
        </button>
      </form>
    );
  } else if (!canReviewSelected && !selectedUnitId && !deskProposalId) {
    approveBtn = (
      <Button href="/login" variant="primary">
        <CheckIcon />
        {approveLabel}
      </Button>
    );
  } else {
    approveBtn = (
      <Button href="/triage/reviews" variant="primary">
        <CheckIcon />
        {approveLabel}
      </Button>
    );
  }

  if (variant === "mobile") {
    return (
      <div className={`rev-mact ${className}`.trim()}>
        {requestBtn}
        {approveBtn}
      </div>
    );
  }

  return (
    <div className={`rev-actions ${className}`.trim()}>
      <span className={`rev-prog${complete ? " is-complete" : ""}`} data-complete={complete || undefined}>
        <span className="rev-prog-bar" aria-hidden="true">
          <i style={{ width: `${progressPct}%` }} />
        </span>
        {progress}
      </span>
      {requestBtn}
      {approveBtn}
    </div>
  );
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3 8.5l3 3 7-7"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
