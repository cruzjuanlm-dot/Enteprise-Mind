/**
 * Screen-only Resolved history (flag F2).
 * Fictional Hearthline / Kilnwatch rows — no stored resolved history yet.
 */

export type ResolvedOutcome = "Confirmed" | "Replaced" | "Rejected" | "Unresolved";

export type ResolvedItem = {
  id: string;
  what: string;
  unit: string;
  why: string;
  outcome: ResolvedOutcome;
  when: string;
  whenSort: string;
};

export type ResolvedFilter = "all" | "Confirmed" | "Replaced" | "Rejected" | "Unresolved";

export function sampleResolvedItems(): ResolvedItem[] {
  return [
    {
      id: "res.hrt-bkg-req-01",
      what: "Reservation hold window",
      unit: "REQ-01 → REQ-02",
      why: "Partner gateway warm path raises capacity",
      outcome: "Replaced",
      when: "Today, 9:14",
      whenSort: "2026-12-18T09:14:00Z",
    },
    {
      id: "res.hrt-bkg-dec-01",
      what: "Booking API versioned in the URL",
      unit: "DEC-01",
      why: "Accepted as heard",
      outcome: "Confirmed",
      when: "Today, 9:14",
      whenSort: "2026-12-18T09:14:00Z",
    },
    {
      id: "res.hrt-prc-dec-01",
      what: "Promotions do not stack with partner discounts",
      unit: "DEC-01",
      why: "Parked until next pricing cycle",
      outcome: "Rejected",
      when: "Yesterday",
      whenSort: "2026-12-17T16:00:00Z",
    },
    {
      id: "res.hrt-bkg-oq-01",
      what: "Who owns partner key rotation policy",
      unit: "OQ-01",
      why: "Waiting on platform lead",
      outcome: "Unresolved",
      when: "Yesterday",
      whenSort: "2026-12-17T15:20:00Z",
    },
    {
      id: "res.kw-wf-01",
      what: "Kilnwatch hold-point naming",
      unit: "WF-01",
      why: "kiln-hold is now an alias of hold-point",
      outcome: "Confirmed",
      when: "Dec 10",
      whenSort: "2026-12-10T12:00:00Z",
    },
    {
      id: "res.kw-req-01",
      what: "Sensor firmware review owner",
      unit: "REQ-01",
      why: "Accepted as heard",
      outcome: "Confirmed",
      when: "Dec 10",
      whenSort: "2026-12-10T11:40:00Z",
    },
  ];
}

/** Sidebar / TriageTabs count — same source as the Resolved list. */
export function sampleResolvedCount(): number {
  return sampleResolvedItems().length;
}

export function filterResolvedItems(items: ResolvedItem[], filter: ResolvedFilter): ResolvedItem[] {
  if (filter === "all") return items;
  return items.filter((item) => item.outcome === filter);
}
