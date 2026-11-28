# 03 Trim shell to GEOSINT analytical views, 1-click POC case preset, and unified scenario fixtures

Status: verified
Category: enhancement
Spec: 001 · Tasks: T011 · Requirements: FR-004, FR-006, FR-009
Blocked by: geosint-web/001/02
Contract dependencies are soft: builds on the vendored contract protos from 001/02.
Tracker: #15
Assumptions: ASSUMPTION (CQ-001): per-user case membership plus supervisor; ASSUMPTION (WQ-011): `RecordsService.GetSourceModes` drives the header DUMMY indicator.

## Agent Brief

**Category:** enhancement
**Summary:** Focus the application shell on the four satellite-led GEOSINT analytical views (Map, Search, Graph, Timeline), streamline the case picker with a pre-selected case and localized default purpose that opens directly into the Map view, and replace placeholder fixtures with a unified Indonesian GEOSINT scenario.

**Current behavior:**
After issue `001/02`, the shell renders six navigation items (`Search`, `Graph`, `Map`, `Timeline`, `Notes`, `Audit`) plus an `admin/sources` link in the user menu, defaults case opening to `/cases/:caseId/search`, starts the case picker with no case selected and an empty purpose field, and builds minimal persona-only fixtures without `NARRATIVE` or `MEDIA` entities or coastal-corridor spatial coherence. In addition, `pnpm-workspace.yaml` retains `minimumReleaseAgeExclude` entries that matured on 2026-11-27.

**Desired behavior:**
- **Navigation and routes:** Expose only the four GEOSINT views in `NAV_ITEMS` (ordered `Map`, `Search`, `Graph`, `Timeline`), the router (`/cases/:caseId/{map,search,graph,timeline}` with index redirecting to `map`), and the command palette. Remove `/notes`, `/audit`, and `/admin/sources` routes, the `admin/sources` link in `UserMenu`, `RoleGuard`, and the unused `notes`, `audit`, and `admin` placeholder feature folders and locale keys. Navigating to removed sub-paths falls through to `NotFoundView`.
- **1-click POC case entry (still enforcing `No case, no queries`):** `CasePickerPage` pre-selects the first returned open case (`case-001`) when the analyst has not manually picked another, and pre-fills `purpose` with a localized default (`cases.purpose.default` in `id` and `en`) until edited. Clicking `Open case` (or pressing `Enter` on the listbox) opens the case in 1 action and navigates to `/cases/:caseId/map`. Clearing `purpose` to empty/whitespace still disables `Open case`. Switching language before editing `purpose` updates the default purpose cleanly without leftover Indonesian strings.
- **Unified GEOSINT mock scenario (`buildFixtureDb` + `personas.json`):** Seed one cohesive, neutral-named (ADR-0007) Indonesian coastal-corridor scenario (`case-001`: `"Operasi Koridor Pesisir Utara (dummy)"`) tying together:
  - two `NARRATIVE` entities (primary coordinated narrative + secondary land-clearing narrative),
  - four `LOCATION` entities in the Subang–Patimban northern coastal corridor (three high-confidence ≥ 0.84, one low-confidence `0.38` for Spec 004 FR-009 testing),
  - four `EVENT` entities (`EntityType.EVENT` mirrored in `db.geoEvents`: logistics blockade, land clearing, distribution disruption, field gathering) correlated in location and time with the narrative surge,
  - one trigger `MEDIA` post entity with `content_sha256` and `simhash64`,
  - three synthetic actor personas (`PERSON`), six cross-platform `ACCOUNT` entities (`telegram`, `x`) sharing `NARRATIVE` and `MEDIA` content (`SHARES_CONTENT`, `CO_ACTIVE_WITH`, `PARTICIPATED_IN`, `LOCATED_AT`, `OWNS`, `USES_DEVICE`), and `DEVICE` entities (including a shared relay device linking two accounts),
  - rich `timelineEvents` with overlapping activity windows (`20:00–22:00 WIB` / `13:00–15:00 UTC`),
  - pinned entities on `case-001` (`ent-nar-001` plus the three primary accounts) so Map, Graph, and Timeline probes and upcoming views immediately have active seeds.
  Every `SourceRef` keeps `isDummy: true`, every `Entity` and `Relationship` has `confidence` and `sources`, no restricted PII/NIK/phone/plate keys exist, and `buildFixtureDb` stays 100% deterministic.
