/**
 * Flux Projects v2 — screen-only fixtures + selectors.
 *
 * Meridian Commerce sample workspace for Studio Concept 1 (list/board/timeline)
 * and Concept 2 (project detail + value breakdown). No DB / schema changes.
 */

export type ProjectStatus = "Active" | "Planned" | "Completed" | "At Risk";
export type ValueStage = "Scoped" | "Validating" | "Delivering" | "Realized";
export type RowStatusIcon =
  | "delivering"
  | "done"
  | "at_risk"
  | "planned"
  | "todo";

export type FluxOwner = {
  initials: string;
  name: string;
};

export type FluxKuRef = {
  id: string;
  title: string;
  status: "verified" | "proposed" | "gap";
  milestones?: string[];
};

export type FluxTask = {
  id: string;
  title: string;
  status: RowStatusIcon;
  owner: FluxOwner;
  due: string;
  kuIds: string[];
  blockedGap?: string;
  proposalCount?: number;
  mcpLabel?: string;
  mcpAge?: string;
  done?: boolean;
};

export type FluxMilestone = {
  id: string;
  code: string;
  title: string;
  doneCount: number;
  totalCount: number;
  valueUnlock: string;
  stage: ValueStage;
  progress: number;
  kuIds: string[];
  owner: FluxOwner;
  due: string;
  ontologyGap?: string;
  status: RowStatusIcon;
  tasks: FluxTask[];
  /** Timeline: month index 0 = Dec … 4 = Apr */
  startMonth: number;
  endMonth: number;
};

export type FluxMcpProposal = {
  id: string;
  source: string;
  age: string;
  summary: string;
  rule: string;
  gapNode: string;
  blocks: string;
};

export type FluxMcpActivity = {
  id: string;
  text: string;
  age: string;
};

export type FluxProject = {
  id: string;
  slug: string;
  name: string;
  status: ProjectStatus;
  valueStage: ValueStage;
  valueOutcome: string;
  valueHeadline: string;
  valueSubline: string;
  progress: number;
  owner: FluxOwner;
  due: string;
  targetLabel: string;
  kuIds: string[];
  ontologyGapCount: number;
  milestones: FluxMilestone[];
  governingKus: FluxKuRef[];
  proposal: FluxMcpProposal | null;
  activity: FluxMcpActivity[];
  /** Timeline bar months */
  startMonth: number;
  endMonth: number;
};

export type ProjectsViewMode = "list" | "board" | "timeline";

export type ProjectsDisplayOptions = {
  showGoverningKus: boolean;
  showValueOutcomes: boolean;
  showCompletedTasks: boolean;
};

export type ProjectsFilterState = {
  status: ProjectStatus | "Any";
  owner: string | "Any";
  ontologyGap: "Any" | "Has gap" | "No gap";
};

export const DEFAULT_DISPLAY: ProjectsDisplayOptions = {
  showGoverningKus: true,
  showValueOutcomes: true,
  showCompletedTasks: true,
};

export const DEFAULT_FILTER: ProjectsFilterState = {
  status: "Any",
  owner: "Any",
  ontologyGap: "Any",
};

export const TIMELINE_MONTHS = ["Dec", "Jan", "Feb", "Mar", "Apr"] as const;

const AR: FluxOwner = { initials: "AR", name: "Ana Ruiz" };
const JK: FluxOwner = { initials: "JK", name: "Jordan Kim" };
const ML: FluxOwner = { initials: "ML", name: "Maya Lopez" };
const TS: FluxOwner = { initials: "TS", name: "Theo Singh" };
const CN: FluxOwner = { initials: "CN", name: "Cora Nguyen" };

