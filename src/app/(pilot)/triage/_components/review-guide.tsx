"use client";

import { useState } from "react";
import { Button, HeardQuote } from "@/components/v2";
import { filesForStep, type ReviewCr } from "@/lib/v2/review-fixtures";
import { DiffFileCard } from "./diff-file-card";

export function ReviewGuide({
  cr,
  reviewedIds,
  onToggleReviewed,
}: {
  cr: ReviewCr;
  reviewedIds: Set<string>;
  onToggleReviewed: (fileId: string, next: boolean) => void;
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const steps = cr.steps;
  const step = steps[stepIndex] ?? steps[0];
  if (!step) {
    return <p className="rev-muted">No guide steps for this change request.</p>;
  }
  const stepFiles = filesForStep(cr, step);

  return (
    <div className="rev-guide">
      <aside className="rev-guide-nav" aria-label="Guide steps">
        <div className="rev-guide-nav-h">
          {steps.length} steps · read in order
        </div>
        {steps.map((entry, index) => (
          <button
            key={entry.id}
            type="button"
            className={`rev-guide-step${index === stepIndex ? " is-on" : ""}`}
            onClick={() => setStepIndex(index)}
          >
            <span className="rev-kbd">{index + 1}</span>
            <span>
              <span className="rev-guide-step-title">{entry.title}</span>
              <span className="rev-muted rev-sm">{entry.meta}</span>
            </span>
          </button>
        ))}
      </aside>

      <div className="rev-guide-main">
        <div className="rev-muted rev-sm rev-b5">
          Step {stepIndex + 1} of {steps.length}
        </div>
        <h2 className="rev-guide-title">{step.title}</h2>
        <p className="rev-guide-summary">{step.summary}</p>
        {step.quote ? <HeardQuote quote={`“${step.quote.text}”`} meta={step.quote.meta} /> : null}
        {stepFiles.map((file) => (
          <DiffFileCard
            key={file.id}
            file={file}
            reviewed={reviewedIds.has(file.id)}
            open={Boolean(file.lines.length)}
            onToggleReviewed={onToggleReviewed}
          />
        ))}
        <div className="rev-guide-next">
          <span className="rev-sp" />
          {stepIndex < steps.length - 1 ? (
            <Button type="button" onClick={() => setStepIndex((value) => value + 1)}>
              Next step
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M3 8h10M9 4l4 4-4 4"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
