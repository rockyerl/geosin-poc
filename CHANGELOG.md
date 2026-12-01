# Changelog

All notable changes to this project are documented here.
Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Temporary real OpenStreetMap basemap for the map POC: MapLibre now loads public raster tiles beneath the existing analytical layers. The CSP allowlist is limited to the OSM tile host; tile requests disclose viewed coordinates, so use demo locations only. See ADR-0004.
- Unified Command-Room Top Navigation Bar (`TopNav` inside `AppHeader`): replaced the vertical left sidebar with a compact horizontal top bar carrying the forest GEOSINT brand pill, the 4 analytical view tabs (`Map`, `Search`, `Link chart`, `Timeline`), active case + audit purpose context, `DUMMY` badge, `Ctrl K` palette trigger, and session preferences — freeing 100% horizontal viewport width for the COP canvas.
- 7-Layer Tactical & Strategic GEOSINT Common Operational Picture (`007/01`):
  - **Layer 1 (Imagery & Remote Sensing):** switchable Optical VHR/Multispectral, All-Weather X-band SAR, Tactical UAV Orthophoto, and SWIR/TIR Thermal rasters with multitemporal swipe and AI change/anomaly polygons.
  - **Layer 2 (Elevation & Terrain):** DEM hypsometric bands, spot elevation cursor HUD, contours, steep slope zones, interactive **Viewshed / Line-of-Sight (LOS)** calculator from observation posts, and **Cross-Country Mobility (CCM)** speed matrix (`GO` / `SLOW-GO` / `NO-GO`).
  - **Layer 3 (Foundation Vectors):** international land/maritime borders, district lines, AOR + interactive AOI GeoJSON export, arterial roads, forest trails, load-rated bridges (`MLC`), rail spur, port, airstrip, drop zone (`DZ`), rivers, swamp, wet fording site, and settlement footprints.
  - **Layer 4 (Vital Objects & Critical Infrastructure):** `Obvitnas` fuel terminal, pipeline, 150 kV substation/powerline, dam, supply/fuel depot, field hospital + Medevac HLZ, district office, and `Pos Pamtas` command post.
  - **Layer 5 (Tactical, SIGINT & Tracking):** BTS cell towers (`MCC/MNC/LAC/Cell ID`) with directional azimuth sector cones, passive GSM checkposts, maritime AIS & aviation ADS-B tracks, and APP-6-inspired Blue Force (`BFT`) & Red Force unit plotting with infiltration routes.
  - **Layer 6 (Human Geography):** ethno-linguistic/clan zones, historical conflict/sabotage incidents, clandestine smuggling corridors, sympathizer pockets, `IDP` concentration camp, and humanitarian neutral/safe zones.
  - **Layer 7 (METOC):** tactical weather overlays (wind barbs, convective rain/cloud cell, visibility) & oceanography (tide gauge, coastal current, amphibious landing beach morphology) plus a 48-hour METOC operational readiness matrix in Timeline (`UTC / WIB / WITA / WIT`).

### Removed

- Anonymous social-media deep profiling (`007/01`): removed `personas.json` / `@handle` social-media accounts, personal phone/EXIF device profiling, and the 7×24 anonymous account posting-hour grid (`HourOfWeekGrid`) as out-of-scope for this project (`docs/out-of-scope/civil-identity-profiler.md`).

- Actor Link Chart (`003/01`, `003/02`): network canvas with entity shape+colour encoding, incremental double-click expansion, `fcose` / concentric / hierarchical layouts, co-activity cluster detection, shortest-path tracing, saved layouts per case, standalone SVG snapshot export, and 2k/5k performance benchmark.
- Timeline correlation view (`005/01`): multi-entity activity lanes, simultaneous overlap window highlights, `UTC / WIB / WITA / WIT` 7×24 rhythm heat grid, ground-event markers, bucket drill-down, and `< 300 ms` cross-view time-range brush.
- Base Satellite & Spatial Correlation Map (`004/01`, `004/02`): temporary public OSM raster basemap for the POC, satellite scenes with spectral presets (`True Color`, `NDVI`, `NDBI`), Before/After swipe compare, async AI land-change detection (`DetectChange`), H3 narrative concentration heatmap, activity clusters, ranked ground-event correlations, AOI spatial filter + GeoJSON export, and authenticated gateway satellite-tile requests (`X-Geosint-Case` + JWT).
- Entity Search & Detail workbench (`002/01`): streaming search virtualised with `@tanstack/react-virtual`, entity type filter chips, detail inspector with attributes/sources/relationships, `ConfidenceBadge` signals popover, `DummyBadge`, `IndicatorLabel`, `SourceList` raw preview, and Zustand cross-view `selection-bus`.

- Unified Indonesian GEOSINT POC mock scenario (coastal corridor narratives, coordinated accounts, relay device, high/low-confidence locations, ground events, overlapping timeline bursts) and 1-click default case/purpose preset opening directly to the Map view (001/03).
- Focused shell navigation and routes on the four core GEOSINT analytical views: Map, Search, Link chart, and Timeline (001/03).

- Vite + React + TypeScript scaffold with pinned dependencies, mise and Taskfile (001/01).
- Design system wired in: Tailwind 4, theme tokens, self-hosted IBM Plex fonts, dark by default with no flash.
- id/en i18n and a persisted preferences store (theme, density, language).
- Strict CSP and security headers from one source, plus an nginx header draft for geosint-deploy.
- Keycloak login (PKCE, tokens in memory), case picker with a required purpose, and a case guard on every data route (001/02).
- Connect transport with auth, case-context and error interceptors; friendly error messages with the gateway request ID (001/02).
- Typed mock API for all nine gateway-facing services, generated from vendored contract protos (`pnpm gen:contracts`, canonical built protos since contracts 002/02) with persona fixtures (001/02).
- App layout: collapsible sidebar, case header with purpose and DUMMY indicator, user menu and Ctrl+K command palette (001/02).
- Density preference now changes row, control and panel sizes; shared `Select` with a visible focus border; self-hosted favicon (001/02).

### Fixed
- Remote-sensing rasters now render in the live MapLibre map and update with sensor, spectral preset, acquisition scene, visibility, and opacity controls (`007/02`).
- An auditor can list audit records with no case open: AuditService RPCs are case-less, as the built contracts define (001/02, WQ-009).
- The user menu no longer shows on first paint: a display class overrode the closed-popover rule (001/02).
- Palette and dialogs focus their first field reliably when opened (001/02).
