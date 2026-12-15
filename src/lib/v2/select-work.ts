import {
  WORK_PROJECT_FIXTURES,
  WORK_SUMMARY_FIXTURE,
  WORK_TASK_FIXTURES,
  WORK_WAITING_CARD_FIXTURES,
  projectStageLabel,
  type ProjectStage,
  type TaskBucket,
  type TaskReadiness,
  type WorkProjectFixture,
  type WorkTaskFixture,
  type WorkWaitingCard,
} from "./work-page-fixtures";

export type ProjectViewMode = "list" | "board";
export type ProjectScope = "all" | "active" | "mine";

export type ProjectsQuery = {
  stage?: ProjectStage | "Any";
  lead?: string | "Any";
  /** View-bar scope: All projects / Active / Mine */
  scope?: ProjectScope;
  view?: ProjectViewMode;
  selectedId?: string | null;
  /** Demo: force empty or error for empty/error state pages */
  demoState?: "ok" | "empty" | "error";
};

export type TasksQuery = {
  tab?: "mine" | "open" | "unassigned" | "done";
  projectId?: string | "All";
  readiness?: TaskReadiness | "Any";
  selectedId?: string | null;
  demoState?: "ok" | "empty" | "error";
  /** ISO "today" for overdue grouping — defaults to 2026-12-13 for stable fixtures */
  today?: string;
};

export type WorkSummary = {
  projectCount: number;
  unitCount: number;
  workspaceBlurb: string;
  draftPrs: number;
  conflicts: number;
  tasksDueThisWeek: number;
};

/** Board column order matches Linear reference (Planned first). */
const BOARD_STAGES: ProjectStage[] = ["Proposed", "Active", "Blocked", "Shipped"];

/** List group order matches v4-01 (Active first). */
const LIST_STAGES: ProjectStage[] = ["Active", "Proposed", "Blocked", "Shipped"];

export type ProjectStageGroup = {
  stage: ProjectStage;
  label: string;
  projects: WorkProjectFixture[];
};

/** Load projects for the Work pages. Uses WORK_PROJECT_FIXTURES until a repository stage query exists. */
export function selectWorkProjects(query: ProjectsQuery = {}): {
  projects: WorkProjectFixture[];
  filtered: WorkProjectFixture[];
  selected: WorkProjectFixture | null;
  leads: string[];
  stages: ProjectStage[];
  board: { stage: ProjectStage; label: string; projects: WorkProjectFixture[] }[];
  groups: ProjectStageGroup[];
  waiting: WorkWaitingCard[];
  summary: WorkSummary;
  view: ProjectViewMode;
  scope: ProjectScope;
  demoState: "ok" | "empty" | "error";
} {
  const demoState = query.demoState ?? "ok";
  const view = query.view === "board" ? "board" : "list";
  const scope: ProjectScope =
    query.scope === "active" || query.scope === "mine" ? query.scope : "all";
  const all = WORK_PROJECT_FIXTURES;
  const leads = [...new Set(all.map((p) => p.lead))].sort();

  if (demoState === "empty") {
    return {
      projects: [],
      filtered: [],
      selected: null,
      leads,
      stages: BOARD_STAGES,
      board: BOARD_STAGES.map((stage) => ({ stage, label: projectStageLabel(stage), projects: [] })),
      groups: [],
      waiting: [],
      summary: emptySummary(),
      view,
      scope,
      demoState,
    };
  }

  if (demoState === "error") {
    return {
      projects: [],
      filtered: [],
      selected: null,
      leads,
      stages: BOARD_STAGES,
      board: BOARD_STAGES.map((stage) => ({ stage, label: projectStageLabel(stage), projects: [] })),
      groups: [],
      waiting: [],
      summary: emptySummary(),
      view,
      scope,
      demoState,
    };
  }

  const stage = query.stage && query.stage !== "Any" ? query.stage : null;
  const lead = query.lead && query.lead !== "Any" ? query.lead : null;

  const filtered = all.filter((project) => {
    if (stage && project.stage !== stage) return false;
    if (lead && project.lead !== lead) return false;
    if (scope === "active" && project.stage !== "Active") return false;
    if (scope === "mine" && !project.mine) return false;
    return true;
  });

  const selectedId = query.selectedId ?? null;
  const selected = selectedId
    ? (filtered.find((p) => p.id === selectedId) ?? null)
    : null;

  const board = BOARD_STAGES.map((s) => ({
    stage: s,
    label: projectStageLabel(s),
    projects: filtered.filter((p) => p.stage === s),
  }));

  const groups = LIST_STAGES.map((s) => ({
    stage: s,
    label: projectStageLabel(s),
    projects: filtered.filter((p) => p.stage === s),
  })).filter((g) => g.projects.length > 0);

  const unitCount = all.reduce((sum, p) => sum + p.units, 0);

  return {
    projects: all,
    filtered,
    selected,
    leads,
    stages: BOARD_STAGES,
    board,
    groups,
    waiting: WORK_WAITING_CARD_FIXTURES,
    summary: {
      projectCount: all.length,
      unitCount,
      workspaceBlurb: WORK_SUMMARY_FIXTURE.workspaceBlurb,
      draftPrs: WORK_SUMMARY_FIXTURE.draftPrs,
      conflicts: WORK_SUMMARY_FIXTURE.conflicts,
      tasksDueThisWeek: WORK_SUMMARY_FIXTURE.tasksDueThisWeek,
    },
    view,
    scope,
    demoState,
  };
}

