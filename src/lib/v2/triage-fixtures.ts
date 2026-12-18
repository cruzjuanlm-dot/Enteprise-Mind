import { SAMPLE_ITEMS, type SampleItem } from "@/lib/hearthline-fixtures";
import type { EvidenceQuote } from "./evidence-quote";

export { sampleResolvedCount, sampleResolvedItems } from "./resolved-fixtures";

export type TriageBucket = "conflicts" | "validation" | "ready" | "resolved";

export type TriageCandidate = {
  id: string;
  type: SampleItem["type"];
  title: string;
  bucket: TriageBucket;
  note?: string;
  item: SampleItem;
};

export type TriageFinding = {
  kind: "Contradiction" | "Overlap" | "Validation";
  summary: string;
  whereItBreaks: string;
  existing: {
    id: string;
    status: string;
    title: string;
    titleHighlight: { del?: string; add?: string };
    body: string;
    owner: string;
    systems: string[];
    commit: string;
  };
  candidate: {
    id: string;
    status: string;
    title: string;
    titleHighlight: { del?: string; add?: string };
    body: string;
    owner: string;
    systems: string[];
    evidence: EvidenceQuote & { hash: string };
  };
  quoteNote: string;
  checks: { label: string; ok: boolean }[];
};

/** Group Hearthline sample items into Candidates buckets for the triage UI. */
export function sampleTriageCandidates(): TriageCandidate[] {
  const proposed = SAMPLE_ITEMS.find((item) => item.id.includes("REQ-02"));
  const openQ = SAMPLE_ITEMS.find((item) => item.type === "OQ");
  const confirmed = SAMPLE_ITEMS.filter((item) => item.status === "Confirmed");

  const rows: TriageCandidate[] = [];
  if (proposed) {
    rows.push({
      id: proposed.id,
      type: proposed.type,
      title: proposed.title,
      bucket: "conflicts",
      note: "Contradicts HRT-BKG-aaeaa2d6-REQ-01 pacing",
      item: proposed,
    });
  }
  if (openQ) {
    rows.push({
      id: openQ.id,
      type: openQ.type,
      title: openQ.title,
      bucket: "conflicts",
      note: "Needs an owner before confirm",
      item: openQ,
    });
  }
  for (const item of confirmed.slice(0, 3)) {
    rows.push({
      id: `${item.id}-val`,
      type: item.type,
      title: item.title,
      bucket: "validation",
      note: item.type === "DEC" ? "owner does not resolve" : "systems_touched: review-queue",
      item,
    });
  }
  for (const item of confirmed) {
    rows.push({
      id: `${item.id}-ready`,
      type: item.type,
      title: item.title,
      bucket: "ready",
      item,
    });
  }
  return rows;
}

export function sampleTriageFinding(): TriageFinding {
  return {
    kind: "Contradiction",
    summary: "The candidate raises the partner rate above a confirmed booking rule.",
    whereItBreaks: "HRT-BKG-aaeaa2d6-REQ-01",
    existing: {
      id: "HRT-BKG-aaeaa2d6-REQ-01",
      status: "Confirmed",
      title: "Reservations expire after fifteen minutes",
      titleHighlight: { del: "fifteen" },
      body: "A reservation that is not confirmed within fifteen minutes is released automatically.",
      owner: "Platform lead",
      systems: ["booking-api", "partner-gateway"],
      commit: "a41c9e2 · Booking API · Nov 12",
    },
    candidate: {
      id: "HRT-BKG-aaeaa2d6-REQ-02",
      status: "Proposed",
      title: "Partner rate limit",
      titleHighlight: { add: "sixty" },
      body: "Each partner is limited to sixty requests per minute.",
      owner: "Platform lead",
      systems: ["booking-api", "partner-gateway"],
      evidence: {
        quote: "We can hold partners at sixty requests a minute once the gateway is warm.",
        timestamp: "00:18:42",
        hash: "aaeaa2d6",
      },
    },
    quoteNote: "extractor quote · only the short quote is shown",
    checks: [
      { label: "Schema and 13 core fields", ok: true },
      { label: "ID pattern and contiguous seq", ok: true },
      { label: "owner resolves in ontology", ok: true },
      { label: "systems_touched resolve", ok: true },
      { label: "supersedes target exists", ok: true },
      { label: "SHA-256 not a duplicate", ok: true },
    ],
  };
}

export function sampleReviewDiffUnits() {
  return [
    {
      path: "projects/hrt-bkg/units/HRT-BKG-aaeaa2d6-REQ-02.md",
      meta: "new · proposed",
      plus: 9,
      minus: 0,
      reviewed: true,
      lines: [
        { kind: "add" as const, n: 1, text: "---" },
        { kind: "add" as const, n: 2, text: "id: HRT-BKG-aaeaa2d6-REQ-02" },
        { kind: "add" as const, n: 3, text: "type: REQ" },
        { kind: "add" as const, n: 4, text: "status: Proposed" },
        { kind: "add" as const, n: 5, text: "title: Partner rate limit" },
        { kind: "add" as const, n: 6, text: "owner: platform-lead" },
        { kind: "add" as const, n: 7, text: "systems_touched: [booking-api, partner-gateway]" },
        { kind: "add" as const, n: 8, text: "---" },
        { kind: "add" as const, n: 9, text: "Each partner is limited to sixty requests per minute." },
      ],
    },
    {
      path: "projects/hrt-bkg/units/HRT-BKG-aaeaa2d6-OQ-01.md",
      meta: "new · unresolved",
      plus: 7,
      minus: 0,
      reviewed: true,
      lines: [
        { kind: "add" as const, n: 1, text: "---" },
        { kind: "add" as const, n: 2, text: "id: HRT-BKG-aaeaa2d6-OQ-01" },
        { kind: "add" as const, n: 3, text: "type: OQ" },
        { kind: "add" as const, n: 4, text: "status: Unresolved" },
        { kind: "add" as const, n: 5, text: "title: Who owns partner key rotation policy" },
        { kind: "add" as const, n: 6, text: "---" },
        { kind: "add" as const, n: 7, text: "A platform owner will propose a partner key rotation policy next sprint." },
      ],
    },
    {
      path: "projects/hrt-prc/units/HRT-PRC-30cc7eb9-DEC-01.md",
      meta: "status change",
      plus: 1,
      minus: 1,
      reviewed: false,
      lines: [
        { kind: "fold" as const, n: 0, text: "3 unchanged lines" },
        { kind: "del" as const, n: 4, text: "status: Confirmed" },
        { kind: "add" as const, n: 4, text: "status: Superseded" },
        { kind: "ctx" as const, n: 5, text: "title: Promotions do not stack with partner discounts" },
        { kind: "fold" as const, n: 0, text: "11 unchanged lines" },
      ],
    },
  ];
}
