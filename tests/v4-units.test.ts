import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { collectUnits, type UnitIndexEntry } from "../src/lib/unit-index";
import {
  changeRequestForUnit,
  filterUnits,
  groupUnitsByStatus,
  parseUnitListFilters,
  UNIT_STATUS_GROUP_ORDER,
  unitDisplayId,
  unitFilterHref,
  unitTaskFields,
  unitTypeEntity,
} from "../src/lib/v2/context-units";
import { copyCatalog } from "./fixtures/copy-catalog";

function sampleUnit(overrides: Partial<UnitIndexEntry> = {}): UnitIndexEntry {
  return {
    id: "kilnwatch-seed-DEC-01",
    title: "Sample decision",
    type: "DEC",
    scope: "project",
    project: "project.kilnwatch",
    sourceId: "e37eae4c",
    status: "Confirmed",
    owner: "person-role.catalog-editor",
    entities: [],
    supersedes: null,
    path: "projects/kilnwatch/units/kilnwatch-seed-DEC-01.md",
    domain: "enable",
    subType: null,
    meeting: "Kilnwatch release standup",
    meetingDate: "2026-11-20",
    systemsTouched: ["system.studio-portal"],
    acceptanceCriteria: ["A studio can see its own firing curve."],
    ...overrides,
  };
}

test("v4 units group by status in Linear order", () => {
  const units = [
    sampleUnit({ id: "u-confirmed", status: "Confirmed" }),
    sampleUnit({ id: "u-proposed", status: "Proposed", type: "BR" }),
    sampleUnit({ id: "u-unresolved", status: "Unresolved", type: "OQ" }),
    sampleUnit({ id: "u-superseded", status: "Superseded", type: "BR" }),
  ];
  const groups = groupUnitsByStatus(units);
  assert.deepEqual(
    groups.map((g) => g.status),
    ["Unresolved", "Proposed", "Confirmed", "Superseded"],
  );
  assert.deepEqual(UNIT_STATUS_GROUP_ORDER.slice(0, 4), [
    "Unresolved",
    "Proposed",
    "Confirmed",
    "Superseded",
  ]);
  assert.equal(groups.find((g) => g.status === "Proposed")?.units.length, 1);
});

test("v4 CR chip rule: Proposed units listed on an open CR only", () => {
  const proposedInCr = sampleUnit({
    id: "hearthline-8a2f5e9c-DES-01",
    type: "DES" as UnitIndexEntry["type"],
    status: "Proposed",
  });
  const proposedOther = sampleUnit({
    id: "kilnwatch-seed-WF-01",
    type: "WF",
    status: "Proposed",
  });
  const confirmed = sampleUnit({
    id: "hearthline-b1c2d3e4-DES-01",
    type: "DES" as UnitIndexEntry["type"],
    status: "Confirmed",
  });

  assert.equal(unitDisplayId(proposedInCr.id), "DES-01");
  assert.equal(changeRequestForUnit(proposedInCr), "CR-42");
  assert.equal(changeRequestForUnit(proposedOther), null);
  assert.equal(changeRequestForUnit(confirmed), null);
});

test("v4 unit filters still honor type status domain project and q", () => {
  const catalog = copyCatalog();
  const units = collectUnits(catalog);
  assert.ok(units.length >= 5);

  const confirmed = filterUnits(units, { status: "Confirmed" });
  assert.ok(confirmed.every((unit) => unit.status === "Confirmed" || unit.status === "accepted"));

  const dec = filterUnits(units, { type: "DEC" });
  assert.ok(dec.length >= 1);
  assert.ok(dec.every((unit) => unit.type === "DEC"));

  const enable = filterUnits(units, { domain: "enable" });
  assert.ok(enable.length >= 1);

  const kiln = filterUnits(units, { project: "kilnwatch" });
  assert.ok(kiln.length >= 1);

  const q = filterUnits(units, { q: "recording" });
  assert.ok(q.some((unit) => unit.id.includes("DEC")));

  const filters = parseUnitListFilters({ type: "WF", status: ["Proposed"], q: "route" });
  assert.equal(filters.type, "WF");
  assert.equal(filters.status, "Proposed");
  assert.equal(filters.q, "route");
  assert.equal(unitFilterHref("/knowledge-units", filters, { status: null }), "/knowledge-units?type=WF&q=route");

  fs.rmSync(catalog, { recursive: true, force: true });
});

test("v4 unit type entity dots and task field fixtures", () => {
  assert.equal(unitTypeEntity("DEC"), "role");
  assert.equal(unitTypeEntity("BR"), "system");
  assert.equal(unitTypeEntity("OQ"), "unit");
  assert.equal(unitTypeEntity("WF"), "team");

  const fields = unitTaskFields(sampleUnit({ id: "kilnwatch-seed-DEC-01" }));
  assert.equal(fields.due, "2026-12-20");
  assert.equal(fields.dependsOn, "DS-01");
  assert.ok(fields.approval?.includes("Change request"));

  const empty = unitTaskFields(sampleUnit({ id: "kilnwatch-seed-ARC-01", type: "ARC" }));
  assert.equal(empty.due, null);
});

test("v4 units fixtures stay Hearthline/Kilnwatch only", () => {
  const catalog = copyCatalog();
  const units = collectUnits(catalog);
  const blob = JSON.stringify(units).toLowerCase();
  assert.equal(blob.includes("juniper"), false);
  assert.equal(blob.includes("cottage-food"), false);
  assert.equal(blob.includes("feld"), false);
  assert.ok(blob.includes("kilnwatch") || blob.includes("hearthline"));
  fs.rmSync(catalog, { recursive: true, force: true });
});
