-- NOT APPLIED.
-- Juan applies this file by hand after review.
-- Do not run it from tests, CI, or an agent.
-- Do not run it against a hosted, production, or Supabase database from this repository's tooling.
--
-- Zero retention for the pilot transcript store:
--   * drop public.transcripts if it exists
--   * drop the transcript-payloads storage bucket and its objects
--   * keep flux.transcripts as a hash-only source record
--   * move unit_refs ids and statuses onto schema v2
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

alter table flux.transcripts add column if not exists content_sha256 text;

do $$
begin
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
end $$;

alter table flux.transcripts alter column content_sha256 set not null;
alter table flux.transcripts drop column if exists normalized_text;
alter table flux.transcripts drop column if exists payload_storage_path;
alter table flux.transcripts drop column if exists payload_content_type;

-- Hosted databases that already applied 20261123120000 still have the v1 checks.
-- Fresh databases whose edited migration already uses v2 get the same checks again.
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
