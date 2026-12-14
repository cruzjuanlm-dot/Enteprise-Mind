# Flux design

Status: adopted in `src/app/globals.css` and `sites/certification/app/globals.css`.
Light workspace. The app shell follows the knowledge-capture reference: a fixed dark sidebar, a 48px header, a page capped at 1540px, grids, and a right-hand record drawer. The accent is hearth copper, not the reference yellow.

**Flux v4 note:** For `src/app` only, the Linear v4 direction in `docs/design/v4` (on branch `design/flux-v4-reference`) supersedes this file. Tokens and shell live in `src/app/v2.css` and `src/components/v2/`. The certification site is unchanged and still follows the Hearth ledger system below.

## Directions compared

Two certification directions were set side by side before this system was committed. They share no layout, type, color, or imagery.

| | Hearth ledger (chosen) | Night register (set aside) |
| --- | --- | --- |
| Layout | Left-aligned editorial column, cards in a grid | Full-bleed centered bands |
| Type | Condensed grotesque headings, plex sans body | Old-style serif display |
| Color | Warm paper, ink, copper `#c45c26` | Near-black field, celadon accent |
| Imagery | No pictures. The cycle is a labeled ring with stations in normal flow | A giant ring filling the hero |

Hearth ledger is the one in the product. It is the same family as the Flux workspace: paper canvas, condensed uppercase chrome, black primary button, 8px radius, mono ids.

## Decisions

1. Audience and job: a reviewer turns a meeting into evidence-backed knowledge, accepts or rejects each proposal, and publishes only accepted units. The certification site teaches the standard, lists courses and tiers, and checks a credential.
2. Character: a working desk. Dense, quiet, and specific.
3. Attention: the open record, or on the certification home the headline and its two actions.
4. Identifying detail: status chips, mono ids, and the evidence beside a proposal. Unknown fields stay unknown. Sample rows are labeled Sample and are not stored.

## Color

One accent. Primary buttons are ink, not copper. Copper marks the active nav, the focus ring, the evidence rule, and the cycle.

| Token | Value | Role |
| --- | --- | --- |
| canvas | #F4F4F2 | App background |
| surface | #FFFFFF | Panels and header |
| surface-muted | #F3F3EF | Table header, hover |
| ink | #111111 | Titles, primary button |
| secondary | #5D5D59 | Support text |
| tertiary | #7A7A74 | Metadata |
| line | #11111129 | Dividers |
| accent | #C45C26 | Active mark, focus, evidence |
| accent hover | #A34B1C | Accent text on a wash |
| accent soft | #C45C2624 | Sample chip |
| warning | #8A5A12 / #FFF6CF | Proposed, unresolved, pending |
| success | #1F6B45 / #F0F0EC | Confirmed, accepted |
| danger | #A5281D / #FDE9E7 | Rejected, failed |
| sidebar | #111111 | Fixed navigation |
| focus | 3px #C45C2699, 2px offset | Keyboard focus |

Pair each hue with its label. Sample is not accepted. Proposed is not confirmed.

## Type

IBM Plex Sans for body at 13px. Barlow Condensed for the wordmark, the header title, and page headings. IBM Plex Mono for ids and paths.

| Style | Size | Weight |
| --- | --- | --- |
| Header title | 19px | 700, uppercase |
| Page heading | 13px | 700, uppercase, tracked |
| Panel title | 14px | 700 |
| Body | 13px / 1.5 | 400 |
| Table header | 10px | 600, uppercase |
| Table cell | 12px | 400 |
| Id | 12px mono | 500 |

## Layout

Sidebar 224px, fixed, black. Workspace starts at that offset. Header is sticky and 48px: title, a 205px search field, a Review button, an environment badge, and a 27px initials mark. Page padding is `30px` with a gutter of `clamp(24px, 3.6vw, 52px)`, and the page stops at 1540px. Radius is 8px. Panel shadow is `0 1px 2px #00000006`. The record drawer is 570px on the right, padded 24px, and moves in over 180ms. Reduced motion removes that shift.

At 1200px the metric grid goes from 6 columns to 3. At 850px the sidebar is 190px and the header search and environment badge hide. At 620px the sidebar becomes a top bar and the menu collapses until Apps menu is opened.

Certification pages use three frames on the same tokens. Marketing (home, courses, certification, implement) is a wide column of program cards. Reading (the standard) is a single column near 68 characters. Operate (verify) is a lookup column. The prototype line sits under the wordmark in 11px muted type.

## Wordmark

A copper ledger sheet with a folded corner, then FLUX in condensed capitals. The certification site uses the same sheet beside “Value Cycle”.

## Product rules

Demo fixtures and live records are labeled differently. The synthetic company is Hearthline Instruments. The catalog grid includes the governed Kilnwatch files and the Booking API and Pricing Rules sample. Sample rows are not governed files. Bramble Civic Works is the other tenant. No production customer data.

The end-to-end path runs on the deterministic reader when no model key is set. Accept publishes a unit into project context. Reject keeps it out. Neither executes work. Fees on the certification site stay “to be announced.”
