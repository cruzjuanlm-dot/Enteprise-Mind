# Flux

Pilot slice for turning a transcript into proposed decisions and tasks, then accepting or rejecting them before they become shared context. The interface follows [DESIGN.md](DESIGN.md).

This is the first build from the draft v0.2 PRD. It does not include the connector catalog, SSO, or unattended execution.

## What this slice does

- Stores tenants, departments, projects, transcripts, knowledge units, job status, and review events in Supabase Postgres.
- Keeps every row tenant-scoped. Projects belong to one department. A transcript can be unassigned, filed on a project, marked cross-functional, or filed as non-project.
- Requires an authenticated user for application data. Row level security is enabled on the core tables. Reviewers accept or reject proposed units. Members see accepted units for projects they belong to, not proposed ones and not other projects.
- Accepts transcripts through `POST /api/ingest`. The route stores the raw transcript privately (the database row and the private `transcript-payloads` bucket) and a sha256 of that text, then enqueues extraction. Each proposed unit keeps the transcript id.
- Runs extraction after the response. `LLM_ENABLED` defaults to off. While it is off, a deterministic extractor reads labeled blocks and leaves missing owners, dependencies, systems, acceptance criteria, due dates, and approval requirements as unknown. When it is on, `qwedia` mode calls Vercel AI Gateway. The default model is `openai/gpt-4.1-mini` unless `QWEDIA_MODEL` is set. On Vercel that call uses the runtime OIDC token. `flux` mode still posts to the customer endpoint.
- Shows a review queue, job status, and minimal department and project pages.

## Local development

Install and run:

```bash
npm install
npm test
npm run dev
```

If the Supabase variables are empty, the app uses an in-memory stand-in and a local sign-in screen. That stand-in is for development only. It is refused when `VERCEL_ENV=production`.

Open `http://localhost:3000` with no secrets. The Hearthline Instruments demo is the knowledge tree. Search is `/search`. Paste or upload a transcript at `/compile`. The rules reader proposes units and does not keep the transcript. Approve, edit, or reject them at `/proposals`. An approved unit is written under `projects/{id}/units/` in the knowledge repository and shows in the tree. Promote sets `scope: company` and a `domain` on that same file. Without `KNOWLEDGE_REPO`, local development reads whatever governed files are on disk, which this app checkout no longer contains, so the Kilnwatch files stay empty until that variable points at `cruzjuanlm-dot/flux-knowledge-base`. Meetings at `/meetings` walks a mocked Recall sequence. Admin at `/admin` lists demo token metadata and settings when `FLUX_ADMIN_SECRET` is unset. The pilot queue is still at `/review` after a fixture sign-in.

The local sign-in fixtures are `reviewer@local.test`, `member@local.test`, `admin@local.test`, and `outsider@local.test`. They are not accounts and they disappear when Supabase Auth is configured.

Apply `supabase/migrations/20261108120000_core.sql` to the Supabase project, then `supabase/seed.sql` for the fictional Hearthline Instruments tenant, Field Systems department, and Sensor firmware review project. After a real user exists in Supabase Auth, insert a `tenant_memberships` row and, unless the role is admin, a `project_memberships` row. The seed file shows the columns. Do not put keys or passwords in that file.

`transcript-payloads` is a private bucket (`public` is false). Row level security allows the owning user and the service role to read and write transcript rows and objects in that bucket. Anon and other users cannot.

## Environment

Copy `.env.example` and set values only in a local untracked env file or in the host's secret store.

