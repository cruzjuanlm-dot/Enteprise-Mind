/**
 * WORK page UI fixtures (Projects list/board + Tasks).
 *
 * Screen-only overlay for demo density matching Studio mockups.
 * Names and stories are fictional Hearthline / Kilnwatch only.
 *
 * App-only fields (due, dependencies, approval) live here until a repository
 * query exists — they are outside the 13-field knowledge standard and must
 * not become DB columns or migrations in this PR.
 *
 * progressPercent / leadInitials / lastCaptureDate are fictional UI values
 * (not live progress). Replace with real selectors when storage lands.
 */

export type ProjectStage = "Proposed" | "Active" | "Blocked" | "Shipped";

export type WorkProjectFixture = {
  id: string;
  slug: string;
  name: string;
  stage: ProjectStage;
  lead: string;
  /** Two-letter chip for list / board / properties */
  leadInitials: string;
  units: number;
  proposed: number;
  openQuestions: number;
  openTasks: number;
  inTriage: number;
  /** Human label like "Kickoff · Dec 11" */
  lastCapture: string;
  /** Short date for the list column, e.g. "Dec 11" */
  lastCaptureDate: string;
  /** Fictional 0–100 progress for the ring (not computed from live units) */
  progressPercent: number;
  overview: string;
  overviewSource: string;
  /** One-line lede under the project title on detail */
  blurb: string;
  members: string[];
  started: string;
  target: string;
  typeCounts: { code: string; count: number }[];
  questions: { id: string; text: string }[];
  recentCaptures: { title: string; meta: string }[];
  blockedBy?: string;
  /** Demo: lead matches the current demo steward (Mine filter) */
  mine: boolean;
};

export type WorkWaitingCard = {
  id: string;
  kind: "review" | "question";
  title: string;
  subtitle: string;
  href: string;
};

export type TaskReadiness = "ready" | "owner_missing" | "criteria_missing" | "blocked_oq";

export type TaskBucket = "overdue" | "this_week" | "next_week" | "later" | "done";

export type WorkTaskFixture = {
  id: string;
  title: string;
  fromUnit: string;
  projectId: string;
  projectName: string;
  owner: string | null;
  ownerInitials: string | null;
  /** ISO date YYYY-MM-DD — app-only UI field */
  due: string | null;
  /** App-only UI field */
  dependencies: string | null;
  acceptanceCriteria: string;
  /** Checklist lines for task detail "Done when" */
  doneWhen: string[];
  acceptanceCount: number;
  systemsTouched: string[];
  /** App-only UI field (governance PR label, not knowledge frontmatter) */
  approval: string | null;
  readiness: TaskReadiness;
  state: "open" | "done";
  /** open tasks: proposed = in progress, unresolved = not started */
  statusKind: "Proposed" | "Unresolved" | "Done";
  description: string;
  /** Demo: assigned to the current demo steward */
  assignedToMe: boolean;
  unitHref: string;
};

/** Waiting-on-you cards for the Projects list (reviews + questions). */
export const WORK_WAITING_CARD_FIXTURES: WorkWaitingCard[] = [
  {
    id: "wait.review.cr-42",
    kind: "review",
    title: "Review change request #42",
    subtitle: "Kilnwatch kickoff · 11 changes · 2 h",
    href: "/triage/reviews",
  },
  {
    id: "wait.review.cr-41",
    kind: "review",
    title: "Review change request #41",
    subtitle: "Sensor firmware notes · 1 check failing · 5 h",
    href: "/triage/reviews",
  },
  {
    id: "wait.question.oq-01",
    kind: "question",
    title: "Answer a question",
    subtitle: "Does the studio code stay on the curve sheet? · 2 d",
    href: "/triage",
  },
];

