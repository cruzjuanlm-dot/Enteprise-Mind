import assert from "node:assert/strict";
import test from "node:test";
import {
  clampProgress,
  findWorkProject,
  findWorkTask,
  selectWorkProjects,
  selectWorkTasks,
  taskBucket,
} from "../src/lib/v2/select-work";
import {
  WORK_PROJECT_FIXTURES,
  WORK_TASK_FIXTURES,
  WORK_WAITING_CARD_FIXTURES,
  projectStageLabel,
} from "../src/lib/v2/work-page-fixtures";

const TODAY = "2026-12-13";

test("v4 projects group by status with Planned label for Proposed", () => {
  const data = selectWorkProjects({ view: "list" });
  assert.deepEqual(
    data.groups.map((g) => g.label),
    ["Active", "Planned", "Blocked", "Shipped"].filter((label) =>
      data.groups.some((g) => g.label === label),
    ),
  );
  assert.equal(projectStageLabel("Proposed"), "Planned");
  assert.ok(data.groups[0]?.stage === "Active");
  assert.ok(data.waiting.length === WORK_WAITING_CARD_FIXTURES.length);
  assert.ok(data.waiting.every((card) => card.kind === "review" || card.kind === "question"));
});

test("v4 project scope filters Active and Mine", () => {
  const active = selectWorkProjects({ scope: "active" });
  assert.ok(active.filtered.length >= 1);
  assert.ok(active.filtered.every((p) => p.stage === "Active"));

  const mine = selectWorkProjects({ scope: "mine" });
  assert.ok(mine.filtered.length >= 1);
  assert.ok(mine.filtered.every((p) => p.mine));
});

test("v4 progress percent stays within 0 to 100", () => {
  for (const project of WORK_PROJECT_FIXTURES) {
    assert.ok(project.progressPercent >= 0 && project.progressPercent <= 100);
    assert.equal(clampProgress(project.progressPercent), project.progressPercent);
  }
  assert.equal(clampProgress(-4), 0);
  assert.equal(clampProgress(140), 100);
  assert.equal(clampProgress(Number.NaN), 0);
});

test("v4 board columns keep stage query values and Planned labels", () => {
  const board = selectWorkProjects({ view: "board" });
  assert.deepEqual(
    board.board.map((c) => c.stage),
    ["Proposed", "Active", "Blocked", "Shipped"],
  );
  assert.equal(board.board[0]?.label, "Planned");
});

test("v4 tasks group by week including next week and later", () => {
  const open = selectWorkTasks({ tab: "open", today: TODAY });
  const buckets = open.groups.map((g) => g.bucket);
  assert.ok(buckets.includes("overdue"));
  assert.ok(buckets.includes("this_week"));
  assert.ok(buckets.includes("next_week"));
  assert.ok(buckets.includes("later"));

  const next = WORK_TASK_FIXTURES.find((t) => t.id === "task.log-peak-celsius")!;
  assert.equal(taskBucket(next, TODAY), "next_week");
  const later = WORK_TASK_FIXTURES.find((t) => t.id === "task.partner-key-rotation")!;
  assert.equal(taskBucket(later, TODAY), "later");
});

test("v4 task tab filters keep mine / open / unassigned / done", () => {
  const mine = selectWorkTasks({ tab: "mine", today: TODAY });
  assert.ok(mine.filtered.every((t) => t.assignedToMe && t.state === "open"));

  const open = selectWorkTasks({ tab: "open", today: TODAY });
  assert.ok(open.filtered.every((t) => t.state === "open"));
  assert.equal(open.filtered.length, mine.counts.open);

  const unassigned = selectWorkTasks({ tab: "unassigned", today: TODAY });
  assert.ok(unassigned.filtered.every((t) => !t.owner && t.state === "open"));

  const done = selectWorkTasks({ tab: "done", today: TODAY });
  assert.ok(done.filtered.every((t) => t.state === "done"));
  assert.ok(done.groups.every((g) => g.bucket === "done"));
});

test("v4 findWorkProject and findWorkTask resolve detail routes", () => {
  assert.equal(findWorkProject("project.kilnwatch")?.name, "Kilnwatch teaching release");
  assert.equal(findWorkProject("kilnwatch")?.id, "project.kilnwatch");
  assert.equal(findWorkProject("missing"), null);

  const task = findWorkTask("action-item.publish-bench-checklist");
  assert.ok(task);
  assert.ok(task!.due);
  assert.ok(task!.dependencies);
  assert.ok(task!.approval);
  assert.equal(findWorkTask("nope"), null);
});

test("v4 work fixtures stay Hearthline/Kilnwatch only", () => {
  const blob = JSON.stringify({
    projects: WORK_PROJECT_FIXTURES,
    tasks: WORK_TASK_FIXTURES,
    waiting: WORK_WAITING_CARD_FIXTURES,
  }).toLowerCase();
  assert.equal(blob.includes("juniper"), false);
  assert.equal(blob.includes("cottage-food"), false);
  assert.equal(blob.includes("feld"), false);
  assert.ok(blob.includes("kilnwatch") || blob.includes("hearthline"));
});
