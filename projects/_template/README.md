# Project template

Copy this directory to `projects/{slug}/` when a catalog project opens. `{slug}` is the project entity id without the `project.` prefix. Copy `PROJECT_CONTEXT.md` with it and replace the charter, the scope boundaries, and the owners. `units/.gitkeep` holds the units directory until the first unit file arrives.

Put one knowledge unit in `units/{ProjectID}-{SourceIDShort}-{TypeCode}-{Seq}.md`.

Type codes are `DEC`, `REQ`, `ARC`, `DS`, `BR`, and `WF`, plus `OQ` for an open question or an unresolved source summary.

Write the thirteen required fields in this order: `id`, `type`, `status`, `domain`, `scope`, `title`, `owner`, `meeting`, `meeting_date`, `source_id`, `systems_touched`, `acceptance_criteria`, `supersedes`. Set `scope` to `project` or `company`. Do not move the file when the scope becomes `company`. `meeting` is the explicit meeting title from source metadata. `source_id` is an 8 or 12 character sha256 hex.

Do not leave a sample unit in this folder. The validator skips `_template`.
