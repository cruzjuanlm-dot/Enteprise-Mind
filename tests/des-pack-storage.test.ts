import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { FIXTURES } from "../src/lib/fixtures";
import { persistedRecords, resetMemoryRepository } from "../src/lib/memory-repository";
import { ingest, runExtraction } from "../src/lib/pipeline";

const root = path.resolve(import.meta.dirname, "..");
const migrationPath = path.join(root, "supabase/migrations/20261213130000_des_pack_storage.sql");

function read(relative: string): string {
  return fs.readFileSync(path.join(root, relative), "utf8");
}

function errorText(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return String(error);
}

async function applyChain(db: PGlite): Promise<void> {
  await db.exec(read("supabase/migrations/20261108120000_core.sql"));
  await db.exec(read("supabase/migrations/20261123120000_entities.sql"));
  await db.exec(read("supabase/migrations/20261124120000_meetings.sql"));
  await db.exec(read("supabase/migrations/20261125120000_admin_tokens.sql"));
  await db.exec(read("supabase/migrations/20261126120000_unit_refs_projection.sql"));
  await db.exec(read("supabase/migrations/20261201120000_expose_flux_schema.sql"));
  await db.exec(read("supabase/migrations/20261201120100_flux_trigger_search_path.sql"));
  await db.exec(read("supabase/migrations/20261211120000_meeting_workspace.sql"));
  await db.exec(read("supabase/migrations/20261213120000_v2_schema_private_transcripts.sql"));
  await db.exec(read("supabase/migrations/20261213130000_des_pack_storage.sql"));
}

const UNIT_REF_COLUMNS = `id, unit_type, scope, project_id, source_id, title, version, status, owner, unit_path, commit_sha, supersedes, sub_type`;

function unitRefValues(id: string, subType: string | null): string {
  const sub = subType === null ? "null" : `'${subType}'`;
  return `'${id}', 'DES', 'project', 'project.kilnwatch', '8a2f5e9c', 'Booking review', 1, 'Proposed', 'person-role.product-designer', 'tests/fixtures/flux/units/${id}.md', null, null, ${sub}`;
}

test("the des-pack storage migration is a file and is not executed against a host", () => {
  const sql = fs.readFileSync(migrationPath, "utf8");
  assert.match(sql, /NOT APPLIED/);
  assert.match(sql, /ADD VALUE/);
  assert.match(sql, /drop constraint if exists unit_refs_type_check/i);
  assert.match(sql, /drop constraint if exists unit_refs_sub_type_check/i);
  assert.match(sql, /drop constraint if exists knowledge_units_sub_type_check/i);
  assert.match(sql, /add column if not exists sub_type text/i);
  assert.match(sql, /ui-screen/);
  assert.match(sql, /source\.seed/);
  assert.match(sql, /e37eae4c/);
  assert.equal(/alter table storage\.objects/i.test(sql), false);
  assert.equal(sql.includes("XAI_API_KEY"), false);
});

