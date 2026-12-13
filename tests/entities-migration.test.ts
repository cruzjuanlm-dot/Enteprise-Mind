import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { ENTITY_TABLE, ENTITY_TYPES } from "../src/lib/ontology";

const root = path.resolve(import.meta.dirname, "..");
const entitiesSql = fs.readFileSync(
  path.join(root, "supabase/migrations/20261123120000_entities.sql"),
  "utf8",
);
const meetingsSql = fs.readFileSync(
  path.join(root, "supabase/migrations/20261124120000_meetings.sql"),
  "utf8",
);
const seedSql = fs.readFileSync(path.join(root, "supabase/seed_entities.sql"), "utf8");
const projectionSql = fs.readFileSync(
  path.join(root, "supabase/migrations/20261126120000_unit_refs_projection.sql"),
  "utf8",
);
const coreSql = fs.readFileSync(path.join(root, "supabase/migrations/20261108120000_core.sql"), "utf8");
const exposeSql = fs.readFileSync(
  path.join(root, "supabase/migrations/20261201120000_expose_flux_schema.sql"),
  "utf8",
);
const triggerPathSql = fs.readFileSync(
  path.join(root, "supabase/migrations/20261201120100_flux_trigger_search_path.sql"),
  "utf8",
);
const workspaceSql = fs.readFileSync(
  path.join(root, "supabase/migrations/20261211120000_meeting_workspace.sql"),
  "utf8",
);
const v2SchemaSql = fs.readFileSync(
  path.join(root, "supabase/migrations/20261213120000_v2_schema_private_transcripts.sql"),
  "utf8",
);
const desPackSql = fs.readFileSync(
  path.join(root, "supabase/migrations/20261213130000_des_pack_storage.sql"),
  "utf8",
);

async function coreDatabase(): Promise<PGlite> {
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(`
    create schema if not exists auth;
    create table if not exists auth.users (id uuid primary key);
    create or replace function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
  `);
  await db.exec("create role anon nologin");
  await db.exec("create role authenticated nologin");
  return db;
}

function errorText(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return String(error);
}

test("entities migration and seed apply on a fresh local database", { timeout: 120_000 }, async () => {
  const db = new PGlite();
  await db.exec(entitiesSql);
  await db.exec(meetingsSql);
  await db.exec(projectionSql);
  await db.exec(v2SchemaSql);
  await db.exec(desPackSql);
  await db.exec(seedSql);

  const tables = await db.query<{ relname: string; relrowsecurity: boolean }>(
    `select c.relname, c.relrowsecurity
     from pg_class c
     join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'flux' and c.relkind = 'r'`,
  );
  const byName = new Map(tables.rows.map((row) => [row.relname, row.relrowsecurity]));
  for (const type of ENTITY_TYPES) {
    assert.equal(byName.get(ENTITY_TABLE[type]), true, ENTITY_TABLE[type]);
  }
  for (const name of ["entity_relationships", "unit_refs", "unit_ref_entities"]) {
    assert.equal(byName.get(name), true, name);
  }

  const systems = await db.query<{ count: number }>("select count(*)::int as count from flux.systems");
  const units = await db.query<{ count: number; pinned: number }>(
    "select count(*)::int as count, count(commit_sha)::int as pinned from flux.unit_refs",
  );
  const transcriptTables = await db.query<{ count: number }>(
    `select count(*)::int as count
     from pg_tables
     where schemaname = 'flux' and tablename = 'transcripts'`,
  );
  assert.equal(systems.rows[0]?.count, 3);
  assert.equal(units.rows[0]?.count, 5);
  assert.equal(units.rows[0]?.pinned, 0);
  assert.equal(transcriptTables.rows[0]?.count, 0);
  await db.close();
});