| Name | Required |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | For Supabase mode |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For Supabase mode |
| `SUPABASE_SERVICE_ROLE_KEY` | For Supabase mode, backend jobs only |
| `EXTRACTION_MODEL_API_KEY` | Optional. Used only by `flux` mode when `LLM_ENABLED` is on. No key is committed |
| `EXTRACTION_MODEL` | Optional model name for the customer `flux` endpoint |
| `FLUX_MODEL_MODE` | Optional `qwedia` (default) or `flux` |
| `QWEDIA_MODEL` | Optional `provider/model` for Qwedia through Vercel AI Gateway. Unset uses `openai/gpt-4.1-mini` |
| `AI_GATEWAY_API_KEY` | Optional local placeholder. On Vercel, leave it unset so the runtime `VERCEL_OIDC_TOKEN` authenticates AI Gateway |
| `FLUX_MODEL_BASE_URL` | Base URL for a customer model. Used only when `LLM_ENABLED` is on and the mode is `flux` |
| `KNOWLEDGE_REPO` | `owner/name` of the knowledge repository, for example `cruzjuanlm-dot/flux-knowledge-base`. Required when `VERCEL_ENV=production`. Unset outside production reads a local root. Production throws `KnowledgeRepoUnsetError` |
| `KNOWLEDGE_REF` | Optional branch, tag, or commit SHA for reads. Unset uses the knowledge repository's default branch. Draft pull requests still target `main` |
| `ENTERPRISE_MIND_DATA_MODE` | Optional `memory` or `supabase` |
| `RECALL_API_KEY` | Required to send a meeting bot. Server only |
| `RECALL_REGION` | Required with the API key. Region slug for the Recall origin |
| `RECALL_WORKSPACE_SECRET` | Required to accept Recall webhooks. `whsec_` prefix |
| `RECALL_DOWNLOAD_HOSTS` | Required to download a transcript. Comma-separated HTTPS hosts |
| `RECALL_CALENDAR_ID` | Optional. When set, Calendar V2 webhooks for any other calendar are ignored |
| `FLUX_CALENDAR_ALLOWED_ORGANIZERS` | Optional. Comma-separated organizer emails or domains. Unset allows any organizer |
| `FLUX_SUBSCRIPTION_ACTIVE` | Required to send a bot. `true` or the request is rejected. Stripe is not connected |
| `FLUX_BOTS_AUTH_SECRET` | Required on `POST /api/bots` for the internal caller. Callers send `Authorization: Bearer` |
| `FLUX_TOKEN_PEPPER` | Required to create or verify a personal `flux_` token. Server only. HMAC key |
| `FLUX_ADMIN_SECRET` | Required for `/admin`. Missing secret fails closed |
| `GITHUB_TOKEN` or `FLUX_GITHUB_TOKEN` | Required in production to read the private knowledge repository and to open a draft pull request. Server only. Do not commit a value |
| `GITHUB_REPOSITORY` | Optional `owner/name` used only when `KNOWLEDGE_REPO` is unset. With `KNOWLEDGE_REPO` set, draft pull requests target that repository |
| `LLM_ENABLED` | Optional. Unset, empty, or `false` keeps the model off. `true` allows ingest extraction through the model adapter. Qwedia mode then calls Vercel AI Gateway. Meeting extraction still refuses a model |
| `FLUX_KNOWLEDGE_UNIT_INSTRUCTIONS` | Optional. Replaces the Flux Knowledge Custodian spec for extraction. Unset uses `src/lib/knowledge/instructions.ts` |

The service role bypasses row level security. Application pages and review actions use the signed-in user session. The meeting bot uses the service role only when Supabase mode is on, and only on the server, because meeting tables are select-only for anonymous and signed-in users. Do not expose the service role key to the browser. A missing required variable fails closed.

## Ingest

`POST /api/ingest` accepts JSON:

```json
{
  "title": "Weekly design review",
  "projectId": "44444444-4444-4444-8444-444444444444",
  "sourceSystem": "upload",
  "sourceExternalId": "meeting-1",
  "format": "text",
  "content": "Decision: Record an owner on every task\nOwner: Project lead\n"
}
```

`format` may be `text`, `vtt`, or `json`. JSON content uses `{ "turns": [{ "speaker": "Avery", "text": "..." }] }`. The same source system and external id is idempotent. Send `rerun: true` to extract again without creating a second transcript. Accepted units with the same type and title are not published twice.

Labeled blocks start with `Decision:`, `Task:`, `Architecture:`, `Risk:`, `Open question:`, or `Term:`. Optional lines are `Owner`, `Dependencies`, `Systems`, `Acceptance`, `Due`, `Approval`, and `Details`. `Due` must be `YYYY-MM-DD`. Anything not stated is stored as unknown.

Job status moves through `received`, `stored`, `extracting`, and `ready_for_review`, or `failed` with a reason code. Retry a failed extraction from the jobs page.

## Access

Admins see the tenant. Reviewers see assigned projects, source transcripts for those projects, and proposed units. Members see accepted units on assigned projects. Department pages only list projects the user can access. A second seeded project, Calibration vault, is intentionally hidden from the reviewer fixture.

