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
 * Replace with real selectors when project stage / task execution storage lands.
 * Flagged under "Needs owner approval" in the Work pages PR.
 */

export type ProjectStage = "Proposed" | "Active" | "Blocked" | "Shipped";

export type WorkProjectFixture = {
  id: string;
  slug: string;
  name: string;
  stage: ProjectStage;
  lead: string;
  units: number;
  proposed: number;
  openQuestions: number;
  openTasks: number;
  inTriage: number;
  lastCapture: string;
  overview: string;
  overviewSource: string;
  typeCounts: { code: string; count: number }[];
  questions: { id: string; text: string }[];
  blockedBy?: string;
};

export type TaskReadiness = "ready" | "owner_missing" | "criteria_missing" | "blocked_oq";

export type TaskBucket = "overdue" | "this_week" | "later" | "done";

export type WorkTaskFixture = {
  id: string;
  title: string;
  fromUnit: string;
  projectId: string;
  projectName: string;
  owner: string | null;
  /** ISO date YYYY-MM-DD — app-only UI field */
  due: string | null;
  /** App-only UI field */
  dependencies: string | null;
  acceptanceCriteria: string;
  acceptanceCount: number;
  systemsTouched: string[];
  /** App-only UI field (governance PR label, not knowledge frontmatter) */
  approval: string | null;
  readiness: TaskReadiness;
  state: "open" | "done";
  /** Demo: assigned to the current demo steward */
  assignedToMe: boolean;
  unitHref: string;
};

