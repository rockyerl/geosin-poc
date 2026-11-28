# Project State: geosint-web

> Last updated: 2026-11-28 · Phase: **Satellite-led GEOSINT POC build** · Status: **All 7 POC issues verified in mock mode (lint, typecheck, 223 unit tests, 30 E2E tests green)**

## 1. Product context
The **GEOSINT** analyst platform (on-prem, air-gapped analysis zone) focused on big-data and AI geospatial correlation over satellite imagery. Benchmarked against **Palantir Gotham, Maltego, IBM i2 Analyst's Notebook, QGIS + AI modules, and Google Earth Engine**, **this UI is what the client judges**. It maps concentrations of accounts spreading shared narratives in specific regions and correlates them with ground events, time windows, satellite change detection, and actor networks.

## 2. This repo's role
`geosint-web` is the **analyst interface** in the analysis zone:
- Map with offline Indonesia basemap, satellite layer + spectral presets, swipe compare, AI change detection, H3 narrative heatmaps, activity clusters, event correlation, and AOI filtering
- Entity search and detail (`Narrative`, `Event`, `Location`, `Account`, `Person`, `Media`, `Device`), with confidence, provenance and dummy badges
- Timeline linked to the map and graph (activity lanes, 7×24 WIB/WITA/WIT grid, multi-account overlap, time brushing)
- Link chart (i2/Maltego/Gotham-style) for actor/narrative networks, co-activity, and shortest paths

It talks **only to the core gateway** (Connect) and runs fully offline against a **typed mock API generated from the contracts**. Civil profiler records lookups (`002/02`) and administrative case governance/audit/export screens (`006/01`, `006/02`) are `wontfix` for this POC ([out-of-scope](out-of-scope/)).

## 3. GitHub metadata
- **About:** Analyst UI for GEOSINT: link chart, map with satellite layer, timeline, cases
- **Topics:** `react` `typescript` `cytoscape` `maplibre` `deckgl` `osint` `link-analysis`

## 4. Current status
| Spec | Status |
|---|---|
| **Pre-task (design + tooling)** | ✅ 2026-11-22: tone-fixed palette, light + dark tokens (`src/styles/theme.css`, compiles with Tailwind 4.3.3), IBM Plex fonts, `geosint-ui` + `frontend-design` skills, Biome 2.6.7 with Tailwind token rules, husky + lint-staged + commitlint (scopes), `.editorconfig`. [Design system](design/design-system.md). |
| **Triage (analysis gate)** | ✅ 2026-11-28: **POC scope aligned** — 7 active issues (`001/03`, `002/01`, `004/01`, `004/02`, `005/01`, `003/01`, `003/02` `ready-for-agent`); `002/02`, `006/01`, `006/02` set to `wontfix` ([out-of-scope](out-of-scope/)). |
| 001 Shell: 01 scaffold · 02 auth, case context, interceptors, mocks, layout · 03 POC 4-view nav, 1-click case preset, unified scenario | ✅ 01 verified · 🔨 02 built · ✅ 03 verified (mock) |
| 002 Search: 01 search + detail + shared badges · 02 resolve/merge/records | ✅ 01 verified (mock) · ⚪ 02 `wontfix` (POC out-of-scope) |
| 003 Link chart: 01 canvas, expand, layouts · 02 co-activity, path, save, export, perf | ✅ 01 & 02 verified (mock) |
| 004 Map: 01 basemap, satellite, compare, change · 02 heatmap, clusters, events, AOI | ✅ 01 & 02 verified (mock) |
| 005 Timeline: 01 lanes, 7×24 timezone grid, overlap, brushing | ✅ 01 verified (mock) |
| 006 Cases & audit: 01 workspace · 02 export, audit, admin | ⚪ `wontfix` (POC out-of-scope) |

**Next step:** run `pnpm dev` for live POC presentation, or commit & push `feat/001-03-poc-shell-and-scenario` to your new GitHub repository.

## 5. Constraints (change only with an ADR)
1. Only the gateway is called. No direct service calls, no external URLs (contracts ADR-0001).
2. **Everything is self-hosted:** fonts, icons, map tiles, glyphs and sprites. No CDN, no Google Fonts, no Mapbox.
3. Every view that shows a fact shows its **confidence** and **source**. Dummy data shows a visible **DUMMY** badge.
4. Stylometry and face results are labelled **"indicator"**.
5. Every query carries the active case (no case selected = no queries).
6. Versions per the register (Node ≥ 26.13.1, pnpm ≥ 11.28.8, React ≥ 19.2.9).
