-- Expose the flux schema through the Supabase Data API (PostgREST).
-- Keeps the default public and graphql_public schemas exposed.
-- On a hosted project you can also add "flux" under
-- Project Settings > Data API > Exposed schemas; both have the same effect.

do $expose$
begin
  if exists (select 1 from pg_roles where rolname = 'authenticator') then
    alter role authenticator set pgrst.db_schemas = 'public, graphql_public, flux';
    notify pgrst, 'reload config';
  end if;
end
$expose$;