/** Meridian Commerce sample projects — Studio Concept 1/2. */
export const FLUX_PROJECT_FIXTURES: FluxProject[] = [
  {
    id: "checkout-latency-reduction",
    slug: "checkout-latency-reduction",
    name: "Checkout Latency Reduction",
    status: "Active",
    valueStage: "Delivering",
    valueOutcome: "$420K/yr checkout recovery · p95 < 180ms",
    valueHeadline: "+$420K/yr recovered revenue",
    valueSubline: "Cut p95 checkout latency from 640ms to < 180ms",
    progress: 64,
    owner: AR,
    due: "Mar 12",
    targetLabel: "Target Mar 12, 2027",
    kuIds: ["DEC-014", "ARC-009", "DEC-019"],
    ontologyGapCount: 1,
    startMonth: 0,
    endMonth: 3,
    governingKus: [
      { id: "DEC-014", title: "Edge cache TTL for checkout session", status: "verified", milestones: ["M1"] },
      { id: "ARC-009", title: "Read-path topology for cart API", status: "verified", milestones: ["M1", "M2"] },
      { id: "REQ-028", title: "p95 checkout latency budget < 180ms", status: "verified", milestones: ["M1", "M2", "M3"] },
      { id: "DEC-019", title: "Retry & fallback policy for payment", status: "proposed", milestones: ["M2"] },
      { id: "BR-011", title: "Shadow traffic cutover criteria", status: "verified", milestones: ["M3"] },
      { id: "WF-007", title: "Incident rollback for checkout edge", status: "verified", milestones: ["M2", "M3"] },
    ],
    proposal: {
      id: "prop-req-031",
      source: "Claude via MCP",
      age: "4m ago",
      summary: "drafted REQ-031 from Register logs",
      rule: "REQ-031: Fallback after 2 retries or 1,200ms, whichever comes first. Links DEC-019 to ARC-009.",
      gapNode: "Fallback Timeout SLA",
      blocks: "M2 · Retry & Fallback Policy",
    },
    activity: [
      { id: "a1", text: "Cursor MCP linked PR #412 to M2", age: "18m" },
      { id: "a2", text: "Claude MCP verified ARC-009", age: "2h" },
      { id: "a3", text: "ChatGPT MCP summarized Register spike notes", age: "5h" },
    ],
    milestones: [
      {
        id: "m1",
        code: "M1",
        title: "Edge Cache & Read Path",
        doneCount: 4,
        totalCount: 4,
        valueUnlock: "Unlocks ~40% latency drop",
        stage: "Realized",
        progress: 100,
        kuIds: ["DEC-014"],
        owner: AR,
        due: "Jan 18",
        status: "done",
        startMonth: 0,
        endMonth: 1,
        tasks: [
          { id: "t1", title: "Ship CDN edge cache for session tokens", status: "done", owner: AR, due: "Jan 4", kuIds: ["DEC-014"], done: true },
          { id: "t2", title: "Collapse cart read fan-out to 1 hop", status: "done", owner: JK, due: "Jan 9", kuIds: ["ARC-009"], done: true },
          { id: "t3", title: "Add p95 dashboard for checkout edge", status: "done", owner: ML, due: "Jan 12", kuIds: ["REQ-028"], done: true },
          { id: "t4", title: "Sign off M1 latency gate", status: "done", owner: AR, due: "Jan 18", kuIds: ["DEC-014"], done: true },
        ],
      },
      {
        id: "m2",
        code: "M2",
        title: "Retry & Fallback Policy",
        doneCount: 2,
        totalCount: 4,
        valueUnlock: "Unlocks ~45% latency drop",
        stage: "Delivering",
        progress: 50,
        kuIds: ["DEC-019"],
        owner: JK,
        due: "Feb 20",
        status: "at_risk",
        ontologyGap: "1 gap in Ontology",
        startMonth: 1,
        endMonth: 2,
        tasks: [
          { id: "t5", title: "Define retry backoff for payment gateway", status: "done", owner: JK, due: "Feb 2", kuIds: ["DEC-019"], done: true },
          { id: "t6", title: "Wire circuit breaker on cart write path", status: "done", owner: ML, due: "Feb 10", kuIds: ["ARC-009"], done: true },
          {
            id: "t7",
            title: "Implement Fallback Timeout SLA",
            status: "at_risk",
            owner: JK,
            due: "Feb 16",
            kuIds: ["DEC-019"],
            blockedGap: "Fallback Timeout SLA not defined",
            proposalCount: 1,
            mcpLabel: "Claude MCP",
            mcpAge: "4m",
          },
          { id: "t8", title: "Load-test retry storms at 2× peak", status: "todo", owner: TS, due: "Feb 20", kuIds: ["REQ-028"] },
        ],
      },
      {
        id: "m3",
        code: "M3",
        title: "Shadow Traffic & Cutover",
        doneCount: 1,
        totalCount: 3,
        valueUnlock: "Unlocks remaining recovery",
        stage: "Scoped",
        progress: 33,
        kuIds: ["BR-011"],
        owner: AR,
        due: "Mar 12",
        status: "planned",
        startMonth: 2,
        endMonth: 3,
        tasks: [
          { id: "t9", title: "Stand up shadow checkout cohort", status: "done", owner: CN, due: "Mar 1", kuIds: ["BR-011"], done: true },
          { id: "t10", title: "Compare p95 shadow vs control", status: "todo", owner: ML, due: "Mar 6", kuIds: ["REQ-028"] },
          { id: "t11", title: "Cut over and archive rollback runbook", status: "todo", owner: AR, due: "Mar 12", kuIds: ["WF-007"] },
        ],
      },
    ],
  },
  {
    id: "self-serve-billing-migration",
    slug: "self-serve-billing-migration",
    name: "Self-Serve Billing Migration",
    status: "Active",
    valueStage: "Validating",
    valueOutcome: "$180K/yr support deflection · 40% fewer tickets",
    valueHeadline: "+$180K/yr support deflection",
    valueSubline: "Move 70% of plan changes off human ops queues",
    progress: 38,
    owner: ML,
    due: "Apr 2",
    targetLabel: "Target Apr 2, 2027",
    kuIds: ["DEC-022", "REQ-041"],
    ontologyGapCount: 0,
    startMonth: 1,
    endMonth: 4,
    governingKus: [
      { id: "DEC-022", title: "Self-serve plan change authority", status: "verified", milestones: ["M1"] },
      { id: "REQ-041", title: "Invoice preview must match charged amount", status: "verified", milestones: ["M1", "M2"] },
      { id: "ARC-015", title: "Billing event bus ownership", status: "proposed", milestones: ["M2"] },
    ],
    proposal: null,
    activity: [
      { id: "b1", text: "Cursor MCP opened draft BR for invoice preview", age: "1d" },
      { id: "b2", text: "Claude MCP verified DEC-022", age: "3d" },
    ],
    milestones: [
      {
        id: "sb-m1",
        code: "M1",
        title: "Plan change wizard",
        doneCount: 2,
        totalCount: 3,
        valueUnlock: "Unlocks self-serve upgrades",
        stage: "Validating",
        progress: 66,
        kuIds: ["DEC-022"],
        owner: ML,
        due: "Feb 28",
        status: "delivering",
        startMonth: 1,
        endMonth: 2,
        tasks: [
          { id: "sb-t1", title: "Ship plan picker with proration preview", status: "done", owner: ML, due: "Feb 8", kuIds: ["DEC-022"], done: true },
          { id: "sb-t2", title: "Confirm invoice preview parity", status: "delivering", owner: TS, due: "Feb 18", kuIds: ["REQ-041"] },
          { id: "sb-t3", title: "Gate wizard behind feature flag", status: "todo", owner: ML, due: "Feb 28", kuIds: ["DEC-022"] },
        ],
      },
      {
        id: "sb-m2",
        code: "M2",
        title: "Event bus cutover",
        doneCount: 0,
        totalCount: 2,
        valueUnlock: "Unlocks ticket deflection",
        stage: "Scoped",
        progress: 0,
        kuIds: ["ARC-015"],
        owner: JK,
        due: "Apr 2",
        status: "planned",
        startMonth: 3,
        endMonth: 4,
        tasks: [
          { id: "sb-t4", title: "Migrate renewal events to bus", status: "planned", owner: JK, due: "Mar 20", kuIds: ["ARC-015"] },
          { id: "sb-t5", title: "Retire legacy billing webhooks", status: "todo", owner: CN, due: "Apr 2", kuIds: ["ARC-015"] },
        ],
      },
    ],
  },
  {
    id: "automated-partner-onboarding",
    slug: "automated-partner-onboarding",
    name: "Automated Partner Onboarding",
    status: "Active",
    valueStage: "Delivering",
    valueOutcome: "12 days → 2 days median partner go-live",
    valueHeadline: "10-day faster partner go-live",
    valueSubline: "Automate KYC checklist + sandbox provisioning",
    progress: 55,
    owner: TS,
    due: "Mar 28",
    targetLabel: "Target Mar 28, 2027",
    kuIds: ["WF-014", "REQ-055"],
    ontologyGapCount: 0,
    startMonth: 0,
    endMonth: 3,
    governingKus: [
      { id: "WF-014", title: "Partner KYC checklist order", status: "verified", milestones: ["M1"] },
      { id: "REQ-055", title: "Sandbox credentials expire in 14 days", status: "verified", milestones: ["M2"] },
    ],
    proposal: null,
    activity: [{ id: "c1", text: "ChatGPT MCP drafted partner welcome copy", age: "6h" }],
    milestones: [
      {
        id: "po-m1",
        code: "M1",
        title: "KYC automation",
        doneCount: 3,
        totalCount: 4,
        valueUnlock: "Unlocks day-2 go-live",
        stage: "Delivering",
        progress: 75,
        kuIds: ["WF-014"],
        owner: TS,
        due: "Feb 14",
        status: "delivering",
        startMonth: 0,
        endMonth: 2,
        tasks: [
          { id: "po-t1", title: "Auto-assign KYC checklist", status: "done", owner: TS, due: "Jan 20", kuIds: ["WF-014"], done: true },
          { id: "po-t2", title: "Block go-live until KYC green", status: "done", owner: CN, due: "Jan 28", kuIds: ["WF-014"], done: true },
          { id: "po-t3", title: "Notify partner on checklist stall", status: "done", owner: TS, due: "Feb 4", kuIds: ["WF-014"], done: true },
          { id: "po-t4", title: "Ops dashboard for stalled KYC", status: "todo", owner: ML, due: "Feb 14", kuIds: ["WF-014"] },
        ],
      },
      {
        id: "po-m2",
        code: "M2",
        title: "Sandbox provisioning",
        doneCount: 1,
        totalCount: 3,
        valueUnlock: "Unlocks 2-day median",
        stage: "Validating",
        progress: 33,
        kuIds: ["REQ-055"],
        owner: CN,
        due: "Mar 28",
        status: "delivering",
        startMonth: 2,
        endMonth: 3,
        tasks: [
          { id: "po-t5", title: "Provision sandbox on KYC pass", status: "done", owner: CN, due: "Mar 1", kuIds: ["REQ-055"], done: true },
          { id: "po-t6", title: "Expire unused sandboxes at 14d", status: "delivering", owner: JK, due: "Mar 12", kuIds: ["REQ-055"] },
          { id: "po-t7", title: "Partner portal status banner", status: "todo", owner: TS, due: "Mar 28", kuIds: ["REQ-055"] },
        ],
      },
    ],
  },
  {
    id: "soc2-control-automation",
    slug: "soc2-control-automation",
    name: "SOC 2 Control Automation",
    status: "Planned",
    valueStage: "Scoped",
    valueOutcome: "Audit prep from 6 weeks → 10 days",
    valueHeadline: "Audit prep in 10 days",
    valueSubline: "Automate evidence collection for access + change controls",
    progress: 12,
    owner: CN,
    due: "May 15",
    targetLabel: "Target May 15, 2027",
    kuIds: ["DEC-031", "REQ-060"],
    ontologyGapCount: 1,
    startMonth: 3,
    endMonth: 4,
    governingKus: [
      { id: "DEC-031", title: "Evidence retention for access reviews", status: "proposed", milestones: ["M1"] },
      { id: "REQ-060", title: "Change control ticket required for prod", status: "verified", milestones: ["M1"] },
    ],
    proposal: {
      id: "prop-dec-031",
      source: "Cursor via MCP",
      age: "1d ago",
      summary: "proposed DEC-031 from Register access logs",
      rule: "DEC-031: Keep quarterly access-review evidence for 18 months in the Register vault.",
      gapNode: "Access Review Evidence Retention",
      blocks: "M1 · Evidence collectors",
    },
    activity: [{ id: "d1", text: "Cursor MCP flagged missing retention node", age: "1d" }],
    milestones: [
      {
        id: "soc-m1",
        code: "M1",
        title: "Evidence collectors",
        doneCount: 0,
        totalCount: 3,
        valueUnlock: "Unlocks auditor self-serve pack",
        stage: "Scoped",
        progress: 0,
        kuIds: ["DEC-031"],
        owner: CN,
        due: "May 15",
        status: "planned",
        ontologyGap: "1 gap in Ontology",
        startMonth: 3,
        endMonth: 4,
        tasks: [
          {
            id: "soc-t1",
            title: "Define access-review evidence retention",
            status: "at_risk",
            owner: CN,
            due: "Apr 20",
            kuIds: ["DEC-031"],
            blockedGap: "Blocked: missing Access Review Evidence Retention",
            proposalCount: 1,
            mcpLabel: "Cursor MCP",
            mcpAge: "1d",
          },
          { id: "soc-t2", title: "Wire change-control ticket gate", status: "planned", owner: JK, due: "May 1", kuIds: ["REQ-060"] },
          { id: "soc-t3", title: "Export auditor pack ZIP", status: "todo", owner: CN, due: "May 15", kuIds: ["DEC-031"] },
        ],
      },
    ],
  },
  {
    id: "unified-product-catalog",
    slug: "unified-product-catalog",
    name: "Unified Product Catalog",
    status: "Planned",
    valueStage: "Scoped",
    valueOutcome: "One SKU truth across storefront + billing",
    valueHeadline: "Single SKU source of truth",
    valueSubline: "Retire dual catalogs causing price drift",
    progress: 8,
    owner: JK,
    due: "Jun 1",
    targetLabel: "Target Jun 1, 2027",
    kuIds: ["ARC-021"],
    ontologyGapCount: 0,
    startMonth: 4,
    endMonth: 4,
    governingKus: [
      { id: "ARC-021", title: "Catalog service owns SKU identity", status: "verified", milestones: ["M1"] },
    ],
    proposal: null,
    activity: [],
    milestones: [
      {
        id: "upc-m1",
        code: "M1",
        title: "SKU identity cutover",
        doneCount: 0,
        totalCount: 2,
        valueUnlock: "Unlocks price parity",
        stage: "Scoped",
        progress: 0,
        kuIds: ["ARC-021"],
        owner: JK,
        due: "Jun 1",
        status: "planned",
        startMonth: 4,
        endMonth: 4,
        tasks: [
          { id: "upc-t1", title: "Map legacy SKUs to catalog IDs", status: "planned", owner: JK, due: "May 10", kuIds: ["ARC-021"] },
          { id: "upc-t2", title: "Deprecate storefront-local prices", status: "todo", owner: ML, due: "Jun 1", kuIds: ["ARC-021"] },
        ],
      },
    ],
  },
  {
    id: "returns-portal-refresh",
    slug: "returns-portal-refresh",
    name: "Returns Portal Refresh",
    status: "Completed",
    valueStage: "Realized",
    valueOutcome: "$95K/yr returns ops savings · realized",
    valueHeadline: "+$95K/yr returns ops savings",
    valueSubline: "Self-serve RMA labels cut average handle time 60%",
    progress: 100,
    owner: AR,
    due: "Dec 8",
    targetLabel: "Shipped Dec 8, 2026",
    kuIds: ["DEC-008", "WF-003"],
    ontologyGapCount: 0,
    startMonth: 0,
    endMonth: 0,
    governingKus: [
      { id: "DEC-008", title: "Self-serve RMA without agent", status: "verified", milestones: ["M1"] },
      { id: "WF-003", title: "Returns label print path", status: "verified", milestones: ["M1"] },
    ],
    proposal: null,
    activity: [{ id: "e1", text: "Claude MCP archived realized value note", age: "2w" }],
    milestones: [
      {
        id: "rp-m1",
        code: "M1",
        title: "Self-serve RMA",
        doneCount: 3,
        totalCount: 3,
        valueUnlock: "Value realized",
        stage: "Realized",
        progress: 100,
        kuIds: ["DEC-008"],
        owner: AR,
        due: "Dec 8",
        status: "done",
        startMonth: 0,
        endMonth: 0,
        tasks: [
          { id: "rp-t1", title: "Ship RMA wizard", status: "done", owner: AR, due: "Nov 20", kuIds: ["DEC-008"], done: true },
          { id: "rp-t2", title: "Print labels in portal", status: "done", owner: CN, due: "Nov 28", kuIds: ["WF-003"], done: true },
          { id: "rp-t3", title: "Close ops queue for simple returns", status: "done", owner: AR, due: "Dec 8", kuIds: ["DEC-008"], done: true },
        ],
      },
    ],
  },
];

