import assert from "node:assert/strict";
import test from "node:test";
import {
  SETTINGS_APPROVALS_FIXTURE,
  SETTINGS_CONTENT_SECTIONS,
  SETTINGS_PRIVACY_FIXTURE,
  settingsNavGroups,
} from "../src/lib/v2/settings-view";
import { STANDARD_LABEL, STANDARD_VERSION } from "../src/lib/v2/standard-version";
import { displayMode } from "../src/lib/v2/workspace-mode";

test("settings nav lists General Members Workspace mode and linked pages", () => {
  const groups = settingsNavGroups({ includeAdmin: true });
  assert.equal(groups.length, 2);
  const workspace = groups[0]!;
  const account = groups[1]!;
  assert.equal(workspace.label, "Workspace");
  assert.deepEqual(
    workspace.items.map((item) => item.label),
    [
      "General",
      "Members and roles",
      "Workspace mode",
      "Standard",
      "Integrations",
      "Access tokens",
    ],
  );
  assert.equal(workspace.items.find((item) => item.id === "tokens")?.href, "/tokens");
  assert.equal(workspace.items.find((item) => item.id === "members")?.disabled, true);
  assert.equal(account.items.find((item) => item.id === "profile")?.href, "/profile");
  assert.equal(account.items.find((item) => item.id === "admin")?.href, "/admin");
});

test("settings content sections are General Approvals Privacy", () => {
  assert.deepEqual([...SETTINGS_CONTENT_SECTIONS], ["general", "approvals", "privacy"]);
  assert.equal(SETTINGS_APPROVALS_FIXTURE.whoCanApprove, "Project stewards");
  assert.equal(SETTINGS_APPROVALS_FIXTURE.requestChangesBlocks, false);
  assert.equal(SETTINGS_PRIVACY_FIXTURE.storeTranscriptsPrivately, true);
  assert.equal(SETTINGS_PRIVACY_FIXTURE.whoCanOpenTranscript, "Stewards");
});

test("settings workspace mode label comes from displayMode cookie override", () => {
  assert.equal(displayMode("flux"), "flux");
  assert.equal(displayMode("qwedia"), "qwedia");
  assert.equal(STANDARD_VERSION, "2.0.0");
  assert.equal(STANDARD_LABEL, "Standard 2.0.0");
});
