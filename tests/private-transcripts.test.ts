import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { FIXTURES } from "../src/lib/fixtures";
import { KILNWATCH_CONVERSATIONAL_TRANSCRIPT } from "../src/lib/hearthline-fixtures";
import { persistedRecords, resetMemoryRepository } from "../src/lib/memory-repository";
import { ingest, runExtraction } from "../src/lib/pipeline";

const root = path.resolve(import.meta.dirname, "..");
const migrationPath = path.join(root, "supabase/migrations/20261213120000_v2_schema_private_transcripts.sql");
const storagePoliciesPath = path.join(
  root,
  "supabase/dashboard/transcript_payloads_storage_policies.sql",
);
const TEXT = "Decision: Keep the curve id\nDetails: The curve id is the record.\n\ncanary-line-7721 the kiln hummed";
const OWNER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const TENANT = "33333333-3333-4333-8333-333333333333";
const TRANSCRIPT = "44444444-4444-4444-8444-444444444444";
const OBJECT = "55555555-5555-4555-8555-555555555555";

test("ingest stores the transcript text, its hash, and a unit pointer", async () => {
  const repo = resetMemoryRepository();
  const reviewer = await repo.actorFor(FIXTURES.reviewer);
  assert.ok(reviewer);
  const result = await ingest(repo, reviewer, {
    projectId: FIXTURES.rolloutProject,
    sourceExternalId: "private-transcript-1",
    content: TEXT,
  });
  assert.equal(result.status, 202);
  await runExtraction(repo, result.enqueueJobId!);

  const stored = persistedRecords(repo);
  const transcript = stored.transcripts[0];
  assert.ok(transcript);
  assert.equal(transcript.normalizedText.includes("canary-line-7721"), true);
  assert.equal(transcript.contentHash, createHash("sha256").update(TEXT).digest("hex"));
  assert.equal(stored.payloads.length, 1);
  assert.equal(stored.payloads[0]?.body, TEXT);
  assert.equal(stored.payloads[0]?.ownerId, reviewer.userId);
  assert.ok(stored.units.length > 0);
  assert.equal(stored.units.every((unit) => unit.transcriptId === transcript.id), true);
});

test("conversational extraction keeps units free of the raw transcript", async () => {
  const repo = resetMemoryRepository();
  const reviewer = await repo.actorFor(FIXTURES.reviewer);
  assert.ok(reviewer);
  const result = await ingest(repo, reviewer, {
    projectId: FIXTURES.rolloutProject,
    sourceExternalId: "private-conversational-1",
    content: KILNWATCH_CONVERSATIONAL_TRANSCRIPT,
  });
  assert.equal(result.status, 202);
  await runExtraction(repo, result.enqueueJobId!);

  const stored = persistedRecords(repo);
  assert.ok(stored.units.length > 0);
  const unitBlob = JSON.stringify(stored.units);
  assert.equal(unitBlob.includes("canary-conversational-4419"), false);
  assert.equal(unitBlob.includes(KILNWATCH_CONVERSATIONAL_TRANSCRIPT), false);
  assert.equal(unitBlob.includes("How was your weekend"), false);
  assert.equal(
    stored.units.every((unit) => unit.sourceExcerpt !== null && !unit.sourceExcerpt.includes("We decided")),
    true,
  );
  const jobBlob = JSON.stringify(stored.jobs);
  assert.equal(jobBlob.includes("canary-conversational-4419"), false);
  assert.equal(jobBlob.includes(KILNWATCH_CONVERSATIONAL_TRANSCRIPT), false);
});

test("the private transcript migration is approved for hosted and skips storage.objects DDL", () => {
  const sql = fs.readFileSync(migrationPath, "utf8");
  const statements = sql
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n");
  const storagePolicies = fs.readFileSync(storagePoliciesPath, "utf8");
  assert.match(sql, /approved by the repo owner/);
  assert.match(sql, /supabase_storage_admin/);
  assert.match(sql, /authenticated_read/);
  assert.match(sql, /service-role only/);
  assert.equal(/alter table storage\.objects/i.test(statements), false);
  assert.equal(/grant\b[^;]*storage\.objects/i.test(statements), false);
  assert.equal(/revoke\b[^;]*storage\.objects/i.test(statements), false);
  assert.equal(/create policy \w+ on storage\.objects/i.test(statements), false);
  assert.equal(/drop table if exists public\.transcripts/i.test(statements), false);
  assert.equal(/delete from storage\.objects/i.test(statements), false);
  assert.equal(/drop column if exists normalized_text/i.test(statements), false);
  assert.match(sql, /transcript-payloads/);
  assert.match(sql, /public = false/);
  assert.match(sql, /owner = auth\.uid\(\)/);
  assert.match(sql, /content_sha256/);
  assert.match(sql, /unit_type_v2/);
  assert.match(sql, /design_decision/);
  assert.equal(sql.includes("XAI_API_KEY"), false);
  assert.match(storagePolicies, /Paste into the Supabase SQL editor/i);
  assert.match(storagePolicies, /drop policy if exists transcript_payloads_select on storage\.objects/i);
  assert.match(storagePolicies, /create policy transcript_payloads_select on storage\.objects/i);
  assert.match(storagePolicies, /bucket_id = 'transcript-payloads' and owner = auth\.uid\(\)/i);
});