- **Supply-chain cleanup:** Remove `minimumReleaseAgeExclude` from `pnpm-workspace.yaml` now that all pinned packages are > 7 days old (2026-11-28 > 2026-11-27).

**Key interfaces:**
- `NAV_ITEMS` (`NavItem["id"] = "map" | "search" | "graph" | "timeline"`), `router`, `useCaseActions.openCase`
- `CasePickerPage` preset selection + localized default `purpose`
- `buildFixtureDb(manifest)` (`FixtureDb`), `personas.json` (`EXPECTED_SCHEMA_VERSION = "0.1.0-draft"`)

**Platform rules touched:**
- Mandatory `RequestContext{case_id, purpose}` — no case, no queries (CLAUDE.md §3 rule 3, contracts ADR-0003)
- Every fact carries confidence and source; dummy sources carry `isDummy: true` and show the header `DUMMY` indicator (rule 4)
- Neutral naming: no client/agency or restricted registry names anywhere in code, strings, fixtures, or docs (rule 10, contracts ADR-0007)
- Accessibility & i18n (`id` default + `en`, WCAG AA tokens only, keyboard navigation) (rule 8)

**Assumptions:**
- ASSUMPTION (CQ-001): per-user case membership plus supervisor
- ASSUMPTION (WQ-011): `RecordsService.GetSourceModes` remains registered in `router-transport.ts` to feed `DummyIndicator` in the header even though the admin UI view is removed.

**Acceptance criteria:**
- [ ] TC-004: Sidebar, router, command palette, and user menu expose only `Map`, `Search`, `Graph`, and `Timeline`; `/notes`, `/audit`, and `/admin/sources` are removed
- [ ] TC-006: Switching to English translates both the shell (on `/map`) and the case picker (including the pre-filled default purpose) with zero leftover Indonesian text
- [ ] TC-008: Visiting `Map`, `Search`, `Graph`, and `Timeline` in mock mode loads fixture counts from the unified scenario
- [ ] TC-010: `CasePickerPage` pre-selects `case-001` and pre-fills the localized default purpose so 1 click on `Open case` lands on `/cases/case-001/map`, while clearing purpose disables `Open case`
- [ ] TC-011: `buildFixtureDb` deterministically produces `NARRATIVE`, `LOCATION` (both high and `< 0.5` low confidence), `EVENT`, `MEDIA`, `PERSON`, `ACCOUNT`, and `DEVICE` entities with `isDummy: true` on all sources and zero forbidden PII attribute keys

**Out of scope:**
- Full analytical view implementations (Specs 002, 003, 004, 005)
- Any changes to vendored `.proto` files or `src/gen/**`

## Plan

Do not deviate from this plan. If it looks wrong or incomplete, stop and report.

### 1. Supply-chain config cleanup
- Edit `pnpm-workspace.yaml` (`pnpm-workspace.yaml:5-15`): remove the `minimumReleaseAgeExclude` block entirely while keeping `minimumReleaseAge: 10080` and its supply-chain comment (all nine excluded versions cleared their 7-day maturity window by 2026-11-27).

### 2. Navigation, router, user menu, and dead-view removal
- **Delete** unused out-of-scope UI files:
  - `src/features/notes/notes-view.tsx`
  - `src/features/audit/audit-view.tsx`
  - `src/features/admin/sources-view.tsx`
  - `src/app/guards/role-guard.tsx`
  - `src/app/guards/role-guard.test.tsx`
