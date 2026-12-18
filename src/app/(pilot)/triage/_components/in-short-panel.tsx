import { HeardQuote } from "@/components/v2";
import type { ReviewCr } from "@/lib/v2/review-fixtures";

export function InShortPanel({
  cr,
  compact = false,
  className = "",
}: {
  cr: ReviewCr;
  /** Phone card above the file list. */
  compact?: boolean;
  className?: string;
}) {
  if (compact) {
    return (
      <div className={`rev-inshort-card ${className}`.trim()}>
        <BranchIcon />
        <div className="rev-inshort-card-body">
          <div className="rev-inshort-title">In short</div>
          <p>{cr.inShort.body}</p>
        </div>
      </div>
    );
  }

  return (
    <aside className={`rev-inshort ${className}`.trim()}>
      <div className="rev-inshort-h">
        <BranchIcon />
        <b>In short</b>
      </div>
      <div className="rev-inshort-body">
        <p>{cr.inShort.body}</p>
        {cr.inShort.beforeAfter.map((pair) => (
          <div key={pair.id} className="rev-ba">
            <div className="rev-ba-label">{pair.label}</div>
            <div className="rev-ba-grid">
              <div className="rev-ba-pane">
                <div className="rev-ba-k">Before</div>
                <p className="rev-ba-del">{pair.before}</p>
              </div>
              <div className="rev-ba-pane">
                <div className="rev-ba-k">After</div>
                <p className="rev-ba-add">{pair.after}</p>
              </div>
            </div>
          </div>
        ))}
        <HeardQuote quote={`“${cr.quote.text}”`} meta={cr.quote.meta} />
        <p className="rev-inshort-note">{cr.inShort.footnote}</p>
      </div>
      <div className="rev-inshort-foot">
        <span className="rev-chip mono">
          {cr.files.length} changes <span className="rev-add">+{cr.plus}</span>{" "}
          <span className="rev-del">−{cr.minus}</span>
        </span>
        <span className="rev-muted">
          Opened by {cr.openedBy} · {cr.openedAgo}
        </span>
      </div>
    </aside>
  );
}

function BranchIcon() {
  return (
    <span className="rev-inshort-ic" aria-hidden="true">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
        <circle cx="4" cy="3.5" r="1.6" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="4" cy="12.5" r="1.6" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="12" cy="12.5" r="1.6" stroke="currentColor" strokeWidth="1.4" />
        <path
          d="M4 5.1v5.8M12 10.9V6.5a2 2 0 0 0-2-2H7.5M9 3l-1.5 1.5L9 6"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