test("a fresh migration chain accepts a DES row and rejects a missing or unknown sub_type", { timeout: 120_000 }, async () => {
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(`
    create schema if not exists auth;
    create table if not exists auth.users (id uuid primary key);
    create or replace function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
    create role anon nologin;
    create role authenticated nologin;
  `);
  await applyChain(db);
  await db.exec(read("supabase/seed.sql"));
  await db.exec(read("supabase/seed_entities.sql"));

  const labels = await db.query<{ enumlabel: string }>(
    `select e.enumlabel
     from pg_enum e
     join pg_type t on e.enumtypid = t.oid
     join pg_namespace n on t.typnamespace = n.oid
     where n.nspname = 'flux' and t.typname = 'unit_type'
     order by e.enumsortorder`,
  );
  assert.ok(labels.rows.some((row) => row.enumlabel === "DES"));

  await db.exec(`
    insert into flux.unit_refs (${UNIT_REF_COLUMNS})
    values (${unitRefValues("hearthline-8a2f5e9c-DES-01", "ui-screen")});
  `);
  const stored = await db.query<{ sub_type: string }>(
    "select sub_type from flux.unit_refs where id = 'hearthline-8a2f5e9c-DES-01'",
  );
  assert.equal(stored.rows[0]?.sub_type, "ui-screen");

  await assert.rejects(
    () =>
      db.exec(`
        insert into flux.unit_refs (${UNIT_REF_COLUMNS})
        values (${unitRefValues("hearthline-8a2f5e9c-DES-02", null)});
      `),
    (error: unknown) => /unit_refs_sub_type_check|check constraint/i.test(errorText(error)),
  );
  await assert.rejects(
    () =>
      db.exec(`
        insert into flux.unit_refs (${UNIT_REF_COLUMNS})
        values (${unitRefValues("hearthline-8a2f5e9c-DES-03", "poster")});
      `),
    (error: unknown) => /unit_refs_sub_type_check|check constraint/i.test(errorText(error)),
  );

  const tenant = FIXTURES.pilotTenant;
  const transcript = "99999999-9999-4999-8999-999999999999";
  const hash = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
  await db.exec(`
    insert into flux.transcripts (
      id, tenant_id, filing_kind, source_system, normalized_text, payload_storage_path,
      payload_content_type, content_sha256, status
    ) values (
      '${transcript}', '${tenant}', 'unassigned', 'upload', 'UI screen: Booking review',
      'transcript-payloads/${tenant}/${transcript}.txt', 'text/plain', '${hash}', 'stored'
    );
    insert into flux.knowledge_units (
      tenant_id, transcript_id, unit_type, sub_type, title, body, proposed_title, proposed_body
    ) values (
      '${tenant}', '${transcript}', 'DES', 'ui-screen', 'Booking review',
      'Keep non-destructive defaults.', 'Booking review', 'Keep non-destructive defaults.'
    );
  `);
  const unit = await db.query<{ sub_type: string; unit_type: string }>(
    "select unit_type::text as unit_type, sub_type from flux.knowledge_units where transcript_id = $1",
    [transcript],
  );
  assert.equal(unit.rows[0]?.unit_type, "DES");
  assert.equal(unit.rows[0]?.sub_type, "ui-screen");

  await assert.rejects(
    () =>
      db.exec(`
        insert into flux.knowledge_units (
          tenant_id, transcript_id, unit_type, sub_type, title, body, proposed_title, proposed_body
        ) values (
          '${tenant}', '${transcript}', 'DES', null, 'Missing sub type',
          'Body', 'Missing sub type', 'Body'
        );
      `),
    (error: unknown) => /knowledge_units_sub_type_check|check constraint/i.test(errorText(error)),
  );
  await assert.rejects(
    () =>
      db.exec(`
        insert into flux.knowledge_units (
          tenant_id, transcript_id, unit_type, sub_type, title, body, proposed_title, proposed_body
        ) values (
          '${tenant}', '${transcript}', 'DES', 'poster', 'Bad sub type',
          'Body', 'Bad sub type', 'Body'
        );
      `),
    (error: unknown) => /knowledge_units_sub_type_check|check constraint/i.test(errorText(error)),
  );

  await db.close();
});

test("ingest stores a DES unit with its des-pack sub_type", async () => {
  const repo = resetMemoryRepository();
  const reviewer = await repo.actorFor(FIXTURES.reviewer);
  assert.ok(reviewer);
  const result = await ingest(repo, reviewer, {
    projectId: FIXTURES.rolloutProject,
    sourceExternalId: "des-pack-1",
    content: "UI screen: Booking review keeps non-destructive defaults\nDetails: Density stays under 40 percent.\n",
  });
  assert.equal(result.status, 202);
  await runExtraction(repo, result.enqueueJobId!);
  const stored = persistedRecords(repo);
  assert.equal(stored.units.length, 1);
  assert.equal(stored.units[0]?.unitType, "DES");
  assert.equal(stored.units[0]?.subType, "ui-screen");
  assert.equal(stored.units[0]?.transcriptId, stored.transcripts[0]?.id);
});
