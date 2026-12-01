# 01 Deliver 7-layer tactical GEOSINT workstation and remove anonymous deep profiling

Status: verified
Category: enhancement
Spec: 007 · Tasks: T001–T005 · Requirements: FR-001–FR-009
Blocked by: none
Contract dependencies are soft: builds on vendored `geosint-contracts` protos without modifying `.proto` or `src/gen/**`.
Assumptions: ASSUMPTION (WQ-002): Bahasa Indonesia default + English (`id`/`en`); ASSUMPTION (WQ-011): `RecordsService.GetSourceModes` drives the header DUMMY indicator.

## Agent Brief
**Summary:** Add all seven geospatial & tactical intelligence layers (`1a–1d` Imagery, `2a–2c` Elevation/Terrain/Viewshed/CCM, `3a–3d` Foundation Vectors, `4a–4c` Obvitnas & Critical Infrastructure, `5a–5c` SIGINT/AIS/ADS-B/BFT/Red Force, `6a–6c` Human Geography/Conflict/IDP, `7a–7b` METOC Weather & Oceanography) in a combined coastal–hilly–border operational scenario, and remove all anonymous social-media deep profiling features (`@handle` accounts, personal device EXIF, stylometry/face indicators, and 7×24 account posting-hour rhythm grids).
**Current behavior:** The POC scenario models social-media narrative amplification by anonymous `@handle` accounts (`personas.json`), personal `Dummyphone` relays, co-activity of social accounts, and a 7×24 posting-hour behavioral grid (`HourOfWeekGrid`), with only optical Sentinel-2/Landsat layers and basic coastal road/river vectors on the map.
**Desired behavior:** All four views (`Peta`, `Pencarian`, `Bagan Tautan`, `Linimasa`) operate purely on tactical & strategic GEOSINT across the 7 data layers in a combined coastal–hilly–border theater, with interactive multi-sensor switching (`Optik`, `SAR`, `UAV`, `SWIR/TIR`), Viewshed/LOS & Cross-Country Mobility analysis, BTS azimuth cones, AIS/ADS-B tracks, BFT/Red Force plotting, socio-geographic/IDP overlays, and METOC weather/amphibious landing analysis.
**Key interfaces:** `src/lib/tactical-layers.ts`, `src/mocks/fixtures/tactical-data.ts`, `buildFixtureDb`, `MapView`, `SearchView`, `GraphView`, `TimelineView`.
**Platform rules touched:** CLAUDE.md §3 rules 1–10 (gateway-only, self-hosted assets, active case context, confidence + source + DUMMY badges, zero PII, contract-typed mocks, WCAG AA + `id`/`en` i18n, sanitized text, neutral naming).
**Acceptance criteria:**
- [x] TC-701: Zero `@handle` social-media accounts, zero forbidden PII keys, and no `HourOfWeekGrid` anonymous profiling remain
- [x] TC-702: Layer 1 multi-sensor imagery (`Optik`, `SAR`, `UAV`, `SWIR/TIR`), spectral presets, swipe compare, and AI change/thermal detection work on the map
- [x] TC-703: Layer 2 Viewshed/LOS ray calculation and Cross-Country Mobility (`GO`/`SLOW-GO`/`NO-GO`) work deterministically
- [x] TC-704: Layer 3 Foundation Vectors and Layer 4 `Obvitnas`/Logistics/Command features toggle and inspect cleanly
- [x] TC-705: Layer 5 BTS azimuth cones, GSM checkposts, AIS/ADS-B tracks, and BFT/Red Force units + infiltration routes render and inspect cleanly
- [x] TC-706: Layer 6 Human Geography (demographics/clans, conflict incidents, smuggling routes, IDP & safe zones) integrates with H3 heatmap and correlations
- [x] TC-707: Layer 7 METOC weather & oceanography overlays and Timeline 48h METOC operational matrix work across `UTC`/`WIB`/`WITA`/`WIT`
- [x] TC-708: Switching to English (`en`) leaves zero Indonesian strings on shell/map/picker; OSM tile requests are intercepted and no other external origin is requested
**Out of scope:** `.proto` edits, civil/anonymous deep profiling.

