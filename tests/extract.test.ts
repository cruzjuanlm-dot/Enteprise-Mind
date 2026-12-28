import assert from "node:assert/strict";
import test from "node:test";
import {
  KILNWATCH_CONVERSATIONAL_TRANSCRIPT,
  KILNWATCH_MIXED_TRANSCRIPT,
  KILNWATCH_PLAIN_SPEAKER_TRANSCRIPT,
} from "../src/lib/hearthline-fixtures";
import { extractDeterministic, renderExtractedDesignUnit, sanitizeDraft } from "../src/lib/extract";
import { extractMeetingNotes } from "../src/lib/recall/transcript";
import { normalizeTranscript } from "../src/lib/normalize";
import { SAMPLE_TRANSCRIPT } from "../src/lib/sample";

test("deterministic extractor keeps unknown fields unknown", () => {
  const units = extractDeterministic(SAMPLE_TRANSCRIPT);
  assert.equal(units.length, 3);

  const decision = units[0];
  assert.equal(decision.unitType, "DEC");
  assert.equal(decision.title, "Name an owner before a firmware task leaves review");
  assert.equal(decision.ownerPresence, "known");
  assert.equal(decision.ownerName, "Field systems lead");
  assert.deepEqual(decision.dependencies, []);
  assert.equal(decision.dependenciesPresence, "known");
  assert.deepEqual(decision.systemsTouched, ["Review queue"]);
  assert.equal(decision.acceptancePresence, "known");
  assert.equal(decision.dueDate, "2026-12-15");
  assert.equal(decision.approvalRequired, true);

  const task = units[1];
  assert.equal(task.unitType, "REQ");
  assert.equal(task.ownerPresence, "unknown");
  assert.equal(task.ownerName, null);
  assert.deepEqual(task.dependencies, ["Name an owner before a firmware task leaves review"]);
  assert.equal(task.systemsPresence, "unknown");
  assert.equal(task.duePresence, "unknown");
  assert.equal(task.approvalRequired, false);
  assert.equal(task.approvalPresence, "known");

  const term = units[2];
  assert.equal(term.unitType, "BR");
  assert.equal(term.title, "Hold point");
  assert.equal(term.ownerPresence, "known");
  assert.equal(term.ownerName, "Field systems lead");
  assert.equal(term.dependenciesPresence, "unknown");
  assert.equal(term.systemsPresence, "unknown");
  assert.equal(term.approvalPresence, "unknown");
});

test("missing execution fields are not invented", () => {
  const [unit] = extractDeterministic("Decision: Keep the transcript\nDetails: No owner was named.");
  assert.equal(unit.ownerPresence, "unknown");
  assert.equal(unit.dependenciesPresence, "unknown");
  assert.equal(unit.systemsPresence, "unknown");
  assert.equal(unit.acceptancePresence, "unknown");
  assert.equal(unit.duePresence, "unknown");
  assert.equal(unit.approvalPresence, "unknown");
  assert.equal(unit.body, "No owner was named.");
});

test("vtt and json normalize into the same shape", () => {
  const vtt = normalizeTranscript(
    "vtt",
    "WEBVTT\n\n00:00:00.000 --> 00:00:02.000\n<v Avery>Decision: Ship the queue\n",
  );
  const json = normalizeTranscript("json", {
    turns: [{ speaker: "Avery", text: "Decision: Ship the queue" }],
  });
  assert.equal(vtt.ok && json.ok, true);
  if (vtt.ok && json.ok) {
    assert.equal(vtt.text, json.text);
    assert.deepEqual(vtt.speakers, ["Avery"]);
  }
  const units = extractDeterministic(vtt.ok ? vtt.text : "");
  assert.equal(units[0]?.title, "Ship the queue");
});

test("an extracted design specification stays Proposed", () => {
  const [screen] = extractDeterministic(
    "UI screen: Booking review keeps non-destructive defaults\nDetails: Density stays under 40 percent.\n",
  );
  assert.equal(screen.unitType, "DES");
  assert.equal(screen.subType, "ui-screen");
  assert.equal(screen.knowledgeStatus, "Proposed");

  const notes = extractMeetingNotes("Design specification: Kiln mark placement\nDetails: Use it on market surfaces.\n");
  assert.equal(notes.designs[0]?.status, "Proposed");
  assert.equal(notes.designs[0]?.subType, null);
  assert.equal(notes.decisions.length, 0);

  const sealed = sanitizeDraft({
    unitType: "DES",
    title: "Booking review",
    requestedStatus: "Confirmed",
    subType: "ui-screen",
  });
  assert.equal(sealed?.knowledgeStatus, "Proposed");
  assert.equal(sealed?.unitType, "DES");

  const markdown = renderExtractedDesignUnit({
    id: "hearthline-8a2f5e9c-DES-01",
    title: "Booking review keeps non-destructive defaults",
    projectId: "project.hearthline",
    sourceId: "8a2f5e9c",
    owner: "person-role.product-designer",
    body: "The screen keeps 50 percent white space.",
    meeting: "Booking UI specification review",
    meetingDate: "2026-12-13",
    domain: "deliver",
    systemsTouched: ["system.hearthline-booking-ui"],
    acceptanceCriteria: ["Overall screen density must not exceed 40 percent."],
    subType: "ui-screen",
    requestedStatus: "Confirmed",
  });
  assert.match(markdown, /type: DES/);
  assert.match(markdown, /status: Proposed/);
  assert.match(markdown, /sub_type: ui-screen/);
  assert.equal(markdown.includes("Confirmed"), false);

  const decision = extractDeterministic("Design decision: Keep the curve id\n");
  assert.equal(decision[0]?.unitType, "DEC");
});

