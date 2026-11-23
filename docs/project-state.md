# Project State: geosint-web

> Last updated: 2026-11-23 · Phase: **Pre-contract / proof build** · Status: **Scaffold verified (001/01) · shell built and green in mock mode (001/02, draft PR)**

## 1. Product context
Part of the **GEOSINT + Anonymous Account Profiler** platform (on-prem, government client). The client benchmarks against **Palantir Gotham, IBM i2 Analyst's Notebook and Maltego**, so **this UI is what the client judges**. It must feel like a real intelligence platform, not a prototype. Decisions: `../geosint-contracts/docs/platform/GEOSINT Pre-Contract Build Plan.html` ("Moves") and `../geosint-contracts/docs/adr/`.

## 2. This repo's role
`geosint-web` is the **analyst interface** in the analysis zone:
- Entity search and detail, with confidence, provenance and dummy badges
- Link chart (i2/Maltego-style) for networks
- Map with a satellite layer, narrative heatmaps, events and clusters
- Timeline linked to the map and graph
- Case files, notes, evidence export, and an audit view for auditors

It talks **only to the core gateway** (Connect). It works from week 1 against a **mock API generated from the contracts**.

## 3. GitHub metadata
- **About:** Analyst UI for GEOSINT: link chart, map with satellite layer, timeline, cases
- **Topics:** `react` `typescript` `cytoscape` `maplibre` `deckgl` `osint` `link-analysis`

## 4. Current status
| Spec | Status |
|---|---|
| **Pre-task (design + tooling)** | ✅ 2026-11-22: tone-fixed palette, light + dark tokens (`src/styles/theme.css`, compiles with Tailwind 4.3.3), IBM Plex fonts, `geosint-ui` + `frontend-design` skills, Biome 2.6.7 with Tailwind token rules, husky + lint-staged + commitlint (scopes), `.editorconfig`. [Design system](design/design-system.md). |
| **Triage (analysis gate)** | ✅ 2026-11-22: **11 issues, all ready-for-agent**. 001/01 must pin 7 libraries not yet confirmed in the register before use. |
| 001 Shell: 01 scaffold + supply-chain rules + pins + theme + i18n + CSP · 02 auth, case context, interceptors, mocks, layout | ✅ 01 verified (register rows for 11 tooling packages pending before merge) · 🔨 02 built 2026-11-23 on the soft path (vendored built contract protos, hand-written personas); lint, typecheck, 203 unit tests, e2e mock (Chromium + Firefox), `task ci` and the UI screenshot check green; TC-001 to TC-009 ticked (TC-001/003/007 live variants pending). Done in the gate: contracts register PR (#21) merged, contracts 002/02 verified (#22) and re-vendored, AuditService made case-less (WQ-009). **Merge gate still open:** geosint-records 001/03 verified, imports switched to `@geosint/contracts` (contracts 005/02 packaging) and the persona manifest, four release-age excludes removed (on or after 2026-11-27), integration test passing |
| 002 Search: 01 search + detail · 02 resolve/merge, records lookups, rename | 🟢 ready |
| 003 Link chart: 01 canvas, expand, layouts · 02 co-activity, path, save, export, perf | 🟢 ready |
| 004 Map: 01 basemap, satellite, compare, change · 02 heatmap, clusters, events, AOI | 🟢 ready |
| 005 Timeline | 🟢 ready |
| 006 Cases: 01 list + workspace · 02 export (ZIP + PDF), audit view, admin modes | 🟢 ready |

**Next step:** on or after 2026-11-27 remove the four release-age excludes and re-run `pnpm install --frozen-lockfile`; hold the 001/02 draft PR for the rest of its merge gate (records 001/03, contracts 005/02 packaging, integration test), then (002/01, 004/01, 005/01, 006/01) → (002/02, 003/01, 004/02) → 003/02 → 006/02.

## 5. Constraints (change only with an ADR)
1. Only the gateway is called. No direct service calls, no external URLs (contracts ADR-0001).
2. **Everything is self-hosted:** fonts, icons, map tiles, glyphs and sprites. No CDN, no Google Fonts, no Mapbox.
3. Every view that shows a fact shows its **confidence** and **source**. Dummy data shows a visible **DUMMY** badge.
4. Stylometry and face results are labelled **"indicator"**.
5. Every query carries the active case (no case selected = no queries).
6. Versions per the register (Node ≥ 26.13.1, pnpm ≥ 11.28.8, React ≥ 19.2.9).
