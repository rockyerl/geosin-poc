# Spec 005: Timeline view

- Status: Ready · Owner: web · Depends on: spec 001, contracts spec 002 (TimelineService), core spec 005

## Summary
The "when" in narrative × place × time × actor: activity over time for selected entities, the hour-of-week pattern, and cross-account overlap. Brushing filters the map and graph.

## Functional requirements
| ID | Requirement |
|---|---|
| FR-001 | Multi-entity timeline (up to 50 entities) from `GetTimeline`: stacked or lane view, bucket selector (5 min / 1 h / 1 day). |
| FR-002 | Hour-of-week heat grid (7 × 24) per entity, with a timezone toggle (UTC / WIB / WITA / WIT). |
| FR-003 | Overlap mode: highlight windows where ≥ 2 selected entities are active. |
| FR-004 | Brush selection sets the time range on the selection bus (map and graph react). |
| FR-005 | Events (from the map's events layer) can be overlaid as markers on the timeline. |
| FR-006 | Click a bucket to list the underlying events (paged), opening detail. |

## Acceptance criteria
- AC-1: Two scenario accounts show the overlapping activity windows defined in fixtures.
- AC-2: Brushing filters the map and graph within 300 ms (mock).
- AC-3: [test cases](checklists/test-case.md) pass.

## Out of scope
Timezone inference logic (intel, displayed via location in the detail panel).
