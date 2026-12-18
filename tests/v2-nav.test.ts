import assert from "node:assert/strict";
import test from "node:test";
import {
  crumbsForPath,
  flatNavItems,
  isNavActive,
  isTriageSectionActive,
  V2_BOTTOM_BAR,
  V2_NAV_GROUPS,
  V2_NAV_SETTINGS,
  V2_NAV_TOP,
} from "../src/lib/v2/nav";

test("v4 nav puts Work first, Capture mid-rail, Triage under Knowledge units", () => {
  assert.deepEqual(
    V2_NAV_TOP.map((item) => item.label),
    ["Capture"],
  );
  assert.deepEqual(
    V2_NAV_GROUPS.map((group) => group.id),
    ["work", "context", "history"],
  );
  assert.deepEqual(
    V2_NAV_GROUPS.map((group) => group.label),
    ["Work", "Context", "History"],
  );
  assert.equal(V2_NAV_SETTINGS.href, "/settings");

  const work = V2_NAV_GROUPS.find((g) => g.id === "work")!;
  assert.deepEqual(
    work.items.map((item) => item.label),
    ["Projects", "My Tasks"],
  );
  assert.equal(work.items.find((i) => i.label === "My Tasks")?.countKey, "tasks");

  const context = V2_NAV_GROUPS.find((g) => g.id === "context")!;
  assert.deepEqual(
    context.items.map((item) => item.label),
    ["Knowledge units", "Ontology", "Register"],
  );
  const ku = context.items.find((item) => item.label === "Knowledge units")!;
  assert.deepEqual(
    ku.children?.map((item) => ({ label: item.label, href: item.href, countKey: item.countKey })),
    [{ label: "Triage", href: "/triage", countKey: "triage" }],
  );

  assert.deepEqual(
    V2_NAV_GROUPS.find((g) => g.id === "history")!.items.map((item) => item.label),
    ["Sources", "Change log"],
  );
});

test("phone bottom bar is Triage, Projects, Units, Search, Capture", () => {
  assert.deepEqual(
    V2_BOTTOM_BAR.map((item) => item.label),
    ["Triage", "Projects", "Units", "Search", "Capture"],
  );
  assert.equal(V2_BOTTOM_BAR.find((item) => item.label === "Units")?.href, "/knowledge-units");
});

test("projects is active for the landing path and project detail", () => {
  assert.equal(isNavActive("/", "/projects"), true);
  assert.equal(isNavActive("/projects", "/projects"), true);
  assert.equal(isNavActive("/projects/checkout-latency-reduction", "/projects"), true);
  assert.equal(isNavActive("/tasks", "/projects"), false);
});

test("triage under Knowledge units highlights any triage route", () => {
  assert.equal(isNavActive("/triage", "/triage"), true);
  assert.equal(isNavActive("/triage/reviews", "/triage"), true);
  assert.equal(isNavActive("/triage", "/triage", "?tab=resolved"), true);
  assert.equal(isNavActive("/knowledge-units", "/triage"), false);
  assert.equal(isNavActive("/triage", "/knowledge-units"), false);
  assert.equal(isNavActive("/triage/reviews", "/knowledge-units"), false);
  assert.equal(isTriageSectionActive("/triage/reviews"), true);
  assert.equal(isTriageSectionActive("/projects"), false);
});

test("crumbs follow the v4 IA", () => {
  assert.deepEqual(crumbsForPath("/"), [
    { label: "Work", href: "/projects" },
    { label: "Projects" },
  ]);
  assert.deepEqual(crumbsForPath("/tasks"), [
    { label: "Work", href: "/projects" },
    { label: "My Tasks" },
  ]);
  assert.deepEqual(crumbsForPath("/triage"), [{ label: "Triage" }]);
  assert.deepEqual(crumbsForPath("/triage", "?tab=resolved"), [
    { label: "Triage", href: "/triage" },
    { label: "Resolved" },
  ]);
  assert.deepEqual(crumbsForPath("/ontology"), [
    { label: "Context", href: "/knowledge-units" },
    { label: "Ontology" },
  ]);
  assert.deepEqual(crumbsForPath("/settings"), [{ label: "Settings" }]);
});

test("flatNavItems includes Capture, Triage child, and settings", () => {
  const labels = flatNavItems().map((item) => item.label);
  assert.ok(labels.includes("Capture"));
  assert.ok(labels.includes("Triage"));
  assert.ok(labels.includes("My Tasks"));
  assert.ok(labels.includes("Settings"));
  assert.equal(labels.includes("Candidates"), false);
});
