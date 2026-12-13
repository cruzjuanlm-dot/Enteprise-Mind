# Core frontmatter: thirteen mandatory fields

Catalog unit ids stay `{ProjectID}-{SourceIDShort}-{TypeCode}-{Seq}` with a two-digit sequence. Frontmatter no longer stores `form`, `dependencies`, `due`, `approval`, `schema_version`, `project`, `version`, or `entities`. `source_id` is an 8 or 12 character sha256 hex.

| Unit id | Source token | source_id |
| --- | --- | --- |
| kilnwatch-seed-* | seed / hearthline-kilnwatch-release-standup | e37eae4c |
| kilnwatch-handoff-BR-01 | handoff | 249215fe |

Meeting titles on these files come from existing Kilnwatch source metadata (`Kilnwatch release standup`, 2026-11-20).
