import assert from "node:assert/strict";
import test from "node:test";
import { collectUnits } from "../src/lib/unit-index";
import { loadSeedEntities } from "../src/lib/ontology";
import {
  CHANGE_LOG_READONLY_NOTE,
  fixtureChangeLogEntries,
  groupChangeLogByDay,
  type ChangeLogEntry,
} from "../src/lib/v2/change-log-view";
import {
  buildRegisterRows,
  connectionFromStatus,
  usedForFromSummary,
} from "../src/lib/v2/register-view";
import {
  fixtureSourceRows,
  formatSourceDateLabel,
  SOURCES_PRIVACY_NOTE,
  sourceKindFromSystem,
} from "../src/lib/v2/sources-index";
import { copyCatalog } from "./fixtures/copy-catalog";
import fs from "node:fs";

test("source kind maps meeting and document systems", () => {
  assert.equal(sourceKindFromSystem("google-meet"), "Meeting");
  assert.equal(sourceKindFromSystem("recall"), "Meeting");
  assert.equal(sourceKindFromSystem("upload"), "Upload");
  assert.equal(sourceKindFromSystem("docs"), "Document");
});

test("fixture source rows expose kind title units mono hash and date", () => {
  const now = new Date("2026-11-20T15:00:00Z");
  const rows = fixtureSourceRows(now);
  assert.ok(rows.length >= 2);
  const booking = rows.find((row) => row.title.includes("Booking API"));
  assert.ok(booking);
  assert.equal(booking!.kind, "Meeting");
  assert.ok(booking!.unitCount >= 1);
  assert.match(booking!.hash, /^[a-f0-9]{8}$/i);
  assert.equal(booking!.dateLabel, "Today");
  assert.equal(SOURCES_PRIVACY_NOTE, "Transcripts are stored privately. Units show short quotes only.");
});

test("formatSourceDateLabel uses Today Yesterday and short month", () => {
  const now = new Date("2026-12-18T12:00:00Z");
  assert.equal(formatSourceDateLabel("2026-12-18", now), "Today");
  assert.equal(formatSourceDateLabel("2026-12-17", now), "Yesterday");
  assert.equal(formatSourceDateLabel("2026-12-11", now), "Dec 11");
});

test("register rows include usedFor owner units and connection", () => {
  const catalog = copyCatalog();
  const units = collectUnits(catalog);
  const systems = loadSeedEntities().filter((entity) => entity.type === "system");
  const names = new Map(loadSeedEntities().map((entity) => [entity.id, entity.name]));
  const rows = buildRegisterRows(systems, units, names);

  assert.ok(rows.some((row) => row.systemId === "system.kiln-ledger"));
  const ledger = rows.find((row) => row.systemId === "system.kiln-ledger")!;
  assert.equal(ledger.name, "Kiln Ledger");
  assert.ok(ledger.usedFor.length > 0);
  assert.equal(typeof ledger.owner, "string");
  assert.ok(ledger.unitCount >= 1);
  assert.equal(ledger.connection, "connected");

  const glaze = rows.find((row) => row.systemId === "system.glaze-notebook");
  assert.ok(glaze);
  assert.equal(glaze!.connection, "not_connected");

  assert.equal(connectionFromStatus("proposed"), "not_connected");
  assert.equal(connectionFromStatus("active"), "connected");
  assert.ok(usedForFromSummary("Bench log of firing curves for the Kilnwatch instrument.").includes("Bench log"));

  fs.rmSync(catalog, { recursive: true, force: true });
});

test("groupChangeLogByDay sorts newest first with Today label", () => {
  const now = new Date("2026-12-18T18:00:00Z");
  const entries: ChangeLogEntry[] = [
    {
      id: "a",
      date: "2026-12-17",
      kind: "status",
      title: "Confirmed · DEC",
      detail: "Older",
      unitId: "u1",
      source: "unit-frontmatter",
    },
    {
      id: "b",
      date: "2026-12-18",
      kind: "status",
      title: "Proposed · REQ",
      detail: "Newer",
      unitId: "u2",
      source: "unit-frontmatter",
    },
    {
      id: "c",
      date: "2026-12-18",
      kind: "structural",
      title: "Structural note",
      detail: "Same day",
      unitId: null,
      source: "change-log",
    },
  ];

  const groups = groupChangeLogByDay(entries, now);
  assert.equal(groups.length, 2);
  assert.equal(groups[0]?.label, "Today");
  assert.equal(groups[0]?.entries.length, 2);
  assert.equal(groups[1]?.label, "Yesterday");
  assert.equal(CHANGE_LOG_READONLY_NOTE.includes("Nothing here can be edited"), true);
});

test("fixture change log entries group by day for empty trees", () => {
  const now = new Date("2026-12-18T12:00:00Z");
  const entries = fixtureChangeLogEntries(now);
  assert.ok(entries.length >= 3);
  assert.ok(entries.every((entry) => !/catering|flour|dairy/i.test(`${entry.title} ${entry.detail}`)));
  const groups = groupChangeLogByDay(entries, now);
  assert.equal(groups[0]?.label, "Today");
  assert.ok(groups.some((group) => group.entries.some((entry) => entry.kind === "structural")));
});
