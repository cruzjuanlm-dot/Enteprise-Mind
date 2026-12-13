---
version: 1
---

# Run state

The repository uses the architectural synthesis layout.

- Knowledge units live in `projects/{id}/units/`, one concept per file.
- Company scope is a frontmatter tag. Files stay where they were written.
- Meeting extraction discards transcript text. Unresolved claims go to `triage.md`.
- `LLM_ENABLED` stays off unless it is set. Meeting extraction does not call a model.
- Writers of this file send the `version` they read. A stale write is rejected.
