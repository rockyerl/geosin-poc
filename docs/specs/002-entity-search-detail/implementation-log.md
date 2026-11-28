# Implementation log: 002 entity search and detail

## 2026-11-28: issue 01 (entity search, result rows, detail panel, shared badges)

- **Shared platform badges (`src/components/`):** Built `EntityTypeIcon` (colour + icon + label across all 7 entity types), `DummyBadge`, `IndicatorLabel`, `ConfidenceBadge` (score bar, low/medium/high band, native `popover="auto"` breakdown of scoring method, model version, and weighted signals), and `SourceList` + `LoggedMark` (SHA-256 copy + `CaseService.GetDownloadUrl` raw-object preview dialog).
- **Cross-view selection bus (`src/lib/selection-bus.ts`):** Added Zustand selection bus (`selectedEntityIds`, `narrativeId`, `timeRange`, `focusPoint`) cleared on case switch/logout so quick actions from Entity Detail (`Show on map`, `Open in link chart`, `Show timeline`) drive downstream views cleanly.
- **Search & Detail workbench:** Built two-pane `SearchView` streaming `EntityService.SearchEntities` with `EntityType` filter chips and `@tanstack/react-virtual` (`3.14.26`), paired with reusable `EntityDetailPanel` + `/cases/:caseId/entity/:entityId` route.
