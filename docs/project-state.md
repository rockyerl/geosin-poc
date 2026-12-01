# Project State: geosint-web

> Last updated: 2026-12-01 · Phase: **7-Layer Tactical GEOSINT COP** · Status: **Spec 007/01–02 verified; live MapLibre remote-sensing rasters and temporary online OSM basemap verified; anonymous deep profiling removed**

## 1. Product context
The **GEOSINT** analyst platform is intended for an on-prem, air-gapped analysis zone and focuses on multi-layer tactical and strategic geospatial intelligence (`COP`) over a combined coastal–hilly–border operational theater. For the current POC only, the map basemap uses public OSM tiles online (ADR-0004); do not use confidential locations. Benchmarked against **Palantir Gotham, Maltego, IBM i2 Analyst's Notebook, QGIS + AI modules, and Google Earth Engine**, **this UI is what the client judges**. Anonymous social-media deep profiling belongs to a separate project ([out-of-scope](out-of-scope/civil-identity-profiler.md)).

## 2. This repo's role
`geosint-web` is the **analyst interface** in the analysis zone covering **7 GEOSINT Layer Groups (`1a–7b`)**:
- **7-Layer Map COP:** (1) Optical VHR/Multispectral, All-Weather SAR, Tactical UAV Orthophoto & SWIR/TIR Thermal + AI change detection; (2) DEM elevation, contours/slope, interactive **Viewshed/LOS** & **Cross-Country Mobility (CCM)**; (3) Borders/AOR/AOI, roads/trails/load-rated bridges/airstrip/DZ, rivers/fording sites, settlements; (4) `Obvitnas`, logistics/Medevac HLZ, `Pos Pamtas`/command; (5) BTS azimuth cones & GSM checkposts, AIS/ADS-B tracks, BFT & Red Force plotting; (6) Clan/demographics, conflict incidents, smuggling routes, IDP & safe zones; (7) Tactical meteorology & oceanography/landing beach (`METOC`)
- **Tactical Object Search & Detail:** streaming search across sectors, imagery products, vital infrastructure, SIGINT/AIS/ADS-B sensors, tactical units, socio-geography, and incidents with confidence, SHA-256 provenance, and DUMMY badges
- **Timeline & 48h METOC Matrix:** multi-sensor detection lanes, simultaneous overlap highlights, `< 300 ms` time brushing, and a 48-hour METOC weather/tidal readiness matrix (`UTC/WIB/WITA/WIT`)
- **Tactical Link Chart:** multi-hop network analysis across field units, SIGINT/AIS detections, smuggling corridors, clan ties, and vital assets

It talks to the **core gateway** (Connect) for application APIs and runs against a **typed mock API generated from the contracts**. The map makes an explicit temporary request to public OSM tiles; those requests disclose viewed tile coordinates and must use demo locations only. Civil profiler records lookups (`002/02`) and administrative case governance/audit/export screens (`006/01`, `006/02`) are `wontfix` for this POC ([out-of-scope](out-of-scope/)).

## 3. GitHub metadata
- **About:** Analyst UI for GEOSINT: link chart, map with satellite layer, timeline, cases
- **Topics:** `react` `typescript` `cytoscape` `maplibre` `deckgl` `osint` `link-analysis`

## 4. Current status
| Spec | Status |
|---|---|
| **Pre-task (design + tooling)** | ✅ 2026-11-22: tone-fixed palette, light + dark tokens (`src/styles/theme.css`, compiles with Tailwind 4.3.3), IBM Plex fonts, `geosint-ui` + `frontend-design` skills, Biome 2.6.7 with Tailwind token rules, husky + lint-staged + commitlint (scopes), `.editorconfig`. [Design system](design/design-system.md). |
| **Triage (analysis gate)** | ✅ 2026-12-01: **POC scope aligned** — 7 active product issues plus `004/03` temporary online OSM basemap; `002/02`, `006/01`, `006/02` set to `wontfix` ([out-of-scope](out-of-scope/)). |
| 001 Shell: 01 scaffold · 02 auth, case context, interceptors, mocks, layout · 03 POC 4-view nav, 1-click case preset, unified scenario | ✅ 01 verified · 🔨 02 built · ✅ 03 verified (mock) |
| 002 Search: 01 search + detail + shared badges · 02 resolve/merge/records | ✅ 01 verified (mock) · ⚪ 02 `wontfix` (POC out-of-scope) |
| 003 Link chart: 01 canvas, expand, layouts · 02 co-activity, path, save, export, perf | ✅ 01 & 02 verified (mock) |
| 004 Map: 01 basemap, satellite, compare, change · 02 heatmap, clusters, events, AOI · 03 temporary online OSM basemap | ✅ 01–03 verified (03 uses intercepted OSM tiles in tests) |
| 005 Timeline: 01 lanes, 7×24 timezone grid, overlap, brushing | ✅ 01 verified (mock) |
| 006 Cases & audit: 01 workspace · 02 export, audit, admin | ⚪ `wontfix` (POC out-of-scope) |
| 007 Tactical GEOSINT layers: 01 seven-layer COP · 02 visible remote-sensing rasters | ✅ 01–02 verified (mock; live raster modes and controls checked) |

**Next step:** run `pnpm dev` with internet access for the live map demo. Use demo locations only because OSM receives requested tile coordinates; a future Google Maps integration needs its own ADR and credentials.

## 5. Constraints (change only with an ADR)
1. Only the gateway is called for application APIs. The temporary public OSM basemap exception is limited to tile requests (ADR-0004).
2. **Everything is self-hosted except public OSM raster tiles for the map POC:** fonts, icons, glyphs and sprites remain local; no other external map provider is permitted without a new ADR.
3. Every view that shows a fact shows its **confidence** and **source**. Dummy data shows a visible **DUMMY** badge.
4. Stylometry and face results are labelled **"indicator"**.
5. Every query carries the active case (no case selected = no queries).
6. Versions per the register (Node ≥ 26.13.1, pnpm ≥ 11.28.8, React ≥ 19.2.9).
