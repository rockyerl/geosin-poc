# Tasks: Spec 007

- [x] T001 Remove anonymous social-media deep profiling (`personas.*`, `HourOfWeekGrid`, `@handle` fixtures, stylometry/face UI emphasis) and update `docs/out-of-scope/civil-identity-profiler.md`.
- [x] T002 Create `src/lib/tactical-layers.ts`, `src/mocks/fixtures/tactical-data.ts`, self-hosted SAR/UAV/Thermal SVG rasters, and updated `buildFixtureDb` + mock `GeoService`/`GraphService`/`TimelineService` for the combined coastal–hilly–border scenario.
- [x] T003 Upgrade `MapControlsDock`, `MapCanvas`, `MapCorrelationPanel`, and `MapView` to render and inspect all 7 GEOSINT layers (`1a–7b`), including Optical/SAR/UAV/Thermal modes, Viewshed/LOS, Cross-Country Mobility, BTS azimuth cones, AIS/ADS-B tracks, BFT/Red Force plotting, Human Geography, and METOC overlays.
- [x] T004 Align `EntityTypeIcon`, `SearchView`, `EntityDetailPanel`, `GraphView`, `TimelineView` (with 48h METOC operational matrix), and `src/locales/{id,en}/common.json`.
- [x] T005 Update and add unit + Playwright E2E tests (`TC-701`–`TC-708`), verify `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm e2e:mock`, and update project docs.
- [x] T006 Render the selected remote-sensing raster in MapLibre and verify sensor/preset switching in the live browser (`TC-709`).
