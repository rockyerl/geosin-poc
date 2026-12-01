# 03 Temporary online basemap for the map POC

Status: verified
Category: enhancement
Spec: 004 · Tasks: T011–T013 · Requirements: FR-001, FR-011
Blocked by: –
Tracker: local user request (2026-12-01)
Assumptions: User approved public OSM tiles for the POC; no Google Maps credentials are available.

## Agent Brief
**Summary:** Replace the schematic-only MapLibre background with real OpenStreetMap raster tiles while preserving existing map interactions and analytical overlays.

**Current behavior:** The MapLibre map uses a simplified hand-drawn land polygon and has no detailed basemap. CSP and the global Referrer-Policy block public tile requests.

**Desired behavior:**
- Render the official OSM raster tile source as the bottom map layer.
- Preserve the existing local tactical, satellite and analytical overlays.
- Show visible OSM attribution and keep the request limited to the public tile URL.
- Do not send case IDs, credentials or application data to OSM.
- Allow only the OSM tile origin in CSP, and send an origin-only Referer.
- Keep tests deterministic by intercepting OSM requests; permit no other external hosts.

**Key interfaces:** MapLibre style sources/layers, `config/security-headers.ts`, generated nginx header template, map E2E network assertions.

**Platform rules touched:** Explicit POC exception recorded in ADR-0004 to CLAUDE.md §3 rules 1–2 and ADR-0002. OSM's tile usage policy applies; no bulk download or offline promise.

**Acceptance criteria:**
- [x] TC-007: MapLibre requests the OSM raster URL and retains the current analytical overlays.
- [x] TC-008: OSM attribution is visible; test tile traffic is intercepted and no other external origin is requested.
- [x] TC-009: CSP permits the OSM tile origin only for map tile loading, and the Referrer-Policy sends only the app origin cross-origin.

**Out of scope:** Google Maps, satellite imagery hosting, offline tile storage, basemap provider abstraction, changes to other repositories.

## Plan

1. Update Spec 004, its test cases/checklists, WQ-012, CLAUDE.md and architecture docs to record the temporary online exception.
2. Add the OSM raster source below the existing MapLibre data layers without replacing the user's uncommitted MapLibre/overlay work.
3. Update CSP and the generated nginx template for `tile.openstreetmap.org`; replace `no-referrer` with `strict-origin-when-cross-origin` to satisfy OSM's browser Referer requirement.
4. Update focused CSP/map tests and intercept OSM requests in E2E; assert that no other external hosts are requested.
5. Run the focused tests, lint, typecheck, and relevant map E2E flow.

## Comments

OSM tile policy: https://operations.osmfoundation.org/policies/tiles/

Verified 2026-12-01:
- `pnpm lint` — passed.
- `pnpm typecheck` — passed.
- `pnpm test` — 224 tests passed.
- `pnpm e2e:mock` — 30 tests passed across Chromium and Firefox; OSM requests intercepted.
- One identified request to `https://tile.openstreetmap.org/3/6/3.png` — HTTP 200 (`image/png`).
