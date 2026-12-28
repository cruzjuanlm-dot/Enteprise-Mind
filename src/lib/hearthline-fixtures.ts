export type SampleStatus = "Confirmed" | "Proposed" | "Rejected" | "Superseded" | "Unresolved";

export type SampleItem = {
  id: string;
  title: string;
  type: "DEC" | "REQ" | "ARC" | "DS" | "BR" | "WF" | "OQ";
  status: SampleStatus;
  project: string;
  projectId: string;
  department: string;
  meeting: string;
  meetingDate: string;
  sourceId: string;
  sourceFile: string;
  statement: string;
};

const BOOKING_SOURCE = "SHA-256:aaeaa2d6edf82df89e62c511af2c706b8deea457ae69b2fec2f3baac348325b2";
const PRICING_SOURCE = "SHA-256:30cc7eb9d4b0af5a5142d2b157ee4e07bc627ffab1f340173eb8e68cfec525b2";

export const SAMPLE_ITEMS: SampleItem[] = [
  {
    id: "HRT-BKG-aaeaa2d6-DEC-01",
    title: "Booking API is versioned in the URL",
    type: "DEC",
    status: "Confirmed",
    project: "Booking API",
    projectId: "HRT-BKG",
    department: "Platform Engineering",
    meeting: "Booking API design review",
    meetingDate: "2026-11-20",
    sourceId: BOOKING_SOURCE,
    sourceFile: "Raw Transcripts/Processed/Booking API Design Review.vtt",
    statement: "The Booking API is versioned in the URL path (for example /v1/). Breaking changes ship under a new version.",
  },
  {
    id: "HRT-BKG-aaeaa2d6-REQ-01",
    title: "Reservations expire after fifteen minutes",
    type: "REQ",
    status: "Confirmed",
    project: "Booking API",
    projectId: "HRT-BKG",
    department: "Platform Engineering",
    meeting: "Booking API design review",
    meetingDate: "2026-11-20",
    sourceId: BOOKING_SOURCE,
    sourceFile: "Raw Transcripts/Processed/Booking API Design Review.vtt",
    statement: "A reservation that is not confirmed within fifteen minutes is released automatically.",
  },
  {
    id: "HRT-BKG-aaeaa2d6-REQ-02",
    title: "Partner rate limit",
    type: "REQ",
    status: "Proposed",
    project: "Booking API",
    projectId: "HRT-BKG",
    department: "Platform Engineering",
    meeting: "Booking API design review",
    meetingDate: "2026-11-20",
    sourceId: BOOKING_SOURCE,
    sourceFile: "Raw Transcripts/Processed/Booking API Design Review.vtt",
    statement: "Each partner is limited to sixty requests per minute.",
  },
  {
    id: "HRT-BKG-aaeaa2d6-OQ-01",
    title: "Who owns partner key rotation policy",
    type: "OQ",
    status: "Unresolved",
    project: "Booking API",
    projectId: "HRT-BKG",
    department: "Platform Engineering",
    meeting: "Booking API design review",
    meetingDate: "2026-11-20",
    sourceId: BOOKING_SOURCE,
    sourceFile: "Raw Transcripts/Processed/Booking API Design Review.vtt",
    statement: "A platform owner will propose a partner key rotation policy next sprint.",
  },
  {
    id: "HRT-PRC-30cc7eb9-DEC-01",
    title: "Promotions do not stack with partner discounts",
    type: "DEC",
    status: "Confirmed",
    project: "Pricing Rules",
    projectId: "HRT-PRC",
    department: "Finance",
    meeting: "Pricing rules workshop",
    meetingDate: "2026-11-18",
    sourceId: PRICING_SOURCE,
    sourceFile: "Raw Transcripts/Processed/Pricing Rules Workshop.vtt",
    statement: "Promotions never stack with partner discounts. The larger discount wins.",
  },
  {
    id: "HRT-PRC-30cc7eb9-REQ-01",
    title: "Quotes explain the price",
    type: "REQ",
    status: "Confirmed",
    project: "Pricing Rules",
    projectId: "HRT-PRC",
    department: "Finance",
    meeting: "Pricing rules workshop",
    meetingDate: "2026-11-18",
    sourceId: PRICING_SOURCE,
    sourceFile: "Raw Transcripts/Processed/Pricing Rules Workshop.vtt",
    statement: "Every quote shows the pricing rule that produced the price.",
  },
];