## Knowledge catalog

Governed writing for the fictional company Hearthline Instruments lives in the private repository `cruzjuanlm-dot/flux-knowledge-base`. Schemas and ontology stay in this app. When `KNOWLEDGE_REPO` is set, unit reads use the GitHub API and draft pull requests target that same repository. `KNOWLEDGE_REF` selects the commit, branch, or tag for those reads. Production throws `KnowledgeRepoUnsetError` when `KNOWLEDGE_REPO` is unset. Set these names in the host secret store. This change does not set them:

- `KNOWLEDGE_REPO`
- `KNOWLEDGE_REF` (optional)
- `GITHUB_TOKEN` or `FLUX_GITHUB_TOKEN` (needed to read the private repository and to open draft pull requests)

- `INDEX.md` in the knowledge repository is routing only. From this app, `npm run build-unit-index -- /path/to/flux-knowledge-base` regenerates it and the gitignored ledger `_control/ledgers/unit-index.json` in that checkout.
- `ontology/entities/*.schema.json` declares each entity type, its `x-source-of-truth` (`git`, `db`, or `both`), and the one-way `x-mirror-direction` a later sync would use. That sync is not built.
- `ontology/schemas/core/` holds the locked thirteen-field unit contract. `ontology/schemas/unit.schema.json` points at that file. `ontology/schemas/extensions/des.schema.yaml` is the opt-in des-pack (`DES`, six `sub_type` values, domain routes, and optional `related_decisions` / `related_workflows`). `DS` stays Data Source. A `flux.yaml` mounts packs. `allow_extension_override_core` must stay false: an extension that drops a core field, changes statuses, or makes `source_id` optional stops validation when the schema loads. `ontology/relationships.yaml` lists the legal edges. Instance rows live in `ontology/seed/`.
- `projects/{id}/units/{ProjectID}-{SourceIDShort}-{TypeCode}-{Seq}.md` is one knowledge unit. The thirteen required frontmatter fields, in order, are `id`, `type`, `status`, `domain`, `scope`, `title`, `owner`, `meeting`, `meeting_date`, `source_id`, `systems_touched`, `acceptance_criteria`, and `supersedes`. Type codes are `DEC`, `REQ`, `ARC`, `BR`, `WF`, `DS`, and `OQ`. `DS` means Data Source. `Seq` is two digits, zero-padded, and contiguous per project, `source_id`, and type, starting at `01`. `source_id` is an 8 or 12 character sha256 hex of the source transcript. `scope` is `project` or `company`. A company tag does not move the file. `domain` (`market`, `acquire`, `deliver`, `retain`, `enable`, or `govern`) is always required, and the index lists company units under the matching core route. Status is `Confirmed`, `Proposed`, `Rejected`, `Superseded`, or `Unresolved`. `owner`, `systems_touched`, and `acceptance_criteria` may be `unknown` only when status is Proposed or Unresolved. `supersedes` must be null or an existing unit id. `form`, `dependencies`, `due`, and `approval` are not core fields. Approval is the pull-request gate from Proposed to Confirmed. Readers still open a version 1 file and migrate status and sequence: `draft` becomes `Proposed`, `accepted` becomes `Confirmed`, and `superseded` becomes `Superseded`. Git history is the version log.
- `core/value-flow/{market,acquire,deliver,retain}`, `core/enable`, and `core/govern` describe company-scope routes. They do not hold unit files.
- `_control/` holds run state, triage, ledgers, change logs, and id migrations.
- `comps/<id>/COMP.md` groups units for one reading.
- `npm run validate-units` checks the schema layers and the seed entities in this app. It loads the core contract and refuses a shipped extension that loosens it. When `projects/` is present (a knowledge checkout, or the fixture copy under `tests/fixtures/knowledge/`), it also checks the thirteen fields, field order, the `unknown` rule, dangling `supersedes` ids, `systems_touched` against `ontology/entities/`, the type code in the id, one unit per file, `PROJECT_CONTEXT.md`, transcript-shaped text, and a name denylist. When `flux.yaml` mounts des-pack, a `DES` unit must use a known `sub_type`, a domain that sub type allows, and `ui_constraints` or testable acceptance criteria for a screen or component. GitHub Actions in this app runs the schema check. The knowledge repository pins `ontologySha` in `flux.standard.json` and runs this command against that commit. The sample mount and the DES fixtures live in `tests/fixtures/flux/`.
- `/catalog` and `/catalog/[id]` read the knowledge repository on each request. `/entities` reads Supabase when `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set, and otherwise renders the seed JSON.
- Apply local migrations in timestamp order: `20261108120000_core.sql`, `20261123120000_entities.sql`, `20261124120000_meetings.sql`, `20261125120000_admin_tokens.sql`, then `20261126120000_unit_refs_projection.sql`. Later files `20261201120000_expose_flux_schema.sql` and `20261201120100_flux_trigger_search_path.sql` follow. `20261211120000_meeting_workspace.sql` adds a nullable `workspace_id` on `flux.meetings` for the Google Meet form. Apply that file locally only after it is approved. Meetings still save when no workspace is chosen, because the column is omitted until then. `public.projects` is the pilot table. Catalog projects live in `public.entity_projects`. Do not apply these files to a hosted project.

`20261213120000_v2_schema_private_transcripts.sql` is approved for hosted Supabase. Juan applies it by hand. It keeps transcript text, upserts the private `transcript-payloads` bucket, limits transcript rows to the owner (`owner = auth.uid()`) and the service role, drops `authenticated_read` on `public.transcripts` (a NULL owner is then service-role only), and applies the v2 unit id, status, and `unit_type` enum changes. It does not ALTER, GRANT, REVOKE, or CREATE POLICY on `storage.objects` (hosted postgres is not the owner). Paste `supabase/dashboard/transcript_payloads_storage_policies.sql` in the SQL editor for those policies, or create them under Storage > Policies. It does not drop `public.transcripts` or delete stored payloads.

`20261213130000_des_pack_storage.sql` is written and **not applied**. It adds `DES` to `flux.unit_type` and to `unit_refs` type and id checks, and it stores `sub_type` on DES rows. A DES row must use one of the six des-pack sub types. Other types keep `sub_type` null. Do not run it against a hosted database until that review.

`supabase/migrations/20261124120000_meetings.sql` adds meetings, bots, hash-only meeting artifacts, and action items. `calendar_event_id` stores the Recall calendar event id when Calendar V2 schedules a bot. It stays null for a manual deploy. No new migration is required. Apply the chain locally, then `supabase/seed.sql`, `supabase/seed_entities.sql`, and `supabase/seed_meetings.sql`. Do not apply it to a hosted project.

## Meeting bot

`POST /api/bots` sends a Recall Create Bot request. An internal caller sends `Authorization: Bearer` with `FLUX_BOTS_AUTH_SECRET`. A subscriber token that starts with `flux_` is also accepted when it includes the `meetings:write` scope. The server calls Recall with `Authorization: Token` and `RECALL_API_KEY`. A meeting more than 10 minutes away is scheduled with `join_at`. A sooner meeting is ad-hoc. An HTTP 507 waits about 30 seconds and tries once more. Transcription uses Recall's built-in `recallai_streaming` provider. A missing key returns 503. An inactive `FLUX_SUBSCRIPTION_ACTIVE` flag returns 403. Stripe is not called.

`/meetings` lets a signed-in reviewer or admin paste a `https://meet.google.com/` link, optionally pick a project and workspace, and send **Flux Bot**. `POST /api/meet/deploy` uses the same Recall transcription settings so `transcript.done` still reaches `/api/webhooks/recall`. The bot name on that path is `Flux Bot`. The page shows joining, in call, processing, done, or error from the webhook status stored on the bot row. It does not poll Recall. A missing API key, an inactive subscription flag, or an unbilled Recall response (HTTP 402, or a billing error body) is shown on the page and does not store a transcript. The same bearer as `POST /api/bots` can call this route.

