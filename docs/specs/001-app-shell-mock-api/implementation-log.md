# Implementation log: 001 app shell, auth, case context, mock API

## 2026-11-23: issue 01 (scaffold, supply chain, theme, i18n, CSP)

- **Build now, install later.** Built with final exact pins; `pnpm install` and all checks run from 2026-11-26 09:05 UTC (16:05 WIB). Earlier install fails with `ERR_PNPM_NO_MATURE_MATCHING_VERSION` (7-day release-age rule). Young floors: vitest 5.1.1 (clears 2026-11-25 07:36 UTC), react-i18next 18.0.3 (2026-11-26 05:51 UTC), i18next 27.2.2 (2026-11-26 09:04 UTC, the last). The issue listed only react-i18next; vitest and i18next are also young. No `minimumReleaseAgeExclude` (not a security floor).
- **"7 previously unconfirmed libraries" AC.** Original triage list: zustand, react-router, @tanstack/react-virtual, react-markdown, terra-draw, cytoscape-fcose, @connectrpc/connect-query. On contracts `development`: zustand 5.1.0 and react-virtual 3.14.26 confirmed (pre-task); the other four confirmed via contracts PR #19 (2026-11-23); react-router is recorded with the register's rule "newest 8.5.x at least 7 days old at install", which the issue restates. react-router is not installed in 001/01, so its exact pin (8.5.2, clears 2026-11-25 16:13 UTC) is written to the register when 001/02 installs it. The AC is ticked on that basis at verification.
- **Deviation from the issue:** `components.json` is hand-written instead of `shadcn init`, so `src/styles/theme.css` is never rewritten.
- **`build.assetsInlineLimit: 0`:** no `data:` font/image URIs, so `font-src` and `img-src 'self'` hold.
- **Dev CSP nonce:** Vite's dev inline scripts/styles are tagged via `html.cspNonce`, so dev keeps the strict CSP. Build output has no inline code.
- **`frame-ancestors 'self'`** (not `'none'`): oidc-client-ts silent renew in 001/02 frames the app's own callback page.
- **Gateway origin:** no origin is defined anywhere; CSP `connect-src` takes it from `VITE_GATEWAY_URL`, default same origin only.
- **Deferred to 001/02 (first use):** react-router, @tanstack/react-query, @connectrpc/*, lucide-react (installable 2026-11-27), class-variance-authority, tw-animate-css, copied shadcn components. T002 stays `[~]` until icons land.
- **nginx template** `deploy/nginx/security-headers.conf.template` is a draft for geosint-deploy, generated from `config/security-headers.ts`.
- **Tests written:** vitest.setup.ts, unit tests for security headers, preferences, theme-init, i18n and the preferences panel, and e2e offline/theme/i18n for TC-005/TC-009/TC-006. `src/test/match-media.ts` is a plan addition by the test-writer (shared controllable matchMedia stub).
- **WQ-006 opened** (gateway origin for the CSP); the ASSUMPTION default is used (`VITE_GATEWAY_URL`, empty = same origin only).
- **Licences not yet in the register:** @vitejs/plugin-react 6.3.0 MIT, @tailwindcss/vite 4.3.5 MIT, jsdom 31.0.1 MIT, @testing-library/dom 10.4.2 MIT, @testing-library/jest-dom 7.0.1 MIT, @testing-library/user-event 14.6.12 MIT, @types/react 19.3.0 MIT, @types/react-dom 19.3.0 MIT, @types/node 26.6.6 MIT, clsx 2.1.1 MIT, tailwind-merge 3.7.0 MIT. Register rows pending a geosint-contracts PR (like #19) before install.
- **After install:** check that Playwright 1.65.1's bundled Chromium is at least 158.0.8127.36 (register Chromium row).

## 2026-11-23: issue 02 (auth, case context, transport, mocks, layout)

- **Soft path and merge gate.** geosint-contracts 002/02 (case TS clients) and geosint-records 001/03 (persona manifest) are not verified yet, so this issue is built on the soft path and can reach `built`, not `verified`. **Do not merge until both are verified, imports are switched to `@geosint/contracts` and the generated persona manifest, and the integration test passes.** The PR is opened as a draft.
- **Vendored protos.** `scripts/sync-contract-protos.mjs` copies canonical protos (common, audit, entity, events) and the drafts (cases, graph, timeline, jobs, intelligence, geo, records) from `../geosint-contracts` into `proto/`, and `buf generate` writes `src/gen/` (protoc-gen-es 2.17.0). Both are committed so CI does not need the sibling repo. If a draft does not match a canonical file, generation fails and the vendored protos are not patched.
- **No radix, cmdk, sonner or tw-animate-css.** `radix-ui` has conflicting versions in the register and the other three have no row. The palette and dialogs use native `<dialog>`, selects are native `<select>`, the user menu uses the HTML `popover` attribute. No shadcn component is copied in.
- **Register rows pending** (geosint-contracts PR, before install): react-router 8.5.2 exact (MIT), class-variance-authority 0.7.1 (Apache-2.0, new row), licences for @connectrpc/* (Apache-2.0), @bufbuild/protobuf (Apache-2.0 AND BSD-3-Clause) and protoc-gen-es (Apache-2.0), oidc-client-ts (Apache-2.0), lucide-react (ISC), @tanstack/react-query (MIT) and Buf CLI (Apache-2.0).
- **Install from 2026-11-27** (lucide-react 1.77.0 is the youngest pin). Earlier installs fail with `ERR_PNPM_NO_MATURE_MATCHING_VERSION`; no `minimumReleaseAgeExclude`.
- **sessionStorage override.** `src/lib/auth/oidc-client.ts` joins the `noRestrictedGlobals` override: only the transient PKCE state uses `sessionStorage` (it must survive the redirect); the user store is in memory, so tokens never persist.
- **Cache clear on case change.** Query keys carry no `ctx`, so `useCaseActions` clears the query cache on open, switch and logout.
- **Reviewer notes from 001/01 addressed:** one option list per preference (`THEME_OPTIONS`, `DENSITY_OPTIONS`, `LANGUAGE_OPTIONS`), one shared `Select` with a ring border on focus, density that changes row, control and gutter sizes, a self-hosted favicon, and the react-router register pin (pending row).
- **Mock roles** come from `?mockRoles=` (comma list), else `VITE_MOCK_ROLES`, else `analyst`.
- **Assumptions recorded:** WQ-007 to WQ-011 in `docs/questions.md`.
- **Plan deviations:** `RoleGuard` takes `requiredRole` instead of `role` (Biome reads a JSX `role` prop as an ARIA role); `MockGateway` also exposes `session()` so service handlers can read the signed-in mock user; the OIDC client builds its `UserManager` on first use so a config error surfaces from `init()` and the provider can show it.
- **frame-ancestors:** 001/01 set `'self'` for silent-renew framing; renewal now uses the refresh token, so the CSP is left as is.

- **Review round 1:** fixed B1 (ReflectMessage ctx set, no casts), B2 (`/auth/callback` route), N2 (memoised init, `auth.signInFailed` state), N4 (`roles.*` labels), N5 (WQ-009 cites canonical audit.proto), N7 (palette input focus border, option groups), N8 (design-system section order), S1 (palette moved to `app/layout`, DummyIndicator to `components`), S4 (`AuthConfigError` in `types.ts`, re-exported), S5 (`useCallback` actions, `FIXTURE_BASE_MS`). Deferred as follow-ups: S2 (router-side gateway interceptor) and S3 (`createMockRuntime` to keep mock wiring out of the live API).
- **First developer run (lint + unit):** `biome check` asked for an optional chain in the context interceptor, a `<title>` in `favicon.svg`, and flagged `role="group"` in the palette listbox. The last is kept with a reasoned `biome-ignore` (ARIA listbox groups; `<fieldset>` is for form controls). `pnpm test`: 196/200. Fixes:
  - The palette input didn't get focus on open: React's `autoFocus` ran while the `<dialog>` was still closed. `Dialog` now opens in a layout effect and focuses the child marked `data-autofocus`. That also fixed the ArrowDown/Enter test.
  - The sidebar test mounted on a splat route, so relative links resolved one level too deep. It now nests like the app.
  - The i18n "translated" test gained an explicit allowlist: loanwords spelled the same (Audit, Supervisor, Auditor, Administrator), the DUMMY badge, and the count format.
- **e2e:** the Chromium palette test raced the shell commit. `pickCase` now waits for the nav after the URL changes, and the palette test waits for the probe data.
- **UI screenshot check (playwright-cli, dev server):** picker, shell, palette, user menu, density, select focus, auditor view and new-case dialog, at 1920×1080 and 1366×768, in dark and light, `id` and `en`. Fixed:
  - The user menu was open on first paint. Its `grid` class overrode the UA `[popover]:not(:popover-open) { display: none }`. Now `hidden open:grid`, with an e2e check that it starts hidden.
  - The `Ctrl K` `<kbd>` fell back to the UA monospace. Now `font-sans`.
  - Confirmed: the focused select border computes to `--ring`, the density rows measure 32/40 px, and there are no CSP violations or 4xx responses after load.
  - Polish left open: "Switch case" in the user menu has no icon (misaligned with "Log out"); the new-case purpose counter lacks the picker's hint/right-aligned layout; the picker's brand panel is sparse.

## Re-vendor from built contracts (2026-11-23)

- **Why:** contracts 002/02 is verified (geosint-contracts#22), and contracts #24 to #26 built the intelligence, geo and records protos. Every proto this app vendors now has a canonical built file.
- **Change:** `scripts/sync-contract-protos.mjs` now copies only canonical `proto/geosint/**` files from contracts `development` (3bc261f), with no drafts. `pnpm gen:contracts` regenerated `proto/` and `src/gen/`.
- **Shape changes (field numbers unchanged; most diff lines are new doc comments):**
  - ADR-0010 time-range renames of `from`/`to`:
    - `occurred_after`/`occurred_before`: graph `FindCoActivityRequest`, timeline `GetTimelineRequest`, geo `GetHeatmapRequest`/`GetActivityClustersRequest`/`CorrelateWithEventsRequest`/`ListEventsRequest`, intelligence `ScoreCoordinationRequest`, records `LookupMovementRequest`
    - `window_start`/`window_end`: cases `TaskingJob`
    - `acquired_after`/`acquired_before`: geo `ListSatelliteScenesRequest`
    - `first_activity_at`/`last_activity_at`: geo `ActivityCluster`
  - `geo.GetHeatmapResponse` and `intelligence.StyloFingerprintResponse`: `string model_version` became `geosint.common.v1.Confidence confidence` (same number, wire-incompatible with the drafts; the model version now sits inside `Confidence`).
  - `SimilarityLabel` moved within `intelligence.proto` (no change).
- **Impact:** no mock handler or fixture set any changed field, so no source change was needed. `pnpm lint`, `pnpm typecheck` and `pnpm test` (200) pass. TC-003 now runs over the built protos.
- **Release-age excludes:** the review on PR #14 asked to remove the four excludes (`@tanstack/query-core`, `@tanstack/react-query`, `lucide-react`, `react-router`). Tried on 2026-11-23: `pnpm install --frozen-lockfile` fails with `ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION` because pnpm verifies the lockfile against the policy too. They stay until 2026-11-27, when all four are older than 7 days. Remove them and re-run the install then.

## WQ-009: AuditService is case-less (2026-11-23)

- **Why:** the built `cases.proto` and `audit.proto` (contracts 002/02, verified) name AuditService ListAuditRecords and GetAuditRecord as case-less, for audit review across cases. Before this, the context interceptor rejected them with FailedPrecondition when no case was open.
- **Change:**
  - `CASE_LESS_METHODS` now holds all four case-less RPCs. Like ListCases and CreateCase, the audit RPCs send an empty `case_id` and `CASE_LESS_PURPOSE`.
  - The mock audit service checks with `caseLess: true` and still requires the auditor role.
  - The Audit route stays behind the case guard (spec 006 scope). The view still filters by the open case through `filter_case_id`.
- **Tests:** the interceptor test pins the four-RPC set. Two new mock transport tests: an auditor with no case open can list audit records, and an analyst with no case open still gets PermissionDenied. `pnpm lint`, `pnpm typecheck` and `pnpm test` (203) pass.
- **e2e mock:** all 30 tests pass. On the first run, TC-005 (`e2e/offline.spec.ts`) failed once in Firefox. It passed in three reruns and in a second full run, so it looks flaky. Watch it.
- **Still open (WQ-009):** the purpose wording on the case-less RPCs.

## Verification: issue 02 (mock mode, 2026-11-23)

- **Developer run, all green:**
  - `pnpm check:fix`, `pnpm lint`, `pnpm typecheck`
  - `pnpm test`: 200 tests
  - `pnpm e2e:mock`: Chromium + Firefox, including the user-menu-hidden check
  - `pnpm build:live` with no `Bayu`/`mock-req` in `dist/`
  - `task ci`
- **Test cases:** TC-001 to TC-009 ticked.
  - TC-001 is a unit test against a mocked oidc-client.
  - TC-003 runs over the vendored drafts.
  - TC-007 runs against the mock gateway's `x-request-id`.
  - The live variants of these three are pending.
- **Issue status stays `built`:** `verified` waits for the merge gate. That means the geosint-contracts register PR (react-router 8.5.2, class-variance-authority 0.7.1, licences), contracts 002/02 and records 001/03 verified, imports switched to `@geosint/contracts` and the generated persona manifest, and the integration test passing.

## Verification: issue 01

- **First run fixes (tests only, no production change):**
  - `src/lib/theme-init.test.ts` and `config/security-headers.test.ts` resolved file paths with `new URL(…, import.meta.url)`, which is not a `file:` URL under jsdom; they now use `resolve(process.cwd(), …)` (Vitest's cwd is the project root).
  - `e2e/offline.spec.ts` (TC-005) hung in Firefox on `waitForLoadState("networkidle")`; it now waits for `document.fonts.ready`, the only lazy loads after the preference switches.
- **Developer run, all green:** `pnpm install`, `pnpm audit`, Playwright Chromium build check, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm e2e` (chromium + firefox), manual dev-server check (no CSP violations, dark first paint, keyboard focus on all selects). TC-005, TC-006, TC-009 ticked; issue set to `Status: verified`.
- **Focus state (developer finding in the manual check):** the select focus showed a detached forest-green outline (2px offset, its own radius). `--ring` is now neutral (light neutral-800, dark neutral-200) and the `theme.css` base layer draws form-control focus on the control's own border (`outline-offset: -1px`); selects gained a `hover:border-muted-foreground` step. Rationale and rule in design-system §5a. Forest focus on dark was the banned "bright green on near-black"; amber is shared with `warning`.
- **Still open:** register rows for the 11 packages listed above (geosint-contracts PR) must merge before this issue's PR. Non-blocking: Vite warns that `import "./config/security-headers"` has no extension (future `configLoader: 'native'` default).

## 2026-11-28: issue 03 (POC 4-view shell trim, 1-click case preset, unified GEOSINT scenario)

- **Shell & routes trimmed:** Removed `/notes`, `/audit`, and `/admin/sources` routes, `RoleGuard`, and the unused `notes`, `audit`, and `admin` placeholder feature directories. `NAV_ITEMS`, the router, and `CommandPalette` now expose only `Map`, `Search`, `Graph`, and `Timeline`, with case opening landing directly on `/cases/:caseId/map`.
- **1-click POC case entry:** `CasePickerPage` derives `effectiveSelectedId` from `cases[0]` and derives `purpose` from `cases.purpose.default` (`id` / `en`) until edited, enabling 1-click entry to `/cases/case-001/map` while still disabling `Open case` if `purpose` is cleared and leaving zero stale Indonesian strings on language switch.
- **Unified GEOSINT fixtures:** `personas.json` and `buildFixtureDb` now build a cohesive Northern Coastal Corridor (`Subang–Patimban`) scenario with `NARRATIVE`, `MEDIA`, `LOCATION` (high and `< 0.5` low confidence), `EVENT`, `PERSON`, `ACCOUNT`, and `DEVICE` (including shared relay `Dummyphone Relay-X1`) entities, `SHARES_CONTENT` / `CO_ACTIVE_WITH` / `PARTICIPATED_IN` links, and overlapping timeline bursts, all marked `isDummy: true` with neutral naming (ADR-0007).
- **Supply chain:** Removed matured `minimumReleaseAgeExclude` entries from `pnpm-workspace.yaml`.
