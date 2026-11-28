# 01 Offline basemap, satellite layer, before/after compare, change detection

Status: verified
Category: enhancement
Spec: 004 · Tasks: T001–T003, T009b · Requirements: FR-001–FR-003, FR-010
Blocked by: geosint-web/001/02, geosint-contracts/003/02
Contract dependencies are soft: build against the drafts in geosint-contracts/docs/api-surface.md now; only imports change when the contracts issue merges.
Tracker: #7
Assumptions: –

## Agent Brief
**Summary:** The GEOSINT map foundation: a self-hosted Indonesia basemap, satellite imagery with a date slider and products, swipe compare and change detection, with authenticated tile requests.

**Current behavior:**
Not built.

**Desired behavior:**
- **Basemap:** MapLibre GL ≥ 6.19.0 with the pmtiles 4.5.0 protocol. Self-hosted Indonesia PMTiles at z0–14 (WQ-004 decided), with local glyphs and sprites and OSM attribution. A small sample PMTiles in the repo serves mock mode.
- **Satellite:** `ListSatelliteScenes` for the view, a date slider, products (true color, NDVI, NDBI) and opacity. Tiles come from the `GetSatelliteLayer` template.
- **Compare and change:** a swipe compare between two scenes. "Detect change" runs a `DetectChange` async job with a progress toast and draws polygons by change type.
- **Tile auth:** `transformRequest` adds the JWT and `X-Geosint-Case` to tile requests. Tiles aren't audited one by one; the layer RPC is.

**API surface (contracts):**
- Calls `GeoService/ListSatelliteScenes`, `/GetSatelliteLayer`, `/DetectChange` (large areas via `JobService/StartJob` + `GetJob`). Tiles via `/tiles/...` with JWT + `X-Geosint-Case`.
- Drafts: [geo.proto](../../../../../geosint-contracts/docs/specs/003-intelligence-geo-services/contracts/geo.proto), [jobs.proto](../../../../../geosint-contracts/docs/specs/003-intelligence-geo-services/contracts/jobs.proto) · Index: [api-surface.md](../../../../../geosint-contracts/docs/api-surface.md)

**Key interfaces:**
- `MapView`, the layer manager store, the transformRequest helper

**Platform rules touched:**
- No external requests (CLAUDE.md §3 rule 2); tile audit rule (core FR-013)

**Assumptions:** –

**Acceptance criteria:**
- [ ] TC-001: with the network restricted, the basemap renders with no external requests
- [ ] TC-002: picking a scene date renders satellite tiles
- [ ] TC-003: DetectChange shows progress, then polygons
- [ ] Tile requests carry the JWT and X-Geosint-Case

**Out of scope:**
- Building the full Indonesia PMTiles (geosint-deploy); heatmaps and events (issue 02)

## Plan

Do not deviate from this plan. If it looks wrong or incomplete, stop and report.

### 1. Dependencies & CSP parity
- Add `maplibre-gl@6.19.0` (BSD-3-Clause) and `pmtiles@4.5.0` (BSD-3-Clause).
- Update `config/security-headers.ts` (`worker-src 'self' blob:`, `child-src 'self' blob:` if required by MapLibre WebGL workers under strict CSP; keep `connect-src 'self'` + gateway and `default-src 'self'`, verified by `config/security-headers.test.ts` and `e2e/offline.spec.ts`).
- Ship self-hosted offline vector/raster assets under `public/assets/map/`: local dark and light MapLibre style specs (`src/features/map/basemap-style.ts`) using bundled GeoJSON coastline/corridor land-water-road vector layers + PMTiles protocol registration (`pmtiles://`), and deterministic local SVG/PNG mock satellite tile endpoints served from `/assets/satellite/{sceneId}/{preset}/{z}/{x}/{y}.svg` (generated deterministically in `public/assets/satellite/` or canvas-backed local tiles with `transformRequest` injecting `Authorization: Bearer <token>` and `X-Geosint-Case: <caseId>`).

### 2. Mock GeoService & JobService handlers (`src/mocks/services/geo.ts`, `src/mocks/services/job.ts`)
- Implement `GeoService/ListSatelliteScenes` returning 4 dated Sentinel-2/Landsat scenes over the Subang–Patimban Northern Coastal Corridor (`scene-2026-09-12`, `scene-2026-10-04`, `scene-2026-10-22`, `scene-2026-11-02`) with cloud cover `%`, sensor name, footprint GeoJSON, and `BandPreset`s (`TRUE_COLOR`, `NDVI`, `NDBI`).
- Implement `GeoService/GetSatelliteLayer` returning `RasterLayer` (`tileUrlTemplate`, `bounds`, `minZoom`, `maxZoom`, `attribution`).
- Implement `GeoService/DetectChange` and `JobService/GetJob` returning `ChangePolygon` features (`VEGETATION_LOSS`, `BUILT_UP_GAIN`, `WATER_CHANGE`) with area (`m²`), score, and `Confidence` (`ML_MODEL`, signals).

### 3. MapView & Layer Controls (`src/features/map/`, `src/lib/tiles.ts`)
- `src/lib/tiles.ts`: `createTileTransformRequest(getToken, getCaseId)` injecting `Authorization` and `X-Geosint-Case` headers on same-origin/gateway tile URLs while blocking any external host.
- `src/features/map/map-view.tsx`: full-bleed MapLibre workstation (`bg-background` canvas + floating `bg-card`/`bg-popover` layer & satellite control dock, `shadow-elevation-2`/`-3`), scene date slider, spectral preset switch (`True Color`, `NDVI`, `NDBI`), opacity slider, **Before/After Swipe Compare** slider (amber `--highlight` divider comparing `beforeSceneId` vs `afterSceneId`), and **Detect Change (AI)** async trigger with progress status and colour+pattern change polygons (`--change-vegetation-loss`, `--change-built-up-gain`, `--change-water`).
- Graceful WebGL fallback surface for headless/jsdom unit tests while running real MapLibre in browser/E2E.

### 4. Tests & commit message
- `src/lib/tiles.test.ts` (JWT + `X-Geosint-Case` header injection & external URL guard)
- `src/features/map/map-view.test.tsx` (`TC-001` offline basemap & no external calls, `TC-002` scene date & band preset selection, `TC-003` `DetectChange` progress → change polygons)
- Commit message: `feat(map): add offline basemap, satellite scenes, swipe compare and AI change detection`

## Comments
> *This was generated by AI during triage.*
Triage 2026-11-22: gate passes. WQ-004 decided (z0–14).
