import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { CORE_SCHEMA_PATH, DES_SUB_TYPES, loadSchemaLayers, SchemaLoadError, validateLayeredUnits } from "../src/lib/schema-layers";

const root = path.resolve(import.meta.dirname, "..");
const flux = path.join(root, "tests/fixtures/flux/flux.yaml");
const passFile = path.join(root, "tests/fixtures/flux/units/hearthline-8a2f5e9c-DES-01.md");
const brandFile = path.join(root, "tests/fixtures/flux/units/hearthline-b1c2d3e4-DES-01.md");

const entityIds = new Set([
  "person-role.product-designer",
  "system.hearthline-booking-ui",
  "system.booking-api",
  "project.hearthline",
]);

test("the core schema stays the seven types and the compatibility path points at it", () => {
  const core = JSON.parse(fs.readFileSync(path.join(root, CORE_SCHEMA_PATH), "utf8")) as {
    description: string;
    properties: Record<string, unknown> & { type: { enum: string[] }; status: { enum: string[] } };
    required: string[];
  };
  assert.deepEqual(core.properties.type.enum, ["DEC", "REQ", "ARC", "DS", "BR", "WF", "OQ"]);
  assert.equal(core.properties.type.enum.includes("DES"), false);
  assert.deepEqual(core.properties.status.enum, ["Confirmed", "Proposed", "Rejected", "Superseded", "Unresolved"]);
  assert.deepEqual(core.required, [
    "id",
    "type",
    "status",
    "domain",
    "scope",
    "title",
    "owner",
    "meeting",
    "meeting_date",
    "source_id",
    "systems_touched",
    "acceptance_criteria",
    "supersedes",
  ]);
  assert.equal("form" in core.properties, false);
  assert.equal("dependencies" in core.properties, false);
  assert.equal("due" in core.properties, false);
  assert.equal("approval" in core.properties, false);
  assert.match(core.description, /DS is Data Source/);

  const shim = JSON.parse(fs.readFileSync(path.join(root, "ontology/schemas/unit.schema.json"), "utf8")) as { $ref: string };
  assert.equal(shim.$ref, "https://enterprise-mind.local/ontology/schemas/core/unit.schema.json");

  const layers = loadSchemaLayers(root);
  assert.equal(layers.mountedTypes.size, 0);
  assert.deepEqual(DES_SUB_TYPES.length, 6);
});

test("the DES-01 ui-screen fixture passes both layers", () => {
  const issues = validateLayeredUnits({
    repoRoot: root,
    fluxPath: flux,
    files: [{ file: path.basename(passFile), markdown: fs.readFileSync(passFile, "utf8") }],
    entityIds,
  });
  assert.deepEqual(issues, []);
});

test("a brand-asset unit in the enable domain fails routing", () => {
  const issues = validateLayeredUnits({
    repoRoot: root,
    fluxPath: flux,
    files: [{ file: path.basename(brandFile), markdown: fs.readFileSync(brandFile, "utf8") }],
    entityIds,
  });
  assert.equal(issues.length, 1);
  assert.match(issues[0].message, /domain enable is not allowed for sub_type brand-asset/);
  assert.match(issues[0].message, /Allowed domains: market, acquire/);
});

test("an unknown sub_type and a missing ui contract fail closed", () => {
  const pass = fs.readFileSync(passFile, "utf8");
  const unknown = validateLayeredUnits({
    repoRoot: root,
    fluxPath: flux,
    files: [{ file: "hearthline-8a2f5e9c-DES-01.md", markdown: pass.replace("sub_type: ui-screen", "sub_type: poster") }],
    entityIds,
  });
  assert.ok(unknown.some((issue) => issue.message.includes("unknown sub_type poster")));

  const bare = pass
    .replace(/ui_constraints:[\s\S]*?secondary_color_indicator: true\n/, "")
    .replace(/acceptance_criteria:\n(?: {2}- .+\n)+/, "acceptance_criteria: unknown\n");
  const missing = validateLayeredUnits({
    repoRoot: root,
    fluxPath: flux,
    files: [{ file: "hearthline-8a2f5e9c-DES-01.md", markdown: bare }],
    entityIds,
  });
  assert.ok(missing.some((issue) => issue.message.includes("requires ui_constraints or testable acceptance_criteria")));
});

test("a mock extension that makes source_id optional halts at schema load", () => {
  assert.throws(
    () => loadSchemaLayers(root, { fluxPath: path.join(root, "tests/fixtures/flux/flux-source-id-optional.yaml") }),
    (error: unknown) => {
      assert.ok(error instanceof SchemaLoadError);
      assert.match(error.message, /cannot make core field source_id optional/);
      assert.match(error.message, /allow_extension_override_core is false/);
      assert.match(error.message, /Validation halted/);
      return true;
    },
  );
});