test("empty and broken transcripts are rejected", () => {
  assert.equal(normalizeTranscript("text", "   ").ok, false);
  assert.equal(normalizeTranscript("json", "{").ok, false);
  const bad = normalizeTranscript("json", "{");
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.equal(bad.reason, "invalid_format");
});

test("unlabeled Kilnwatch dialogue yields conservative Proposed units", () => {
  const units = extractDeterministic(KILNWATCH_CONVERSATIONAL_TRANSCRIPT);
  assert.ok(units.length >= 8);
  assert.equal(units.every((unit) => unit.knowledgeStatus === "Proposed"), true);

  const decision = units.find((unit) => /keep firing recordings out/i.test(unit.title));
  assert.equal(decision?.unitType, "DEC");
  assert.match(decision?.sourceExcerpt ?? "", /speaker=Mira Chen/);
  assert.match(decision?.sourceExcerpt ?? "", /timestamp=00:00:18/);
  assert.match(decision?.sourceExcerpt ?? "", /turn=/);
  assert.equal(decision?.ownerPresence, "unknown");
  assert.equal(decision?.duePresence, "unknown");

  const agreed = units.find((unit) => /standardize on the curve sheet/i.test(unit.title));
  assert.equal(agreed?.unitType, "DEC");
  assert.match(agreed?.sourceExcerpt ?? "", /speaker=Jonah Hale/);

  const task = units.find((unit) => /publish the bench checklist/i.test(unit.title));
  assert.equal(task?.unitType, "REQ");
  assert.equal(task?.ownerPresence, "known");
  assert.equal(task?.ownerName, "Priya Shah");
  assert.equal(task?.duePresence, "unknown");
  assert.equal(task?.systemsPresence, "unknown");
  assert.equal(task?.acceptancePresence, "unknown");
  assert.equal(task?.approvalPresence, "unknown");
  assert.equal(task?.dependenciesPresence, "unknown");

  const asked = units.find((unit) => /note the Studio Portal handoff/i.test(unit.title));
  assert.equal(asked?.unitType, "REQ");
  assert.equal(asked?.ownerPresence, "unknown");
  assert.equal(asked?.ownerName, null);

  const requirement = units.find((unit) => /must support offline reading/i.test(unit.title));
  assert.equal(requirement?.unitType, "REQ");
  assert.equal(requirement?.ownerPresence, "unknown");

  const rule = units.find((unit) => /never stack with partner discounts/i.test(unit.title));
  assert.equal(rule?.unitType, "BR");

  const threshold = units.find((unit) => /must not exceed fifteen minutes/i.test(unit.title));
  assert.equal(threshold?.unitType, "BR");

  const question = units.find((unit) => /studio sheet name the peak temperature/i.test(unit.title));
  assert.equal(question?.unitType, "OQ");

  const open = units.find((unit) => /who owns partner key rotation/i.test(unit.title));
  assert.equal(open?.unitType, "OQ");

  const blocked = units.find((unit) => /blocked on the kiln ledger export/i.test(unit.title));
  assert.equal(blocked?.unitType, "OQ");

  const packed = JSON.stringify(units);
  assert.equal(packed.includes("canary-conversational-4419"), false);
  assert.equal(packed.includes("How was your weekend"), false);
  assert.equal(packed.includes("Can you hear me"), false);
  assert.equal(packed.includes("darker glaze"), false);
  assert.equal(packed.includes(KILNWATCH_CONVERSATIONAL_TRANSCRIPT), false);
  assert.equal(units.some((unit) => /sounds good|good morning|weekend/i.test(unit.title)), false);
});

test("plain speaker turns and explicit dates stay conservative", () => {
  const units = extractDeterministic(KILNWATCH_PLAIN_SPEAKER_TRANSCRIPT);
  const decision = units.find((unit) => unit.unitType === "DEC");
  const task = units.find((unit) => /bench checklist/i.test(unit.title));
  const architecture = units.find((unit) => unit.unitType === "ARC");
  assert.equal(decision?.ownerPresence, "unknown");
  assert.equal(task?.unitType, "REQ");
  assert.equal(task?.duePresence, "known");
  assert.equal(task?.dueDate, "2026-12-04");
  assert.equal(task?.ownerPresence, "unknown");
  assert.equal(architecture?.title.includes("disconnected glaze notebook"), true);
  assert.match(decision?.sourceExcerpt ?? "", /speaker=Catalog editor/);
  assert.equal(units.every((unit) => unit.knowledgeStatus === "Proposed"), true);
});

test("mixed labeled and unlabeled Kilnwatch text does not duplicate the decision", () => {
  const units = extractDeterministic(KILNWATCH_MIXED_TRANSCRIPT);
  const decisions = units.filter((unit) => unit.unitType === "DEC");
  assert.equal(decisions.length, 1);
  assert.equal(decisions[0]?.title, "Keep the curve id as the Kilnwatch record");
  assert.equal(decisions[0]?.ownerName, "Catalog editor");
  const task = units.find((unit) => /Monday sensor notes/i.test(unit.title));
  assert.equal(task?.unitType, "REQ");
  assert.equal(task?.ownerName, "Priya Shah");
  assert.equal(units.every((unit) => unit.knowledgeStatus === "Proposed"), true);
  assert.equal(JSON.stringify(units).includes("Sounds good"), false);
});

test("noise-only Kilnwatch turns extract nothing", () => {
  const units = extractDeterministic(
    [
      "Mira Chen: Good morning.",
      "Jonah Hale: Can you hear me?",
      "Priya Shah: Sounds good.",
      "Mira Chen: How was your weekend?",
      "Jonah Hale: Yeah, makes sense.",
    ].join("\n"),
  );
  assert.equal(units.length, 0);
});