export function countProjectTasks(project: FluxProject): { done: number; total: number } {
  let done = 0;
  let total = 0;
  for (const milestone of project.milestones) {
    for (const task of milestone.tasks) {
      total += 1;
      if (task.done || task.status === "done") done += 1;
    }
  }
  return { done, total };
}

export function countVerifiedKus(project: FluxProject): { verified: number; total: number } {
  const total = project.governingKus.length;
  const verified = project.governingKus.filter((ku) => ku.status === "verified").length;
  return { verified, total };
}

export function projectStageLabel(status: ProjectStatus): string {
  return status;
}

export function valueStageLabel(stage: ValueStage): string {
  return stage;
}

export function statusIconForProject(project: FluxProject): RowStatusIcon {
  if (project.status === "Completed" || project.valueStage === "Realized") return "done";
  if (project.status === "At Risk" || project.milestones.some((m) => m.status === "at_risk")) {
    return "at_risk";
  }
  if (project.status === "Planned" || project.valueStage === "Scoped") return "planned";
  if (project.valueStage === "Delivering" || project.valueStage === "Validating") return "delivering";
  return "todo";
}

export function deliveryLabel(project: FluxProject): string {
  if (project.status === "Completed") return "Completed";
  if (project.valueStage === "Delivering") return "In Delivery";
  if (project.valueStage === "Validating") return "Validating";
  if (project.valueStage === "Scoped") return "Scoped";
  if (project.valueStage === "Realized") return "Realized";
  return project.status;
}

