-- NOT APPLIED.
-- Juan applies this file by hand after review.
-- Do not run it against a hosted, production, or Supabase database from this repository's tooling.
--
-- Private transcript storage and Flux schema v2.
-- This file does not drop public.transcripts, does not delete transcript-payloads
-- objects, and does not remove text columns from flux.transcripts.
--
-- Transcript text stays on the row (normalized_text) and in the private
-- transcript-payloads bucket (public = false). content_sha256 is added beside
-- that text. Row level security lets the owning user (owner = auth.uid()) read
-- and write the transcript tables and that bucket. The service role keeps full
-- access and bypasses row level security. Anon and every other user get nothing.
--
-- Flux schema v2 (idempotent on databases that already applied the shipped entities migration):
--   * unit_refs two-digit ids and file statuses
--   * flux.unit_type enum labels DEC, REQ, ARC, BR, WF, DS, OQ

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
  alter table flux.transcript_speakers enable row level security;
  alter table flux.transcript_related_projects enable row level security;

  drop policy if exists transcripts_select on flux.transcripts;
  drop policy if exists transcripts_owner_select on flux.transcripts;
  drop policy if exists transcripts_owner_insert on flux.transcripts;
  drop policy if exists transcripts_owner_update on flux.transcripts;
  drop policy if exists transcripts_owner_delete on flux.transcripts;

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

  drop policy if exists transcript_speakers_select on flux.transcript_speakers;
  drop policy if exists transcript_speakers_owner_all on flux.transcript_speakers;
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

  drop policy if exists transcript_related_projects_select on flux.transcript_related_projects;
  drop policy if exists transcript_related_projects_owner_all on flux.transcript_related_projects;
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

  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on flux.transcripts from anon;
    revoke all on flux.transcript_speakers from anon;
    revoke all on flux.transcript_related_projects from anon;
  end if;

  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant select, insert, update, delete on flux.transcripts to authenticated;
    grant select, insert, update, delete on flux.transcript_speakers to authenticated;
    grant select, insert, update, delete on flux.transcript_related_projects to authenticated;
  end if;

  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant all on flux.transcripts to service_role;
    grant all on flux.transcript_speakers to service_role;
    grant all on flux.transcript_related_projects to service_role;
  end if;
end $$;

-- Legacy public.transcripts, if a hosted project still has it, is kept and locked
-- to its owner. This migration does not drop that table.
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

  alter table public.transcripts enable row level security;
  drop policy if exists transcripts_owner_select on public.transcripts;
  drop policy if exists transcripts_owner_insert on public.transcripts;
  drop policy if exists transcripts_owner_update on public.transcripts;
  drop policy if exists transcripts_owner_delete on public.transcripts;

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

-- Private bucket. Objects stay. public is forced false. Only the object owner
-- (storage.objects.owner = auth.uid()) and the service role can read or write.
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

  if not exists (
    select 1 from information_schema.tables
    where table_schema = 'storage' and table_name = 'objects'
  ) then
    return;
  end if;

  alter table storage.objects enable row level security;

  drop policy if exists transcript_payloads_select on storage.objects;
  drop policy if exists transcript_payloads_insert on storage.objects;
  drop policy if exists transcript_payloads_update on storage.objects;
  drop policy if exists transcript_payloads_delete on storage.objects;

  create policy transcript_payloads_select on storage.objects
    for select to authenticated
    using (bucket_id = 'transcript-payloads' and owner = auth.uid());
  create policy transcript_payloads_insert on storage.objects
    for insert to authenticated
    with check (bucket_id = 'transcript-payloads' and owner = auth.uid());
  create policy transcript_payloads_update on storage.objects
    for update to authenticated
    using (bucket_id = 'transcript-payloads' and owner = auth.uid())
    with check (bucket_id = 'transcript-payloads' and owner = auth.uid());
  create policy transcript_payloads_delete on storage.objects
    for delete to authenticated
    using (bucket_id = 'transcript-payloads' and owner = auth.uid());

  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on storage.objects from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant usage on schema storage to authenticated;
    grant select, insert, update, delete on storage.objects to authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant usage on schema storage to service_role;
    grant all on storage.objects to service_role;
    grant all on storage.buckets to service_role;
  end if;
end $$;

-- unit_refs v2 checks (hosted DBs keep the shipped 20261123120000 constraint text).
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
  alter table flux.unit_ref_entities drop constraint if exists unit_ref_entities_unit_id_fkey;
  alter table flux.unit_refs drop constraint if exists unit_refs_supersedes_fkey;

  update flux.unit_refs
  set status = case status
    when 'draft' then 'Proposed'
    when 'accepted' then 'Confirmed'
    when 'superseded' then 'Superseded'
    else status
  end
  where status in ('draft', 'accepted', 'superseded');

  update flux.unit_ref_entities as child
  set unit_id = regexp_replace(child.unit_id, '[0-9]{3}$', lpad((substring(child.unit_id from '([0-9]{3})$'))::int::text, 2, '0'))
  where child.unit_id ~ '-(DEC|REQ|ARC|DS|BR|WF|OQ)-[0-9]{3}$'
    and (substring(child.unit_id from '([0-9]{3})$'))::int between 1 and 99;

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

  alter table flux.unit_refs add constraint unit_refs_id_type_check check (
    id ~ '^[a-z0-9]+(?:-[a-z0-9]+)*-(DEC|REQ|ARC|DS|BR|WF|OQ)-[0-9]{2}$'
    and id ~ ('-' || unit_type || '-[0-9]{2}$')
  );
  alter table flux.unit_refs add constraint unit_refs_status_check check (
    status in ('Confirmed', 'Proposed', 'Rejected', 'Superseded', 'Unresolved')
  );
  alter table flux.unit_ref_entities
    add constraint unit_ref_entities_unit_id_fkey
    foreign key (unit_id) references flux.unit_refs (id) on delete cascade;
  alter table flux.unit_refs
    add constraint unit_refs_supersedes_fkey
    foreign key (supersedes) references flux.unit_refs (id);
end $$;

-- knowledge_units still use the pilot enum until this block runs.
do $$
begin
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
