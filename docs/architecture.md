# Architecture: geosint-web

## Overview
A single-page app (React + TypeScript, built with Vite), served as static files by the gateway's static host or an nginx container in the analysis zone.

```
Browser ──(OIDC PKCE)──► Keycloak
   │
   └──(Connect over HTTPS, JWT)──► core gateway ──► core-api | intel | records
   └──(XYZ tiles via gateway)────► intel-tiles (satellite, heatmap)
   └──(OSM raster tiles, temporary POC exception)──► tile.openstreetmap.org
```

## Layers
| Layer | Choice | Notes |
|---|---|---|
| Routing | React Router (data routers, SPA) | Routes: `/cases`, `/cases/:id/{search,entity/:eid,graph,map,timeline,notes,audit}` |
| Server state | TanStack Query + Connect-Query | Cache keyed by RPC and request. Case ID is part of every key. |
| Transport | `@connectrpc/connect-web` | Auth interceptor adds the JWT. The case interceptor adds `ctx.case_id` and `purpose`. |
| Mocks | `createRouterTransport` (Connect) + fixtures | Toggle `VITE_API_MODE=mock|live` |
| UI kit | shadcn/ui (Radix primitives + Tailwind), lucide icons | All bundled locally |
| Graph | Cytoscape.js (+ fcose layout) | Sigma.js reserved for > 5 k nodes (ADR) |
| Map | MapLibre GL JS + deck.gl (H3HexagonLayer, ScatterplotLayer, GeoJsonLayer) | POC basemap: public OSM raster tiles; exception documented in ADR-0004 |
| Charts | Apache ECharts | Timeline, histograms |
| Auth | oidc-client-ts | Keycloak, PKCE, silent renew |

## As built (001/02)
- **Routes:** `/cases`, `/cases/:caseId/{search,graph,map,timeline,notes,audit,admin/sources}` and `/auth/callback`. `CaseGuard` redirects to `/cases` unless the open case matches the URL; `RoleGuard` guards `audit` (auditor) and `admin/sources` (admin).
- **Stores:** `case-session` (case, title, purpose; not persisted, so a reload returns to the picker) and `preferences` (the only persisted store).
- **Interceptors, outermost first:** error, auth, context. The context interceptor fails closed: no active case on a data RPC throws `FailedPrecondition` before the request leaves. Only `ListCases` and `CreateCase` are case-less.
- **Cache:** query keys carry no `ctx`, so the query cache is cleared on every case change (open, switch, logout) instead of putting the case in each key.
- **Codegen:** until `@geosint/contracts` ships, `pnpm gen:contracts` vendors the canonical built protos from geosint-contracts `development` into `proto/` and generates `src/gen/` with `buf`. Both are committed.
- **Mock gateway checks:** `src/mocks/gateway.ts` emulates the gateway: missing context or purpose is `InvalidArgument`, an unknown case `NotFound`, a non-member without the supervisor role `PermissionDenied`, a missing role `PermissionDenied`; errors carry a `mock-req-NNNNNN` request ID.
- **Auth:** oidc-client-ts with PKCE; the user store is in memory and only the transient PKCE state uses `sessionStorage`. Keycloak is assumed on the app origin (WQ-007).

## Cross-view state
A **selection bus** (Zustand store) holds selected entity IDs, time range and narrative filter. The map, graph and timeline subscribe to it, so brushing time in the timeline filters the map and graph.

## Case context
The app requires an active case (picker at login). The Connect interceptor injects `RequestContext{case_id, purpose}`. Purpose is entered when opening a case session and is editable.

## Online map exception
- The POC map may request currently visible OSM raster tiles from `tile.openstreetmap.org`; all other external origins remain blocked by CSP.
- OSM receives requested z/x/y tile coordinates and the app origin as Referer, but no case ID, credentials or analytical data. Use demo locations only.
- OSM tiles are best-effort, online-only and must not be prefetched or offered offline. Fonts and icons remain self-hosted; API and satellite-layer calls remain gateway-only.
- See ADR-0004 for the provider decision and the future Google Maps review requirement.
