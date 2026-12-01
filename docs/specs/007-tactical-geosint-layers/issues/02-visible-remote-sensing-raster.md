# 02 Render remote-sensing rasters in the live map

Status: verified
Category: bug
Spec: 007 · Tasks: T006 · Requirements: FR-002
Blocked by: none
Assumptions: Existing local synthetic SVG assets remain demonstration data; no real imagery provider or new dependency is introduced.

## Agent Brief
**Summary:** Make the selected remote-sensing raster visible on the interactive MapLibre map, and ensure the visible product changes with the selected sensor mode, optical band preset, and scene.
**Current behavior:** Sensor and band controls update React state and select different self-hosted SVGs. They are rendered only in the SVG interaction overlay, which is transparent when WebGL is available, so the live map displays only the OSM basemap and tactical overlays.
**Desired behavior:** Render the active local raster as a georeferenced MapLibre image layer above OSM and below tactical overlays. Keep the existing accessible SVG fallback for environments without WebGL. Apply the imagery visibility and opacity controls to the live layer.
**Key interfaces:** `MapCanvas`, its existing `effectiveRasterHref` selection, `ImagerySensorMode`, `afterTileUrl`, `satelliteOpacity`, and `showSatellite`.
**Platform rules touched:** Use only bundled local demonstration rasters; no new network hosts, dependencies, secrets, or real imagery data.
**Acceptance criteria:**
- [x] TC-709: In the live MapLibre renderer, selecting True Color, NDVI, NDBI, SAR, UAV, or Thermal changes the active local raster source, and the raster is visible above OSM but below tactical overlays.
- [x] The scene URL, sensor mode, visibility, and opacity remain synchronized when changed after map initialization, without resetting the map view.
- [x] Environments without WebGL retain their existing raster fallback rendering.
**Out of scope:** Replacing synthetic assets with real satellite/drone imagery; changing imagery acquisition metadata or adding external imagery providers.

## Plan
1. Add a MapLibre image source/layer for the active raster, georeferenced to the existing theater bounds and ordered between the OSM basemap and tactical overlays.
2. Synchronize its image URL and raster opacity when scene, sensor, preset, visibility, or opacity changes; do not recreate the map.
3. Keep the SVG fallback path for non-WebGL rendering and cover mode selection and synchronization with focused tests.
4. Verify with lint, typecheck, targeted map tests, and a live browser check that the raster visibly changes across modes.

## Comments
Triage 2026-12-01: Root cause confirmed in the browser: the live MapLibre canvas is rendered beneath an SVG overlay with `opacity-0`; the sensor rasters exist but are only attached to that hidden SVG.

Verified 2026-12-01:
- `pnpm exec vitest run src/features/map/map-view.test.tsx` — 7 tests passed, including scene URL changes across optical, SAR, and UAV dates.
- `pnpm typecheck` — passed.
- Biome checks for the changed map renderer, controls, test, locale, and mock files — passed.
- Live browser: True Color, NDVI, NDBI, SAR, UAV, Thermal, imagery visibility, opacity, and acquisition-date changes all rendered without a raster decode alert.
