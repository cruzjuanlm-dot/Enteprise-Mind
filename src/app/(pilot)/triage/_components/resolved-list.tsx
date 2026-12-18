"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { List, ListColumns, ListRow, StatusIcon } from "@/components/v2";
import {
  filterResolvedItems,
  sampleResolvedItems,
  type ResolvedFilter,
  type ResolvedItem,
  type ResolvedOutcome,
} from "@/lib/v2/resolved-fixtures";

const FILTERS: { id: ResolvedFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "Confirmed", label: "Confirmed" },
  { id: "Replaced", label: "Replaced" },
  { id: "Rejected", label: "Rejected" },
];

function outcomeIcon(outcome: ResolvedOutcome): string {
  if (outcome === "Replaced") return "Superseded";
  return outcome;
}

function ResolvedRow({ item }: { item: ResolvedItem }) {
  return (
    <ListRow className="tri-res-list-row">
      <StatusIcon status={outcomeIcon(item.outcome)} />
      <div className="tri-res-mobile">
        <span className="tri-res-what">{item.what}</span>
        <span className="tri-mobile-sub">
          {item.unit} · {item.outcome} · {item.when}
        </span>
      </div>
      <span className="tri-res-unit">{item.unit}</span>
      <span className="tri-res-why">{item.why}</span>
      <span className="tri-res-outcome">{item.outcome}</span>
      <span className="tri-res-when">{item.when}</span>
    </ListRow>
  );
}

export function ResolvedList({ items }: { items?: ResolvedItem[] }) {
  const all = items ?? sampleResolvedItems();
  const [filter, setFilter] = useState<ResolvedFilter>("all");
  const filtered = useMemo(() => filterResolvedItems(all, filter), [all, filter]);

  return (
    <div className="tri-resolved">
      <div className="v2-vb" style={{ borderTop: "1px solid var(--border)" }}>
        <div className="tri-filter-pills" role="tablist" aria-label="Resolved filters">
          {FILTERS.map((pill) => (
            <button
              key={pill.id}
              type="button"
              role="tab"
              aria-selected={filter === pill.id}
              className={`tri-pill${filter === pill.id ? " is-on" : ""}`}
              onClick={() => setFilter(pill.id)}
            >
              {pill.label}
              {pill.id === "all" ? <span className="count">{all.length}</span> : null}
            </button>
          ))}
        </div>
        <span className="tri-pill" style={{ marginLeft: "auto" }} aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M2 4h12M4.5 8h7M7 12h2" />
          </svg>
          Filter
        </span>
      </div>

      <ListColumns className="tri-resolved-cols">
        <span style={{ width: 14 }} />
        <span style={{ width: 240 }}>What</span>
        <span style={{ width: 110 }}>Unit</span>
        <span style={{ flex: 1 }}>Why</span>
        <span style={{ width: 90 }}>Outcome</span>
        <span style={{ width: 90, textAlign: "right" }}>When</span>
      </ListColumns>

      <List>
        {filtered.map((item) => (
          <ResolvedRow key={item.id} item={item} />
        ))}
      </List>

      {filtered.length === 0 ? (
        <p className="v2-muted" style={{ padding: 16 }}>
          No resolved items for this filter. <Link href="/triage">Back to candidates</Link>
        </p>
      ) : null}

      <p className="v2-muted" style={{ padding: "8px 16px 16px", fontSize: 12 }}>
        Sample Hearthline / Kilnwatch history (flag F2 — resolved storage is not wired yet).
      </p>
    </div>
  );
}
