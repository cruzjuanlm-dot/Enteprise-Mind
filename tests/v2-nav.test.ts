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

test("v4 nav has Triage + Capture, then Work / Context / History", () => {
  assert.deepEqual(
    V2_NAV_TOP.map((item) => item.label),
    ["Triage", "Capture"],
  );
  assert.deepEqual(
    V2_NAV_TOP[0]?.children?.map((item) => item.label),
    ["Candidates", "Reviews", "Resolved"],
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
  assert.deepEqual(
    V2_NAV_GROUPS.flatMap((group) => group.items.map((item) => item.label)),
    ["Projects", "Tasks", "Knowledge units", "Ontology", "Register", "Sources", "Change log"],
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
  assert.equal(isNavActive("/projects/kilnwatch", "/projects"), true);
  assert.equal(isNavActive("/tasks", "/projects"), false);
});

test("nested triage active states do not collide", () => {
  assert.equal(isNavActive("/triage", "/triage"), true);
  assert.equal(isNavActive("/triage", "/triage", "?tab=resolved"), false);
  assert.equal(isNavActive("/triage", "/triage?tab=resolved", "?tab=resolved"), true);
  assert.equal(isNavActive("/triage/reviews", "/triage"), false);
  assert.equal(isNavActive("/triage/reviews", "/triage/reviews"), true);
  assert.equal(isTriageSectionActive("/triage/reviews"), true);
  assert.equal(isTriageSectionActive("/projects"), false);
});

test("crumbs follow the v4 IA", () => {
  assert.deepEqual(crumbsForPath("/"), [
    { label: "Work", href: "/projects" },
    { label: "Projects" },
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

test("flatNavItems includes nested triage children and settings", () => {
  const labels = flatNavItems().map((item) => item.label);
  assert.ok(labels.includes("Candidates"));
  assert.ok(labels.includes("Reviews"));
  assert.ok(labels.includes("Resolved"));
  assert.ok(labels.includes("Settings"));
});
