# Implementation log: 003 link chart

## 2026-11-28: issues 01 and 02 (network canvas, incremental expand, layouts, co-activity, shortest path, saved layouts, SVG export, 2k/5k benchmark)

- **GraphService & CaseService mocks:** Implemented multi-hop `Expand` (`1..3`, relationship filter, `minConfidence`, `maxNodes` truncation), `FindCoActivity`, `ShortestPath` BFS, and `SaveLayout` / `GetLayout`.
- **Link Chart (`src/features/graph/`):** Built shape+colour+Condensed-label network canvas (`GraphCanvas`) with `fcose` / `concentric` / `hierarchical` layouts, incremental double-click expansion preserving existing positions (`TC-001`), `truncated` warning banner (`TC-002`), shortest-path tracing (`TC-003`), saved layout persistence (`TC-004`), 2k-node / 5k-edge FPS benchmark (`TC-005`), selection-bus sync (`TC-006`), co-activity highlighting with `IndicatorLabel`, standalone SVG snapshot download, and side `EntityDetailPanel`.
