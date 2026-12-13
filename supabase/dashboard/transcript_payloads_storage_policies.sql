-- Paste into the Supabase SQL editor AFTER
-- supabase/migrations/20261213120000_v2_schema_private_transcripts.sql.
-- This file is not a migration. Do not put it in supabase/migrations/.
--
-- Why it is separate: hosted storage.objects is owned by supabase_storage_admin.
-- Role postgres (migrations and the default SQL editor role) is not the owner.
-- ALTER TABLE / GRANT / REVOKE on storage.objects fail with 42501
-- "must be owner of table objects" and roll back the whole transaction.
-- CREATE POLICY on storage.objects also requires table ownership in Postgres.
-- If this paste reports 42501, create the same four policies in the dashboard
-- under Storage > Policies for bucket transcript-payloads.
--
-- Hosted RLS is already enabled on storage.objects. The bucket is empty.
-- Reads and writes are limited to owner = auth.uid() on bucket
-- transcript-payloads. The service role bypasses RLS (BYPASSRLS) and needs
-- no policy here.

drop policy if exists transcript_payloads_select on storage.objects;
create policy transcript_payloads_select on storage.objects
  for select to authenticated
  using (bucket_id = 'transcript-payloads' and owner = auth.uid());

drop policy if exists transcript_payloads_insert on storage.objects;
create policy transcript_payloads_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'transcript-payloads' and owner = auth.uid());

drop policy if exists transcript_payloads_update on storage.objects;
create policy transcript_payloads_update on storage.objects
  for update to authenticated
  using (bucket_id = 'transcript-payloads' and owner = auth.uid())
  with check (bucket_id = 'transcript-payloads' and owner = auth.uid());

drop policy if exists transcript_payloads_delete on storage.objects;
create policy transcript_payloads_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'transcript-payloads' and owner = auth.uid());