Meeting extraction loads the Flux Knowledge Custodian spec from `src/lib/knowledge/instructions.ts` and then runs the rules reader. A design specification comes out as `DES` with status `Proposed`. The extractor does not mark it `Confirmed`. It does not call a model while `LLM_ENABLED` is empty or false. Juan's spec stops after the `supersedes` frontmatter field; that example is closed. Paste any continuation into `FLUX_KNOWLEDGE_CUSTODIAN_SPEC_APPENDIX` in the same file. A signed-in reviewer can save a process-local edit at `/meetings`. `FLUX_KNOWLEDGE_UNIT_INSTRUCTIONS` replaces the spec for the deployment. An edit that drops zero-retention or Source ID gets those rules appended before extraction. The raw transcript is still discarded.

Recall posts lifecycle events to `/api/webhooks/recall`. The route checks the raw body with HMAC-SHA256 over `id.timestamp.rawBody`, accepts `webhook-*` and `svix-*` headers, and rejects timestamps outside five minutes. It returns 200 before it fetches anything. It does not poll bot status.

On `transcript.done` the job reads `GET /api/v1/transcript/{id}/` from the regional origin, downloads `data.download_url` only when the host is listed in `RECALL_DOWNLOAD_HOSTS`, and runs the rule-based extractor. It writes one source-summary unit and one decision unit per decision under `projects/{id}/units/`. A claim that does not become a unit is appended to `_control/triage.md` without transcript text. It then discards the transcript. The artifact row keeps a sha256, a segment count, speaker labels, and pointers. The same transcript hash does not write a second set of units.

