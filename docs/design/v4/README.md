# Flux v4 design reference (Linear)

Status: approved direction. This folder is the shared reference for the v4 redesign PRs. It is **reference material, not app code**: nothing here is imported by the app.

Source of truth for values: `v4-linear.css`. Open any `v4-*.html` in a browser (they load `v4-linear.css` from the same folder) to see the screen at 1440 px wide, or 390 px for the `v4-m-*` phone screens. PNG renders are not in the repo.

## Ground rules for every v4 PR

- Screen-only: no database, migration, schema, auth, env, LICENSE or `LLM_ENABLED` changes.
- Fictional data only: use the existing Hearthline / Kilnwatch fixtures in the app. The mockups use made-up sample text (roles, tasks, a catering theme); it is layout filler, so do not copy it into the app.
- No `next/font/google`. Inter and JetBrains Mono are already self-hosted with `next/font/local` in `src/app/layout.tsx`.
- Light mode only. Dark mode comes later.
- The 14 flags below are NOT built. List the relevant ones in the PR section your brief names.

## Decided defaults

- Light mode only; dark mode later.
- Status colors stay darkened as specified (Proposed #b7790f, Superseded #7d8189) so status icons pass 3:1.
- The bell stays in the sidebar header, next to the workspace name.
- Approve and Request changes sit in the tab bar on all three Reviews tabs.
- Phone bottom bar: Triage, Projects, Units, Search, Capture.

## Screen map

| File | Changes | Route or area |
|---|---|---|
| v4-01-projects.html | C1 | /projects |
| v4-02-projects-board.html | C2 | /projects?view=board |
| v4-03-project-detail.html | C1, B4 | /projects/[id] |
| v4-04-tasks.html | C3 | /tasks |
| v4-05-task-detail.html | C3, B4 | /tasks?selected=<id> |
| v4-06-capture.html | D1, D2 | /capture |
| v4-07-triage-candidates.html | E3 | /triage |
| v4-08-triage-reviews-overview.html | E1, E2 | /triage/reviews (Overview tab) |
| v4-09-triage-reviews-guide.html | E1, E2 | /triage/reviews (Guide tab) |
| v4-10-triage-reviews-diff.html | E1, E2 | /triage/reviews (Diff tab) |
| v4-11-triage-resolved.html | E4 | /triage?tab=resolved |
| v4-12-sources.html | F1, D2 | /sources |
| v4-13-register.html | G4 | /register |
| v4-14-knowledge-units.html | G1 | /knowledge-units |
| v4-15-unit-detail.html | G2, B4 | /knowledge-units/[id] |
| v4-16-ontology.html | G3, A6 | /ontology |
| v4-17-change-log.html | H1 | /change-log |
| v4-18-header-menus.html | B3 | bell + workspace menus in the shell |
| v4-19-settings.html | I2 | /settings (new) |
| v4-20-projects-empty.html | I1, C1 | /projects, empty state |
| v4-21-unit-not-found.html | I1 | /knowledge-units/[id], not found and no access |
| v4-states.html | I1 | empty, loading, error, not-found, no access |
| v4-focus.html | I2 | focus ring and hit areas |
| v4-tokens.html | A1 | token sheet |
| v4-m-01-triage-reviews.html | E1, E2 | phone, /triage/reviews |
| v4-m-02-knowledge-units.html | G1 | phone, /knowledge-units |
| v4-m-03-unit-detail.html | G2 | phone, unit detail |
| v4-m-04-unit-properties-sheet.html | B4, G2 | phone, Properties bottom sheet |
| v4-m-05-ontology.html | G3 | phone, /ontology |
| v4-m-06-capture.html | D1 | phone, /capture |

## Sidebar (B1)

Workspace switcher with bell, then **Triage** (count) with nested Candidates / Reviews / Resolved (counts), then **Capture**; group **Work**: Projects, Tasks; group **Context**: Knowledge units, Ontology, Register; group **History**: Sources, Change log; **Settings** at the bottom, then a "Standard 2.0.0 · synced" line. Content sits in an inset white panel with an 8 px gutter. No navy sidebar, no top bar.

## Tokens (estimated from Linear screenshots)

| Group | Values |
|---|---|
| Font | Inter for all UI, headings 600 (titles, sections) or 500 (rows, labels), never 400; JetBrains Mono for diffs and IDs. Inter Display not installed → Inter 600 at -0.01em |
| Type scale | 24/32 title · 18/26 step · 15/22 section · 14/23 description · 13/20 body and rows · 12/16 meta · 11/16 kbd · mono 12/20 |
| Surfaces | sidebar #f5f5f5 · panel #ffffff · subtle #f7f7f8 · hover #ebebeb · selected #e8e8ea · accent wash #eef0fb |
| Text and accent | text-1 #1b1c1f · text-2 #62656c · icon #8b8e95 · accent #5e6ad2 (links #4f5bc4) |
| Status | Confirmed #5e6ad2 · Proposed #b7790f · Unresolved #d64545 · Superseded #7d8189 · Done #2f8a4c |
| Spacing | 4 · 8 · 12 · 16 · 20 · 24 · 32 · 48 |
| Radius | 4 checkbox · 6 control · 8 panel, card, menu · 11 chip · 12 phone sheet |
| Borders | 1 px; dividers #e5e5e7; controls #8b8e95; shadows only on menus and board cards |
| Heights | header 44 · view bar 44 · row 40 · group 36 · sidebar item 28 · button 28 · pill 24 · chip 22 |
| Focus ring | 0 0 0 2px #fff, 0 0 0 4px #5e6ad2 on :focus-visible |
| Phone | top bar 52 · targets 44 · rows 56 · tab pills 36 · bottom bar 64 |
| Diff | add text #1f7a3d, wash #e9f6ec, gutter #d3eedb; delete text #c4302b, wash #fdeeee, gutter #f9d9d8 |
| Entities | role #5e6ad2, team #0f8fa8, system #b7790f, data #2f8a4c, term #7d8189, unit #d64545; edges #8b8e95; suggested = dashed #5e6ad2 |

## Phone rules (390 px)

| Area | Rule |
|---|---|
| Shell | Sidebar becomes a menu button plus a 5-item bottom bar (Triage, Projects, Units, Search, Capture). Detail pages show a back button instead |
| Tabs | Overview / Guide / Diff and list filters become 36 px pills in a row that scrolls sideways; each tap target pads to 44 px |
| Reviews | The 'In short' panel folds into a card above the files. File cards stack, diffs wrap, Reviewed is a 44 px target. Approve and Request changes move to a sticky bottom bar |
| Properties panel | Collapses into chips under the title (Status, Owner, Due) plus 'All properties', which opens a bottom sheet of 44 px rows |
| Lists | Rows become 56 px two-line rows (title, then ID · type · owner) |
| Ontology | The graph fills the width with edge labels hidden; tapping a node opens a bottom sheet with its details and Apply. The List tab is the accessible fallback |
| Capture | The two intake boxes stack; inputs and buttons are 44 px tall |

## The 27 screen-only changes

| # | Group | Status | Change | Files named in the spec |
|---|---|---|---|---|
| A1 | A · Tokens | REPLACED | v4-linear.css is the single source: Inter (headings 500/600), JetBrains Mono for diffs and IDs; type 24/18/15/14/13/12/11; surfaces #f5f5f5 sidebar / #fff panel; text #1b1c1f / #62656c; accent #5e6ad2; radius 4/6/8/11/12; 40 px rows | src/app/v2.css → v4-linear.css, layout.tsx |
| A2 | A | REPLACED | Lists: Linear grouped rows (36 px status group headers, 40 px rows, 1 px dividers), hover #f9f9fa, selected accent wash; column header row only where it helps | components/v2 Table → List |
| A3 | A | REPLACED | Status: Linear-style status icons (filled check, half circle, dashed circle, gray ×, red bar), not pills; type shown as a label chip with a colored dot | v2.css, status-icon.tsx (new) |
| A4 | A | REPLACED | Buttons: 28 px, 6 px radius; one accent primary per view; white secondary; ghost for low-weight actions | components/v2 Button |
| A5 | A | KEPT (restyled) | 'Heard in' quote: 2 px left rule + 12 px meta line, on units, candidates and reviews | heard-quote.tsx |
| A6 | A | REPLACED | Entity colors for the graph and label dots (role, team, system, data, term, unit); dashed outline = suggested | v4-linear.css, ontology-browser.tsx |
| B1 | B · Shell | REPLACED | Linear sidebar: light #f5f5f5, workspace switcher, Triage with nested Candidates / Reviews / Resolved, groups Work / Context / History, Settings at the bottom; content sits in an inset white panel with an 8 px gutter. No navy sidebar | shell-layout.tsx, nav.ts |
| B2 | B | REPLACED | No top bar: each page has a 44 px header (breadcrumb, star, more, page actions) and a 44 px view bar (pill tabs, Filter, Display) | shell-layout.tsx, PageHeader |
| B3 | B | KEPT (restyled) | Bell (in the sidebar header) and workspace menus as Linear menus: grouped To review / Questions for you / Needs an owner; Workspace mode Qwedia / GitHub | shell-layout.tsx |
| B4 | B | REPLACED | Detail pages share one layout: 720 px reading column + 300 px Properties panel (Unit, Project, Task, Review) | components/v2 DetailLayout (new) |
| C1 | C · Work | REPLACED | /projects: 'Waiting on you' cards, then projects grouped by status with lead, last capture and progress ring | (pilot)/projects/* |
| C2 | C | REPLACED | /projects?view=board: Linear board columns with compact cards | (pilot)/projects/* |
| C3 | C | REPLACED | /tasks grouped by week + task detail with Properties (Status, Owner, Due, Project) and an 'App-layer fields' group (Depends on, Approval) | (pilot)/tasks/* |
| D1 | D · Capture | REPLACED | Two intake boxes (meeting bot, drop zone), then 'Recent captures' as a grouped list with status icon and plain status text | capture/_components/* |
| D2 | D | KEPT | Retention copy: 'Transcripts are stored privately. Units show short quotes only.' | capture/page.tsx, sources/page.tsx |
| E1 | E · Triage | REPLACED | Reviews: Overview / Guide / Diff tabs. Overview = summary, changes list, activity + Properties; Guide = ordered steps with the diffs for each step; Diff = file cards with a per-file Reviewed checkbox and an 'In short' side panel | reviews-panel.tsx, triage/reviews/[cr]/* |
| E2 | E | REPLACED | Approve and Request changes sit in the tab bar; progress '7 of 11 reviewed'; approving all files shows the 'All 11 files reviewed' state | reviews-panel.tsx |
| E3 | E | REPLACED | Candidates: list grouped Conflicts / Needs a fix / Ready on the left, the selected conflict on the right with before → after, quote and actions; keys 1 / 2 / 3, J / K | candidates-panel.tsx |
| E4 | E | REPLACED | Resolved: list with outcome icon, What, Unit, Why, Outcome, When; filter pills | triage/resolved/page.tsx |
| F1 | F · Sources | REPLACED | Sources list: kind icon, title, kind, units, short ID in mono, date; privacy note under the list | sources/page.tsx |
| G1 | G · Context | REPLACED | Knowledge units: Linear issue list grouped by status; ID, status icon, title, CR chip when in review, type chip, owner, date; filter and display menus | knowledge-units/page.tsx |
| G2 | G | REPLACED | Unit detail: title, description, quote, Done when, Connected to, Activity, comment box; Properties panel with Properties / Task fields / Context groups | knowledge-units/[id]/* |
| G3 | G | REPLACED | Ontology: types and suggested changes on the left, Neo4j-style force graph (circles by type, labeled edges, dashed = suggested), node card, legend; Graph / List toggle | ontology-browser.tsx |
| G4 | G | REPLACED | Register: list with Used for, Owner, Units, Connection + inline Connect | register/page.tsx |
| H1 | H · Change log | REPLACED | Grouped by day; one row per approved change with 'View changes'; read-only note | change-log/page.tsx |
| I1 | I · States | REPLACED | v4 states: icon tile + one sentence + 1–2 actions; skeleton rows for loading; inline error banners | components/v2 EmptyState, ErrorState |
| I2 | I | NEW | Settings (General, Approvals, Privacy) in Linear's settings layout; focus ring on every control; phone layout at 390 px with bottom tab bar, 44 px targets and a Properties bottom sheet | settings/*, globals (focus-visible), responsive shell |

## The 14 DB, schema and auth flags (do not build)

| # | Kind | Flag | Status |
|---|---|---|---|
| F1 | DB | Bell 'Questions for you' and 'Needs an owner' need an OQ assignee and an ownership query | applies |
| F2 | Schema | Resolved history storage (outcome, why, when) | applies |
| F3 | Schema | Source records (short ID, title, date, kind, project, duplicate) | applies |
| F4 | DB | Change-log index of approved change requests | applies |
| F5 | Schema + auth | Register connection state / OAuth | applies |
| F6 | Auth | Per-project steward role for approve | applies |
| F7 | Schema | Capture workspace column | applies |
| F8 | DB | Per-user Reviewed state per file in Reviews (Diff tab and Guide) | applies, now per file |
| F9 | Auth | Repo-write scoped token for Ontology apply | applies |
| F10 | Schema · app layer | due, dependencies and approval are app-layer fields outside the 13 core KU fields (owner confirmed) | applies |
| F11 | Storage + schema | Raw transcripts stored privately; extractor short quote kept on the unit (owner confirmed) | applies |
| F12 | DB | Base-version check at approve (stale approvals); no revision number on screen | partly applies |
| F13 | DB | Per-unit revision counter (r1, r2) | no longer applies |
| F14 | Auth | Who may open a full transcript, and an audit of each open (Settings › Privacy) | applies |

Where a screen needs data a flag would supply, show fixture data behind the same shape and say so in the PR. F13 no longer applies (no revision counter on screen).
