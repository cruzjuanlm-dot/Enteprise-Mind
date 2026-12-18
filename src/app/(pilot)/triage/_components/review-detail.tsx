"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { PageHeader } from "@/components/v2";
import {
  countReviewed,
  defaultReviewedIds,
  type ReviewCr,
} from "@/lib/v2/review-fixtures";
import { ReviewActions } from "./review-actions";
import { ReviewDiff } from "./review-diff";
import { ReviewGuide } from "./review-guide";
import { ReviewOverview } from "./review-overview";

export type ReviewTab = "overview" | "guide" | "diff";

export function ReviewDetail({
  cr,
  tab,
  crLabel,
  canReviewSelected,
  selectedUnitId,
  deskProposalId,
}: {
  cr: ReviewCr;
  tab: ReviewTab;
  crLabel: string;
  canReviewSelected: boolean;
  selectedUnitId?: string | null;
  deskProposalId?: string | null;
}) {
  const [reviewedIds, setReviewedIds] = useState(() => new Set(defaultReviewedIds(cr)));

  const fileIds = useMemo(() => cr.files.map((file) => file.id), [cr.files]);
  const reviewed = countReviewed(fileIds, reviewedIds);
  const total = fileIds.length;

  const onToggleReviewed = useCallback((fileId: string, next: boolean) => {
    setReviewedIds((prev) => {
      const copy = new Set(prev);
      if (next) copy.add(fileId);
      else copy.delete(fileId);
      return copy;
    });
  }, []);

  const base = `/triage/reviews/${encodeURIComponent(cr.shortId)}`;
  const tabs = [
    { id: "overview", label: "Overview", href: `${base}?tab=overview`, active: tab === "overview" },
    { id: "guide", label: "Guide", href: `${base}?tab=guide`, active: tab === "guide" },
    { id: "diff", label: "Diff", href: `${base}?tab=diff`, active: tab === "diff" },
  ];

  const actions = (
    <ReviewActions
      reviewed={reviewed}
      total={total}
      canReviewSelected={canReviewSelected}
      selectedUnitId={selectedUnitId}
      deskProposalId={deskProposalId}
    />
  );

  return (
    <div className="rev-detail">
      <PageHeader
        title={
          <>
            <span className="rev-crumb-id">{cr.shortId}</span> {cr.title}{" "}
            <span className="rev-add mono">+{cr.plus}</span>{" "}
            <span className="rev-del mono">−{cr.minus}</span>
          </>
        }
        tabs={tabs}
        viewBar={
          <>
            <span className="rev-sp" />
            <div className="rev-actions-desktop">{actions}</div>
            <span className="rev-m-progress rev-muted rev-sm">
              {reviewed} / {total}
            </span>
          </>
        }
      />
      <p className="rev-sr-only">
        {crLabel} {cr.shortId}
      </p>

      <div className="rev-body">
        {tab === "overview" ? <ReviewOverview cr={cr} /> : null}
        {tab === "guide" ? (
          <ReviewGuide cr={cr} reviewedIds={reviewedIds} onToggleReviewed={onToggleReviewed} />
        ) : null}
        {tab === "diff" ? (
          <ReviewDiff cr={cr} reviewedIds={reviewedIds} onToggleReviewed={onToggleReviewed} />
        ) : null}
      </div>

      <ReviewActions
        reviewed={reviewed}
        total={total}
        canReviewSelected={canReviewSelected}
        selectedUnitId={selectedUnitId}
        deskProposalId={deskProposalId}
        variant="mobile"
        className="rev-mact-bar"
      />

      <p className="rev-fixture-note">
        Sample Hearthline {crLabel.toLowerCase()} ·{" "}
        <Link href="/triage/reviews">Back to reviews</Link>
      </p>
    </div>
  );
}