When `KNOWLEDGE_REPO` is set, those units open a draft pull request on that repository. The pull request base is `main`. `KNOWLEDGE_REF` affects reads only. `_control/RUN_STATE.md` uses the same repository: the writer reads the file, refuses a stale version, and commits the next version through the same draft pull request path. `GITHUB_TOKEN` or `FLUX_GITHUB_TOKEN` is required for that request. When `KNOWLEDGE_REPO` is unset outside production, files are written to the working tree, and a token plus `GITHUB_REPOSITORY` (or a GitHub origin remote) can still open a pull request. Desk approval uses the same writer. Approving a proposal, or promoting a unit to company scope, writes `projects/{id}/units/{ProjectID}-{SourceIDShort}-{TypeCode}-{Seq}.md`, refreshes `INDEX.md`, and appends the source id to the ledger. The same source and unit are not written twice. A read-only filesystem, such as Vercel, cannot write the working tree. With `KNOWLEDGE_REPO` and a token it opens the draft pull request instead. With no token it returns a visible error and does not pretend the unit was saved. Production without `KNOWLEDGE_REPO` throws `KnowledgeRepoUnsetError` and writes nothing. The file stores the source id and the unit, not the transcript. Ontology files stay in this app. A knowledge pull request carries the unit, `INDEX.md`, and `_control` files.

Subscribe the webhook to `calendar.update`, `calendar.sync_events`, `bot.joining_call`, `bot.in_waiting_room`, `bot.in_call_not_recording`, `bot.recording_permission_allowed`, `bot.recording_permission_denied`, `bot.in_call_recording`, `bot.call_ended`, `bot.done`, `bot.fatal`, `recording.done`, `transcript.done`, and `transcript.failed`. Calendar V2 uses the same workspace secret and the same `/api/webhooks/recall` route. This repository does not register that webhook.

## Calendar auto-join

Invite a dedicated Google account to a Google Meet, and Flux Bot joins from that calendar.

1. Create the Google account people will invite.
2. Create an OAuth client and a refresh token for that account. Recall's [Google Calendar guide](https://docs.recall.ai/docs/calendar-v2-google-calendar) lists the scopes. An unverified Google client expires refresh tokens after seven days.
3. Put `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REFRESH_TOKEN`, `RECALL_API_KEY`, and `RECALL_REGION` in the local env. Do not commit them.
4. Run `npx tsx scripts/connect-recall-calendar.ts`. It prints only the Recall `calendar_id`. If that workspace already has one Google calendar, it prints that id and does not create another. If it has more than one, the script exits with `multiple_google_calendars` and creates nothing.
5. Set `RECALL_CALENDAR_ID` to that id on the server. Leave it unset only when a local test should accept every calendar webhook.
6. Leave `FLUX_CALENDAR_ALLOWED_ORGANIZERS` unset to allow any organizer. Before production, set a comma-separated list of emails or domains, for example `hearthline.test,ada@partner.test`. A domain matches every organizer at that domain. An entry that contains `@` matches that address. `@hearthline.test` is also a domain. An organizer outside the list does not get a bot.
7. `FLUX_SUBSCRIPTION_ACTIVE` must still be true. Scheduling uses `POST /api/v2/calendar-events/{id}/bot/` with deduplication key `{start_time}-{meeting_url}` and the same Flux Bot config as the manual Google Meet deploy (`Flux Bot`, `recallai_streaming`, a 600 second waiting-room timeout). Recall fills `meeting_url` and `join_at` from the event, so those fields are omitted. The meeting row is stored on the existing `calendar_event_id` column. The bot row stores `bots[].bot_id` with status `scheduled`, which is what later `bot.*` and `transcript.done` webhooks match. Extraction still uses the Flux Knowledge Custodian spec and then discards the transcript.

