import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { collectUnits } from "../src/lib/unit-index";
import { buildChangeLog, deriveFromUnits, parseChangeLogMarkdown } from "../src/lib/v2/change-log-view";
import {
  filterUnits,
  normalizeStatus,
  parseUnitListFilters,
  UNIT_FILTER_TYPES,
  unitFilterHref,
} from "../src/lib/v2/context-units";
import {
  buildOntologyNav,
  proposedOntologyChanges,
  selectNavItem,
  shortId,
} from "../src/lib/v2/ontology-view";
import { buildRegisterRows } from "../src/lib/v2/register-view";
import { loadDeclarations, loadSeedEntities } from "../src/lib/ontology";
import { copyCatalog } from "./fixtures/copy-catalog";

test("unit filters honor type status domain project and search params", () => {
  const catalog = copyCatalog();
  const units = collectUnits(catalog);
  assert.ok(units.length >= 5);

  const confirmed = filterUnits(units, { status: "Confirmed" });
  assert.equal(
    confirmed.every((unit) => normalizeStatus(unit.status) === "Confirmed"),
    true,
  );

  const dec = filterUnits(units, { type: "DEC" });
  assert.ok(dec.length >= 1);
  assert.equal(dec.every((unit) => unit.type === "DEC"), true);

  const enable = filterUnits(units, { domain: "enable" });
  assert.ok(enable.length >= 1);

  const kiln = filterUnits(units, { project: "kilnwatch" });
  assert.ok(kiln.length >= 1);

  const q = filterUnits(units, { q: "recording" });
  assert.ok(q.some((unit) => unit.id.includes("DEC")));

  assert.deepEqual(UNIT_FILTER_TYPES.slice(0, 7), ["DEC", "REQ", "ARC", "DS", "BR", "WF", "OQ"]);
  assert.equal(UNIT_FILTER_TYPES.includes("DES"), true);

  const filters = parseUnitListFilters({ type: "WF", status: ["Proposed"] });
  assert.equal(filters.type, "WF");
  assert.equal(filters.status, "Proposed");
  assert.equal(
    unitFilterHref("/knowledge-units", filters, { status: null }),
    "/knowledge-units?type=WF",
  );

  fs.rmSync(catalog, { recursive: true, force: true });
});

test("register rows separate working systems from ontology names", () => {
  const catalog = copyCatalog();
  const units = collectUnits(catalog);
  const systems = loadSeedEntities().filter((entity) => entity.type === "system");
  const names = new Map(loadSeedEntities().map((entity) => [entity.id, entity.name]));
  const rows = buildRegisterRows(systems, units, names);

  assert.ok(rows.some((row) => row.systemId === "system.kiln-ledger"));
  assert.ok(rows.some((row) => row.systemId === "system.studio-portal"));
  const ledger = rows.find((row) => row.systemId === "system.kiln-ledger")!;
  assert.ok(ledger.unitCount >= 1);
  assert.equal(ledger.name, "Kiln Ledger");

  fs.rmSync(catalog, { recursive: true, force: true });
});

test("change log parses files and derives supersessions from frontmatter", () => {
  const catalog = copyCatalog();
  const units = collectUnits(catalog);
  const derived = deriveFromUnits(units);
  assert.ok(derived.some((entry) => entry.kind === "status"));

  const parsed = parseChangeLogMarkdown(
    "change-log-2026.md",
    "# Change log\n\n- 2026-11-25: Bucket layout.\n- 2026-11-26: domain projects a company unit.\n",
  );
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0]?.source, "change-log");

  const { entries, note } = buildChangeLog({ root: catalog, units });
  assert.ok(entries.length >= parsed.length);
  assert.ok(note === null || note.includes("frontmatter") || note.includes("change-logs"));

  fs.rmSync(catalog, { recursive: true, force: true });
});

test("ontology nav and proposed changes use seed entities only", () => {
  const entities = loadSeedEntities();
  const declarations = loadDeclarations();
  const nav = buildOntologyNav(entities, declarations, 15);
  const systems = selectNavItem(nav, "system");
  assert.equal(systems.label, "System");
  assert.ok(systems.count >= 3);

  const proposals = proposedOntologyChanges(entities);
  assert.ok(proposals.some((proposal) => proposal.entityId === "system.glaze-notebook"));
  assert.equal(shortId("system.glaze-notebook"), "glaze-notebook");
});

test("change log empty root notes derivation", () => {
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), "flux-changelog-empty-"));
  const { entries, note } = buildChangeLog({ root: empty, units: [] });
  assert.equal(entries.length, 0);
  assert.match(note ?? "", /Derived from unit frontmatter|No append-only change-log/);
  fs.rmSync(empty, { recursive: true, force: true });
});