test("only the owner and the service role can read a private transcript", { timeout: 120_000 }, async () => {
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(`
    create schema if not exists auth;
    create table if not exists auth.users (id uuid primary key);
    create table auth.session_user (uid uuid);
    insert into auth.session_user (uid) values (null);
    create or replace function auth.uid() returns uuid language sql stable security definer
      set search_path = auth, pg_temp
      as $$ select uid from auth.session_user limit 1 $$;
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    create schema storage;
    create table storage.buckets (
      id text primary key,
      name text not null,
      public boolean not null
    );
    create table storage.objects (
      id uuid primary key,
      bucket_id text not null references storage.buckets (id),
      name text not null,
      owner uuid,
      body text
    );
    alter table storage.objects enable row level security;
    grant usage on schema storage to authenticated, service_role;
    grant select, insert, update, delete on storage.objects to authenticated;
    grant all on storage.objects to service_role;
  `);
  await db.exec(fs.readFileSync(path.join(root, "supabase/migrations/20261108120000_core.sql"), "utf8"));
  await db.exec(fs.readFileSync(migrationPath, "utf8"));
  await db.exec(fs.readFileSync(storagePoliciesPath, "utf8"));
  await db.exec(`
    grant execute on function auth.uid() to anon, authenticated, service_role;
  `);

  const hash = createHash("sha256").update(TEXT).digest("hex");
  await db.exec(`
    insert into auth.users (id) values ('${OWNER}'), ('${OTHER}');
    insert into flux.tenants (id, name, slug) values ('${TENANT}', 'Hearthline', 'private-transcript');
    insert into flux.transcripts (
      id, tenant_id, filing_kind, source_system, normalized_text, payload_storage_path,
      payload_content_type, content_sha256, status, created_by, owner
    ) values (
      '${TRANSCRIPT}', '${TENANT}', 'unassigned', 'upload',
      '${TEXT.replaceAll("'", "''")}',
      'transcript-payloads/${TENANT}/${TRANSCRIPT}.txt',
      'text/plain', '${hash}', 'stored', '${OWNER}', '${OWNER}'
    );
    insert into storage.objects (id, bucket_id, name, owner, body) values (
      '${OBJECT}', 'transcript-payloads', '${TENANT}/${TRANSCRIPT}.txt', '${OWNER}',
      '${TEXT.replaceAll("'", "''")}'
    );
  `);

  const bucket = await db.query<{ public: boolean }>(
    "select public from storage.buckets where id = 'transcript-payloads'",
  );
  assert.equal(bucket.rows[0]?.public, false);

  const asRole = async (role: string, uid: string | null) => {
    await db.exec(`update auth.session_user set uid = ${uid ? `'${uid}'` : "null"}`);
    await db.exec(`set role ${role}`);
  };
  const reset = async () => {
    await db.exec("reset role");
  };

  await asRole("authenticated", OWNER);
  const owned = await db.query<{ normalized_text: string; content_sha256: string }>(
    "select normalized_text, content_sha256 from flux.transcripts",
  );
  const ownedObject = await db.query<{ body: string }>(
    "select body from storage.objects where bucket_id = 'transcript-payloads'",
  );
  assert.equal(owned.rows.length, 1);
  assert.equal(owned.rows[0]?.normalized_text, TEXT);
  assert.equal(owned.rows[0]?.content_sha256, hash);
  assert.equal(ownedObject.rows.length, 1);
  assert.equal(ownedObject.rows[0]?.body, TEXT);
  await reset();

  await asRole("authenticated", OTHER);
  const hidden = await db.query<{ count: number }>("select count(*)::int as count from flux.transcripts");
  const hiddenObject = await db.query<{ count: number }>(
    "select count(*)::int as count from storage.objects where bucket_id = 'transcript-payloads'",
  );
  assert.equal(hidden.rows[0]?.count, 0);
  assert.equal(hiddenObject.rows[0]?.count, 0);
  await reset();

  await asRole("anon", null);
  await assert.rejects(db.query("select normalized_text from flux.transcripts"));
  await assert.rejects(
    db.query("select body from storage.objects where bucket_id = 'transcript-payloads'"),
  );
  await reset();

  await asRole("service_role", null);
  const service = await db.query<{ count: number }>("select count(*)::int as count from flux.transcripts");
  const serviceObject = await db.query<{ count: number }>(
    "select count(*)::int as count from storage.objects where bucket_id = 'transcript-payloads'",
  );
  assert.equal(service.rows[0]?.count, 1);
  assert.equal(serviceObject.rows[0]?.count, 1);
  await reset();
  await db.close();
});
