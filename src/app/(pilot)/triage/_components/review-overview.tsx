import { DetailLayout, HeardQuote, StatusIcon } from "@/components/v2";
import type { PropertyGroup } from "@/components/v2/properties-panel";
import type { ReviewCr } from "@/lib/v2/review-fixtures";

export function ReviewOverview({ cr }: { cr: ReviewCr }) {
  const properties: PropertyGroup[] = [
    {
      id: "props",
      label: "Properties",
      rows: [
        {
          label: "Status",
          value: (
            <span className="rev-prop-v">
              <StatusIcon status="Proposed" kind="Proposed" title={cr.status} />
              {cr.status}
            </span>
          ),
        },
        {
          label: "Reviewer",
          value: (
            <span className="rev-prop-v">
              <span className="rev-av" aria-hidden="true">
                {initials(cr.reviewer)}
              </span>
              {cr.reviewer}
            </span>
          ),
        },
        {
          label: "Project",
          value: cr.project,
        },
        {
          label: "Source",
          value: cr.source,
        },
      ],
    },
    {
      id: "checks",
      label: "Checks",
      rows: cr.checks.map((check) => ({
        label: check.label,
        value: (
          <span className="rev-prop-v">
            <StatusIcon status="Done" kind="Done" title={check.value} />
            {check.value}
          </span>
        ),
      })),
    },
    {
      id: "files",
      label: `${cr.files.length} files changed`,
      rows: cr.fileGroups.map((group) => ({
        label: group.label,
        value: group.value,
      })),
    },
  ];

  const chips = (
    <>
      <span className="v2-chip">
        <StatusIcon status="Proposed" kind="Proposed" /> {cr.status}
      </span>
      <span className="v2-chip">{cr.reviewer}</span>
      <span className="v2-chip">{cr.project}</span>
    </>
  );

  return (
    <DetailLayout properties={properties} propertyChips={chips} className="rev-overview">
      <h1 className="rev-issue-title">{cr.title}</h1>
      <div className="rev-issue-meta">
        <span className="rev-av" aria-hidden="true">
          {initials(cr.openedBy)}
        </span>
        {cr.openedBy} · from {cr.source.split("·")[0]?.trim() ?? cr.source}, hash{" "}
        <span className="mono">{cr.sourceHash}</span>
      </div>
      <div className="rev-desc">
        <p>{cr.summary}</p>
        <HeardQuote quote={`“${cr.quote.text}”`} meta={cr.quote.meta} />
        <p>{cr.summaryNote}</p>
      </div>

      <section className="rev-sec">
        <div className="rev-sh">
          Changes <span className="rev-muted">{cr.changes.length + cr.moreChanges}</span>
        </div>
        <div className="rev-changes">
          {cr.changes.map((row) => (
            <div key={row.id} className="rev-change-row">
              <StatusIcon status={row.status} />
              <span className="rev-id">{row.id}</span>
              <span className="rev-change-title">{row.title}</span>
              <span className="rev-sp" />
              <span className="rev-muted rev-sm">{row.kind}</span>
            </div>
          ))}
          {cr.moreChanges > 0 ? (
            <div className="rev-more">+{cr.moreChanges} more changes</div>
          ) : null}
        </div>
      </section>

      <section className="rev-sec">
        <div className="rev-sh">Activity</div>
        <div className="rev-activity">
          {cr.activity.map((item) => (
            <div key={item.id} className="rev-ai">
              <span className="rev-ai-ic" aria-hidden="true">
                <ActivityIcon kind={item.kind} />
              </span>
              <span>
                {item.text} · {item.when}
              </span>
            </div>
          ))}
        </div>
      </section>
    </DetailLayout>
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0]!.slice(0, 1).toUpperCase();
  return `${parts[0]!.slice(0, 1)}${parts[parts.length - 1]!.slice(0, 1)}`.toUpperCase();
}

function ActivityIcon({ kind }: { kind: "opened" | "reviewer" | "progress" }) {
  if (kind === "opened") {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
        <path
          d="M8 11V3M5 6l3-3 3 3M3 13h10"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (kind === "reviewer") {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
        <circle cx="8" cy="5.5" r="2.7" stroke="currentColor" strokeWidth="1.4" />
        <path d="M2.8 14a5.2 5.2 0 0 1 10.4 0" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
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
