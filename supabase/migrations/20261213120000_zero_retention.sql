-- NOT APPLIED.
-- Juan applies this file by hand after review.
-- Do not run it from tests, CI, or an agent.
-- Do not run it against a hosted, production, or Supabase database from this repository's tooling.
--
-- Zero retention for the pilot transcript store:
--   * drop public.transcripts if it exists
--   * drop the transcript-payloads storage bucket and its objects
--   * keep flux.transcripts as a hash-only source record
--
-- Flux schema v2 (idempotent on databases that already applied the shipped entities migration):
--   * unit_refs two-digit ids and file statuses
--   * flux.unit_type enum labels DEC, REQ, ARC, BR, WF, DS, OQ
--
-- flux.transcripts is not dropped. Jobs and knowledge units still reference it.
-- Existing flux.transcripts rows are hashed from normalized_text, then that text is dropped.
-- The raw payload in storage is deleted and is not copied.

drop table if exists public.transcripts cascade;

do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage')
     and exists (
       select 1 from information_schema.tables
       where table_schema = 'storage' and table_name = 'objects'
     ) then
    delete from storage.objects where bucket_id = 'transcript-payloads';
  end if;
  if exists (select 1 from information_schema.schemata where schema_name = 'storage')
     and exists (
       select 1 from information_schema.tables
       where table_schema = 'storage' and table_name = 'buckets'
     ) then
    delete from storage.buckets where id = 'transcript-payloads';
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'flux' and table_name = 'transcripts'
  ) then
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'flux' and table_name = 'transcripts' and column_name = 'content_sha256'
  ) then
    alter table flux.transcripts add column content_sha256 text;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'flux' and table_name = 'transcripts' and column_name = 'normalized_text'
  ) then
    update flux.transcripts
    set content_sha256 = encode(sha256(convert_to(normalized_text, 'UTF8')), 'hex')
    where content_sha256 is null
      and normalized_text is not null;
  end if;

  update flux.transcripts
  set content_sha256 = repeat('0', 64)
  where content_sha256 is null;

  alter table flux.transcripts alter column content_sha256 set not null;
  alter table flux.transcripts drop column if exists normalized_text;
  alter table flux.transcripts drop column if exists payload_storage_path;
  alter table flux.transcripts drop column if exists payload_content_type;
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