/** Demo projects for the Work → Projects list and board. */
export const WORK_PROJECT_FIXTURES: WorkProjectFixture[] = [
  {
    id: "project.kilnwatch",
    slug: "kilnwatch",
    name: "Kilnwatch teaching release",
    stage: "Active",
    lead: "Calibration owner",
    leadInitials: "CO",
    units: 38,
    proposed: 9,
    openQuestions: 2,
    openTasks: 7,
    inTriage: 14,
    lastCapture: "Kickoff · Dec 11",
    lastCaptureDate: "Dec 11",
    progressPercent: 62,
    overview:
      "Teaching release of the Kilnwatch instrument. Studios see only their own firing curves. Bench calibration stays in Kiln Ledger; Studio Portal shows the released sheet. No firing recordings are stored.",
    overviewSource: "From PROJECT_CONTEXT.md · a41c9e2",
    blurb: "Ship the teaching release so studios see only their own firing curves.",
    members: ["Platform lead", "Catalog editor"],
    started: "Nov 30",
    target: "Jan 15",
    typeCounts: [
      { code: "DEC", count: 6 },
      { code: "REQ", count: 7 },
      { code: "ARC", count: 2 },
      { code: "BR", count: 5 },
      { code: "WF", count: 4 },
      { code: "DS", count: 3 },
      { code: "OQ", count: 2 },
      { code: "DES", count: 1 },
    ],
    questions: [
      {
        id: "KW-8a2f91c4-OQ-01",
        text: "Does the studio code stay on the curve sheet after a portal handoff?",
      },
      {
        id: "KW-1d07b3e5-OQ-02",
        text: "Who signs off when a new bench checklist ships?",
      },
    ],
    recentCaptures: [
      { title: "Kickoff", meta: "14 candidates · Dec 11" },
      { title: "Bench walkthrough", meta: "6 candidates · Dec 8" },
    ],
    mine: true,
  },
  {
    id: "project.sensor-firmware",
    slug: "sensor-firmware",
    name: "Sensor firmware review",
    stage: "Active",
    lead: "Platform lead",
    leadInitials: "PL",
    units: 12,
    proposed: 3,
    openQuestions: 1,
    openTasks: 4,
    inTriage: 3,
    lastCapture: "Firmware review · Dec 9",
    lastCaptureDate: "Dec 9",
    progressPercent: 40,
    overview:
      "Shared context for accepted firmware decisions on the Hearthline field sensor. Review stays in the Field Systems department.",
    overviewSource: "From memory fixture · Sensor firmware review",
    blurb: "Keep accepted firmware decisions in one place for Field Systems.",
    members: ["Calibration owner"],
    started: "Nov 18",
    target: "Dec 30",
    typeCounts: [
      { code: "DEC", count: 3 },
      { code: "REQ", count: 4 },
      { code: "ARC", count: 1 },
      { code: "OQ", count: 1 },
    ],
    questions: [
      {
        id: "SFR-30cc7eb9-OQ-01",
        text: "Which partner keys rotate with the firmware cut?",
      },
    ],
    recentCaptures: [{ title: "Firmware review", meta: "3 candidates · Dec 9" }],
    mine: false,
  },
  {
    id: "project.calibration-vault",
    slug: "calibration-vault",
    name: "Calibration vault",
    stage: "Active",
    lead: "Calibration owner",
    leadInitials: "CO",
    units: 9,
    proposed: 0,
    openQuestions: 0,
    openTasks: 2,
    inTriage: 0,
    lastCapture: "Vault check · Dec 4",
    lastCaptureDate: "Dec 4",
    progressPercent: 85,
    overview:
      "Calibration records with a separate project grant. Bench logs stay out of the teaching portal until released.",
    overviewSource: "From memory fixture · Calibration vault",
    blurb: "Hold calibration records behind a separate project grant.",
    members: ["Catalog editor"],
    started: "Oct 12",
    target: "Dec 20",
    typeCounts: [
      { code: "DEC", count: 2 },
      { code: "REQ", count: 3 },
      { code: "DS", count: 2 },
      { code: "WF", count: 2 },
    ],
    questions: [],
    recentCaptures: [{ title: "Vault check", meta: "2 candidates · Dec 4" }],
    mine: true,
  },
  {
    id: "HRT-BKG",
    slug: "booking-api",
    name: "Booking API",
    stage: "Proposed",
    lead: "Platform lead",
    leadInitials: "PL",
    units: 5,
    proposed: 4,
    openQuestions: 3,
    openTasks: 0,
    inTriage: 6,
    lastCapture: "Design review · Dec 12",
    lastCaptureDate: "Dec 12",
    progressPercent: 10,
    overview:
      "Hearthline sample project for the Booking API design review. URL versioning and partner rate limits are still in triage.",
    overviewSource: "Hearthline sample · not stored",
    blurb: "Version the Booking API in the URL and settle partner rate limits.",
    members: ["Finance lead"],
    started: "Dec 1",
    target: "Feb 1",
    typeCounts: [
      { code: "DEC", count: 1 },
      { code: "REQ", count: 2 },
      { code: "OQ", count: 1 },
    ],
    questions: [
      {
        id: "HRT-BKG-aaeaa2d6-OQ-01",
        text: "Who owns partner key rotation policy?",
      },
      {
        id: "HRT-BKG-aaeaa2d6-OQ-02",
        text: "Does the fifteen-minute hold apply to partner sandboxes?",
      },
      {
        id: "HRT-BKG-aaeaa2d6-OQ-03",
        text: "Where does the rate-limit counter live?",
      },
    ],
    recentCaptures: [{ title: "Design review", meta: "6 candidates · Dec 12" }],
    mine: false,
  },
  {
    id: "HRT-PRC",
    slug: "pricing-rules",
    name: "Pricing Rules",
    stage: "Proposed",
    lead: "Finance lead",
    leadInitials: "FL",
    units: 3,
    proposed: 2,
    openQuestions: 2,
    openTasks: 1,
    inTriage: 0,
    lastCapture: "Pricing workshop · Dec 2",
    lastCaptureDate: "Dec 2",
    progressPercent: 0,
    overview:
      "Hearthline sample for pricing rules. Promotions must not stack with partner discounts; every quote shows its rule.",
    overviewSource: "Hearthline sample · not stored",
    blurb: "Keep promotions from stacking with partner discounts.",
    members: ["Platform lead"],
    started: "Nov 22",
    target: "Jan 8",
    typeCounts: [
      { code: "DEC", count: 1 },
      { code: "REQ", count: 1 },
      { code: "OQ", count: 1 },
    ],
    questions: [
      {
        id: "HRT-PRC-30cc7eb9-OQ-01",
        text: "Who approves a new partner discount tier?",
      },
      {
        id: "HRT-PRC-30cc7eb9-OQ-02",
        text: "Can studio quotes override the larger-discount rule?",
      },
    ],
    recentCaptures: [{ title: "Pricing workshop", meta: "4 candidates · Dec 2" }],
    mine: false,
  },
  {
    id: "project.glaze-notebook",
    slug: "glaze-notebook",
    name: "Glaze Notebook",
    stage: "Blocked",
    lead: "Catalog editor",
    leadInitials: "CE",
    units: 2,
    proposed: 1,
    openQuestions: 1,
    openTasks: 0,
    inTriage: 1,
    lastCapture: "Notebook sketch · Nov 28",
    lastCaptureDate: "Nov 28",
    progressPercent: 35,
    overview:
      "Proposed notebook for glaze recipes. Not connected to Kilnwatch curves until the open question on data boundary is resolved.",
    overviewSource: "From ontology seed · system.glaze-notebook",
    blurb: "Hold glaze recipes until the Kilnwatch data boundary is clear.",
    members: ["Calibration owner"],
    started: "Nov 10",
    target: "Jan 30",
    typeCounts: [
      { code: "OQ", count: 1 },
      { code: "ARC", count: 1 },
    ],
    questions: [
      {
        id: "GN-04a1b2c3-OQ-04",
        text: "Can glaze recipes share a table with firing curves?",
      },
    ],
    recentCaptures: [{ title: "Notebook sketch", meta: "1 candidate · Nov 28" }],
    blockedBy: "OQ-04",
    mine: false,
  },
  {
    id: "project.ledger-portal",
    slug: "ledger-portal",
    name: "Ledger to portal",
    stage: "Shipped",
    lead: "Catalog editor",
    leadInitials: "CE",
    units: 16,
    proposed: 0,
    openQuestions: 0,
    openTasks: 0,
    inTriage: 0,
    lastCapture: "Go-live retro · Nov 20",
    lastCaptureDate: "Nov 20",
    progressPercent: 100,
    overview:
      "Integration that copies a released curve from Kiln Ledger to Studio Portal. Shipped for the teaching demo.",
    overviewSource: "From ontology seed · integration.ledger-to-portal",
    blurb: "Copy a released curve from Kiln Ledger into Studio Portal.",
    members: ["Platform lead", "Calibration owner"],
    started: "Sep 1",
    target: "Nov 20",
    typeCounts: [
      { code: "DEC", count: 2 },
      { code: "ARC", count: 2 },
      { code: "WF", count: 3 },
      { code: "DS", count: 2 },
    ],
    questions: [],
    recentCaptures: [{ title: "Go-live retro", meta: "Shipped · Nov 20" }],
    mine: false,
  },
];

