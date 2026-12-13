---
schema_version: 2
id: kilnwatch-seed-DEC-01
title: Firing recordings stay out of the database
type: DEC
form: explanation
scope: project
project: project.kilnwatch
source_id: source.seed
version: 1
status: Confirmed
owner: person-role.catalog-editor
entities:
  - decision.no-recordings
  - requirement.studio-sees-own-curve
  - data-source.firing-curves
supersedes: null
dependencies: unknown
systems_touched:
  - system.studio-portal
acceptance_criteria: A studio can see its own firing curve without a stored recording.
due: unknown
approval: unknown
---

## Decision

Hearthline does not keep firing recordings. A studio seeing its own curve does not require a stored session. The firing-curve data source is the record: curve id, studio code, peak temperature, and day.

## Consequence

Entity rows may be mirrored into Postgres later. Recording files and transcripts are out of scope for that database. This file is the governed decision, and its git history is the version log.
