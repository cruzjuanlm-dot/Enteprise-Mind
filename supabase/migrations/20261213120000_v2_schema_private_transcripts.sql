-- Applying this file to hosted Supabase is approved by the repo owner.
-- Juan applies it by hand in the Supabase SQL editor (one transaction).
-- Do not run it from CI or other repository tooling against a hosted database.
--
-- Hosted tracking names differ from this filename: the entities and projection
-- objects already exist (applied as flux_entities 20261201130917 and
-- flux_unit_refs_projection 20261201130927). This file does not look up
-- supabase_migrations rows for 20261123120000. It uses IF EXISTS / IF NOT EXISTS
-- on the objects themselves.
--
-- What this file does:
--   * Adds content_sha256 and owner on flux.transcripts (nullable first, then
--     backfill; content_sha256 is then NOT NULL). Transcript text stays.
--   * Locks flux.transcripts (and speakers / related projects) to owner =
--     auth.uid() for authenticated; service_role keeps full access and
--     bypasses RLS; anon has no grants.
--   * Keeps public.transcripts if present. Drops authenticated_read. Adds
--     owner and content_sha256 as nullable columns when missing, backfills
--     hashes when a text column exists. Owner-only policies. A row whose
--     owner is NULL is then service-role only (authenticated sees zero rows).
--   * Upserts the private transcript-payloads bucket (public = false).
--   * Remaps flux.unit_refs status (draft→Proposed, accepted→Confirmed,
--     superseded→Superseded) and three-digit ids (-001→-01) BEFORE adding
--     the v2 CHECK constraints, so hosted rows (accepted, *-001) convert.
--   * Relabels flux.unit_type on knowledge_units to DEC, REQ, ARC, BR, WF,
--     DS, OQ.
--
-- What this file deliberately leaves alone:
--   * storage.objects ownership, RLS enablement, GRANT, REVOKE, and policies.
--     Hosted storage.objects is owned by supabase_storage_admin. Role postgres
--     (this migration) is not the owner; ALTER TABLE storage.objects ENABLE
--     ROW LEVEL SECURITY failed with 42501 and rolled the whole transaction
--     back. RLS is already enabled on hosted storage.objects. Bucket objects
--     are empty. Paste supabase/dashboard/transcript_payloads_storage_policies.sql
--     in the SQL editor after this file if CREATE POLICY is allowed, or create
--     the same policies in Storage > Policies.
--   * Does not drop public.transcripts, flux.transcripts, or payload text
--     columns, and does not delete storage objects.

-- Hash of the submitted transcript. Existing rows are filled from normalized_text.
-- The text column and the payload path stay.
do $$
begin
  if not exists (
    select 1 from information_schema.tables
    where table_schema = 'flux' and table_name = 'transcripts'
  ) then
    return;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'flux' and table_name = 'transcripts' and column_name = 'content_sha256'
  ) then
    alter table flux.transcripts add column content_sha256 text;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'flux' and table_name = 'transcripts' and column_name = 'owner'
  ) then
    alter table flux.transcripts
      add column owner uuid references auth.users (id) on delete set null;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'flux' and table_name = 'transcripts' and column_name = 'normalized_text'
  ) then
    update flux.transcripts
    set content_sha256 = encode(sha256(convert_to(normalized_text, 'UTF8')), 'hex')
    where content_sha256 is null;
  end if;

  update flux.transcripts
  set content_sha256 = encode(sha256(convert_to('', 'UTF8')), 'hex')
  where content_sha256 is null;

  alter table flux.transcripts alter column content_sha256 set not null;

  update flux.transcripts
  set owner = created_by
  where owner is null
    and created_by is not null;
end $$;

do $$
begin
  if not exists (
    select 1 from information_schema.tables
    where table_schema = 'flux' and table_name = 'transcripts'
  ) then
    return;
  end if;

  if exists (
    select 1 from pg_constraint
    where conname = 'transcripts_content_sha256_check'
      and conrelid = 'flux.transcripts'::regclass
  ) then
    alter table flux.transcripts drop constraint transcripts_content_sha256_check;
  end if;

  alter table flux.transcripts
    add constraint transcripts_content_sha256_check
    check (content_sha256 ~ '^[0-9a-f]{64}$');
