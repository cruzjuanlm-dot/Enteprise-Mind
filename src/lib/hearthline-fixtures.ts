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
