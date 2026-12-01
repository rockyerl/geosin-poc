# Implementation log: 004 map and satellite layer

## 2026-12-01: issue 03 (temporary public OSM basemap)

- Added the official OSM raster tile source beneath the existing MapLibre tactical layers, with visible attribution and no case or auth headers to the tile host.
- Added the documented POC-only exception, exact CSP host allowlist, and `strict-origin-when-cross-origin` referrer policy required by OSM. Tile requests disclose the viewed coordinates; use demo locations only.
- E2E tests intercept OSM requests and verify the app-origin Referer and that no other external origin is requested.
- Verified: `pnpm lint`, `pnpm typecheck`, `pnpm test` (224 tests), and `pnpm e2e:mock` (30 tests across Chromium + Firefox). A single identified check against the live OSM tile endpoint returned HTTP 200 (`image/png`).

## 2026-11-28: issues 01 and 02 (offline basemap, satellite scenes/compare/AI change detection, H3 narrative heatmap, clusters, event correlation, AOI)

- **Tile auth & PMTiles protocol (`src/lib/tiles.ts`):** Added `ensurePmtilesProtocol` (`pmtiles@4.5.0`) and `createTileTransformRequest` enforcing same-origin/gateway origin checks while injecting `Authorization: Bearer <token>` and `X-Geosint-Case` headers onto satellite raster tile requests.
- **Base Satellite & AI Change Detection (`004/01`):** Implemented `ListSatelliteScenes`, `GetSatelliteLayer`, and async `DetectChange` (`JobService` `StartJob` → `GetJob` unpacking `DetectChangeResponse`), self-hosted Indonesia Northern Coastal Corridor vector basemap + multi-spectral satellite composites (`True Color`, `NDVI`, `NDBI`), Before/After swipe compare (`--highlight` amber divider), and colour-blind-safe hatched `ChangePolygon`s (`VEGETATION_LOSS`, `BUILT_UP_GAIN`, `WATER_CHANGE`).
- **Big Data Geospatial Correlation (`004/02`):** Implemented `GetHeatmap` (`h3-js@4.5.0` resolution-7 hexagons coloured by `--heat-1..6` and `meanConfidence` opacity), `GetActivityClusters` (cluster handoff to Link Chart / Timeline), `CorrelateWithEvents` (top-3 ranked correlation cards with lag, strength, and `ConfidenceBadge`), interactive AOI box drawing + GeoJSON download (`CreateTaskingFile`), low-confidence location toggle, and live `useSelectionBus` `timeRange` filtering.
