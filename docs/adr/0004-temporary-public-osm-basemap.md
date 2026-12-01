# 0004. Temporary public OpenStreetMap raster basemap

- Status: Accepted · Date: 2026-12-01 · Scope: geosint-web POC map
- Supersedes for the POC basemap only: ADR-0002

## Context

The current map renderer has no detailed basemap. The POC needs real roads, water,
boundaries and labels now, while a future Google Maps integration remains undecided.
The user approved online map tiles for this temporary use.

## Decision

- Use the official `https://tile.openstreetmap.org/{z}/{x}/{y}.png` raster tiles
  under MapLibre for interactive, human-viewed map areas only.
- Keep tactical, satellite and analytic overlays in the existing map implementation.
- Show visible OpenStreetMap attribution on the map. Do not send access tokens,
  case IDs, feature data or other application data to the tile service.
- Permit only the OSM tile origin in the browser CSP in addition to the app and
  gateway origins. Send the origin-only Referer required by the OSM tile policy.
- Do not prefetch, bulk-download, archive, or promise offline use of these tiles.
  Their availability is best-effort and map positions are visible to the tile
  service through requested z/x/y tiles.
- This is a POC exception to the self-hosted basemap decision in ADR-0002 and the
  platform's offline-first guidance. It does not authorize other external hosts.
  A future Google Maps provider requires a separate decision and its own CSP,
  credentials, billing, privacy and licensing review.

## Consequences

✅ The map can show real-world geographic detail without building a local tile archive.

⚠️ Map viewing requires internet access; OSM tile availability has no SLA and can be
withdrawn. Tile requests reveal the viewed area and the app origin to OSMF. The POC
must use non-sensitive/demo locations only.