end $$;

-- Owner-only access on the transcript tables. Old project-member policies are removed
-- so a different tenant member cannot read another user's transcript.
do $$
begin
  if not exists (
    select 1 from information_schema.tables
    where table_schema = 'flux' and table_name = 'transcripts'
  ) then
    return;
  end if;

  alter table flux.transcripts enable row level security;
  if to_regclass('flux.transcript_speakers') is not null then
    alter table flux.transcript_speakers enable row level security;
  end if;
  if to_regclass('flux.transcript_related_projects') is not null then
    alter table flux.transcript_related_projects enable row level security;
  end if;

  drop policy if exists transcripts_select on flux.transcripts;
  drop policy if exists transcripts_owner_select on flux.transcripts;
  drop policy if exists transcripts_owner_insert on flux.transcripts;
  drop policy if exists transcripts_owner_update on flux.transcripts;
  drop policy if exists transcripts_owner_delete on flux.transcripts;

  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    create policy transcripts_owner_select on flux.transcripts
      for select to authenticated
      using (owner = auth.uid());
    create policy transcripts_owner_insert on flux.transcripts
      for insert to authenticated
      with check (owner = auth.uid());
    create policy transcripts_owner_update on flux.transcripts
      for update to authenticated
      using (owner = auth.uid())
      with check (owner = auth.uid());
    create policy transcripts_owner_delete on flux.transcripts
      for delete to authenticated
      using (owner = auth.uid());
  end if;

  if to_regclass('flux.transcript_speakers') is not null then
    drop policy if exists transcript_speakers_select on flux.transcript_speakers;
    drop policy if exists transcript_speakers_owner_all on flux.transcript_speakers;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then
      create policy transcript_speakers_owner_all on flux.transcript_speakers
        for all to authenticated
        using (
          exists (
            select 1 from flux.transcripts t
            where t.id = transcript_speakers.transcript_id
              and t.owner = auth.uid()
          )
        )
        with check (
          exists (
            select 1 from flux.transcripts t
            where t.id = transcript_speakers.transcript_id
              and t.owner = auth.uid()
          )
        );
    end if;
  end if;

  if to_regclass('flux.transcript_related_projects') is not null then
    drop policy if exists transcript_related_projects_select on flux.transcript_related_projects;
    drop policy if exists transcript_related_projects_owner_all on flux.transcript_related_projects;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then
      create policy transcript_related_projects_owner_all on flux.transcript_related_projects
        for all to authenticated
        using (
          exists (
            select 1 from flux.transcripts t
            where t.id = transcript_related_projects.transcript_id
              and t.owner = auth.uid()
          )
        )
        with check (
          exists (
            select 1 from flux.transcripts t
            where t.id = transcript_related_projects.transcript_id
              and t.owner = auth.uid()
          )
        );
    end if;
  end if;

  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on flux.transcripts from anon;
    if to_regclass('flux.transcript_speakers') is not null then
      revoke all on flux.transcript_speakers from anon;
    end if;
    if to_regclass('flux.transcript_related_projects') is not null then
      revoke all on flux.transcript_related_projects from anon;
    end if;
  end if;

  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant select, insert, update, delete on flux.transcripts to authenticated;
    if to_regclass('flux.transcript_speakers') is not null then
      grant select, insert, update, delete on flux.transcript_speakers to authenticated;
    end if;
    if to_regclass('flux.transcript_related_projects') is not null then
      grant select, insert, update, delete on flux.transcript_related_projects to authenticated;
    end if;
  end if;

  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant all on flux.transcripts to service_role;
    if to_regclass('flux.transcript_speakers') is not null then
      grant all on flux.transcript_speakers to service_role;
    end if;
    if to_regclass('flux.transcript_related_projects') is not null then
      grant all on flux.transcript_related_projects to service_role;
    end if;
  end if;
end $$;

