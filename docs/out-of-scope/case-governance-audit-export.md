# Case governance workspace, signed export, audit view, and admin source modes

Full case membership management, versioned markdown notes workspaces, cryptographic ZIP+PDF evidence export wizards, auditor-only audit log tables, and administrator record-source mode switches are excluded from the satellite-led GEOSINT proof of concept.

## Why this is out of scope

The proof-of-concept brief evaluates analytical correlation across satellite imagery, narrative account concentration, ground events, timelines, and actor networks. While mandatory case context (`RequestContext{case_id, purpose}`, contracts ADR-0003) and visible `DUMMY` / `Confidence` / `Source` provenance remain enforced in the shell and transport layer, administrative governance screens (`/notes`, `/audit`, `/admin/sources`) and multi-step archival export wizards dilute the operational geospatial demonstration without contributing to the evaluated analytical workflow.

Standalone visual exports (such as graph PNG/SVG snapshots and AOI GeoJSON downloads) remain available directly inside their respective analytical views.

## Prior requests

- 006/01: "Case list, membership and case workspace"
- 006/02: "Evidence export wizard (ZIP + PDF), audit view, admin source modes"
