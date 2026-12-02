import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  appendLedgerSource,
  appendOnlyMessages,
  ledgerMismatchMessages,
  sequenceGapMessages,
} from "../src/lib/knowledge-checks";

test("sequence numbers must be contiguous from 1 per project, source, and type", () => {
  assert.deepEqual(
    sequenceGapMessages([
      { project: "kilnwatch", source: "seed", type: "DEC", seq: 1 },
      { project: "booking-api", source: "aaeaa2d6", type: "REQ", seq: 1 },
      { project: "booking-api", source: "aaeaa2d6", type: "REQ", seq: 2 },
    ]),
    [],
  );
  assert.deepEqual(
    sequenceGapMessages([
      { project: "booking-api", source: "aaeaa2d6", type: "REQ", seq: 1 },
      { project: "booking-api", source: "aaeaa2d6", type: "REQ", seq: 3 },
    ]),
    ["sequence gap booking-api-aaeaa2d6-REQ: 1,3"],
  );
});

test("every source that has items must appear in the ledger", () => {
  const ledger = "Processed `source.seed` and `source.handoff`.";
  assert.deepEqual(ledgerMismatchMessages(["source.seed", "source.handoff", "source.seed"], ledger), []);
  assert.deepEqual(ledgerMismatchMessages(["source.mtgabcdef12"], ledger), [
    "source source.mtgabcdef12 has items but no ledger row",
  ]);
});

test("append-only files may grow at the end and may not be rewritten or deleted", () => {
  const previous = "# Ledger 2026\n\n- 2026-11-25: Units live under projects.\n";
  assert.deepEqual(
    appendOnlyMessages([
      { path: "_control/ledgers/ledger-2026.md", previous, current: `${previous}- 2026-12-02: Processed \`source.seed\`.\n` },
    ]),
    [],
  );
  assert.deepEqual(
    appendOnlyMessages([{ path: "_control/ledgers/ledger-2026.md", previous, current: "# Ledger 2026\n\nrewritten\n" }]),
    ["append-only file changed above its end: _control/ledgers/ledger-2026.md"],
  );
  assert.deepEqual(
    appendOnlyMessages([{ path: "_control/ledgers/ledger-2026.md", previous, current: null }]),
    ["append-only file deleted: _control/ledgers/ledger-2026.md"],
  );
  assert.deepEqual(appendOnlyMessages([{ path: "_control/ledgers/ledger-2026.md", previous: null, current: "new\n" }]), []);
});

test("a ledger note is appended once and names the source", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "flux-ledger-"));
  appendLedgerSource(root, "source.mtgabcdef12", "Booking API design review", "2026-12-02");
  appendLedgerSource(root, "source.mtgabcdef12", "Booking API design review", "2026-12-02");
  const text = fs.readFileSync(path.join(root, "_control/ledgers/ledger-2026.md"), "utf8");
  assert.equal(text.split("source.mtgabcdef12").length - 1, 1);
  assert.match(text, /2026-12-02: Processed `source\.mtgabcdef12`/);
  assert.equal(text.startsWith("# Ledger 2026\n"), true);
});