-- Legacy public.transcripts, if a hosted project still has it, is kept.
-- authenticated_read is dropped so raw transcripts are not world-readable to
-- every signed-in user. Owner-only policies replace it. A NULL owner is not
-- equal to auth.uid(), so that row is service-role only.
do $$
begin
  if to_regclass('public.transcripts') is null then
    return;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'transcripts' and column_name = 'owner'
  ) then
    alter table public.transcripts add column owner uuid;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'transcripts' and column_name = 'content_sha256'
  ) then
    alter table public.transcripts add column content_sha256 text;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'transcripts' and column_name = 'normalized_text'
  ) then
    update public.transcripts
    set content_sha256 = encode(sha256(convert_to(normalized_text, 'UTF8')), 'hex')
    where content_sha256 is null
      and normalized_text is not null;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'transcripts' and column_name = 'created_by'
  ) then
    update public.transcripts
    set owner = created_by
    where owner is null
      and created_by is not null;
  end if;

  alter table public.transcripts enable row level security;
  drop policy if exists authenticated_read on public.transcripts;
  drop policy if exists transcripts_owner_select on public.transcripts;
  drop policy if exists transcripts_owner_insert on public.transcripts;
  drop policy if exists transcripts_owner_update on public.transcripts;
  drop policy if exists transcripts_owner_delete on public.transcripts;

  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    create policy transcripts_owner_select on public.transcripts
      for select to authenticated
      using (owner = auth.uid());
    create policy transcripts_owner_insert on public.transcripts
      for insert to authenticated
      with check (owner = auth.uid());
    create policy transcripts_owner_update on public.transcripts
      for update to authenticated
      using (owner = auth.uid())
      with check (owner = auth.uid());
    create policy transcripts_owner_delete on public.transcripts
      for delete to authenticated
      using (owner = auth.uid());
  end if;

  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on public.transcripts from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant select, insert, update, delete on public.transcripts to authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant all on public.transcripts to service_role;
  end if;
end $$;

-- Private bucket only. Do not ALTER / GRANT / REVOKE / CREATE POLICY on
-- storage.objects: hosted postgres is not the owner (supabase_storage_admin is).
-- Policies: supabase/dashboard/transcript_payloads_storage_policies.sql
do $$
begin
  if not exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    return;
  end if;
  if not exists (
    select 1 from information_schema.tables
    where table_schema = 'storage' and table_name = 'buckets'
  ) then
    return;
  end if;

  insert into storage.buckets (id, name, public)
  values ('transcript-payloads', 'transcript-payloads', false)
  on conflict (id) do update set public = false;
end $$;

