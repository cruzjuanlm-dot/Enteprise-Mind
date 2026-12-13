import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { readRunState, renderRunState, StaleRunStateError, writeRunState, writeRunStateFile } from "../src/lib/run-state";

test("a stale run-state write is rejected", () => {
  const start = renderRunState(1, "# Run state\n\nFirst writer read this.");
  const written = writeRunState(start, 1, "# Run state\n\nWriter A saved this.");
  assert.equal(readRunState(written).version, 2);

  assert.throws(
    () => writeRunState(written, 1, "# Run state\n\nWriter B still holds version 1."),
    (error: unknown) => {
      assert.ok(error instanceof StaleRunStateError);
      assert.match(error.message, /Stale run state/);
      assert.match(error.message, /version 1/);
      assert.match(error.message, /version 2/);
      return true;
    },
  );
  assert.equal(readRunState(written).version, 2);
  assert.match(written, /Writer A saved this/);
});

test("two writers cannot both commit the version they both read", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "flux-run-"));
  fs.mkdirSync(path.join(dir, "_control"));
  const file = path.join(dir, "_control/RUN_STATE.md");
  fs.writeFileSync(file, renderRunState(1, "# Run state\n\nShared read."));

  const first = writeRunStateFile(dir, 1, "# Run state\n\nWriter A.");
  assert.equal(readRunState(first).version, 2);
  assert.throws(() => writeRunStateFile(dir, 1, "# Run state\n\nWriter B."), StaleRunStateError);
  assert.match(fs.readFileSync(file, "utf8"), /Writer A/);
  assert.equal(fs.readFileSync(file, "utf8").includes("Writer B"), false);
});
