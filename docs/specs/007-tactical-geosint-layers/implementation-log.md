# Implementation Log: Spec 007

- **2026-12-01 (`007/01`):**
  - Removed anonymous social-media deep profiling (`src/mocks/fixtures/personas.ts`, `src/mocks/fixtures/personas.json`, `src/features/timeline/hour-of-week-grid.tsx`) and documented separation into an external profiling project in `docs/out-of-scope/civil-identity-profiler.md`.
  - Built `src/lib/tactical-layers.ts` (7 layer groups `L1`–`L7`, 22 sub-layers `1a`–`7b`, DEM spot elevation, deterministic radial Viewshed/LOS, Cross-Country Mobility `GO`/`SLOW-GO`/`NO-GO`, and 48-hour METOC weather/tide readiness series) and `src/mocks/fixtures/tactical-data.ts` + updated `buildFixtureDb()` for the Combined Coastal–Hilly–Border Sector (`4.04°N–4.22°N, 117.68°E–117.94°E`).
  - Added self-hosted SVG rasters for Optical VHR, X-Band SAR, Tactical UAV Orthophoto, and SWIR/TIR Thermal (`public/assets/satellite/*.svg`) plus semantic tactical tokens in `src/styles/theme.css`.
  - Upgraded `MapView`, `MapControlsDock`, `MapCanvas`, `MapCorrelationPanel`, `SearchView`, `EntityDetailPanel`, `GraphView`, `TimelineView` + `MetocWindowMatrix`, and `id`/`en` locales.
  - Replaced the left `Sidebar` with a compact horizontal Command-Room Top Bar (`TopNav` inside `AppHeader`, `AppLayout`) freeing 100% horizontal viewport width for the 4 views.
  - Verified `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm e2e:mock` (Chromium + Firefox, zero external requests, zero leftover Indonesian strings in English mode).
- **2026-12-01 (`007/02`):**
  - Added a georeferenced MapLibre image source for remote-sensing rasters, ordered above the OSM basemap and below tactical overlays; sensor, composite, scene, visibility, and opacity changes update without rebuilding the map.
  - Changed the SAR and UAV mock scene URLs to their bundled PNG counterparts so MapLibre can decode them; added scene-switching regression assertions.
  - Verified the focused map test (7 passed), typecheck, targeted Biome checks, and live browser rendering for all sensor modes/presets, scene changes, visibility, and opacity.
