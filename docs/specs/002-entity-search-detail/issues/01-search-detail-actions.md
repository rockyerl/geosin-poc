# 01 Entity search, result rows and the detail panel

Status: verified
Category: enhancement
Spec: 002 · Tasks: T001–T004 · Requirements: FR-001–FR-004 (actions without resolve)
Blocked by: geosint-web/001/02, geosint-contracts/002/01
Contract dependencies are soft: build against the drafts in geosint-contracts/docs/api-surface.md now; only imports change when the contracts issue merges.
Tracker: #3
Assumptions: –

## Agent Brief
**Summary:** Find any entity and open it with confidence, provenance and relationships visible, plus quick actions into the other views.

**Current behavior:**
Not built.

**Desired behavior:**
- **Search:** streaming `SearchEntities` with type chips, results rendering as they arrive, virtualized list (@tanstack/react-virtual, pinned in 001/01).
- **Result row:** type icon, name, key attributes, `ConfidenceBadge`, source count, `DummyBadge`.
- **Detail panel (`/entity/:id`):**
  - header with confidence (method + signals popover)
  - attributes table
  - `SourceList` (connector, collected_at, short sha256, "view raw" via the gateway)
  - relationships grouped by type
- **Actions:** pin to case, open in graph, show on map, show timeline.

**API surface (contracts):**
- Calls `EntityService/SearchEntities` (stream), `/GetEntity`; `CaseService/PinEntity`; `CaseService/GetDownloadUrl` (view raw); `IntelligenceService/InferLocation` and `/AnalyzePhoto` for detail tabs.
- Drafts: [entity.proto](../../../../../geosint-contracts/docs/specs/002-entity-graph-services/contracts/entity.proto), [cases.proto](../../../../../geosint-contracts/docs/specs/002-entity-graph-services/contracts/cases.proto), [intelligence.proto](../../../../../geosint-contracts/docs/specs/003-intelligence-geo-services/contracts/intelligence.proto) · Index: [api-surface.md](../../../../../geosint-contracts/docs/api-surface.md)

**Key interfaces:**
- Shared components `ConfidenceBadge`, `SourceList`, `DummyBadge`

**Platform rules touched:**
- Every fact shows confidence and source; dummy badge (CLAUDE.md §3 rule 4)

**Assumptions:** –

**Acceptance criteria:**
- [ ] TC-001: searching the scenario handle streams results and finds the account
- [ ] TC-002: an entity with a dummy source shows the DUMMY badge
- [ ] AC-2: every displayed fact shows confidence and source

**Out of scope:**
- Civil profiler resolve/merge, records lookups, rename (`002/02`, marked `wontfix` for POC)

## Plan

Do not deviate from this plan. If it looks wrong or incomplete, stop and report.

### 1. Dependency addition
- Add `@tanstack/react-virtual@3.14.26` (MIT, confirmed in `001/implementation-log.md` and > 7 days old).

### 2. Shared platform & provenance components (`src/components/`)
- `src/components/entity-type-icon.tsx`: maps all 7 `EntityType` enum values to semantic colour tokens (`text-entity-{person,account,device,location,event,media,narrative}`) + `lucide-react` icons (`User`, `AtSign`, `Smartphone`, `MapPin`, `CalendarClock`, `Image`, `MessagesSquare`) + i18n label keys (`entity.type.*`), never colour alone.
- `src/components/dummy-badge.tsx`: `DummyBadge` (`border-dummy-border bg-dummy text-dummy-foreground rounded-sm`) and helper `hasDummySource(sources)`.
- `src/components/indicator-label.tsx`: `IndicatorLabel` (`bg-indicator text-indicator-foreground rounded-sm`) and `hasIndicatorSignal(confidence)` for `STYLOMETRY` / `FACE` / `CO_ACTIVITY` / `TEMPORAL_SYNC` signals.
- `src/components/confidence-badge.tsx`: `ConfidenceBadge` showing tabular score (`89%`), visual band (`>= 0.8` high solid `border-confidence-high`, `0.5-0.8` medium solid `border-confidence-medium`, `< 0.5` low dashed `border-confidence-low` + low text), and native `popover="auto"` button opening the scoring method (`ConfidenceMethod`), `modelVersion`, and `Signal` list (`kind`, `weight`, `detail`).
- `src/components/source-list.tsx`: `SourceList` + `LoggedMark` rendering each `SourceRef` with `connector`, UTC/WIB timestamp, short `rawObject.sha256` in `font-mono` with copy button, `DummyBadge`, and `"View raw"` (`CaseService.GetDownloadUrl`) opening an inline raw-record preview dialog.

