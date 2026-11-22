# Spec 003: Link chart (i2 / Maltego style)

- Status: Ready · Owner: web · Depends on: spec 001, contracts spec 002 (GraphService), core spec 004

## Summary
The Profiler's primary view: an interactive network of accounts, devices, persons, locations, events and narratives. Analysts expand outward, filter, find paths and co-activity, and save layouts per case.

## Functional requirements
| ID | Requirement |
|---|---|
| FR-001 | Cytoscape.js canvas with type-specific node icons and colours, edge style by relationship type, edge width and opacity by confidence. |
| FR-002 | Expand on double-click (`Expand` depth 1), with a depth selector (1–3), relationship type filter and min-confidence slider. Show a "truncated" banner when the server limits results. |
| FR-003 | Co-activity: select a content or narrative node, then "Find co-activity" (window selector) highlights accounts and edges. |
| FR-004 | Shortest path between two selected nodes (`ShortestPath`), highlighted. |
| FR-005 | Layouts: fcose (default), concentric, hierarchical. Pin/unpin node positions. Group selection. |
| FR-006 | Save and restore graph layouts per case (stored as a case note attachment or case pin metadata via CaseService). |
| FR-007 | Side panel shows the detail of the selected node (reusing spec 002 components). |
| FR-008 | Export the view as PNG/SVG (added to the evidence export via spec 006). |
| FR-009 | Performance: smooth interaction at 2,000 nodes / 5,000 edges on the target hardware (WQ-003). |
| FR-010 | Selections sync to the selection bus (map and timeline react). |

## Acceptance criteria
- AC-1: Scenario B: from the anonymous account, expand to its supporting network, find the shortest path to the persona, and show the co-activity cluster.
- AC-2: The performance target is met (recorded).
- AC-3: [test cases](checklists/test-case.md) pass.

## Out of scope
Server graph algorithms (core). Very large graph rendering above 5 k nodes (future Sigma.js ADR).
