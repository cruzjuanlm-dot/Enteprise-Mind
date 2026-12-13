---
id: kilnwatch-seed-ARC-01
type: ARC
status: Confirmed
domain: enable
scope: project
title: Kiln Ledger and Studio Portal stay separate
owner: person-role.catalog-editor
meeting: Kilnwatch release standup
meeting_date: 2026-11-20
source_id: e37eae4c
systems_touched:
  - system.kiln-ledger
  - system.studio-portal
acceptance_criteria:
  - Kiln Ledger keeps firing curves and Studio Portal shows a studio only the curves it is allowed to see.
supersedes: null
---

## Two products, one bench

Hearthline Instruments builds Kilnwatch, a bench instrument for teaching studios that fire ceramics. The software around the instrument is split so a studio view cannot edit the bench log.

Kiln Ledger keeps firing curves. Studio Portal shows a studio the curves it is allowed to see. Glaze Notebook is a proposed notebook for glaze recipes and is not on this path.

## The only hop

integration.ledger-to-portal carries the firing-curve data source from Kiln Ledger to Studio Portal. It does not carry audio, video, or a written record of anyone speaking.

Git holds this description. A later job may copy the system rows into Postgres. The git history of this file is the version log.
