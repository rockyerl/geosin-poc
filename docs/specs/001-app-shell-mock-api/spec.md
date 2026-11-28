# Spec 001: App shell, auth, case context and mock API

- Status: Ready · Owner: web · Depends on: contracts specs 001–003 (TS clients) · ADRs: [0001](../../adr/0001-react-vite-biome-stack.md), [0003](../../adr/0003-mock-api-connect-router.md) · Questions: WQ-001, WQ-002, WQ-005

## Summary
The foundation every view builds on: project scaffold, design system, Keycloak login, the case picker with mandatory case context, a Connect transport with interceptors, the mock API, i18n, and the security headers that keep the app offline-only.

## Functional requirements
| ID | Requirement |
|---|---|
| FR-001 | Scaffold: Vite ≥ 8.3.8 + React ≥ 19.2.9 + TS 7.0.2 strict, Biome, Vitest 5, Playwright ≥ 1.65.1, pnpm ≥ 11.28.8, Node ≥ 26.13.1 (mise). **Supply-chain rules:** pnpm `minimumReleaseAge: 10080`, committed lockfile, `--frozen-lockfile` in CI, React Router (not TanStack Router). Libraries not confirmed in the register are pinned via `pnpm view` and recorded there before use. |
| FR-002 | Design system: shadcn/ui components on the tokens in `src/styles/theme.css` (client palette, tone-fixed; light + dark, dark default), IBM Plex Sans/Condensed/Mono self-hosted, lucide icons bundled. Rules: [docs/design/design-system.md](../../design/design-system.md); applied via the `geosint-ui` skill. |
| FR-003 | Auth: oidc-client-ts with Keycloak (Authorization Code + PKCE), silent renew, logout; mock mode signs in automatically as an analyst. |
| FR-004 | Case context: after login, the user picks (`ListCases`) or creates (`CreateCase`) a case and enters a purpose (pre-selected first open case and localized default purpose for 1-click entry while keeping purpose required). Without an active case, data routes are blocked. Opening a case lands on the Map view (`/cases/:caseId/map`). The case and purpose show in the header and are changeable. |
| FR-005 | Connect transport with interceptors: auth (JWT), context (inject `RequestContext{case_id, purpose}` into every request message), error mapping (gRPC code → user-friendly message plus request_id for support). |
| FR-006 | Mock mode: `createRouterTransport` implementations for all gateway-facing services, seeded with a unified Indonesian GEOSINT scenario (satellite-monitored coastal corridor, narrative entities, coordinated account network, correlated ground events, and overlapping timeline activity, all marked `is_dummy` with neutral naming). `VITE_API_MODE=mock|live`. |
| FR-007 | i18n (Bahasa Indonesia default, English) for all UI strings from day one (WQ-002). |
| FR-008 | Security: CSP (`default-src 'self'`, `connect-src 'self' <gateway>`, no inline scripts), no third-party requests, `Referrer-Policy: no-referrer`. Playwright asserts no external requests. |
| FR-009 | App layout: left nav focused on the four analytical views (Map, Search, Graph, Timeline), header (case, purpose, user, DUMMY-data indicator when any dummy source is in use), keyboard shortcut palette (Ctrl+K). |

## Acceptance criteria
- AC-1: Login, case pick and an empty view work in mock and live (against the gateway with stubs).
- AC-2: Every outgoing request carries case_id and purpose (Vitest interceptor test plus Playwright network check).
- AC-3: Zero external network requests in Playwright.
- AC-4: [test cases](checklists/test-case.md) pass.

## Out of scope
The views themselves (specs 002–006). Keycloak realm config (deploy).