### 3. Cross-view Selection Bus (`src/lib/selection-bus.ts`)
- Zustand store holding `selectedEntityIds: string[]`, `narrativeId: string | null`, `timeRange: { afterMs: number; beforeMs: number } | null`, and `focusPoint: { lat: number; lon: number; zoom?: number } | null`.
- Reset in `src/app/use-case-actions.ts` whenever `openCase`, `switchCase`, or `logout` runs.

### 4. Mock service & fixture enrichment (`src/mocks/`)
- `src/mocks/fixtures/build.ts`: populate `Confidence.signals` and `SourceRef.rawObject` (`ObjectRef` with deterministic 64-hex `sha256`, `bucket`, `key`, `sizeBytes`, `contentType`) across all entities and relationships.
- `src/mocks/services/entity.ts`: support `req.types` filter in `searchEntities` and match `req.query` case-insensitively against `displayName`, `id`, and `attrs` (`handle`, `platform`, `topic_cluster`, `simhash64`).
- `src/mocks/services/case.ts`: implement `pinEntity`, `unpinEntity`, and `getDownloadUrl` (returning a `data:application/json,...` raw record URL under the same CSP-safe browser scheme).

### 5. Entity Detail & Search Workbench (`src/features/entity/`, `src/features/search/`, `src/app/router.tsx`)
- `src/features/entity/entity-detail-panel.tsx`: reusable detail panel (used inline in Search, on `/cases/:caseId/entity/:entityId`, and in Spec 003 Link Chart side panel) with header, `ConfidenceBadge`, `DummyBadge`, `IndicatorLabel`, quick actions (**Pin/Unpin to case**, **Show on map**, **Open in link chart**, **Show timeline**), and accessible `role="tablist"` tabs (**Overview & Attributes**, **Sources**, **Relationships** grouped by `RelationshipType` with counts and click-to-inspect).
- `src/features/search/search-view.tsx`: two-pane workstation (`bg-card` results + `bg-card` detail inspector on `bg-background` canvas), search input, `EntityType` filter chips, incremental streaming from `EntityService.searchEntities` virtualised with `useVirtualizer` (`@tanstack/react-virtual`), and `data-testid="view-probe"` summary count.
- `src/app/router.tsx`: add `/cases/:caseId/entity/:entityId` route rendering `EntityDetailRoute`.
- `src/locales/id/common.json` & `src/locales/en/common.json`: add `entity.*` and `search.*` strings in both languages.

### 6. Tests (`TC-001`, `TC-002`, `AC-2`)
- `src/components/confidence-badge.test.tsx`: band rendering + signals popover + indicator badge.
- `src/features/search/search-view.test.tsx`:
  - `TC-001`: searching `@bayu_pesisir_dummy` streams results, filters by type chip, and opens the detail panel.
  - `TC-002`: entities with `isDummy: true` display `DummyBadge` in result rows and detail sources (`AC-2` confidence + source visible on every displayed fact).
  - Quick actions (`PinEntity`, `Show on map`, `Open in link chart`, `Show timeline`) update `CaseService` pins / `useSelectionBus` and navigate cleanly.

### 7. Commands & commit message
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm e2e:mock`
- Commit message: `feat(search): add streaming entity search, detail inspector and provenance badges`

## Comments
> *This was generated by AI during triage.*
Triage 2026-11-22: gate passes.
