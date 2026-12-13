-- NOT APPLIED.
-- Juan applies this file by hand after review.
-- Do not run it against a hosted, production, or Supabase database from this repository's tooling.
--
-- des-pack storage on top of 20261213120000_v2_schema_private_transcripts.sql.
-- Adds DES to flux.unit_type and to unit_refs type/id checks.
-- sub_type is required on DES rows and must be one of the six des-pack values.
-- Other types keep sub_type null.
-- source_id is an 8 or 12 character sha256 hex. meeting is a free-text title.

-- Append DES to the relabeled v2 enum. Compare as text later in this file so the
-- new label is not used in the same transaction (PostgreSQL ADD VALUE rule).
do $$
begin
  if not exists (
    select 1 from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'flux' and t.typname = 'unit_type' and t.typtype = 'e'
  ) then
    return;
  end if;

  if exists (
    select 1 from pg_enum e
    join pg_type t on e.enumtypid = t.oid
    join pg_namespace n on t.typnamespace = n.oid
    where n.nspname = 'flux' and t.typname = 'unit_type' and e.enumlabel = 'DES'
  ) then
    return;
  end if;

  if exists (
    select 1 from pg_enum e
    join pg_type t on e.enumtypid = t.oid
    join pg_namespace n on t.typnamespace = n.oid
    where n.nspname = 'flux' and t.typname = 'unit_type' and e.enumlabel = 'DEC'
  ) then
    alter type flux.unit_type add value 'DES';
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from information_schema.tables
    where table_schema = 'flux' and table_name = 'unit_refs'
  ) then
    return;
  end if;

  alter table flux.unit_refs add column if not exists sub_type text;

  alter table flux.unit_refs drop constraint if exists unit_refs_type_check;
  alter table flux.unit_refs drop constraint if exists unit_refs_id_type_check;
  alter table flux.unit_refs drop constraint if exists unit_refs_sub_type_check;
  alter table flux.unit_refs drop constraint if exists unit_refs_source_id_check;
  alter table flux.unit_refs drop constraint if exists unit_refs_meeting_check;

  alter table flux.unit_refs add constraint unit_refs_type_check check (
    unit_type in ('DEC', 'REQ', 'ARC', 'DS', 'BR', 'WF', 'OQ', 'DES')
  );
  alter table flux.unit_refs add constraint unit_refs_id_type_check check (
    id ~ '^[a-z0-9]+(?:-[a-z0-9]+)*-(DEC|REQ|ARC|DS|BR|WF|OQ|DES)-[0-9]{2}$'
    and id ~ ('-' || unit_type || '-[0-9]{2}$')
  );
  alter table flux.unit_refs add constraint unit_refs_source_id_check check (
    source_id ~ '^[0-9a-f]{8}$'
    or source_id ~ '^[0-9a-f]{12}$'
  );
  alter table flux.unit_refs add constraint unit_refs_meeting_check check (
    meeting is null or btrim(meeting) <> ''
  );
  alter table flux.unit_refs add constraint unit_refs_sub_type_check check (
    (
      unit_type = 'DES'
      and sub_type is not null
      and sub_type in (
        'ui-screen',
        'ui-component',
        'product-spec',
        'brand-asset',
        'dashboard-artifact',
        'org-design'
      )
    )
    or (
      unit_type <> 'DES'
      and sub_type is null
    )
  );
end $$;

do $$
begin
  if not exists (
    select 1 from information_schema.tables
    where table_schema = 'flux' and table_name = 'knowledge_units'
  ) then
    return;
  end if;

  alter table flux.knowledge_units add column if not exists sub_type text;

  alter table flux.knowledge_units drop constraint if exists knowledge_units_sub_type_check;

  alter table flux.knowledge_units add constraint knowledge_units_sub_type_check check (
    (
      unit_type::text = 'DES'
      and sub_type is not null
      and sub_type in (
        'ui-screen',
        'ui-component',
        'product-spec',
        'brand-asset',
        'dashboard-artifact',
        'org-design'
      )
    )
    or (
      unit_type::text <> 'DES'
      and sub_type is null
    )
  );
end $$;
