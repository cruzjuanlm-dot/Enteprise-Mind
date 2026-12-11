-- Optional workspace chosen when a client sends Flux Bot to a Google Meet.
-- Apply locally after 20261201120100_flux_trigger_search_path.sql.
-- Do not apply this file to a hosted project until it is approved.
-- The column is not a transcript. Null when the client does not choose a workspace.

alter table flux.meetings
  add column if not exists workspace_id text;

alter table flux.meetings
  drop constraint if exists meetings_workspace_id_check;

alter table flux.meetings
  add constraint meetings_workspace_id_check check (
    workspace_id is null
    or workspace_id ~ '^workspace\.[a-z0-9]+(-[a-z0-9]+)*$'
  );

comment on column flux.meetings.workspace_id is
  'Optional client workspace for a Google Meet bot. Null when the client does not choose one.';
