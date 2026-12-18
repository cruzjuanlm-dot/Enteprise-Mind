import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  boardColumnsByValueStage,
  countProjectTasks,
  countVerifiedKus,
  filterFluxProjects,
  findFluxProject,
  FLUX_PROJECT_FIXTURES,
  groupFluxProjectsByStatus,
  selectFluxProjects,
} from "../src/lib/v2/projects-flux";

const root = process.cwd();

test("Meridian Commerce fixtures include Checkout Latency Reduction density", () => {
  const projects = selectFluxProjects();
  assert.ok(projects.length >= 5);
  const checkout = findFluxProject("checkout-latency-reduction");
  assert.ok(checkout);
  assert.equal(checkout!.name, "Checkout Latency Reduction");
  assert.ok(checkout!.milestones.length >= 3);
  assert.ok(checkout!.governingKus.length >= 4);
  assert.ok(checkout!.proposal);
  assert.equal(checkout!.ontologyGapCount, 1);

  const groups = groupFluxProjectsByStatus(projects);
  assert.ok(groups.some((g) => g.status === "Active" && g.projects.length >= 1));
  assert.ok(groups.some((g) => g.status === "Planned" && g.projects.length >= 1));
});

test("filterFluxProjects and board columns work client-side", () => {
  const active = filterFluxProjects(FLUX_PROJECT_FIXTURES, {
    status: "Active",
    owner: "Any",
    ontologyGap: "Any",
  });
  assert.ok(active.every((p) => p.status === "Active"));
  assert.ok(active.length >= 1);

  const gaps = filterFluxProjects(FLUX_PROJECT_FIXTURES, {
    status: "Any",
    owner: "Any",
    ontologyGap: "Has gap",
  });
  assert.ok(gaps.every((p) => p.ontologyGapCount > 0));

  const board = boardColumnsByValueStage(FLUX_PROJECT_FIXTURES);
  assert.deepEqual(
    board.map((c) => c.id),
    ["Scoped", "Validating", "Delivering", "Realized"],
  );
  assert.ok(board.find((c) => c.id === "Delivering")!.projects.length >= 1);
});

test("checkout project task and KU readiness counters", () => {
  const checkout = findFluxProject("checkout-latency-reduction")!;
  const tasks = countProjectTasks(checkout);
  assert.equal(tasks.total, 11);
  assert.equal(tasks.done, 7);
  const kus = countVerifiedKus(checkout);
  assert.equal(kus.total, 6);
  assert.equal(kus.verified, 5);
});

test("projects pages wire List/Board/Timeline and Value Contract UI", () => {
  const page = readFileSync(join(root, "src/app/(pilot)/projects/page.tsx"), "utf8");
  const workspace = readFileSync(join(root, "src/app/(pilot)/projects/projects-workspace.tsx"), "utf8");
  const detail = readFileSync(join(root, "src/app/(pilot)/projects/project-detail-workspace.tsx"), "utf8");
  const detailPage = readFileSync(join(root, "src/app/(pilot)/projects/[id]/page.tsx"), "utf8");

  assert.match(page, /ProjectsWorkspace/);
  assert.match(page, /selectFluxProjects/);
  assert.match(workspace, /List/);
  assert.match(workspace, /Board/);
  assert.match(workspace, /Timeline/);
  assert.match(workspace, /projects-list/);
  assert.match(workspace, /projects-board/);
  assert.match(workspace, /projects-timeline/);
  assert.match(detailPage, /findFluxProject/);
  assert.match(detail, /Value contract|Target value outcome/);
  assert.match(detail, /MCP proposal/);
  assert.match(detail, /projects-detail/);
});

test("app shell shows MCP indicator above settings", () => {
  const shell = readFileSync(join(root, "src/components/v2/app-shell.tsx"), "utf8");
  assert.match(shell, /MCP · 3 connected/);
  assert.match(shell, /Claude · Cursor · ChatGPT/);
  assert.match(shell, /v2-mcp-indicator/);
});
