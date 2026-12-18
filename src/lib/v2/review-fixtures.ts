import { changeRequestLabel, type WorkspaceMode } from "@/lib/v2/workspace-mode";

/** Diff line kinds for Guide / Diff file cards. */
export type ReviewDiffLine =
  | { kind: "add" | "del" | "ctx"; oldN?: number; newN?: number; text: string }
  | { kind: "fold"; text: string };

export type ReviewFile = {
  id: string;
  name: string;
  folder: string;
  plus: number;
  minus: number;
  /** Fixture default Reviewed mark (client may override; not persisted — F8). */
  reviewed: boolean;
  lines: ReviewDiffLine[];
};

export type ReviewChangeStatus = "Proposed" | "Superseded" | "Unresolved" | "Confirmed";

export type ReviewChangeRow = {
  id: string;
  title: string;
  kind: "New" | "Replaced" | "Edited" | "Open";
  status: ReviewChangeStatus;
};

export type ReviewGuideStep = {
  id: string;
  title: string;
  summary: string;
  meta: string;
  fileIds: string[];
  quote?: { text: string; meta: string };
};

export type ReviewActivity = {
  id: string;
  text: string;
  when: string;
  kind: "opened" | "reviewer" | "progress";
};

export type ReviewBeforeAfter = {
  id: string;
  label: string;
  before: string;
  after: string;
};

export type ReviewCr = {
  id: string;
  /** Short id shown in lists and breadcrumbs, e.g. CR-42 */
  shortId: string;
  title: string;
  plus: number;
  minus: number;
  project: string;
  source: string;
  sourceHash: string;
  openedBy: string;
  openedAgo: string;
  reviewer: string;
  status: "Open" | "Approved";
  summary: string;
  summaryNote: string;
  quote: { text: string; meta: string };
  changes: ReviewChangeRow[];
  moreChanges: number;
  activity: ReviewActivity[];
  checks: { label: string; value: string; ok: boolean }[];
  fileGroups: { label: string; value: string }[];
  steps: ReviewGuideStep[];
  files: ReviewFile[];
  inShort: {
    body: string;
    beforeAfter: ReviewBeforeAfter[];
    footnote: string;
  };
};