`calendar.sync_events` is handled after the 200 response. The job reads `GET /api/v2/calendar-events/?calendar_id=...&updated_at__gte=<last_updated_ts>` and follows `next`. Deleted events are not scheduled. A bot already scheduled for a deleted event is marked `cancelled`. Recall unschedules that bot. A declined invite (the calendar owner's `responseStatus`), a non-Meet event, or an organizer outside the allowlist is not scheduled. If a bot was already attached, Flux removes it and marks the row `cancelled`.

`calendar.update` fetches the calendar and logs `recall_calendar_disconnected` when the status is `disconnected`. A disconnected calendar stops scheduling until the refresh token is replaced in Recall.

Flux Bot waits in the Google Meet lobby unless the meeting access is Open, or a paid Google Workspace signed-in bot (SAML) is configured. This slice does not sign the bot into Google. The host admits Flux Bot from the lobby, or sets the meeting to Open.

## Admin, tokens, and MCP

`/admin` lists the fictional Hearthline Instruments workspace, its subscribers, the subscription stub, meeting bots, and API token metadata. A signed-in admin can issue a scoped MCP token for one of those subscribers. The plaintext is shown once on that response. Revoke stays on the same page. The token remains owned by the chosen subscriber, who can also revoke it at `/tokens`. The page checks `FLUX_ADMIN_SECRET` on the server. If that variable is missing, the page lists nothing and issues nothing. A signed-in pilot user is not enough. Issuing also needs `FLUX_TOKEN_PEPPER`. A missing pepper fails closed.

`supabase/migrations/20261125120000_admin_tokens.sql` comes after the meetings migration. It adds workspaces, subscribers, admin roles, `api_tokens`, and `audit_log`. Apply it locally as the fourth migration, then apply `supabase/seed_admin.sql` after the meeting seed. Do not apply it to a hosted project.

A personal token looks like `flux_` plus 32 bytes of base64url. Creating one returns that string once. The database stores `HMAC-SHA256(FLUX_TOKEN_PEPPER, token)` as hex, plus the prefix, the last four characters, scopes, expiry, revocation, and `last_used_at`. The hash is not readable by the `anon` or `authenticated` roles. Owners can select their own metadata.

| Scope | Allows |
| --- | --- |
| `units:read` | `search_units`, `get_unit` |
| `entities:read` | `list_entities` |
| `action_items:read` | `list_action_items` |
| `meetings:write` | `send_meeting_bot` and `POST /api/bots` |

Signed-in Hearthline subscribers create, list, and revoke their own tokens at `/tokens`. `POST /api/tokens` returns the plaintext once. Revoked and expired tokens are rejected. A token without the required scope is rejected. Comparisons use a timing-safe equality check. Each accepted token has a per-token rate-limit stub.

`FLUX_BOTS_AUTH_SECRET` is still the internal shared secret for `POST /api/bots`. It is not a subscriber token and it has no scopes. Subscriber tokens do not replace it. Both callers still need `FLUX_SUBSCRIPTION_ACTIVE`.

`/api/mcp` is a remote MCP server over Streamable HTTP. `verifyMcpBearer` hashes the `flux_` bearer with `FLUX_TOKEN_PEPPER` and compares it to the stored HMAC. Read tools do not write. `send_meeting_bot` requires `meetings:write`. Add Flux to an MCP client with a placeholder token:

```json
{
  "mcpServers": {
    "flux": {
      "url": "https://YOUR_DEPLOYMENT/api/mcp",
      "headers": {
        "Authorization": "Bearer flux_YOUR_TOKEN"
      }
    }
  }
}
```

The client must accept both `application/json` and `text/event-stream`. Claude Desktop and Cursor use the same URL and bearer header for a remote MCP server. The token is created in Flux. Do not paste a real token into git.

## Not in this slice

Connector catalog, SSO, glossary browsing, graph pages, execution, approval gates for side effects, unattended work, Stripe billing, and model-backed meeting extraction.