## Plan
1. **Remove anonymous profiling files:** Delete `src/mocks/fixtures/personas.ts`, `src/mocks/fixtures/personas.json`, and `src/features/timeline/hour-of-week-grid.tsx`. Keep `timezone-grid.ts` updated for shifting 48-hour METOC operational timelines across `UTC`/`WIB`/`WITA`/`WIT`.
2. **Add tactical tokens & self-hosted sensor SVGs:**
   - Extend `src/styles/theme.css` (`:root`, `.dark`, `@theme inline`) and `docs/design/design-system.md` with semantic tokens for friendly/hostile tactical plotting and terrain/viewshed (`--force-blue`, `--force-red`, `--terrain-go`, `--terrain-slow`, `--terrain-nogo`).
   - Create self-hosted `public/assets/satellite/sar-all-weather.svg`, `uav-orthophoto.svg`, `thermal-swir-tir.svg`, and update optical SVGs to match the combined coastal–hilly–border topography.
3. **Build deep tactical GEOSINT modules (`src/lib/tactical-layers.ts` & `src/mocks/fixtures/tactical-data.ts`):**
   - Define the 7 layer groups (`L1`–`L7`) and all 21 sub-layers (`1a`–`7b`), sensor modes, terrain DEM elevation grid, deterministic Viewshed/LOS sector calculator (`computeViewshed`), Cross-Country Mobility (`computeMobilitySummary`), and 48-hour METOC weather/tide series (`buildMetocTimeline`).
   - Seed rich spatial features for Sebatik–Northern Border Combined Sector (`4.04°N–4.22°N, 117.68°E–117.94°E`): coastal bay + landing beach, river + wet fording sites, arterial road + forest trails + load-rated bridges + airstrip + drop zone, admin/maritime/AOR borders, settlements, Obvitnas (fuel terminal, pipeline, substation, dam, core telecom), supply/fuel depots + hospital + Medevac HLZ, district office + Pos Pamtas + defense base, BTS towers with azimuth cones + GSM checkposts, AIS vessels + ADS-B aircraft, BFT patrols + Red Force cells + infiltration routes, clan/demographic areas + armed contact/sabotage incidents + smuggling routes + IDP camp + neutral safe zone, and METOC wind barbs + rain/cloud zone + coastal currents + beach landing gradient.
4. **Update Connect mock fixtures & services (`src/mocks/`):**
   - Update `buildFixtureDb()` (`src/mocks/fixtures/build.ts`), `src/mocks/router-transport.ts`, `src/mocks/services/geo.ts`, `src/mocks/services/graph.ts`, and `src/mocks/services/timeline.ts` to serve tactical GEOSINT entities, multi-sensor correlations, SAR/Optical/UAV/Thermal scenes, H3 tactical threat heatmaps, concentration clusters, and synchronized operational timeline events.
5. **Implement 7-Layer Map COP (`src/features/map/`):**
   - Update `corridor-basemap.ts` (theater projection & coastlines/contours), `map-controls-dock.tsx` (7-layer collapsible/tabbed controls `1a–7b`, sensor switcher, Viewshed/LOS & CCM controls, AOI tools), `map-canvas.tsx` (layered SVG rendering for all 7 layers with accessible click inspection), `map-correlation-panel.tsx` (tabbed Feature Inspector + Event Correlation + Terrain LOS/CCM & METOC Readiness), and `map-view.tsx`.
6. **Update Search, Entity Detail, Link Chart, Timeline & i18n:**
   - Update `entity-type-icon.tsx`, `indicator-label.tsx`, `search-view.tsx`, `entity-detail-panel.tsx`, `graph-view.tsx`, `timeline-view.tsx` + new `metoc-window-matrix.tsx`, and `src/locales/{id,en}/common.json`.
7. **Tests & Verification:**
   - Update unit tests (`fixtures.test.ts`, `router-transport.test.ts`, `map-view.test.tsx`, `search-view.test.tsx`, `graph-view.test.tsx`, `timeline-view.test.tsx`, `tactical-layers.test.ts`) and E2E specs (`poc-walkthrough.spec.ts`, `i18n.spec.ts`, `shell.spec.ts`, `helpers.ts`).
   - Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm e2e` (`mock`).

## Comments
Triage 2026-12-01: User confirmed 4-view tactical structure, combined coastal–hilly–border scenario, full interactive mock controls across all 7 layers, and direct execution through verification.
