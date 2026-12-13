---
id: kilnwatch-seed-WF-01
type: WF
status: Confirmed
domain: enable
scope: project
title: Calibration check procedure
owner: person-role.calibration-owner
meeting: Kilnwatch release standup
meeting_date: 2026-11-20
source_id: e37eae4c
systems_touched:
  - system.kiln-ledger
acceptance_criteria:
  - The calibration check runs on the bench before a curve is released.
supersedes: null
---

## Purpose

This procedure is the how-to for the calibration check. It is an SOP for the bench, not a glossary entry.

## Steps

- Confirm the bench environment is the one attached to Kiln Ledger.
- Run the calibration check workflow before releasing a curve.
- Record the peak temperature on the firing curve. Do not record voices or video.
- Leave the curve unreleased if the check does not finish.

The calibration owner role performs the check. The git history of this file is the version log.
