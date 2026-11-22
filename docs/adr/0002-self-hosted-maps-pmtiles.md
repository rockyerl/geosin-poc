# 0002. MapLibre + deck.gl with a self-hosted PMTiles basemap

- Status: Accepted · Date: 2026-11-22 · Scope: geosint-web (client), geosint-deploy (hosting)

## Context
Mapbox and Google Maps need internet and tokens, which violates the air-gap. We need a basemap, satellite overlays (from intel) and analytic layers (heatmaps, clusters, events).

## Decision
- **MapLibre GL JS** (open-source fork, BSD) for the basemap and raster overlays. **deck.gl** for analytic layers (H3 hexagons, scatter, GeoJSON) in interleaved mode.
- Basemap: a **Protomaps PMTiles** extract of Indonesia built from OpenStreetMap (ODbL, attribution shown), served as a static file from the same origin. Glyphs and sprites are self-hosted.
- Satellite and heatmap raster tiles come from intel-tiles through the gateway.
- Bundle size per WQ-004.

## Consequences
✅ Fully offline maps, no tokens. ⚠️ We must rebuild the basemap extract periodically (deploy task) and show OSM attribution.