/** Demo tasks for Work → Tasks. due / dependencies / approval are app-only UI fields. */
export const WORK_TASK_FIXTURES: WorkTaskFixture[] = [
  {
    id: "task.print-bench-labels",
    title: "Print calibration labels for the bench kit",
    fromUnit: "REQ-01",
    projectId: "project.calibration-vault",
    projectName: "Calibration vault",
    owner: "Calibration owner",
    ownerInitials: "CO",
    due: "2026-12-12",
    dependencies: "DS-02 · Vault grant list",
    acceptanceCriteria: "Labels match the vault grant list; kit is sealed.",
    doneWhen: [
      "Labels match the vault grant list",
      "The bench kit is sealed",
      "A photo of the kit is filed on the project",
    ],
    acceptanceCount: 2,
    systemsTouched: ["kiln-ledger"],
    approval: "PR #36 · approved",
    readiness: "ready",
    state: "open",
    statusKind: "Unresolved",
    description: "From REQ-01 · Print labels that match the vault grant list before the teaching day.",
    assignedToMe: true,
    unitHref: "/knowledge-units",
  },
  {
    id: "action-item.publish-bench-checklist",
    title: "Publish the bench checklist",
    fromUnit: "WF-01",
    projectId: "project.kilnwatch",
    projectName: "Kilnwatch teaching release",
    owner: "Calibration owner",
    ownerInitials: "CO",
    due: "2026-12-15",
    dependencies: "DS-01 · Firing curves export",
    acceptanceCriteria: "Checklist is linked from PROJECT_CONTEXT; calibration owner confirms.",
    doneWhen: [
      "Checklist is linked from PROJECT_CONTEXT",
      "Calibration owner confirms the steps",
      "Studio Portal shows the link on the teaching page",
    ],
    acceptanceCount: 3,
    systemsTouched: ["kiln-ledger", "studio-portal"],
    approval: "PR #38 · approved",
    readiness: "ready",
    state: "open",
    statusKind: "Proposed",
    description: "From WF-01 · Publish the bench checklist before the teaching day.",
    assignedToMe: true,
    unitHref: "/work/kilnwatch",
  },
  {
    id: "task.draft-portal-handoff-note",
    title: "Draft the Studio Portal handoff note",
    fromUnit: "BR-01",
    projectId: "project.kilnwatch",
    projectName: "Kilnwatch teaching release",
    owner: null,
    ownerInitials: null,
    due: "2026-12-16",
    dependencies: null,
    acceptanceCriteria: "unknown",
    doneWhen: ["Handoff note names the released curve sheet", "Catalog editor reviews the draft"],
    acceptanceCount: 0,
    systemsTouched: ["studio-portal"],
    approval: null,
    readiness: "owner_missing",
    state: "open",
    statusKind: "Unresolved",
    description: "From BR-01 · Draft the note studios see when a curve is released.",
    assignedToMe: false,
    unitHref: "/work/kilnwatch",
  },
  {
    id: "task.confirm-studio-code-boundary",
    title: "Confirm the studio-code boundary with catalog",
    fromUnit: "OQ-01",
    projectId: "project.kilnwatch",
    projectName: "Kilnwatch teaching release",
    owner: "Calibration owner",
    ownerInitials: "CO",
    due: "2026-12-18",
    dependencies: "KW-8a2f91c4-OQ-01",
    acceptanceCriteria: "Open question resolved or deferred with owner.",
    doneWhen: ["Open question is resolved or deferred with an owner", "PROJECT_CONTEXT cites the answer"],
    acceptanceCount: 1,
    systemsTouched: ["studio-portal"],
    approval: null,
    readiness: "blocked_oq",
    state: "open",
    statusKind: "Unresolved",
    description: "From OQ-01 · Confirm whether the studio code stays on the curve sheet.",
    assignedToMe: true,
    unitHref: "/work/kilnwatch",
  },
  {
    id: "action-item.note-portal-handoff",
    title: "Note the portal handoff",
    fromUnit: "DEC-01",
    projectId: "project.kilnwatch",
    projectName: "Kilnwatch teaching release",
    owner: "Studio lead",
    ownerInitials: "SL",
    due: "2026-12-19",
    dependencies: null,
    acceptanceCriteria: "Catalog entry cites the shipped integration.",
    doneWhen: ["Catalog entry cites the shipped integration", "Studio lead confirms the wording"],
    acceptanceCount: 2,
    systemsTouched: ["studio-portal", "kiln-ledger"],
    approval: "PR #40 · approved",
    readiness: "ready",
    state: "open",
    statusKind: "Unresolved",
    description: "From DEC-01 · Note the portal handoff on the catalog entry.",
    assignedToMe: true,
    unitHref: "/work/kilnwatch",
  },
  {
    id: "task.log-peak-celsius",
    title: "Log peak Celsius on every released curve",
    fromUnit: "REQ-02",
    projectId: "project.sensor-firmware",
    projectName: "Sensor firmware review",
    owner: "Platform lead",
    ownerInitials: "PL",
    due: "2026-12-25",
    dependencies: null,
    acceptanceCriteria: "unknown",
    doneWhen: ["Peak Celsius is on every released curve", "Firmware review cites the field"],
    acceptanceCount: 0,
    systemsTouched: ["kiln-ledger"],
    approval: null,
    readiness: "criteria_missing",
    state: "open",
    statusKind: "Unresolved",
    description: "From REQ-02 · Log peak Celsius on every released curve sheet.",
    assignedToMe: false,
    unitHref: "/projects",
  },
  {
    id: "task.partner-key-rotation",
    title: "Draft partner key rotation policy",
    fromUnit: "OQ-01",
    projectId: "HRT-BKG",
    projectName: "Booking API",
    owner: "Platform lead",
    ownerInitials: "PL",
    due: "2027-01-10",
    dependencies: null,
    acceptanceCriteria: "Policy names the owner and rotation window.",
    doneWhen: ["Policy names the owner", "Rotation window is written down"],
    acceptanceCount: 2,
    systemsTouched: ["booking-api"],
    approval: null,
    readiness: "ready",
    state: "open",
    statusKind: "Unresolved",
    description: "From OQ-01 · Draft who owns partner key rotation for Booking API.",
    assignedToMe: false,
    unitHref: "/knowledge-units",
  },
  {
    id: "task.quote-rule-card",
    title: "Build the quote rule card template",
    fromUnit: "DES-01",
    projectId: "HRT-PRC",
    projectName: "Pricing Rules",
    owner: "Finance lead",
    ownerInitials: "FL",
    due: "2026-12-09",
    dependencies: null,
    acceptanceCriteria: "Card shows the winning discount rule.",
    doneWhen: ["Card shows the winning discount rule", "Finance lead signs off"],
    acceptanceCount: 2,
    systemsTouched: ["studio-portal"],
    approval: "Change request · pending",
    readiness: "ready",
    state: "done",
    statusKind: "Done",
    description: "From DES-01 · Build the quote rule card so every quote shows its rule.",
    assignedToMe: false,
    unitHref: "/knowledge-units",
  },
];

export const WORK_SUMMARY_FIXTURE = {
  draftPrs: 3,
  conflicts: 2,
  tasksDueThisWeek: 4,
  workspaceBlurb: "Hearthline / Kilnwatch teaching workspace",
} as const;

/** Display label for project stage (Proposed → Planned to match Linear boards). */
export function projectStageLabel(stage: ProjectStage): string {
  if (stage === "Proposed") return "Planned";
  return stage;
}

/** StatusIcon kind for a project stage. */
export function projectStageIconKind(
  stage: ProjectStage,
): "Proposed" | "Unresolved" | "Blocked" | "Confirmed" {
  switch (stage) {
    case "Active":
      return "Proposed";
    case "Proposed":
      return "Unresolved";
    case "Blocked":
      return "Blocked";
    case "Shipped":
      return "Confirmed";
  }
}
