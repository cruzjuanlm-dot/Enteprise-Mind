import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { CORE_REQUIRED_FIELDS, migrateUnitFrontmatter, nextUnitId, readUnitFrontmatter } from "../src/lib/frontmatter";
import { validateUnitFile } from "../src/lib/validate-content";

const root = path.resolve(import.meta.dirname, "..");

const THIRTEEN = `---
id: kilnwatch-seed-DEC-01
type: DEC
status: Confirmed
domain: enable
scope: project
title: Firing recordings stay out of the database
owner: person-role.catalog-editor
meeting: Kilnwatch release standup
meeting_date: 2026-11-20
source_id: e37eae4c
systems_touched:
  - system.studio-portal
acceptance_criteria:
  - A studio can see its own firing curve without a stored recording.
supersedes: null
---

## Decision

A studio sees its own curve. The recording is not stored.
`;

const V1 = `---
id: kilnwatch-seed-DEC-001
title: Firing recordings stay out of the database
type: DEC
scope: project
project: project.kilnwatch
source_id: source.seed
version: 1
status: accepted
owner: person-role.catalog-editor
entities:
  - decision.no-recordings
supersedes: null
---

## Decision

A studio sees its own curve. The recording is not stored.
`;

test("the core schema is the thirteen mandatory fields in order", () => {
  const schema = JSON.parse(fs.readFileSync(path.join(root, "ontology/schemas/core/unit.schema.json"), "utf8")) as {
    required: string[];
    properties: Record<string, unknown>;
  };
  assert.deepEqual(schema.required, [...CORE_REQUIRED_FIELDS]);
  for (const field of ["form", "dependencies", "due", "approval", "schema_version", "project", "version", "entities"]) {
    assert.equal(field in schema.properties, false);
  }
});

test("a version 1 unit migrates status and sequence and does not fill removed fields", () => {
  const data = readUnitFrontmatter(V1).data;
  assert.equal(data.id, "kilnwatch-seed-DEC-01");
  assert.equal(data.status, "Confirmed");
  assert.equal("form" in data, false);
  assert.equal("dependencies" in data, false);
  assert.equal("due" in data, false);
  assert.equal("approval" in data, false);
  assert.equal("schema_version" in data, false);
  assert.equal(data.source_id, "seed");
  assert.deepEqual(migrateUnitFrontmatter({ status: "draft", type: "WF" }).status, "Proposed");
  assert.equal("form" in migrateUnitFrontmatter({ status: "superseded", type: "DS" }), false);
});

test("a thirteen-field unit validates and a version 1 file fails closed", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "flux-v1-"));
  const current = path.join(dir, "kilnwatch-seed-DEC-01.md");
  fs.writeFileSync(current, THIRTEEN);
  const schema = JSON.parse(fs.readFileSync(path.join(root, "ontology/schemas/core/unit.schema.json"), "utf8"));
  const entityIds = new Set(["person-role.catalog-editor", "system.studio-portal"]);
  assert.deepEqual(validateUnitFile(current, { schema, entityIds }), []);

  const legacy = path.join(dir, "kilnwatch-seed-DEC-001.md");
  fs.writeFileSync(legacy, V1);
  const issues = validateUnitFile(legacy, { schema, entityIds });
  assert.ok(issues.length > 0);
});

test("unknown owner, systems, and acceptance are refused on Confirmed", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "flux-unknown-"));
  const file = path.join(dir, "kilnwatch-seed-DEC-01.md");
  fs.writeFileSync(
    file,
    THIRTEEN.replace("owner: person-role.catalog-editor", "owner: unknown")
      .replace(/systems_touched:\n {2}- system\.studio-portal/, "systems_touched: unknown")
      .replace(/acceptance_criteria:\n {2}- .+\n/, "acceptance_criteria: unknown\n"),
  );
  const schema = JSON.parse(fs.readFileSync(path.join(root, "ontology/schemas/core/unit.schema.json"), "utf8"));
  const issues = validateUnitFile(file, {
    schema,
    entityIds: new Set(["person-role.catalog-editor", "system.studio-portal"]),
  });
  assert.ok(issues.some((issue) => issue.message.includes("owner") || /unknown/i.test(issue.message)));
});

test("sequence numbers are two digits and stop at 99", () => {
  assert.equal(nextUnitId(["kilnwatch-seed-DEC-001", "kilnwatch-seed-DEC-01"], "project.kilnwatch", "seed", "DEC"), "kilnwatch-seed-DEC-02");
  assert.equal(nextUnitId([], "project.kilnwatch", "seed", "REQ"), "kilnwatch-seed-REQ-01");
  assert.throws(() => nextUnitId(["kilnwatch-seed-DEC-99"], "project.kilnwatch", "seed", "DEC"), /stop at 99/);
});