const CR42_FILES: ReviewFile[] = [
  {
    id: "req-02",
    name: "HRT-BKG-aaeaa2d6-REQ-02.md",
    folder: "units/",
    plus: 9,
    minus: 0,
    reviewed: true,
    lines: [
      { kind: "add", newN: 1, text: "---" },
      { kind: "add", newN: 2, text: "id: HRT-BKG-aaeaa2d6-REQ-02" },
      { kind: "add", newN: 3, text: "type: REQ" },
      { kind: "add", newN: 4, text: "status: Proposed" },
      { kind: "add", newN: 5, text: "title: Partner rate limit" },
      { kind: "add", newN: 6, text: "owner: platform-lead" },
      { kind: "add", newN: 7, text: "systems_touched: [booking-api, partner-gateway]" },
      { kind: "add", newN: 8, text: "---" },
      { kind: "add", newN: 9, text: "Each partner is limited to sixty requests per minute." },
    ],
  },
  {
    id: "req-01",
    name: "HRT-BKG-aaeaa2d6-REQ-01.md",
    folder: "units/",
    plus: 1,
    minus: 1,
    reviewed: true,
    lines: [
      { kind: "fold", text: "4 unchanged lines" },
      { kind: "del", oldN: 12, text: "Partners share the default booking rate limit." },
      { kind: "add", newN: 12, text: "Partners use a dedicated sixty-request rate limit." },
      { kind: "ctx", oldN: 13, newN: 13, text: "Systems: booking-api, partner-gateway" },
    ],
  },
  {
    id: "oq-01",
    name: "HRT-BKG-aaeaa2d6-OQ-01.md",
    folder: "units/",
    plus: 7,
    minus: 0,
    reviewed: false,
    lines: [
      { kind: "add", newN: 1, text: "---" },
      { kind: "add", newN: 2, text: "id: HRT-BKG-aaeaa2d6-OQ-01" },
      { kind: "add", newN: 3, text: "type: OQ" },
      { kind: "add", newN: 4, text: "status: Unresolved" },
      { kind: "add", newN: 5, text: "title: Who owns partner key rotation policy" },
      { kind: "add", newN: 6, text: "---" },
      { kind: "add", newN: 7, text: "A platform owner will propose a partner key rotation policy next sprint." },
    ],
  },
  {
    id: "dec-01",
    name: "HRT-PRC-30cc7eb9-DEC-01.md",
    folder: "units/",
    plus: 1,
    minus: 1,
    reviewed: true,
    lines: [
      { kind: "fold", text: "3 unchanged lines" },
      { kind: "del", oldN: 4, text: "status: Confirmed" },
      { kind: "add", newN: 4, text: "status: Superseded" },
      { kind: "ctx", oldN: 5, newN: 5, text: "title: Promotions do not stack with partner discounts" },
    ],
  },
  {
    id: "des-01",
    name: "partner-gateway.md",
    folder: "systems/",
    plus: 2,
    minus: 1,
    reviewed: false,
    lines: [
      { kind: "fold", text: "5 unchanged lines" },
      { kind: "ctx", oldN: 6, newN: 6, text: "## Partner gateway" },
      { kind: "del", oldN: 7, text: "The gateway forwards partner calls without a dedicated limit." },
      { kind: "add", newN: 7, text: "The gateway enforces sixty requests per minute per partner." },
      { kind: "add", newN: 8, text: "Matches: HRT-BKG-aaeaa2d6-REQ-02" },
    ],
  },
  {
    id: "wf-01",
    name: "HRT-BKG-aaeaa2d6-WF-01.md",
    folder: "units/",
    plus: 6,
    minus: 0,
    reviewed: true,
    lines: [
      { kind: "add", newN: 1, text: "---" },
      { kind: "add", newN: 2, text: "id: HRT-BKG-aaeaa2d6-WF-01" },
      { kind: "add", newN: 3, text: "type: WF" },
      { kind: "add", newN: 4, text: "title: Partner limit checklist" },
      { kind: "add", newN: 5, text: "---" },
      { kind: "add", newN: 6, text: "Confirm the partner limit before opening a new partner key." },
    ],
  },
  {
    id: "req-03",
    name: "HRT-BKG-aaeaa2d6-REQ-03.md",
    folder: "units/",
    plus: 4,
    minus: 0,
    reviewed: true,
    lines: [
      { kind: "add", newN: 1, text: "---" },
      { kind: "add", newN: 2, text: "id: HRT-BKG-aaeaa2d6-REQ-03" },
      { kind: "add", newN: 3, text: "type: REQ" },
      { kind: "add", newN: 4, text: "title: Partner error codes stay stable" },
    ],
  },
  {
    id: "br-05",
    name: "HRT-BKG-aaeaa2d6-BR-05.md",
    folder: "units/",
    plus: 3,
    minus: 0,
    reviewed: true,
    lines: [
      { kind: "add", newN: 1, text: "---" },
      { kind: "add", newN: 2, text: "id: HRT-BKG-aaeaa2d6-BR-05" },
      { kind: "add", newN: 3, text: "title: Burst traffic still counts toward the partner limit" },
    ],
  },
  {
    id: "ds-01",
    name: "HRT-BKG-aaeaa2d6-DS-01.md",
    folder: "units/",
    plus: 2,
    minus: 0,
    reviewed: false,
    lines: [
      { kind: "add", newN: 1, text: "---" },
      { kind: "add", newN: 2, text: "title: Partner limit telemetry dashboard" },
    ],
  },
  {
    id: "dec-03",
    name: "HRT-BKG-aaeaa2d6-DEC-03.md",
    folder: "units/",
    plus: 3,
    minus: 0,
    reviewed: true,
    lines: [
      { kind: "add", newN: 1, text: "---" },
      { kind: "add", newN: 2, text: "id: HRT-BKG-aaeaa2d6-DEC-03" },
      { kind: "add", newN: 3, text: "title: Keep partner keys out of application config" },
    ],
  },
  {
    id: "lab-01",
    name: "labels.md",
    folder: "ontology/",
    plus: 2,
    minus: 2,
    reviewed: false,
    lines: [
      { kind: "del", oldN: 8, text: "- partner-default-limit" },
      { kind: "add", newN: 8, text: "- partner-rate-limit-60" },
      { kind: "del", oldN: 9, text: "- partner-shared-pool" },
      { kind: "add", newN: 9, text: "- partner-dedicated-pool" },
    ],
  },
];

