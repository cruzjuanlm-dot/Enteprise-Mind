import assert from "node:assert/strict";
import test from "node:test";
import { crumbsForPath, flatNavItems, isNavActive, V2_NAV_GROUPS } from "../src/lib/v2/nav";

test("v2 nav has exactly three sections with the approved IA", () => {
  assert.deepEqual(
    V2_NAV_GROUPS.map((group) => group.id),
    ["work", "context", "capture"],
  );
  assert.deepEqual(
    V2_NAV_GROUPS.map((group) => group.label),
    ["Work", "Context", "Capture"],
  );
  assert.deepEqual(
    flatNavItems().map((item) => item.label),
    [
      "Projects",
      "Tasks",
      "Ontology",
      "Register",
      "Knowledge units",
      "Capture",
      "Triage & conflicts",
      "Sources",
      "Change log",
    ],
  );
});

test("projects is active for the landing path and project detail", () => {
  assert.equal(isNavActive("/", "/projects"), true);
  assert.equal(isNavActive("/projects", "/projects"), true);
  assert.equal(isNavActive("/projects/kilnwatch", "/projects"), true);
  assert.equal(isNavActive("/tasks", "/projects"), false);
  assert.equal(isNavActive("/triage/reviews", "/triage"), true);
});

test("crumbs follow the three-section IA", () => {
  assert.deepEqual(crumbsForPath("/"), [{ label: "Work" }, { label: "Projects" }]);
  assert.deepEqual(crumbsForPath("/triage"), [{ label: "Capture" }, { label: "Triage & conflicts" }]);
  assert.deepEqual(crumbsForPath("/ontology"), [{ label: "Context" }, { label: "Ontology" }]);
});