test("catalog read policies are created when anon and authenticated exist", { timeout: 120_000 }, async () => {
  const db = await coreDatabase();
  await db.exec(entitiesSql);
  const policies = await db.query<{ count: number }>(
    `select count(*)::int as count from pg_policies where schemaname = 'flux' and policyname = 'systems_read'`,
  );
  assert.equal(policies.rows[0]?.count, 1);
  await db.close();
});

test("core.sql does not apply without the Supabase auth schema", { timeout: 120_000 }, async () => {
  const db = new PGlite({ extensions: { pgcrypto } });
  try {
    await db.exec(coreSql);
    assert.fail("core.sql applied without Supabase auth objects");
  } catch (error) {
    assert.match(errorText(error), /auth/);
  }
  await db.close();
});

test("core, entities, meetings, and admin tokens apply in timestamp order", { timeout: 120_000 }, async () => {
  const db = await coreDatabase();
  const adminSql = fs.readFileSync(path.join(root, "supabase/migrations/20261125120000_admin_tokens.sql"), "utf8");
  const seedPilot = fs.readFileSync(path.join(root, "supabase/seed.sql"), "utf8");
  const seedMeetings = fs.readFileSync(path.join(root, "supabase/seed_meetings.sql"), "utf8");
  const seedAdmin = fs.readFileSync(path.join(root, "supabase/seed_admin.sql"), "utf8");
  await db.exec(coreSql);
  await db.exec(entitiesSql);
  await db.exec(meetingsSql);
  await db.exec(adminSql);
  await db.exec(projectionSql);
  await db.exec(exposeSql);
  await db.exec(triggerPathSql);
  await db.exec(workspaceSql);
  await db.exec(v2SchemaSql);
  await db.exec(desPackSql);
  await db.exec(seedPilot);
  await db.exec(seedSql);
  await db.exec(seedMeetings);
  await db.exec(seedAdmin);

  const pilot = await db.query<{ name: string }>(
    "select name from flux.projects where id = '44444444-4444-4444-8444-444444444444'",
  );
  const catalog = await db.query<{ name: string }>(
    "select name from flux.entity_projects where id = 'project.kilnwatch'",
  );
  const units = await db.query<{ count: number }>("select count(*)::int as count from flux.unit_refs");
  const transcripts = await db.query<{ count: number }>(
    "select count(*)::int as count from information_schema.tables where table_schema = 'flux' and table_name = 'transcripts'",
  );
  assert.equal(pilot.rows[0]?.name, "Sensor firmware review");
  assert.equal(catalog.rows[0]?.name, "Kilnwatch teaching release");
  assert.equal(units.rows[0]?.count, 5);
  const transcriptColumns = await db.query<{ column_name: string }>(
    `select column_name
     from information_schema.columns
     where table_schema = 'flux' and table_name = 'transcripts'
     order by column_name`,
  );
  for (const column of ["content_sha256", "normalized_text", "payload_storage_path", "owner"]) {
    assert.equal(
      transcriptColumns.rows.some((row) => row.column_name === column),
      true,
      column,
    );
  }

  const enumLabels = await db.query<{ enumlabel: string }>(
    `select e.enumlabel
     from pg_enum e
     join pg_type t on e.enumtypid = t.oid
     join pg_namespace n on t.typnamespace = n.oid
     where n.nspname = 'flux' and t.typname = 'unit_type'
     order by e.enumsortorder`,
  );
  assert.deepEqual(
    enumLabels.rows.map((row) => row.enumlabel),
    ["DEC", "REQ", "ARC", "BR", "WF", "DS", "OQ", "DES"],
  );

  const statuses = await db.query<{ status: string }>(
    "select distinct status from flux.unit_refs order by status",
  );
  assert.deepEqual(
    statuses.rows.map((row) => row.status),
    ["Confirmed"],
  );

  assert.equal(transcripts.rows[0]?.count, 1);
  await db.close();
});

