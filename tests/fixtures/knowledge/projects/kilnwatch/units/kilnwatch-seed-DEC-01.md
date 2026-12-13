---
id: kilnwatch-seed-DEC-01
type: DEC
status: Confirmed
domain: enable
scope: project
title: Firing recordings stay out of the database
owner: person-role.catalog-editor
meeting: Kilnwatch release standup
meeting_date: 2026-11-20
source_id: e37eae4c
systems_touched:
  - system.studio-portal
acceptance_criteria:
  - A studio can see its own firing curve without a stored recording.
supersedes: null
---

## Decision

Hearthline does not keep firing recordings. A studio seeing its own curve does not require a stored session. The firing-curve data source is the record: curve id, studio code, peak temperature, and day.

## Consequence

Entity rows may be mirrored into Postgres later. Recording files and transcripts are out of scope for that database. This file is the governed decision, and its git history is the version log.
