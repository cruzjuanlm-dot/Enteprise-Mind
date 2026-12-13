---
id: kilnwatch-seed-DS-01
type: DS
status: Confirmed
domain: deliver
scope: project
title: Studio firing sheet
owner: person-role.catalog-editor
meeting: Kilnwatch release standup
meeting_date: 2026-11-20
source_id: e37eae4c
systems_touched:
  - system.studio-portal
acceptance_criteria:
  - The studio firing sheet shows curve id, studio code, peak temperature, and the day the curve was logged.
supersedes: null
---

## What the sheet shows

The studio firing sheet is one screen in Studio Portal. It shows the curve id, the studio code, the peak temperature, and the day the curve was logged. Those are the columns on the firing-curve table. DS means Data Source.

## What the sheet leaves out

There is no control for playing a recording, and no list of people who were in the room. The instructor use case ends when the curve is on screen.

The catalog editor role owns this layout. The git history of this file is the version log.