const CR42: ReviewCr = {
  id: "CR-42",
  shortId: "CR-42",
  title: "Booking API · partner rate limit",
  plus: 40,
  minus: 5,
  project: "Booking API",
  source: "Booking API design review · Nov 12",
  sourceHash: "aaeaa2d6",
  openedBy: "Flux",
  openedAgo: "2 h ago",
  reviewer: "Platform steward",
  status: "Open",
  summary:
    "The Booking API design review proposes a dedicated partner rate limit of sixty requests per minute. The shared default limit is replaced. One open question remains about who owns partner key rotation.",
  summaryNote: "Approving confirms these 11 changes for everyone on the project. Nothing changes until then.",
  quote: {
    text: "Partners need their own sixty-per-minute limit so a noisy partner cannot starve booking.",
    meta: "Heard in Booking API design review · Platform lead · 14:18",
  },
  changes: [
    { id: "REQ-02", title: "Partner rate limit", kind: "New", status: "Proposed" },
    { id: "REQ-01", title: "Shared partner rate limit", kind: "Replaced", status: "Superseded" },
    { id: "DES-01", title: "Partner gateway enforces the limit", kind: "Edited", status: "Proposed" },
    { id: "OQ-01", title: "Who owns partner key rotation", kind: "Open", status: "Unresolved" },
  ],
  moreChanges: 7,
  activity: [
    {
      id: "a1",
      kind: "opened",
      text: "Flux opened this change request from Booking API design review",
      when: "2 h ago",
    },
    {
      id: "a2",
      kind: "reviewer",
      text: "Platform steward was requested as reviewer",
      when: "2 h ago",
    },
    {
      id: "a3",
      kind: "progress",
      text: "Platform steward marked 7 of 11 files reviewed",
      when: "10 min ago",
    },
  ],
  checks: [
    { label: "Standard", value: "All 11 pass", ok: true },
    { label: "Conflicts", value: "Resolved in triage", ok: true },
  ],
  fileGroups: [
    { label: "Requirements", value: "REQ-01, REQ-02, REQ-03" },
    { label: "Decisions", value: "DEC-01, DEC-03" },
    { label: "Other", value: "6 more" },
  ],
  steps: [
    {
      id: "s1",
      title: "Partner rate limit",
      summary:
        "The team agreed partners get a dedicated sixty-request limit so noisy partners cannot starve booking. REQ-02 is the new rule, and the shared default on REQ-01 is marked replaced.",
      meta: "REQ-02 replaces REQ-01 · 2 files",
      fileIds: ["req-02", "req-01"],
      quote: {
        text: "Partners need their own sixty-per-minute limit so a noisy partner cannot starve booking.",
        meta: "Heard in Booking API design review · Platform lead · 14:18",
      },
    },
    {
      id: "s2",
      title: "Gateway and systems",
      summary: "The partner gateway documents the dedicated limit and points at REQ-02.",
      meta: "DES-01 · partner-gateway.md · 1 file",
      fileIds: ["des-01"],
    },
    {
      id: "s3",
      title: "Checklist and labels",
      summary: "A checklist and ontology labels land with the new partner limit wording.",
      meta: "WF-01, REQ-03, labels · 3 files",
      fileIds: ["wf-01", "req-03", "lab-01"],
    },
    {
      id: "s4",
      title: "Still open",
      summary: "Key rotation ownership stays unresolved. Supporting decisions and telemetry stay in review.",
      meta: "OQ-01, DEC-03, BR-05, DS-01 · 5 files",
      fileIds: ["oq-01", "dec-03", "br-05", "ds-01", "dec-01"],
    },
  ],
  files: CR42_FILES,
  inShort: {
    body: "The partner rate limit drops from a shared default to sixty requests per minute per partner. The gateway documents the new limit. One question about key rotation stays open.",
    beforeAfter: [
      {
        id: "ba-rate",
        label: "Partner rate limit",
        before: "Partners share the default booking rate limit.",
        after: "Each partner is limited to sixty requests per minute.",
      },
      {
        id: "ba-gateway",
        label: "Partner gateway",
        before: "The gateway forwards partner calls without a dedicated limit.",
        after: "The gateway enforces sixty requests per minute per partner.",
      },
    ],
    footnote: "Approving confirms these 11 changes for everyone on the Booking API project.",
  },
};

