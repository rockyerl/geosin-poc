# Spec 002: Entity search and detail panel

- Status: Ready · Owner: web · Depends on: spec 001, contracts spec 002 (EntityService), core specs 001–003

## Summary
The core analyst workflow: find anything, open it, and see what it is, how sure we are, where it came from, and what it connects to.

## Functional requirements
| ID | Requirement |
|---|---|
| FR-001 | Global search (header and `/search`): streaming results from `SearchEntities`, type filter chips (Person, Account, Device, Location, Event, Media, Narrative), results that render as they stream. |
| FR-002 | Result row: icon by type, display name, key attrs (platform, handle), confidence bar, source count, DUMMY badge if any source is dummy. |
| FR-003 | Detail panel (`/entity/:id`): header (name, type, confidence with method and signals tooltip), attributes table, **sources list** (connector, collected_at, sha256 short, "view raw" via gateway), relationships grouped by type with counts. |
| FR-004 | Actions: pin to case, open in graph, show on map, show timeline, resolve candidates (`ResolveEntity`): a candidate list with rule signals and an analyst Merge (reason required) / Reject. |
| FR-005 | Merge history with Unmerge (`UnmergeEntities`, reason required). |
| FR-006 | Record lookups from the detail panel (phone/plate attributes give a "Lookup record" action), shown in a separate "Records" section with a DUMMY badge and an audit notice ("this lookup is logged"). |
| FR-007 | Stylometry/face-derived candidates are labelled "indicator". |
| FR-008 | "Rename" action (`UpdateEntityLabel`, reason required) on entity detail, mainly for narratives. Shows the analyst label with the generated label as a subtitle. |

## Acceptance criteria
- AC-1: Scenario B persona search finds the anonymous account. The detail panel shows candidates with signals, and merge and unmerge work (mock and live).
- AC-2: Every displayed fact has visible confidence and source.
- AC-3: [test cases](checklists/test-case.md) pass.

## Out of scope
Graph rendering (spec 003). Case management (spec 006).
