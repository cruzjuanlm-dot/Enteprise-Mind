---
schema_version: 2
id: hearthline-8a2f5e9c-DES-01
title: Enforce Non-Destructive Defaults and Density Limits on Booking Review Screen
type: DES
sub_type: ui-screen
form: reference
status: Proposed
domain: deliver
scope: company
project: project.hearthline
owner: person-role.product-designer
meeting: meeting.booking-ui-specification-review
meeting_date: 2026-12-13
source_id: source.8a2f5e9c
version: 1
systems_touched:
  - system.hearthline-booking-ui
  - system.booking-api
acceptance_criteria: Overall screen density must not exceed 40 percent, local grouping density must not exceed 62 percent, unavailable actions stay visible and gray, the Enter key never deletes, and color highlights pair with a second indicator.
entities:
  - person-role.product-designer
  - system.hearthline-booking-ui
  - system.booking-api
  - project.hearthline
design_artifacts:
  - figma://hearthline/booking-review-v2
target_personas:
  - novice-coordinator
  - expert-ops-lead
ui_constraints:
  contrast_compliant: true
  max_screen_density_pct: 40
  min_whitespace_pct: 50
  non_destructive_default: true
  secondary_color_indicator: true
supersedes: null
---

### Specification

The Booking Review screen left-aligns all edit fields with right-justified labels, maintains at least 50 percent white space, and disables unavailable actions in gray rather than hiding them.

### Rationale and Constraints

Separating this screen contract from architectural decisions keeps layout, widget, and accessibility rules testable by UI builders and automated review checks without fragmenting the specification across multiple files.
