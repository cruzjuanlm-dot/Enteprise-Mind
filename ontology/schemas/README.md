# Schemas

`core/unit.schema.json` is the locked schema version 2 contract for one knowledge unit. `core/unit.schema.yaml` is the spec filename for that same file, not a second contract. `unit.schema.json` in this directory points at the core file so older readers still resolve. Readers migrate version 1 before validation. Company scope requires `domain`. A decision or a requirement requires the readiness fields. The seven type codes stay `DEC`, `REQ`, `ARC`, `DS`, `BR`, `WF`, and `OQ`. `DS` means Data Source. Status stays `Confirmed`, `Proposed`, `Rejected`, `Superseded`, or `Unresolved`. Sequence numbers are two digits.

`extensions/des.schema.yaml` is the opt-in des-pack. It adds `DES` and the six `sub_type` values. It cannot drop a core field, change the status list, or make `source_id` optional. A repository mounts it from `flux.yaml`. `comp.schema.json` is a composition stored as `COMP.md`. Entity declarations stay in `../entities/`.
