import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  crumbsForPath,
  isNavActive,
  isTriageSectionActive,
  V2_BOTTOM_BAR,
  V2_NAV_GROUPS,
  V2_NAV_TOP,
} from "../src/lib/v2/nav";
import { normalizeStatusKind } from "../src/components/v2/status-icon";

const root = join(process.cwd());

test("status mapping covers Linear icon kinds", () => {
  assert.equal(normalizeStatusKind("Confirmed"), "Confirmed");
  assert.equal(normalizeStatusKind("accepted"), "Confirmed");
  assert.equal(normalizeStatusKind("Proposed"), "Proposed");
  assert.equal(normalizeStatusKind("Unresolved"), "Unresolved");
  assert.equal(normalizeStatusKind("Rejected"), "Rejected");
  assert.equal(normalizeStatusKind("Superseded"), "Superseded");
  assert.equal(normalizeStatusKind("blocked"), "Blocked");
  assert.equal(normalizeStatusKind("done"), "Done");
  assert.equal(normalizeStatusKind("nope"), null);
});

test("v4 nav IA matches Work first, Capture mid-rail, Triage under Knowledge units", () => {
  assert.deepEqual(
    V2_NAV_TOP.map((item) => item.label),
    ["Capture"],
  );
  assert.deepEqual(
    V2_NAV_GROUPS.map((group) => group.id),
    ["work", "context", "history"],
  );
  const ku = V2_NAV_GROUPS.find((g) => g.id === "context")!.items.find((i) => i.href === "/knowledge-units");
  assert.deepEqual(ku?.children?.map((c) => c.label), ["Triage"]);
  assert.equal(isTriageSectionActive("/triage/reviews"), true);
  assert.equal(isNavActive("/triage/reviews", "/triage"), true);
  assert.deepEqual(
    V2_BOTTOM_BAR.map((item) => item.href),
    ["/triage", "/projects", "/knowledge-units", "/search", "/capture"],
  );
  assert.deepEqual(crumbsForPath("/change-log"), [
    { label: "History", href: "/sources" },
    { label: "Change log" },
  ]);
});

test("v2 barrel exports the new foundation components", () => {
  const index = readFileSync(join(root, "src/components/v2/index.ts"), "utf8");
  for (const name of [
    "List",
    "ListGroup",
    "ListRow",
    "StatusIcon",
    "HeardQuote",
    "DetailLayout",
    "PropertiesPanel",
    "BottomBar",
    "BottomSheet",
    "Skeleton",
  ]) {
    assert.match(index, new RegExp(`\\b${name}\\b`));
  }
});

test("v4 tokens replace navy sidebar and keep legacy aliases", () => {
  const css = readFileSync(join(root, "src/app/v2.css"), "utf8");
  assert.match(css, /--bg-sidebar:\s*#f5f5f5/);
  assert.match(css, /--accent:\s*#5e6ad2/);
  assert.match(css, /--ent-role:\s*#5e6ad2/);
  assert.match(css, /--focus-ring:\s*0 0 0 2px #fff,\s*0 0 0 4px #5e6ad2/);
  assert.match(css, /--ink:\s*var\(--text-1\)/);
  assert.match(css, /--side:\s*var\(--bg-sidebar\)/);
  assert.doesNotMatch(css, /--side:\s*#0a0a0a/);
  assert.doesNotMatch(css, /background:\s*#0a0a0a/);
});

test("app shell has no desktop top-bar search or New capture chrome", () => {
  const shell = readFileSync(join(root, "src/components/v2/app-shell.tsx"), "utf8");
  assert.doesNotMatch(shell, /New capture/);
  assert.doesNotMatch(shell, /v2-new-capture/);
  assert.match(shell, /WaitingBell/);
  assert.match(shell, /BottomBar/);
  assert.match(shell, /V2_NAV_TOP/);
  assert.match(shell, /V2_NAV_SETTINGS/);
});

test("settings page renders General Approvals Privacy shell", () => {
  const page = readFileSync(join(root, "src/app/(pilot)/settings/page.tsx"), "utf8");
  assert.match(page, /SettingsShell/);
  assert.match(page, /SettingsSections/);
  assert.match(page, /displayMode/);
});