test("v2 migration remaps hosted-shaped unit_refs and keeps a null-owner public transcript", { timeout: 120_000 }, async () => {
  const db = await coreDatabase();
  await db.exec("create extension if not exists pgcrypto");
  await db.exec("create role service_role nologin bypassrls");
  await db.exec(entitiesSql);
  await db.exec(projectionSql);
  await db.exec(`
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
      owner uuid
    );
    alter table storage.objects enable row level security;

    insert into flux.entity_projects (id, name, summary, status) values
      ('project.kilnwatch', 'Kilnwatch teaching release', 'Teaching release.', 'active');

    insert into flux.unit_refs (
      id, unit_type, scope, project_id, source_id, title, version, status, owner, unit_path, commit_sha, supersedes
    ) values
      ('kilnwatch-seed-ARC-001', 'ARC', 'project', 'project.kilnwatch', 'source.seed', 'Kiln Ledger and Studio Portal stay separate', 1, 'accepted', 'person-role.catalog-editor', 'projects/kilnwatch/units/kilnwatch-seed-ARC-001.md', null, null),
      ('kilnwatch-seed-DS-001', 'DS', 'project', 'project.kilnwatch', 'source.seed', 'Studio firing sheet', 1, 'accepted', 'person-role.catalog-editor', 'projects/kilnwatch/units/kilnwatch-seed-DS-001.md', null, null),
      ('kilnwatch-handoff-BR-001', 'BR', 'project', 'project.kilnwatch', 'source.handoff', 'Bench handoff for the calibration check', 1, 'accepted', 'person-role.studio-lead', 'projects/kilnwatch/units/kilnwatch-handoff-BR-001.md', null, null),
      ('kilnwatch-seed-DEC-001', 'DEC', 'project', 'project.kilnwatch', 'source.seed', 'Firing recordings stay out of the database', 1, 'accepted', 'person-role.catalog-editor', 'projects/kilnwatch/units/kilnwatch-seed-DEC-001.md', null, null),
      ('kilnwatch-seed-WF-001', 'WF', 'project', 'project.kilnwatch', 'source.seed', 'Calibration check procedure', 1, 'accepted', 'person-role.calibration-owner', 'projects/kilnwatch/units/kilnwatch-seed-WF-001.md', null, null);

    insert into flux.unit_ref_entities (unit_id, entity_id) values
      ('kilnwatch-seed-DEC-001', 'decision.no-recordings');

    create table public.transcripts (
      id uuid primary key,
      normalized_text text,
      owner uuid,
      created_at timestamptz not null default now()
    );
    alter table public.transcripts enable row level security;
    create policy authenticated_read on public.transcripts
      for select to authenticated
      using (true);
    insert into public.transcripts (id, normalized_text, owner) values (
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'legacy hosted transcript',
      null
    );
  `);

  const before = await db.query<{ id: string; status: string }>(
    "select id, status from flux.unit_refs order by id",
  );
  assert.equal(before.rows.length, 5);
  assert.equal(
    before.rows.every((row) => row.status === "accepted" && row.id.endsWith("-001")),
    true,
  );

  await db.exec(v2SchemaSql);
  await db.exec(v2SchemaSql);

  const after = await db.query<{ id: string; status: string; unit_path: string }>(
    "select id, status, unit_path from flux.unit_refs order by id",
  );
  assert.deepEqual(
    after.rows.map((row) => row.id),
    [
      "kilnwatch-handoff-BR-01",
      "kilnwatch-seed-ARC-01",
      "kilnwatch-seed-DEC-01",
      "kilnwatch-seed-DS-01",
      "kilnwatch-seed-WF-01",
    ],
  );
  assert.equal(after.rows.every((row) => row.status === "Confirmed"), true);
  assert.equal(
    after.rows.every((row) => row.unit_path.endsWith("-01.md")),
    true,
  );

  const child = await db.query<{ unit_id: string }>(
    "select unit_id from flux.unit_ref_entities",
  );
  assert.deepEqual(
    child.rows.map((row) => row.unit_id),
    ["kilnwatch-seed-DEC-01"],
  );

  await assert.rejects(
    () =>
      db.exec(`
        insert into flux.unit_refs (
          id, unit_type, scope, project_id, source_id, title, version, status, owner, unit_path
        ) values (
          'kilnwatch-seed-OQ-001', 'OQ', 'project', 'project.kilnwatch', 'source.seed',
          'Should fail the two-digit id check', 1, 'Confirmed', 'person-role.catalog-editor',
          'projects/kilnwatch/units/kilnwatch-seed-OQ-001.md'
        )
      `),
    (error: unknown) => errorText(error).includes("unit_refs_id_type_check"),
  );
  await assert.rejects(
    () =>
      db.exec(`
        insert into flux.unit_refs (
          id, unit_type, scope, project_id, source_id, title, version, status, owner, unit_path
        ) values (
          'kilnwatch-seed-OQ-02', 'OQ', 'project', 'project.kilnwatch', 'source.seed',
          'Should fail the v2 status check', 1, 'accepted', 'person-role.catalog-editor',
          'projects/kilnwatch/units/kilnwatch-seed-OQ-02.md'
        )
      `),
    (error: unknown) => errorText(error).includes("unit_refs_status_check"),
  );

  const legacy = await db.query<{ owner: string | null; content_sha256: string | null; count: number }>(
    `select owner, content_sha256, 1::int as count from public.transcripts`,
  );
  assert.equal(legacy.rows.length, 1);
  assert.equal(legacy.rows[0]?.owner, null);
  assert.equal(typeof legacy.rows[0]?.content_sha256, "string");
  assert.equal((legacy.rows[0]?.content_sha256 ?? "").length, 64);

  const dropped = await db.query<{ count: number }>(
    `select count(*)::int as count
     from pg_policies
     where schemaname = 'public' and tablename = 'transcripts' and policyname = 'authenticated_read'`,
  );
  assert.equal(dropped.rows[0]?.count, 0);

  const ownerPolicies = await db.query<{ count: number }>(
    `select count(*)::int as count
     from pg_policies
     where schemaname = 'public' and tablename = 'transcripts' and policyname like 'transcripts_owner_%'`,
  );
  assert.equal(ownerPolicies.rows[0]?.count, 4);

  const bucket = await db.query<{ public: boolean }>(
    "select public from storage.buckets where id = 'transcript-payloads'",
  );
  assert.equal(bucket.rows[0]?.public, false);

  const objectPolicies = await db.query<{ count: number }>(
    `select count(*)::int as count
     from pg_policies
     where schemaname = 'storage' and tablename = 'objects'`,
  );
  assert.equal(objectPolicies.rows[0]?.count, 0);

  await db.exec(desPackSql);
  await db.exec(desPackSql);

  const afterDes = await db.query<{ id: string; source_id: string; sub_type: string | null }>(
    "select id, source_id, sub_type from flux.unit_refs order by id",
  );
  assert.deepEqual(
    afterDes.rows.map((row) => row.source_id),
    ["249215fe", "e37eae4c", "e37eae4c", "e37eae4c", "e37eae4c"],
  );
  assert.equal(afterDes.rows.every((row) => row.sub_type === null), true);

  await db.exec(`
    insert into flux.unit_refs (
      id, unit_type, scope, project_id, source_id, title, version, status, owner, unit_path, sub_type
    ) values (
      'hearthline-8a2f5e9c-DES-01', 'DES', 'project', 'project.kilnwatch', '8a2f5e9c',
      'Booking review', 1, 'Proposed', 'person-role.catalog-editor',
      'tests/fixtures/flux/units/hearthline-8a2f5e9c-DES-01.md', 'ui-screen'
    )
  `);
  const desRow = await db.query<{ sub_type: string }>(
    "select sub_type from flux.unit_refs where id = 'hearthline-8a2f5e9c-DES-01'",
  );
  assert.equal(desRow.rows[0]?.sub_type, "ui-screen");

  await db.close();
});
