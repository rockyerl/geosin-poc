# Spec 004: Map with satellite layer

- Status: Ready · Owner: web · Depends on: spec 001, contracts spec 003 (GeoService), intel specs 006–007 · ADR: [0002](../../adr/0002-self-hosted-maps-pmtiles.md) · Questions: WQ-004

## Summary
GEOSINT's primary view: a self-hosted Indonesia basemap with **satellite imagery** (date slider, before/after), **narrative heatmaps**, activity clusters, events and change polygons. This is Scenario A.

## Functional requirements
| ID | Requirement |
|---|---|
| FR-001 | MapLibre basemap from the self-hosted PMTiles (Indonesia), with glyphs and sprites local and OSM attribution shown. |
| FR-002 | Satellite layer: `ListSatelliteScenes` for the current view, a date slider to pick a scene, product switch (true color, NDVI, NDBI), opacity control. Tiles via `GetSatelliteLayer` template through the gateway. |
| FR-003 | Before/after compare: a swipe control between two scenes. "Detect change" runs `DetectChange` (async job with progress) and shows the polygons coloured by change type. |
| FR-004 | Narrative heatmap: H3 hexagons (deck.gl) from `GetHeatmap` for the selected narrative and time range, coloured by count, with opacity by mean confidence and a legend. |
| FR-005 | Activity clusters (`GetActivityClusters`) as circles. Click shows members (hands off to graph and detail). |
| FR-006 | Events layer (GDELT/news) as markers by type. `CorrelateWithEvents` results show as a ranked list with lag and strength, with map highlight. |
| FR-007 | Draw an area of interest (rectangle or polygon), used to filter and to generate a collection tasking file request (export only; the file is handled per collector spec 001). |
| FR-008 | Time range synced with the selection bus (timeline brushing filters the map). |
| FR-009 | Low-confidence locations hidden by default, with a toggle to show them, visually distinct. |
| FR-010 | Tile requests (satellite, heatmap raster) carry the JWT and an `X-Geosint-Case` header, added via MapLibre `transformRequest`. Tiles aren't audited one by one. Opening a layer (`GetSatelliteLayer`, `GetHeatmap`) is the audited event (core spec 002, FR-013). |

## Acceptance criteria
- AC-1: The Scenario A walkthrough works: pick a narrative, the hotspot appears over satellite imagery, the correlated event shows in the top 3, and before/after change polygons appear for the planted area.
- AC-2: No external requests (tiles, glyphs and fonts are local).
- AC-3: [test cases](checklists/test-case.md) pass.

## Out of scope
Tile generation (intel). Basemap build (deploy). 3D terrain (Phase 2).
