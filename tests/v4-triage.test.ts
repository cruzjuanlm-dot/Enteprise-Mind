import assert from "node:assert/strict";
import test from "node:test";
import {
  plainStatusForCapture,
  progressForJobStatus,
  sampleCaptureJobs,
  statusIconForCapture,
} from "../src/lib/v2/capture-progress";
import {
  filterResolvedItems,
  sampleResolvedCount,
  sampleResolvedItems,
} from "../src/lib/v2/resolved-fixtures";
import { isTypingTarget, mapTriageKey, neighborId } from "../src/lib/v2/triage-keys";
import { sampleResolvedCount as fromTriageFixtures, sampleTriageCandidates } from "../src/lib/v2/triage-fixtures";

test("triage keys 1/2/3 map to actions and J/K move the list", () => {
  assert.deepEqual(mapTriageKey("1"), { type: "action", index: 1 });
  assert.deepEqual(mapTriageKey("2"), { type: "action", index: 2 });
  assert.deepEqual(mapTriageKey("3"), { type: "action", index: 3 });
  assert.deepEqual(mapTriageKey("j"), { type: "move", direction: "next" });
  assert.deepEqual(mapTriageKey("J"), { type: "move", direction: "next" });
  assert.deepEqual(mapTriageKey("k"), { type: "move", direction: "prev" });
  assert.deepEqual(mapTriageKey("K"), { type: "move", direction: "prev" });
  assert.equal(mapTriageKey("1", { typing: true }), null);
  assert.equal(mapTriageKey("x"), null);
});

test("neighborId walks the candidate order without wrapping past ends", () => {
  const ids = ["a", "b", "c"];
  assert.equal(neighborId(ids, "a", "next"), "b");
  assert.equal(neighborId(ids, "c", "next"), "c");
  assert.equal(neighborId(ids, "b", "prev"), "a");
  assert.equal(neighborId(ids, "a", "prev"), "a");
});

test("isTypingTarget ignores null targets", () => {
  assert.equal(isTypingTarget(null), false);
});

test("resolved fixture count equals the resolved list length", () => {
  const items = sampleResolvedItems();
  assert.equal(sampleResolvedCount(), items.length);
  assert.equal(fromTriageFixtures(), items.length);
  assert.ok(items.length > 0);
  for (const item of items) {
    const blob = `${item.id} ${item.what} ${item.unit} ${item.why}`.toLowerCase();
    assert.equal(/juniper|cottage-food|cfc|feld|ticketcel/.test(blob), false);
    assert.ok(/hrt|hearthline|kilnwatch|booking|pricing|partner|sensor|reservation|promotion/i.test(blob));
  }
});

test("resolved filter pills keep Confirmed / Replaced / Rejected", () => {
  const items = sampleResolvedItems();
  assert.ok(filterResolvedItems(items, "Confirmed").every((row) => row.outcome === "Confirmed"));
  assert.ok(filterResolvedItems(items, "Replaced").every((row) => row.outcome === "Replaced"));
  assert.equal(filterResolvedItems(items, "all").length, items.length);
});

test("capture plain status wording uses progress helpers", () => {
  const ready = progressForJobStatus("ready_for_review", { unitCount: 3 });
  assert.match(plainStatusForCapture(ready, { unitCount: 3 }), /Ready: 3 candidates to triage/);
  assert.equal(statusIconForCapture(ready), "Done");

  const failed = progressForJobStatus("failed", { failure: "3 errors" });
  assert.match(plainStatusForCapture(failed), /need fixing before triage/);
  assert.equal(statusIconForCapture(failed), "Blocked");

  for (const job of sampleCaptureJobs()) {
    const text = plainStatusForCapture(job.progress);
    assert.ok(text.length > 0);
    assert.equal(/cottage-food|juniper/.test(text), false);
  }
});

test("candidate buckets still expose Conflicts / Needs a fix / Ready data", () => {
  const candidates = sampleTriageCandidates();
  assert.ok(candidates.some((row) => row.bucket === "conflicts"));
  assert.ok(candidates.some((row) => row.bucket === "validation"));
  assert.ok(candidates.some((row) => row.bucket === "ready"));
});