/** Demo projects for the Work → Projects list and board. */
export const WORK_PROJECT_FIXTURES: WorkProjectFixture[] = [
  {
    id: "project.kilnwatch",
    slug: "kilnwatch",
    name: "Kilnwatch teaching release",
    stage: "Active",
    lead: "Calibration owner",
    units: 38,
    proposed: 9,
    openQuestions: 2,
    openTasks: 7,
    inTriage: 14,
    lastCapture: "Kickoff · Dec 11",
    overview:
      "Teaching release of the Kilnwatch instrument. Studios see only their own firing curves. Bench calibration stays in Kiln Ledger; Studio Portal shows the released sheet. No firing recordings are stored.",
    overviewSource: "From PROJECT_CONTEXT.md · a41c9e2",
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
  },
  {
    id: "project.sensor-firmware",
    slug: "sensor-firmware",
    name: "Sensor firmware review",
    stage: "Active",
    lead: "Platform lead",
    units: 12,
    proposed: 3,
    openQuestions: 1,
    openTasks: 4,
    inTriage: 3,
    lastCapture: "Firmware review · Dec 9",
    overview:
      "Shared context for accepted firmware decisions on the Hearthline field sensor. Review stays in the Field Systems department.",
    overviewSource: "From memory fixture · Sensor firmware review",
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
  },
  {
    id: "project.calibration-vault",
    slug: "calibration-vault",
    name: "Calibration vault",
    stage: "Active",
    lead: "Calibration owner",
    units: 9,
    proposed: 0,
    openQuestions: 0,
    openTasks: 2,
    inTriage: 0,
    lastCapture: "Vault check · Dec 4",
    overview:
      "Calibration records with a separate project grant. Bench logs stay out of the teaching portal until released.",
    overviewSource: "From memory fixture · Calibration vault",
    typeCounts: [
      { code: "DEC", count: 2 },
      { code: "REQ", count: 3 },
      { code: "DS", count: 2 },
      { code: "WF", count: 2 },
    ],
    questions: [],
  },
  {
    id: "HRT-BKG",
    slug: "booking-api",
    name: "Booking API",
    stage: "Proposed",
    lead: "Platform lead",
    units: 5,
    proposed: 4,
    openQuestions: 3,
    openTasks: 0,
    inTriage: 6,
    lastCapture: "Design review · Dec 12",
    overview:
      "Hearthline sample project for the Booking API design review. URL versioning and partner rate limits are still in triage.",
    overviewSource: "Hearthline sample · not stored",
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
  },
  {
    id: "HRT-PRC",
    slug: "pricing-rules",
    name: "Pricing Rules",
    stage: "Proposed",
    lead: "Finance lead",
    units: 3,
    proposed: 2,
    openQuestions: 2,
    openTasks: 1,
    inTriage: 0,
    lastCapture: "Pricing workshop · Dec 2",
    overview:
      "Hearthline sample for pricing rules. Promotions must not stack with partner discounts; every quote shows its rule.",
    overviewSource: "Hearthline sample · not stored",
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
  },
  {
    id: "project.glaze-notebook",
    slug: "glaze-notebook",
    name: "Glaze Notebook",
    stage: "Blocked",
    lead: "Catalog editor",
    units: 2,
    proposed: 1,
    openQuestions: 1,
    openTasks: 0,
    inTriage: 1,
    lastCapture: "Notebook sketch · Nov 28",
    overview:
      "Proposed notebook for glaze recipes. Not connected to Kilnwatch curves until the open question on data boundary is resolved.",
    overviewSource: "From ontology seed · system.glaze-notebook",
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
    blockedBy: "OQ-04",
  },
  {
    id: "project.ledger-portal",
    slug: "ledger-portal",
    name: "Ledger to portal",
    stage: "Shipped",
    lead: "Catalog editor",
    units: 16,
    proposed: 0,
    openQuestions: 0,
    openTasks: 0,
    inTriage: 0,
    lastCapture: "Go-live retro · Nov 20",
    overview:
      "Integration that copies a released curve from Kiln Ledger to Studio Portal. Shipped for the teaching demo.",
    overviewSource: "From ontology seed · integration.ledger-to-portal",
    typeCounts: [
      { code: "DEC", count: 2 },
      { code: "ARC", count: 2 },
      { code: "WF", count: 3 },
      { code: "DS", count: 2 },
    ],
    questions: [],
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
    due: "2026-12-12",
    dependencies: "DS-02 · Vault grant list",
    acceptanceCriteria: "Labels match the vault grant list; kit is sealed.",
    acceptanceCount: 2,
    systemsTouched: ["kiln-ledger"],
    approval: "PR #36 · approved",
    readiness: "ready",
    state: "open",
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
    due: "2026-12-15",
    dependencies: "DS-01 · Firing curves export",
    acceptanceCriteria: "Checklist is linked from PROJECT_CONTEXT; calibration owner confirms.",
    acceptanceCount: 3,
    systemsTouched: ["kiln-ledger", "studio-portal"],
    approval: "PR #38 · approved",
    readiness: "ready",
    state: "open",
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
    due: "2026-12-16",
    dependencies: null,
    acceptanceCriteria: "unknown",
    acceptanceCount: 0,
    systemsTouched: ["studio-portal"],
    approval: null,
    readiness: "owner_missing",
    state: "open",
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
    due: "2026-12-18",
    dependencies: "KW-8a2f91c4-OQ-01",
    acceptanceCriteria: "Open question resolved or deferred with owner.",
    acceptanceCount: 1,
    systemsTouched: ["studio-portal"],
    approval: null,
    readiness: "blocked_oq",
    state: "open",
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
    due: "2026-12-19",
    dependencies: null,
    acceptanceCriteria: "Catalog entry cites the shipped integration.",
    acceptanceCount: 2,
    systemsTouched: ["studio-portal", "kiln-ledger"],
    approval: "PR #40 · approved",
    readiness: "ready",
    state: "open",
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
    due: "2026-12-20",
    dependencies: null,
    acceptanceCriteria: "unknown",
    acceptanceCount: 0,
    systemsTouched: ["kiln-ledger"],
    approval: null,
    readiness: "criteria_missing",
    state: "open",
    assignedToMe: false,
    unitHref: "/projects",
  },
  {
    id: "task.quote-rule-card",
    title: "Build the quote rule card template",
    fromUnit: "DES-01",
    projectId: "HRT-PRC",
    projectName: "Pricing Rules",
    owner: "Finance lead",
    due: "2026-12-22",
    dependencies: null,
    acceptanceCriteria: "Card shows the winning discount rule.",
    acceptanceCount: 2,
    systemsTouched: ["studio-portal"],
    approval: "Change request · pending",
    readiness: "ready",
    state: "done",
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
