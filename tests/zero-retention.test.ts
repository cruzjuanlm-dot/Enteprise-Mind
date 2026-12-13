import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { FIXTURES } from "../src/lib/fixtures";
import { persistedRecords, resetMemoryRepository } from "../src/lib/memory-repository";
import { ingest, runExtraction } from "../src/lib/pipeline";
import { pendingTranscriptCount } from "../src/lib/volatile-transcript";

const root = path.resolve(import.meta.dirname, "..");
const CANARY = "canary-line-not-a-claim-7721 the kiln hummed and nobody labeled this sentence";

test("raw transcript text is not persisted", async () => {
  const repo = resetMemoryRepository();
  const reviewer = await repo.actorFor(FIXTURES.reviewer);
  assert.ok(reviewer);
  const content = `Decision: Keep the curve id\nDetails: The curve id is the record.\n\n${CANARY}`;
  const result = await ingest(repo, reviewer, {
    projectId: FIXTURES.rolloutProject,
    sourceExternalId: "retention-1",
    content,
  });
  assert.equal(result.status, 202);
  await runExtraction(repo, result.enqueueJobId!);

  const stored = persistedRecords(repo);
  const snapshot = JSON.stringify(stored);
  assert.equal(snapshot.includes(CANARY), false);
  assert.equal(snapshot.includes("The curve id is the record."), true);
  assert.equal(pendingTranscriptCount(), 0);
  assert.equal(stored.transcripts.length, 1);
  assert.equal(stored.transcripts[0]?.contentHash, createHash("sha256").update(content).digest("hex"));
  assert.equal(JSON.stringify(stored.transcripts[0]).includes(content), false);
});

test("the zero-retention migration is a file and is not executed", () => {
  const file = path.join(root, "supabase/migrations/20261213120000_zero_retention.sql");
  const sql = fs.readFileSync(file, "utf8");
  assert.match(sql, /NOT APPLIED/);
  assert.match(sql, /drop table if exists public\.transcripts/i);
  assert.match(sql, /transcript-payloads/);
  assert.match(sql, /content_sha256/);
  assert.match(sql, /unit_type_v2/);
  assert.match(sql, /design_decision/);
  assert.equal(sql.includes("XAI_API_KEY"), false);
});