export function findFluxProject(idOrSlug: string): FluxProject | null {
  const key = decodeURIComponent(idOrSlug);
  return (
    FLUX_PROJECT_FIXTURES.find((p) => p.id === key || p.slug === key) ?? null
  );
}

export function listFluxOwners(projects: FluxProject[] = FLUX_PROJECT_FIXTURES): string[] {
  return [...new Set(projects.map((p) => p.owner.name))].sort();
}

export function filterFluxProjects(
  projects: FluxProject[],
  filter: ProjectsFilterState,
): FluxProject[] {
  return projects.filter((project) => {
    if (filter.status !== "Any" && project.status !== filter.status) return false;
    if (filter.owner !== "Any" && project.owner.name !== filter.owner) return false;
    if (filter.ontologyGap === "Has gap" && project.ontologyGapCount <= 0) return false;
    if (filter.ontologyGap === "No gap" && project.ontologyGapCount > 0) return false;
    return true;
  });
}

export type FluxStatusGroup = {
  status: ProjectStatus;
  label: string;
  projects: FluxProject[];
};

const LIST_STATUS_ORDER: ProjectStatus[] = ["Active", "Planned", "Completed", "At Risk"];

export function groupFluxProjectsByStatus(projects: FluxProject[]): FluxStatusGroup[] {
  return LIST_STATUS_ORDER.map((status) => ({
    status,
    label: status,
    projects: projects.filter((p) => p.status === status),
  })).filter((g) => g.projects.length > 0);
}

export type FluxBoardColumn = {
  id: string;
  label: string;
  projects: FluxProject[];
};

const VALUE_STAGE_ORDER: ValueStage[] = ["Scoped", "Validating", "Delivering", "Realized"];

export function boardColumnsByValueStage(projects: FluxProject[]): FluxBoardColumn[] {
  return VALUE_STAGE_ORDER.map((stage) => ({
    id: stage,
    label: stage,
    projects: projects.filter((p) => p.valueStage === stage),
  }));
}

/**
 * Prefer live workspace project rows when a caller passes them; otherwise
 * fall back to Meridian Commerce fixtures so the UI always renders crisply.
 */
export function selectFluxProjects(live?: FluxProject[] | null): FluxProject[] {
  if (live && live.length > 0) return live;
  return FLUX_PROJECT_FIXTURES;
}