- **Edit** `src/app/layout/nav-items.ts` (`src/app/layout/nav-items.ts:1-32`):
  - Keep icons `Map as MapIcon`, `Search`, `Share2`, `CalendarRange` from `lucide-react`; remove unused `NotebookPen`, `ShieldCheck`, `hasRole`, and `Role` imports if no item uses `requiredRole` (keep `visibleNavItems(_roles?: readonly Role[]): NavItem[]` or simplify `Sidebar`/`CommandPalette` to use `NAV_ITEMS` directly — keep `visibleNavItems(roles: readonly Role[])` returning `[...NAV_ITEMS]` or use `NAV_ITEMS` directly in `sidebar.tsx` and `command-palette.tsx` and remove `visibleNavItems` if unused; let's export `NAV_ITEMS` ordered `["map", "search", "graph", "timeline"]` and remove `requiredRole` and `visibleNavItems`, updating `sidebar.tsx:8,29` and `command-palette.tsx:5,15,53,65,104` to iterate `NAV_ITEMS` cleanly with zero unused role arguments!).
- **Edit** `src/app/router.tsx` (`src/app/router.tsx:1-66`):
  - Remove imports of `RoleGuard`, `SourcesView`, `AuditView`, `NotesView`.
  - Change `{ index: true, element: <Navigate to="search" replace /> }` (`src/app/router.tsx:39`) to `{ index: true, element: <Navigate to="map" replace /> }`.
  - Keep child routes `map`, `search`, `graph`, `timeline` under `AppLayout`; remove `notes`, `audit`, `admin/sources`.
- **Edit** `src/app/use-case-actions.ts` (`src/app/use-case-actions.ts:15-22`):
  - Change `void navigate(\`/cases/\${c.id}/search\`);` (`line 19`) to `void navigate(\`/cases/\${c.id}/map\`);` so opening or creating a case lands directly on the satellite/geospatial Map view.
- **Edit** `src/app/layout/user-menu.tsx` (`src/app/layout/user-menu.tsx:1-80`):
  - Remove unused `Link` (`react-router`) and `hasRole` (`@/lib/auth/roles`) imports, and remove the `admin/sources` `<Link>` block (`lines 47-55`). Keep role display (`lines 39-41`), `PreferencesPanel`, `switchCase`, and `logout`.

### 3. CasePickerPage 1-click preset & UI states (`geosint-ui` compliant)
- **Edit** `src/features/cases/case-picker-page.tsx` (`src/features/cases/case-picker-page.tsx:16-179`):
  - Keep semantic tokens strictly (`bg-sidebar`, `text-sidebar-foreground`, `bg-background`, `bg-card`, `border-border`, `shadow-elevation-1`, `bg-surface-inset`, `bg-accent`, `text-accent-foreground`, `text-muted-foreground`). All interactive states (rest, `hover:bg-muted`, selected `bg-accent text-accent-foreground`, keyboard `focus-visible` neutral `--ring` from `theme.css`, disabled `Button`, loading pulse skeletons, `ErrorNotice`, empty filter state) remain intact in both dark and light themes.
  - Pre-select first visible case without `useEffect`:
    - Keep `const [selectedId, setSelectedId] = useState<string | null>(null);`
    - Compute `const effectiveSelectedId = selectedId !== null && cases.some((c) => c.id === selectedId) ? selectedId : (cases[0]?.id ?? null);`
    - Compute `const selected = cases.find((c) => c.id === effectiveSelectedId) ?? null;`
    - Use `c.id === effectiveSelectedId` on each option's `aria-selected` and active styling, and compute `const at = cases.findIndex((c) => c.id === effectiveSelectedId);` in `onListKeyDown` so `ArrowDown`/`ArrowUp`/`Enter` work immediately on initial load!
  - Pre-fill localized default purpose without `useEffect` or stale-language state:
    - Replace `const [purpose, setPurpose] = useState("");` with `const [customPurpose, setCustomPurpose] = useState<string | null>(null);` and `const purpose = customPurpose ?? t("cases.purpose.default");`.
    - On `<Textarea>`, `value={purpose}` and `onChange={(e) => setCustomPurpose(e.target.value)}`.
    - When `customPurpose` is `null`, `purpose` equals the current locale's `cases.purpose.default` (non-empty, so `canOpen` is `true` as soon as `cases[0]` loads; switching `id` ↔ `en` updates `purpose` automatically). If the user clears the textarea (`customPurpose = ""` or `"   "`), `purpose.trim() === ""` makes `canOpen` `false` and disables `cases.open`.

### 4. Locales (`id` and `en`)
- **Edit** `src/locales/id/common.json` and `src/locales/en/common.json`:
  - Remove `nav.notes`, `nav.audit`, `nav.sourceModes`, `views.notes`, `views.audit`, `views.sources`.
  - Add `cases.purpose.default`:
    - `id`: `"Pemantauan korelasi narasi, kejadian lapangan, dan citra satelit (dummy)"`
    - `en`: `"Monitoring narrative, field event, and satellite imagery correlation (dummy)"`
  - Update `app.tagline` to reflect GEOSINT workstation clearly in neutral terms:
    - `id`: `"Workstation analisis geospasial dan korelasi sumber terbuka"`
    - `en`: `"Geospatial and open-source correlation workstation"`
  - Verify no word in `build.ts` case titles (`"Operasi Koridor Pesisir Utara (dummy)"`, `"Pemantauan Alur Logistik Kepulauan Timur (dummy)"`, `"Arsip Pemantauan 2025 (dummy)"`) matches any translated value in `id/common.json` where `id[k] !== en[k]` (preserves `e2e/i18n.spec.ts` `leftoverIndonesian` invariant).

### 5. Unified Indonesian GEOSINT scenario fixtures
- **Edit** `src/mocks/fixtures/personas.json`:
  - Keep `schema_version: "0.1.0-draft"` and IDs `persona-a`, `persona-b`, `persona-c`, relocating `photo_gps` and handles into the unified Northern Coastal Corridor (`Subang–Patimban`, West Java) scenario with overlapping evening posting hours (`[13, 14, 20, 21]`):
    - `persona-a`: `"Bayu Wicaksono Adiputra Dummy"`, `@bayu_pesisir_dummy` / `bayu.pesisir.dummy`, `DP-7` (`DUMMY-SN-0001`), `posting_hours: [7, 13, 20, 21]`, `photo_gps: [{ "lat": -6.2455, "lon": 107.9042 }]`
    - `persona-b`: `"Sekar Ayu Kusumawardhani Dummy"`, `@sekar_pantura_dummy` / `sekar.pantura.dummy`, `DP-8` (`DUMMY-SN-0002`), `posting_hours: [8, 14, 20, 21]`, `photo_gps: [{ "lat": -6.2565, "lon": 107.9335 }]`
    - `persona-c`: `"Muhammad Rizky Firmansyah Dummy"`, `@rizky_koridor_dummy` / `rizky.koridor.dummy`, `DP-9` (`DUMMY-SN-0003`), `posting_hours: [6, 13, 20, 22]`, `photo_gps: [{ "lat": -6.2875, "lon": 107.8625 }]`
- **Edit** `src/mocks/fixtures/build.ts`:
  - Keep `FIXTURE_BASE_MS = Date.UTC(2026, 10, 1)`, deterministic helpers (no `Date.now`, no `Math.random`), `isDummy: true` on every `SourceRef`, and zero forbidden PII keys.
  - Cases:
    - `case-001`: `"Operasi Koridor Pesisir Utara (dummy)"` (OPEN, owner `mock-user`)
    - `case-002`: `"Pemantauan Alur Logistik Kepulauan Timur (dummy)"` (OPEN, owner `mock-user`)
    - `case-003`: `"Arsip Pemantauan 2025 (dummy)"` (CLOSED, owner `other-user`, preserves supervisor visibility tests in `router-transport.test.ts`)
  - Entities & relationships in `buildFixtureDb`:
    - Persona `PERSON`, `ACCOUNT` (`telegram`, `x`), `DEVICE`, plus shared relay `DEVICE` (`ent-device-shared-01`, `"Dummyphone Relay-X1"`, `DUMMY-SN-0099`) linked via `USES_DEVICE` from both `ent-persona-a-acct-telegram` and `ent-persona-b-acct-telegram` (enables multi-hop `ShortestPath` in Spec 003!).
    - Two `NARRATIVE` entities:
      - `ent-nar-001`: `"Narasi Gangguan Logistik Koridor Pesisir Utara (dummy)"` (`ConfidenceMethod.MODEL`, score `0.89`, `attrs: { lang: "id", simhash64: "a4f19c02e81b77d0" }`, `sources: [source("intel.narrative", "ent-nar-001")]`)
      - `ent-nar-002`: `"Narasi Pembukaan Lahan Dermaga Timur (dummy)"` (`ConfidenceMethod.STATISTICAL`, score `0.78`, `attrs: { lang: "id", simhash64: "b7d20e44c91a33f1" }`, `sources: [source("intel.narrative", "ent-nar-002")]`)
    - One trigger `MEDIA` entity:
      - `ent-media-001`: `"Unggahan Seruan Blokade Koridor Pesisir (dummy)"` (`ConfidenceMethod.RULE`, score `0.91`, `attrs: { kind: "post", lang: "id", content_sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", simhash64: "a4f19c02e81b77d0" }`)
    - Four corridor `LOCATION` entities (in addition to persona photo locations):
      - `ent-loc-dermaga`: `"Zona Dermaga Koridor Pesisir Utara"` (`-6.245, 107.905`, score `0.92`)
      - `ent-loc-simpang`: `"Simpang Distribusi Jalur Pantura"` (`-6.288, 107.862`, score `0.86`)
      - `ent-loc-tambak`: `"Sektor Tambak Timur Pesisir"` (`-6.256, 107.934`, score `0.84`)
      - `ent-loc-relai-est`: `"Titik Relai Sinyal Barat (estimasi)"` (`-6.221, 107.815`, score `0.38`, `ConfidenceMethod.STATISTICAL` — low-confidence `< 0.5`)
    - Four `EVENT` entities (`ent-event-1`..`ent-event-4`) mirrored in `db.geoEvents`:
      - `ent-event-1`: `"Blokade Akses Logistik Dermaga Utara (dummy)"` (`protest`, `-6.2465, 107.9035`, `at(36)`, connector `"gdelt"`)
      - `ent-event-2`: `"Pembukaan Lahan Sektor Tambak Timur (dummy)"` (`land_clearing`, `-6.256, 107.934`, `at(28)`, connector `"sentinel2"`)
      - `ent-event-3`: `"Hambatan Distribusi Simpang Pantura (dummy)"` (`disruption`, `-6.288, 107.862`, `at(40)`, connector `"gdelt"`)
      - `ent-event-4`: `"Konsolidasi Lapangan Koridor Barat (dummy)"` (`gathering`, `-6.269, 107.881`, `at(44)`, connector `"gdelt"`)
    - Coordinated `relationships`:
      - Every persona's `telegram` and `x` account links via `SHARES_CONTENT` to `ent-nar-001` and `ent-media-001`; `persona-b` accounts also link via `SHARES_CONTENT` to `ent-nar-002`.
      - `CO_ACTIVE_WITH` links between `ent-persona-a-acct-telegram`, `ent-persona-b-acct-telegram`, and `ent-persona-c-acct-telegram`.
      - `PARTICIPATED_IN` links from `ent-persona-c-person` to `ent-event-1` and from `ent-nar-001` (`MENTIONS`) to `ent-loc-dermaga` and `ent-event-1`.
    - `pins` on `case-001`: `["ent-nar-001", "ent-persona-a-acct-telegram", "ent-persona-b-acct-telegram", "ent-persona-c-acct-telegram"]`.
    - `timelineEvents`: coordinated bursts around `at(32)`..`at(36)` across all four pinned entities so timeline overlap and probe queries show multi-entity activity.

### 6. Test updates (`test-writer` scope)
- **Edit** `src/test/render-app.tsx`:
  - Remove `RoleGuard`, `notes`, and `audit` routes from `shellRoutes()`; add `{ index: true, element: <Navigate to="map" replace /> }` and order `map`, `search`, `graph`, `timeline`.
- **Edit** `src/app/layout/sidebar.test.tsx`:
  - Replace Audit role tests with **TC-004**: `it("TC-004 exposes only the four GEOSINT views (Map, Search, Link chart, Timeline) in the sidebar", ...)` asserting exact nav links `[id.nav.map, id.nav.search, id.nav.graph, id.nav.timeline]` and absence of Notes/Audit; update active-page and collapse tests.
- **Edit** `src/app/layout/command-palette.test.tsx`:
  - Update initial route `/cases/case-001/map`, navigation order (`Map` first, `ArrowDown` + `Enter` goes to `/cases/case-001/search`), case title `"Operasi Koridor Pesisir Utara (dummy)"`, and replace the Audit role tests with asserting that navigation commands match `[id.nav.map, id.nav.search, id.nav.graph, id.nav.timeline]`.
- **Edit** `src/app/use-case-actions.test.tsx`:
  - Update `CASE_ONE` title and assert `openCase` navigates to `/cases/case-002/map`.
- **Edit** `src/features/cases/case-picker-page.test.tsx`:
  - Update `ROUTES` to `{ path: "/cases/:caseId/map", element: <p data-testid="route-map">map</p> }` and updated case titles.
  - Add **TC-010**: `it("TC-010 pre-selects the first open case and default purpose for 1-click entry to Map, and disables Open when purpose is cleared", ...)`.
  - Update keyboard arrow selection and `CreateCase` navigation assertions (`/cases/case-100/map`).
- **Edit** `src/mocks/fixtures/fixtures.test.ts`:
  - Add **TC-011**: `it("TC-011 builds the unified GEOSINT scenario with narrative, event, media, location (high and low confidence), person, account and device entities", ...)`.
- **Edit** `src/mocks/router-transport.test.ts`:
  - Keep all transport/interceptor/gateway tests passing against the updated fixture DB (`SearchEntities` query `"BAYU"` still matches `Bayu Wicaksono Adiputra Dummy` and `@bayu_pesisir_dummy`).
- **Edit** `e2e/helpers.ts`, `e2e/shell.spec.ts`, `e2e/i18n.spec.ts`:
  - `e2e/helpers.ts`: update `CASE_ONE_TITLE = "Operasi Koridor Pesisir Utara (dummy)"`, `PROBE_VIEWS = ["nav.map", "nav.search", "nav.graph", "nav.timeline"]`, and `pickCase` (1-click open when using default purpose, or `fill(purpose)` when custom purpose passed; asserts `/\/cases\/case-001\/map$/`).
  - `e2e/shell.spec.ts`: update **TC-004** (`TC-004 only the four GEOSINT views appear in navigation and removed routes show not-found`), header default purpose check, `Ctrl+K` navigation check (from `/map`, typing `id["nav.graph"]` navigates to `/cases/case-001/graph`), and `TC-008` `visitProbeViews`.
  - `e2e/i18n.spec.ts`: update `SHELL_KEYS` (`views.map.title`, `views.map.description`, remove `nav.notes`) and verify **TC-006** passes when switching language on `/map` and returning to `/cases` (where default purpose translates cleanly to English).

### 7. Working docs to update in the build step
- `docs/specs/001-app-shell-mock-api/tasks.md` (`T011` → `[x]`)
- `docs/specs/001-app-shell-mock-api/checklists/requirements.md`
- `docs/specs/001-app-shell-mock-api/implementation-log.md` (append `001/03` entry)
- `docs/specs/001-app-shell-mock-api/issues/03-poc-shell-and-scenario.md` (`Status: verified`)
- `docs/project-state.md` and `CLAUDE.md` §10
- `CHANGELOG.md`

### 8. Verification commands & commit message
- Commands (`CLAUDE.md` §5):
  - `pnpm install --frozen-lockfile`
  - `pnpm lint`
  - `pnpm typecheck`
  - `pnpm test`
  - `pnpm build`
  - `pnpm e2e:mock`
- Visual review (`geosint-ui` + `playwright-cli`): 1920×1080 and 1366×768 screenshots of `/cases` and `/cases/case-001/map` in dark and light themes (`id` and `en`).
- Conventional Commit message:
  `feat(shell): focus nav on core GEOSINT views and seed unified POC scenario`

## Comments
> *This was generated by AI during triage.*
Triage 2026-11-28: created for the satellite-led GEOSINT POC scope alignment; gate passes.