-- unit_refs v2 checks. Remap existing hosted rows (accepted, *-001) first.
do $$
begin
  if not exists (
    select 1 from information_schema.tables
    where table_schema = 'flux' and table_name = 'unit_refs'
  ) then
    return;
  end if;

  alter table flux.unit_refs drop constraint if exists unit_refs_id_type_check;
  alter table flux.unit_refs drop constraint if exists unit_refs_status_check;
  alter table flux.unit_refs drop constraint if exists unit_refs_supersedes_fkey;

  if to_regclass('flux.unit_ref_entities') is not null then
    alter table flux.unit_ref_entities drop constraint if exists unit_ref_entities_unit_id_fkey;
  end if;

  update flux.unit_refs
  set status = case status
    when 'draft' then 'Proposed'
    when 'accepted' then 'Confirmed'
    when 'superseded' then 'Superseded'
    else status
  end
  where status in ('draft', 'accepted', 'superseded');

  if to_regclass('flux.unit_ref_entities') is not null then
    update flux.unit_ref_entities as child
    set unit_id = regexp_replace(child.unit_id, '[0-9]{3}$', lpad((substring(child.unit_id from '([0-9]{3})$'))::int::text, 2, '0'))
    where child.unit_id ~ '-(DEC|REQ|ARC|DS|BR|WF|OQ)-[0-9]{3}$'
      and (substring(child.unit_id from '([0-9]{3})$'))::int between 1 and 99;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'flux' and table_name = 'unit_refs' and column_name = 'unit_path'
  ) then
    update flux.unit_refs
    set
      id = regexp_replace(id, '[0-9]{3}$', lpad((substring(id from '([0-9]{3})$'))::int::text, 2, '0')),
      unit_path = regexp_replace(unit_path, '[0-9]{3}\.md$', lpad((substring(id from '([0-9]{3})$'))::int::text, 2, '0') || '.md'),
      supersedes = case
        when supersedes ~ '-(DEC|REQ|ARC|DS|BR|WF|OQ)-[0-9]{3}$'
          and (substring(supersedes from '([0-9]{3})$'))::int between 1 and 99
        then regexp_replace(supersedes, '[0-9]{3}$', lpad((substring(supersedes from '([0-9]{3})$'))::int::text, 2, '0'))
        else supersedes
      end
    where id ~ '-(DEC|REQ|ARC|DS|BR|WF|OQ)-[0-9]{3}$'
      and (substring(id from '([0-9]{3})$'))::int between 1 and 99;
  else
    update flux.unit_refs
    set
      id = regexp_replace(id, '[0-9]{3}$', lpad((substring(id from '([0-9]{3})$'))::int::text, 2, '0')),
      supersedes = case
        when supersedes ~ '-(DEC|REQ|ARC|DS|BR|WF|OQ)-[0-9]{3}$'
          and (substring(supersedes from '([0-9]{3})$'))::int between 1 and 99
        then regexp_replace(supersedes, '[0-9]{3}$', lpad((substring(supersedes from '([0-9]{3})$'))::int::text, 2, '0'))
        else supersedes
      end
    where id ~ '-(DEC|REQ|ARC|DS|BR|WF|OQ)-[0-9]{3}$'
      and (substring(id from '([0-9]{3})$'))::int between 1 and 99;
  end if;

  alter table flux.unit_refs add constraint unit_refs_id_type_check check (
    id ~ '^[a-z0-9]+(?:-[a-z0-9]+)*-(DEC|REQ|ARC|DS|BR|WF|OQ)-[0-9]{2}$'
    and id ~ ('-' || unit_type || '-[0-9]{2}$')
  );
  alter table flux.unit_refs add constraint unit_refs_status_check check (
    status in ('Confirmed', 'Proposed', 'Rejected', 'Superseded', 'Unresolved')
  );
  if to_regclass('flux.unit_ref_entities') is not null then
    alter table flux.unit_ref_entities
      add constraint unit_ref_entities_unit_id_fkey
      foreign key (unit_id) references flux.unit_refs (id) on delete cascade;
  end if;
  alter table flux.unit_refs
    add constraint unit_refs_supersedes_fkey
    foreign key (supersedes) references flux.unit_refs (id);
end $$;

-- knowledge_units still use the pilot enum until this block runs.
do $$
begin
  if to_regclass('flux.knowledge_units') is null then
    return;
  end if;

  if not exists (
    select 1 from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'flux' and t.typname = 'unit_type' and t.typtype = 'e'
  ) then
    return;
  end if;

  if not exists (
    select 1
    from pg_enum e
    join pg_type t on e.enumtypid = t.oid
    join pg_namespace n on t.typnamespace = n.oid
    where n.nspname = 'flux' and t.typname = 'unit_type' and e.enumlabel = 'design_decision'
  ) then
    return;
  end if;

  create type flux.unit_type_v2 as enum ('DEC', 'REQ', 'ARC', 'BR', 'WF', 'DS', 'OQ');

  alter table flux.knowledge_units
    alter column unit_type type flux.unit_type_v2
    using (
      case unit_type::text
        when 'architecture' then 'ARC'::flux.unit_type_v2
        when 'design_decision' then 'DEC'::flux.unit_type_v2
        when 'pending_task' then 'REQ'::flux.unit_type_v2
        when 'risk' then 'OQ'::flux.unit_type_v2
        when 'open_question' then 'OQ'::flux.unit_type_v2
        when 'glossary_term' then 'BR'::flux.unit_type_v2
      end
    );

  drop type flux.unit_type;
  alter type flux.unit_type_v2 rename to unit_type;
end $$;