function listOnlyCr(
  base: ReviewCr,
  patch: Pick<ReviewCr, "id" | "shortId" | "title" | "plus" | "minus" | "project" | "source" | "sourceHash" | "summary"> & {
    reviewedCount: number;
    fileCount: number;
  },
): ReviewCr {
  const files = CR42_FILES.slice(0, patch.fileCount).map((file, index) => ({
    ...file,
    id: `${patch.shortId.toLowerCase()}-${file.id}`,
    reviewed: index < patch.reviewedCount,
  }));
  return {
    ...base,
    ...patch,
    files,
    steps: [
      {
        id: `${patch.shortId}-s1`,
        title: patch.title,
        summary: patch.summary,
        meta: `${files.length} files`,
        fileIds: files.map((file) => file.id),
      },
    ],
    changes: base.changes.slice(0, Math.min(4, files.length)),
    moreChanges: Math.max(0, files.length - 4),
  };
}

const CR41 = listOnlyCr(CR42, {
  id: "CR-41",
  shortId: "CR-41",
  title: "Kilnwatch · sensor alert thresholds",
  plus: 12,
  minus: 3,
  project: "Kilnwatch",
  source: "Kilnwatch ops sync · Nov 10",
  sourceHash: "30cc7eb9",
  summary: "Kilnwatch proposes clearer sensor alert thresholds after the ops sync.",
  reviewedCount: 2,
  fileCount: 4,
});

const CR40 = listOnlyCr(CR42, {
  id: "CR-40",
  shortId: "CR-40",
  title: "Hearthline · reservation hold window",
  plus: 8,
  minus: 2,
  project: "Booking API",
  source: "Reservation design review · Nov 8",
  sourceHash: "b7c1a904",
  summary: "A shorter reservation hold window for partner bookings.",
  reviewedCount: 3,
  fileCount: 3,
});

const ALL: ReviewCr[] = [CR42, CR41, CR40];

/** Sample change requests for the Reviews list and detail tabs. */
export function sampleReviewChangeRequests(): ReviewCr[] {
  return ALL.map((cr) => structuredClone(cr));
}

export function sampleReviewCr(id: string): ReviewCr | null {
  const hit = ALL.find((cr) => cr.id.toLowerCase() === id.toLowerCase() || cr.shortId.toLowerCase() === id.toLowerCase());
  return hit ? structuredClone(hit) : null;
}

export function defaultReviewedIds(cr: ReviewCr): string[] {
  return cr.files.filter((file) => file.reviewed).map((file) => file.id);
}

export function countReviewed(fileIds: string[], reviewedIds: Iterable<string>): number {
  const set = reviewedIds instanceof Set ? reviewedIds : new Set(reviewedIds);
  return fileIds.filter((id) => set.has(id)).length;
}

/** Progress copy for the tab bar: "7 of 11 reviewed" or "All 11 files reviewed". */
export function reviewedProgressText(reviewed: number, total: number): string {
  if (total <= 0) return "0 of 0 reviewed";
  if (reviewed >= total) return `All ${total} files reviewed`;
  return `${reviewed} of ${total} reviewed`;
}

export function allFilesReviewed(reviewed: number, total: number): boolean {
  return total > 0 && reviewed >= total;
}

/** Approve button label. Count is total changes/files, not the reviewed count. */
export function approveChangesLabel(total: number): string {
  return `Approve ${total} changes`;
}

/** Mode-aware CR noun for list/detail chrome. */
export function reviewCrLabel(mode: WorkspaceMode): ReturnType<typeof changeRequestLabel> {
  return changeRequestLabel(mode);
}

export function filesForStep(cr: ReviewCr, step: ReviewGuideStep): ReviewFile[] {
  const byId = new Map(cr.files.map((file) => [file.id, file]));
  return step.fileIds.map((id) => byId.get(id)).filter((file): file is ReviewFile => Boolean(file));
}