function emptySummary(): WorkSummary {
  return {
    projectCount: 0,
    unitCount: 0,
    workspaceBlurb: WORK_SUMMARY_FIXTURE.workspaceBlurb,
    draftPrs: 0,
    conflicts: 0,
    tasksDueThisWeek: 0,
  };
}

export function taskBucket(task: WorkTaskFixture, today: string): TaskBucket {
  if (task.state === "done") return "done";
  if (!task.due) return "later";
  if (task.due < today) return "overdue";
  const endOfThisWeek = addDays(today, 7);
  if (task.due <= endOfThisWeek) return "this_week";
  const endOfNextWeek = addDays(today, 14);
  if (task.due <= endOfNextWeek) return "next_week";
  return "later";
}

function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function formatDueLabel(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(`${iso}T12:00:00Z`);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export function formatDueLong(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(`${iso}T12:00:00Z`);
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function readinessLabel(readiness: TaskReadiness): string {
  switch (readiness) {
    case "ready":
      return "Ready to act";
    case "owner_missing":
      return "owner missing";
    case "criteria_missing":
      return "criteria missing";
    case "blocked_oq":
      return "Blocked by OQ";
  }
}

/** Clamp and validate fictional progress for rings / tests. */
export function clampProgress(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

/** Load tasks for the Work → Tasks page. Uses WORK_TASK_FIXTURES (+ app-only fields). */
export function selectWorkTasks(query: TasksQuery = {}): {
  tasks: WorkTaskFixture[];
  filtered: WorkTaskFixture[];
  selected: WorkTaskFixture | null;
  groups: { bucket: TaskBucket; label: string; tasks: WorkTaskFixture[] }[];
  counts: { mine: number; open: number; unassigned: number; done: number };
  projects: { id: string; name: string }[];
  demoState: "ok" | "empty" | "error";
  tab: NonNullable<TasksQuery["tab"]>;
  openCount: number;
  overdueCount: number;
} {
  const demoState = query.demoState ?? "ok";
  const tab = query.tab ?? "mine";
  const today = query.today ?? "2026-12-13";
  const all = WORK_TASK_FIXTURES;
  const projects = [...new Map(all.map((t) => [t.projectId, { id: t.projectId, name: t.projectName }])).values()];

  const counts = {
    mine: all.filter((t) => t.state === "open" && t.assignedToMe).length,
    open: all.filter((t) => t.state === "open").length,
    unassigned: all.filter((t) => t.state === "open" && !t.owner).length,
    done: all.filter((t) => t.state === "done").length,
  };

  if (demoState === "empty" || demoState === "error") {
    return {
      tasks: [],
      filtered: [],
      selected: null,
      groups: [],
      counts: { mine: 0, open: 0, unassigned: 0, done: 0 },
      projects,
      demoState,
      tab,
      openCount: 0,
      overdueCount: 0,
    };
  }

  const projectId = query.projectId && query.projectId !== "All" ? query.projectId : null;
  const readiness = query.readiness && query.readiness !== "Any" ? query.readiness : null;

  let filtered = all.filter((task) => {
    if (projectId && task.projectId !== projectId) return false;
    if (readiness && task.readiness !== readiness) return false;
    if (tab === "mine") return task.state === "open" && task.assignedToMe;
    if (tab === "open") return task.state === "open";
    if (tab === "unassigned") return task.state === "open" && !task.owner;
    if (tab === "done") return task.state === "done";
    return true;
  });

  const bucketOrder: TaskBucket[] =
    tab === "done" ? ["done"] : ["overdue", "this_week", "next_week", "later"];
  const groups = bucketOrder
    .map((bucket) => ({
      bucket,
      label: bucketLabel(bucket),
      tasks: filtered.filter((t) => taskBucket(t, today) === bucket),
    }))
    .filter((g) => g.tasks.length > 0);

  filtered = groups.flatMap((g) => g.tasks);

  const preferred =
    query.selectedId ??
    filtered.find((t) => t.readiness === "ready" && taskBucket(t, today) === "this_week")?.id ??
    filtered[0]?.id ??
    null;
  const selected = filtered.find((t) => t.id === preferred) ?? filtered[0] ?? null;

  const overdueCount = all.filter((t) => t.state === "open" && taskBucket(t, today) === "overdue").length;

  return {
    tasks: all,
    filtered,
    selected,
    groups,
    counts,
    projects,
    demoState,
    tab,
    openCount: counts.open,
    overdueCount,
  };
}

function bucketLabel(bucket: TaskBucket): string {
  switch (bucket) {
    case "overdue":
      return "Overdue";
    case "this_week":
      return "This week";
    case "next_week":
      return "Next week";
    case "later":
      return "Later";
    case "done":
      return "Done";
  }
}

/** Resolve a project by id or slug for /projects/[id]. */
export function findWorkProject(idOrSlug: string): WorkProjectFixture | null {
  return (
    WORK_PROJECT_FIXTURES.find((p) => p.id === idOrSlug || p.slug === idOrSlug) ?? null
  );
}

/** Resolve a task by id for /tasks/[id]. */
export function findWorkTask(id: string): WorkTaskFixture | null {
  return WORK_TASK_FIXTURES.find((t) => t.id === id) ?? null;
}

/** Linked open/done tasks for a project detail Overview. */
export function selectProjectTasks(projectId: string): WorkTaskFixture[] {
  return WORK_TASK_FIXTURES.filter((t) => t.projectId === projectId);
}

/** Sidebar badge: open tasks assigned to the demo steward. */
export function selectTasksNavCount(): number {
  return WORK_TASK_FIXTURES.filter((t) => t.state === "open" && t.assignedToMe).length;
}

export { projectStageLabel };
