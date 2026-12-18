"use client";

import type { ReviewCr } from "@/lib/v2/review-fixtures";
import { DiffFileCard } from "./diff-file-card";
import { InShortPanel } from "./in-short-panel";

export function ReviewDiff({
  cr,
  reviewedIds,
  onToggleReviewed,
}: {
  cr: ReviewCr;
  reviewedIds: Set<string>;
  onToggleReviewed: (fileId: string, next: boolean) => void;
}) {
  const ordered = [...cr.files].sort((a, b) => {
    const aReviewed = reviewedIds.has(a.id) ? 1 : 0;
    const bReviewed = reviewedIds.has(b.id) ? 1 : 0;
    return aReviewed - bReviewed;
  });

  return (
    <div className="rev-diff">
      <InShortPanel cr={cr} compact className="rev-inshort-mobile" />
      <div className="rev-diff-main">
        <div className="rev-diff-toolbar">
          <span className="rev-pill is-ol">
            Changes <span className="rev-muted">{cr.files.length}</span>
          </span>
          <span className="rev-pill">
            Sources <span className="rev-muted">1</span>
          </span>
          <span className="rev-sp" />
          <span className="rev-pill">Unreviewed first</span>
        </div>
        {ordered.map((file) => (
          <DiffFileCard
            key={file.id}
            file={file}
            reviewed={reviewedIds.has(file.id)}
            open={Boolean(file.lines.length) && (!reviewedIds.has(file.id) || file.lines.length <= 10)}
            onToggleReviewed={onToggleReviewed}
          />
        ))}
      </div>
      <InShortPanel cr={cr} className="rev-inshort-desktop" />
    </div>
  );
}
