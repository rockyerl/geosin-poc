# Changelog

All notable changes to this project are documented here.
Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Actor Link Chart (`003/01`, `003/02`): network canvas with entity shape+colour encoding, incremental double-click expansion, `fcose` / concentric / hierarchical layouts, co-activity cluster detection, shortest-path tracing, saved layouts per case, standalone SVG snapshot export, and 2k/5k performance benchmark.
- Timeline correlation view (`005/01`): multi-entity activity lanes, simultaneous overlap window highlights, `UTC / WIB / WITA / WIT` 7×24 rhythm heat grid, ground-event markers, bucket drill-down, and `< 300 ms` cross-view time-range brush.
- Base Satellite & Spatial Correlation Map (`004/01`, `004/02`): offline Indonesia Northern Coastal Corridor basemap + PMTiles protocol, satellite scenes with spectral presets (`True Color`, `NDVI`, `NDBI`), Before/After swipe compare, async AI land-change detection (`DetectChange`), H3 narrative concentration heatmap, activity clusters, ranked ground-event correlations, AOI spatial filter + GeoJSON export, and authenticated tile requests (`X-Geosint-Case` + JWT).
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
- An auditor can list audit records with no case open: AuditService RPCs are case-less, as the built contracts define (001/02, WQ-009).
- The user menu no longer shows on first paint: a display class overrode the closed-popover rule (001/02).
- Palette and dialogs focus their first field reliably when opened (001/02).
