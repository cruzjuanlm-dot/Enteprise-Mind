import assert from "node:assert/strict";
import test from "node:test";
import {
  formatDueLabel,
  readinessLabel,
  selectTasksNavCount,
  selectWorkProjects,
  selectWorkTasks,
  taskBucket,
} from "../src/lib/v2/select-work";
import { WORK_PROJECT_FIXTURES, WORK_TASK_FIXTURES } from "../src/lib/v2/work-page-fixtures";

test("work project fixtures are Hearthline/Kilnwatch only", () => {
  const blob = JSON.stringify(WORK_PROJECT_FIXTURES).toLowerCase();
  assert.equal(blob.includes("juniper"), false);
  assert.equal(blob.includes("cottage-food"), false);
  assert.ok(blob.includes("kilnwatch") || blob.includes("hearthline") || blob.includes("calibration"));
});

test("selectWorkProjects returns list density and board columns", () => {
  const data = selectWorkProjects({ view: "list" });
  assert.equal(data.demoState, "ok");
  assert.ok(data.filtered.length >= 6);
  assert.equal(data.selected, null);
  assert.ok(data.groups.some((g) => g.projects.some((p) => p.name === "Kilnwatch teaching release")));
  assert.equal(data.summary.projectCount, WORK_PROJECT_FIXTURES.length);

  const selected = selectWorkProjects({ view: "list", selectedId: "project.kilnwatch" });
  assert.equal(selected.selected?.name, "Kilnwatch teaching release");

  const board = selectWorkProjects({ view: "board" });
  assert.deepEqual(
    board.board.map((c) => c.stage),
    ["Proposed", "Active", "Blocked", "Shipped"],
  );
  assert.ok(board.board.find((c) => c.stage === "Active")!.projects.length >= 1);
  assert.ok(board.board.find((c) => c.stage === "Blocked")!.projects.length >= 1);
});

test("selectWorkProjects filters by stage and lead", () => {
  const proposed = selectWorkProjects({ stage: "Proposed" });
  assert.ok(proposed.filtered.every((p) => p.stage === "Proposed"));
  assert.ok(proposed.filtered.length >= 1);

  const lead = proposed.filtered[0]!.lead;
  const byLead = selectWorkProjects({ lead });
  assert.ok(byLead.filtered.every((p) => p.lead === lead));
});

test("selectWorkProjects empty and error demo states", () => {
  const empty = selectWorkProjects({ demoState: "empty" });
  assert.equal(empty.filtered.length, 0);
  assert.equal(empty.demoState, "empty");

  const error = selectWorkProjects({ demoState: "error" });
  assert.equal(error.demoState, "error");
  assert.equal(error.filtered.length, 0);
});

test("selectWorkTasks groups overdue / this week / later and counts nav badge", () => {
  const today = "2026-12-13";
  const mine = selectWorkTasks({ tab: "mine", today });
  assert.equal(mine.counts.mine, selectTasksNavCount());
  assert.ok(mine.counts.mine >= 1);
  assert.ok(mine.groups.some((g) => g.bucket === "overdue"));
  assert.ok(mine.groups.some((g) => g.bucket === "this_week"));
  assert.ok(mine.selected);
  assert.equal(mine.selected?.readiness, "ready");

  const open = selectWorkTasks({ tab: "open", today });
  assert.equal(open.filtered.length, mine.counts.open);

  const unassigned = selectWorkTasks({ tab: "unassigned", today });
  assert.ok(unassigned.filtered.every((t) => !t.owner));

  const done = selectWorkTasks({ tab: "done", today });
  assert.ok(done.filtered.every((t) => t.state === "done"));
});

test("taskBucket and readiness helpers", () => {
  const overdue = WORK_TASK_FIXTURES.find((t) => t.due === "2026-12-12")!;
  assert.equal(taskBucket(overdue, "2026-12-13"), "overdue");
  assert.equal(formatDueLabel("2026-12-15"), "Dec 15");
  assert.equal(readinessLabel("owner_missing"), "owner missing");
  assert.equal(readinessLabel("blocked_oq"), "Blocked by OQ");
});

test("task fixtures keep due/dependencies/approval as app-only fields", () => {
  const ready = WORK_TASK_FIXTURES.find((t) => t.id === "action-item.publish-bench-checklist")!;
  assert.ok(ready.due);
  assert.ok(ready.dependencies);
  assert.ok(ready.approval);
  assert.equal(ready.readiness, "ready");
});

test("tasks empty and error demo states", () => {
  assert.equal(selectWorkTasks({ demoState: "empty" }).filtered.length, 0);
  assert.equal(selectWorkTasks({ demoState: "error" }).demoState, "error");
});