test("unknown packs, status changes, dropped fields, and an open override flag halt at load", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "flux-layers-"));
  const unknownFlux = path.join(dir, "unknown.yaml");
  fs.writeFileSync(
    unknownFlux,
    [
      "schema_layers:",
      "  core: ontology/schemas/core/unit.schema.yaml",
      "  extensions:",
      "    - pack: missing-pack@1.0.0",
      "      schema: ontology/schemas/extensions/missing.schema.yaml",
      "validation_rules:",
      "  allow_extension_override_core: false",
      "",
    ].join("\n"),
  );
  assert.throws(
    () => loadSchemaLayers(root, { fluxPath: unknownFlux }),
    (error: unknown) => {
      assert.ok(error instanceof SchemaLoadError);
      assert.match(error.message, /Unknown extension pack missing-pack@1.0.0/);
      return true;
    },
  );

  const statusSchema = path.join(root, "tests/fixtures/flux/extensions/status-values.schema.yaml");
  const dropSchema = path.join(root, "tests/fixtures/flux/extensions/drop-owner.schema.yaml");
  const statusFlux = path.join(dir, "status.yaml");
  fs.writeFileSync(
    statusSchema,
    [
      'schema_version: "0.0.2"',
      'extends: "core/unit.schema.yaml"',
      "type_code: DES",
      "name: Status override",
      "description: Changes the status list.",
      "status_values:",
      "  - draft",
      "  - accepted",
      "required_extension_fields:",
      "  sub_type:",
      "    type: enum",
      "    values: [ui-screen]",
      "",
    ].join("\n"),
  );
  fs.writeFileSync(
    statusFlux,
    [
      "schema_layers:",
      "  core: ontology/schemas/core/unit.schema.yaml",
      "  extensions:",
      '    - pack: "status-bypass@0.0.2"',
      `      schema: ${path.relative(root, statusSchema).split(path.sep).join("/")}`,
      "validation_rules:",
      "  allow_extension_override_core: false",
      "",
    ].join("\n"),
  );
  try {
    assert.throws(
      () => loadSchemaLayers(root, { fluxPath: statusFlux }),
      (error: unknown) => {
        assert.ok(error instanceof SchemaLoadError);
        assert.match(error.message, /cannot change core status values/);
        return true;
      },
    );

    const dropFlux = path.join(dir, "drop.yaml");
    fs.writeFileSync(
      dropSchema,
      [
        'schema_version: "0.0.3"',
        'extends: "core/unit.schema.yaml"',
        "type_code: DES",
        "name: Drop owner",
        "description: Drops a core field.",
        "drop_required:",
        "  - owner",
        "required_extension_fields:",
        "  sub_type:",
        "    type: enum",
        "    values: [ui-screen]",
        "",
      ].join("\n"),
    );
    fs.writeFileSync(
      dropFlux,
      [
        "schema_layers:",
        "  core: ontology/schemas/core/unit.schema.yaml",
        "  extensions:",
        '    - pack: "drop-owner@0.0.3"',
        `      schema: ${path.relative(root, dropSchema).split(path.sep).join("/")}`,
        "validation_rules:",
        "  allow_extension_override_core: false",
        "",
      ].join("\n"),
    );
    assert.throws(
      () => loadSchemaLayers(root, { fluxPath: dropFlux }),
      (error: unknown) => {
        assert.ok(error instanceof SchemaLoadError);
        assert.match(error.message, /cannot drop a core field/);
        return true;
      },
    );

    const openFlux = path.join(dir, "open.yaml");
    fs.writeFileSync(openFlux, fs.readFileSync(flux, "utf8").replace("allow_extension_override_core: false", "allow_extension_override_core: true"));
    assert.throws(
      () => loadSchemaLayers(root, { fluxPath: openFlux }),
      (error: unknown) => {
        assert.ok(error instanceof SchemaLoadError);
        assert.match(error.message, /allow_extension_override_core must be false/);
        return true;
      },
    );
  } finally {
    fs.rmSync(statusSchema, { force: true });
    fs.rmSync(dropSchema, { force: true });
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("a dangling supersedes id fails closed and related refs stay on the DES pack", () => {
  const pass = fs.readFileSync(passFile, "utf8");
  const dangling = validateLayeredUnits({
    repoRoot: root,
    fluxPath: flux,
    files: [{ file: "hearthline-8a2f5e9c-DES-01.md", markdown: pass.replace("supersedes: null", "supersedes: hearthline-8a2f5e9c-DEC-01") }],
    entityIds,
  });
  assert.ok(dangling.some((issue) => issue.message.includes("supersedes unknown unit hearthline-8a2f5e9c-DEC-01")));

  const des = fs.readFileSync(path.join(root, "ontology/schemas/extensions/des.schema.yaml"), "utf8");
  assert.match(des, /related_decisions:/);
  assert.match(des, /related_workflows:/);
  const core = fs.readFileSync(path.join(root, CORE_SCHEMA_PATH), "utf8");
  assert.equal(core.includes("related_decisions"), false);
  assert.equal(core.includes("related_workflows"), false);
});