export const SAMPLE_MEETINGS = [
  {
    id: "meeting.booking-api-design-review",
    title: "Booking API design review",
    projectId: "HRT-BKG",
    startsAt: "2026-11-20",
    department: "Platform Engineering",
  },
  {
    id: "meeting.pricing-rules-workshop",
    title: "Pricing rules workshop",
    projectId: "HRT-PRC",
    startsAt: "2026-11-18",
    department: "Finance",
  },
] as const;

export const KILNWATCH_CONVERSATIONAL_TITLE = "Kilnwatch firing-curve standup";

/** Unlabeled Hearthline Instruments / Kilnwatch dialogue. Noise lines must not become units. */
export const KILNWATCH_CONVERSATIONAL_TRANSCRIPT = `[00:00:04] Mira Chen (Calibration owner): Good morning. Can you hear me?
[00:00:11] Jonah Hale (Catalog editor): Yeah, sounds good. How was your weekend?
[00:00:18] Mira Chen (Calibration owner): Fine, thanks. We decided to keep firing recordings out of the Kilnwatch teaching release.
[00:00:31] Jonah Hale (Catalog editor): Agreed — we'll standardize on the curve sheet as the Kilnwatch record.
[00:00:40] Priya Shah (Studio lead): I'll publish the bench checklist before the teaching day.
[00:00:48] Mira Chen (Calibration owner): Can you note the Studio Portal handoff on the release card?
[00:00:55] Jonah Hale (Catalog editor): The teaching release must support offline reading of the firing curve table.
[00:01:04] Priya Shah (Studio lead): Promotions never stack with partner discounts on Hearthline quotes.
[00:01:12] Mira Chen (Calibration owner): A reservation hold must not exceed fifteen minutes.
[00:01:20] Jonah Hale (Catalog editor): Does the studio sheet name the peak temperature?
[00:01:28] Priya Shah (Studio lead): We still need to figure out who owns partner key rotation.
[00:01:36] Mira Chen (Calibration owner): We're blocked on the kiln ledger export until the schema lands.
[00:01:44] Jonah Hale (Catalog editor): Maybe we could try a darker glaze. I think it might look nicer.
[00:01:52] Priya Shah (Studio lead): canary-conversational-4419 the kiln hummed and nobody made a claim.`;

export const KILNWATCH_MIXED_TRANSCRIPT = `Decision: Keep the curve id as the Kilnwatch record
Owner: Catalog editor
Dependencies: none
Systems: Kiln Ledger
Acceptance: The teaching release names the curve id
Due: 2026-12-01
Approval: required
Details: The labeled block stays the source of this decision.

[00:02:10] Mira Chen (Calibration owner): We decided to keep the curve id as the Kilnwatch record.
[00:02:18] Priya Shah (Studio lead): I'll file the Monday sensor notes on Sensor firmware review.
[00:02:26] Jonah Hale (Catalog editor): Sounds good.`;

export const KILNWATCH_PLAIN_SPEAKER_TRANSCRIPT = `Catalog editor: Let's go with the firing curve table as the source of record.
Calibration owner: The next step is to publish the bench checklist by 2026-12-04.
Studio lead: The architecture is a disconnected glaze notebook beside Kiln Ledger.`;

export function itemsForMeeting(title: string): SampleItem[] {
  return SAMPLE_ITEMS.filter((item) => item.meeting === title);
}

export function captureQueue(): SampleItem[] {
  return SAMPLE_ITEMS.filter((item) => item.status === "Proposed" || item.status === "Unresolved");
}

export function statusTone(status: string): "amber" | "green" | "muted" | "danger" | "accent" {
  const value = status.toLowerCase();
  if (["proposed", "unresolved", "pending", "draft", "blocked", "overdue"].includes(value)) return "amber";
  if (["confirmed", "accepted", "active", "resolved", "done"].includes(value)) return "green";
  if (value === "joining" || value === "processing") return "amber";
  if (value === "in call") return "accent";
  if (["rejected", "revoked", "failed", "error", "superseded"].includes(value)) return value === "superseded" ? "muted" : "danger";
  if (value === "sample") return "accent";
  return "muted";
}
