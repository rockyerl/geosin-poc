# Architecture: geosint-web

## Overview
A single-page app (React + TypeScript, built with Vite), served as static files by the gateway's static host or an nginx container in the analysis zone.

```
Browser ──(OIDC PKCE)──► Keycloak
   │
   └──(Connect over HTTPS, JWT)──► core gateway ──► core-api | intel | records
   └──(XYZ tiles via gateway)────► intel-tiles (satellite, heatmap)
   └──(PMTiles basemap, static)──► self-hosted Indonesia basemap (same origin)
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
| Map | MapLibre GL JS + deck.gl (H3HexagonLayer, ScatterplotLayer, GeoJsonLayer) | Basemap: Protomaps PMTiles extract of Indonesia, plus self-hosted glyphs and sprites |
| Charts | Apache ECharts | Timeline, histograms |
| Auth | oidc-client-ts | Keycloak, PKCE, silent renew |

## As built (001/02)
- **Routes:** `/cases`, `/cases/:caseId/{search,graph,map,timeline,notes,audit,admin/sources}` and `/auth/callback`. `CaseGuard` redirects to `/cases` unless the open case matches the URL; `RoleGuard` guards `audit` (auditor) and `admin/sources` (admin).
- **Stores:** `case-session` (case, title, purpose; not persisted, so a reload returns to the picker) and `preferences` (the only persisted store).
- **Interceptors, outermost first:** error, auth, context. The context interceptor fails closed: no active case on a data RPC throws `FailedPrecondition` before the request leaves. Only `ListCases` and `CreateCase` are case-less.
- **Cache:** query keys carry no `ctx`, so the query cache is cleared on every case change (open, switch, logout) instead of putting the case in each key.
- **Codegen:** until `@geosint/contracts` ships, `pnpm gen:contracts` vendors protos (canonical for common, audit, entity; drafts for the rest) into `proto/` and generates `src/gen/` with `buf`. Both are committed.
- **Mock gateway checks:** `src/mocks/gateway.ts` emulates the gateway: missing context or purpose is `InvalidArgument`, an unknown case `NotFound`, a non-member without the supervisor role `PermissionDenied`, a missing role `PermissionDenied`; errors carry a `mock-req-NNNNNN` request ID.
- **Auth:** oidc-client-ts with PKCE; the user store is in memory and only the transient PKCE state uses `sessionStorage`. Keycloak is assumed on the app origin (WQ-007).

## Cross-view state
A **selection bus** (Zustand store) holds selected entity IDs, time range and narrative filter. The map, graph and timeline subscribe to it, so brushing time in the timeline filters the map and graph.

## Case context
The app requires an active case (picker at login). The Connect interceptor injects `RequestContext{case_id, purpose}`. Purpose is entered when opening a case session and is editable.

## Offline and air-gap
- No runtime requests outside the app origin and gateway (enforced by a CSP `connect-src 'self' <gateway>`).
- Fonts (variable woff2), icons, PMTiles, glyphs and sprites all live under `/assets`, versioned in the offline bundle.
