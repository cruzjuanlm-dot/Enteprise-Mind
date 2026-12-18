import assert from "node:assert/strict";
import test from "node:test";
import {
  allFilesReviewed,
  approveChangesLabel,
  countReviewed,
  defaultReviewedIds,
  reviewCrLabel,
  reviewedProgressText,
  sampleReviewChangeRequests,
  sampleReviewCr,
} from "../src/lib/v2/review-fixtures";
import { changeRequestLabel } from "../src/lib/v2/workspace-mode";

test("CR-42 fixture has 11 files and default reviewed count of 7", () => {
  const cr = sampleReviewCr("CR-42");
  assert.ok(cr);
  assert.equal(cr!.files.length, 11);
  const reviewed = countReviewed(
    cr!.files.map((file) => file.id),
    defaultReviewedIds(cr!),
  );
  assert.equal(reviewed, 7);
  assert.equal(reviewedProgressText(reviewed, cr!.files.length), "7 of 11 reviewed");
  assert.equal(allFilesReviewed(reviewed, cr!.files.length), false);
});

test("reviewed progress shows All N files reviewed when complete", () => {
  assert.equal(reviewedProgressText(11, 11), "All 11 files reviewed");
  assert.equal(allFilesReviewed(11, 11), true);
  assert.equal(reviewedProgressText(0, 11), "0 of 11 reviewed");
  assert.equal(allFilesReviewed(0, 11), false);
});

test("Approve button label uses total change count, not reviewed count", () => {
  assert.equal(approveChangesLabel(11), "Approve 11 changes");
  assert.equal(approveChangesLabel(7), "Approve 7 changes");
});

test("countReviewed respects a Set of reviewed ids", () => {
  const ids = ["a", "b", "c", "d"];
  assert.equal(countReviewed(ids, new Set(["a", "c"])), 2);
  assert.equal(countReviewed(ids, ["a", "b", "c", "d"]), 4);
});

test("CR label follows workspace mode via changeRequestLabel", () => {
  assert.equal(reviewCrLabel("qwedia"), "Change request");
  assert.equal(reviewCrLabel("flux"), "Draft PR");
  assert.equal(changeRequestLabel("qwedia"), "Change request");
  assert.equal(changeRequestLabel("flux"), "Draft PR");
});

test("sample review list is Hearthline / Kilnwatch only", () => {
  const list = sampleReviewChangeRequests();
  assert.ok(list.length >= 1);
  for (const cr of list) {
    const blob = `${cr.id} ${cr.title} ${cr.summary} ${cr.project}`.toLowerCase();
    assert.equal(/cottage-food|juniper|feld|ticketcel/.test(blob), false);
    assert.ok(/hearthline|kilnwatch|booking|partner|sensor|reservation|hrt/i.test(blob));
  }
});
