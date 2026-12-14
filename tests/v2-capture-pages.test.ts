import assert from "node:assert/strict";
import test from "node:test";
import { progressForJobStatus, sampleCaptureJobs, CAPTURE_STAGES } from "../src/lib/v2/capture-progress";
import { evidenceQuoteFromTranscript, shortSourceHash } from "../src/lib/v2/evidence-quote";
import { crumbsForPath } from "../src/lib/v2/nav";
import { sampleTriageCandidates, sampleTriageFinding } from "../src/lib/v2/triage-fixtures";
import { changeRequestLabel } from "../src/lib/v2/workspace-mode";

test("capture progress maps ready_for_review to triage waiting", () => {
  const progress = progressForJobStatus("ready_for_review", { unitCount: 3 });
  assert.equal(CAPTURE_STAGES.length, 6);
  assert.equal(progress.activeIndex, 3);
  assert.equal(progress.tones[3], "waiting");
  assert.match(progress.label, /Triage/);
  assert.equal(progress.result, "3 candidates");
});

test("capture progress marks failed validation", () => {
  const progress = progressForJobStatus("failed", { failure: "schema" });
  assert.equal(progress.tones[2], "failed");
  assert.match(progress.label, /Failed/);
});

test("sample capture jobs are Hearthline or Kilnwatch only", () => {
  const jobs = sampleCaptureJobs();
  assert.ok(jobs.length >= 4);
  for (const job of jobs) {
    const blob = `${job.title} ${job.project}`.toLowerCase();
    assert.equal(/juniper|cottage-food|cfc/.test(blob), false);
    assert.ok(/booking|pricing|kilnwatch|sensor|hearthline|firmware|monday/i.test(blob));
  }
});

test("evidence quote never returns the full transcript", () => {
  const text = [
    "00:18:42 Speakers: We can hold partners at sixty requests a minute once the gateway is warm.",
    "00:19:10 More talk that should not leak into the quote chip when a needle is provided.",
    "A very long trailing paragraph ".repeat(40),
  ].join("\n");
  const quote = evidenceQuoteFromTranscript(text, { needle: "sixty requests", maxChars: 120 });
  assert.ok(quote.quote.length <= 120);
  assert.equal(quote.timestamp, "00:18:42");
  assert.equal(quote.quote.includes("trailing paragraph"), false);
  assert.equal(text.includes(quote.quote.slice(0, 20)), true);
});

test("shortSourceHash strips SHA-256 prefix", () => {
  assert.equal(shortSourceHash("SHA-256:aaeaa2d6edf82df89e62c511af2c706b"), "aaeaa2d6");
  assert.equal(shortSourceHash(null), "—");
});

test("triage fixtures use Hearthline ids and a contradiction finding", () => {
  const candidates = sampleTriageCandidates();
  assert.ok(candidates.some((row) => row.bucket === "conflicts"));
  assert.ok(candidates.every((row) => row.id.startsWith("HRT-") || row.id.includes("HRT-")));
  const finding = sampleTriageFinding();
  assert.equal(finding.kind, "Contradiction");
  assert.ok(finding.candidate.evidence.quote.length > 0);
  assert.ok(finding.candidate.evidence.quote.length <= 200);
});

test("mode copy helper stays Draft PR vs Change request", () => {
  assert.equal(changeRequestLabel("flux"), "Draft PR");
  assert.equal(changeRequestLabel("qwedia"), "Change request");
});

test("crumbs for triage reviews include the Reviews segment", () => {
  assert.deepEqual(crumbsForPath("/triage/reviews"), [
    { label: "Triage", href: "/triage" },
    { label: "Reviews" },
  ]);
  assert.deepEqual(crumbsForPath("/sources/abc"), [
    { label: "History", href: "/sources" },
    { label: "Sources" },
  ]);
});
