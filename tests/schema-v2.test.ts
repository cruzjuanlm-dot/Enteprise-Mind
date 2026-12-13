import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { migrateUnitFrontmatter, nextUnitId, readUnitFrontmatter } from "../src/lib/frontmatter";
import { validateUnitFile } from "../src/lib/validate-content";

const root = path.resolve(import.meta.dirname, "..");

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

test("a version 1 unit migrates to schema version 2", () => {
  const data = readUnitFrontmatter(V1).data;
  assert.equal(data.schema_version, 2);
  assert.equal(data.id, "kilnwatch-seed-DEC-01");
  assert.equal(data.status, "Confirmed");
  assert.equal(data.form, "explanation");
  assert.equal(data.dependencies, "unknown");
  assert.equal(data.systems_touched, "unknown");
  assert.equal(data.acceptance_criteria, "unknown");
  assert.equal(data.due, "unknown");
  assert.equal(data.approval, "unknown");
  assert.deepEqual(migrateUnitFrontmatter({ status: "draft", type: "WF" }).status, "Proposed");
  assert.equal(migrateUnitFrontmatter({ status: "superseded", type: "DS" }).form, "reference");
});

test("a version 1 file validates after migration", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "flux-v1-"));
  const file = path.join(dir, "kilnwatch-seed-DEC-001.md");
  fs.writeFileSync(file, V1);
  const schema = JSON.parse(fs.readFileSync(path.join(root, "ontology/schemas/core/unit.schema.json"), "utf8"));
  const issues = validateUnitFile(file, {
    schema,
    entityIds: new Set(["person-role.catalog-editor", "decision.no-recordings"]),
  });
  assert.deepEqual(issues, []);
});

test("sequence numbers are two digits and stop at 99", () => {
  assert.equal(nextUnitId(["kilnwatch-seed-DEC-001", "kilnwatch-seed-DEC-01"], "project.kilnwatch", "seed", "DEC"), "kilnwatch-seed-DEC-02");
  assert.equal(nextUnitId([], "project.kilnwatch", "seed", "REQ"), "kilnwatch-seed-REQ-01");
  assert.throws(() => nextUnitId(["kilnwatch-seed-DEC-99"], "project.kilnwatch", "seed", "DEC"), /stop at 99/);
});
