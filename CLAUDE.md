# CLAUDE.md: geosint-web

Guide for **anyone working in this repo, human or AI agent**. Read it fully before changing anything.

## 1. What this repo is

- The **analyst interface** of GEOSINT:
  - entity search and detail
  - link chart (i2/Maltego style)
  - map with satellite layer, heatmaps and events
  - timeline
  - case files and evidence export
  - audit view
- The client benchmarks against Palantir Gotham, IBM i2 and Maltego, so **this UI is what they judge**.
- **Zone:** analysis (air-gapped). **Language:** TypeScript (React).
- **Platform decisions:** `../geosint-contracts/docs/platform/GEOSINT Pre-Contract Build Plan.html` ("Moves") and `../geosint-contracts/docs/adr/`.
- **Workspace layout:** repos are expected to be cloned side by side (`../geosint-*`). If the HTML plan isn't available, the ADRs in `geosint-contracts/docs/adr/` are canonical.

## 2. Scope

### In scope
- The SPA: routes, views, components, design system, i18n
- Connect transport, interceptors (auth, case context), error mapping
- Mock API (Connect router transport) and fixtures
- Static build and its CSP/security headers config

### Out of scope (and who owns it)
| Not here | Owner |
|---|---|
| Any backend logic, auth enforcement, audit | geosint-core (gateway) |
| Tile generation, analytics | geosint-intel |
| Basemap PMTiles build, nginx image, Keycloak realm | geosint-deploy |
| `.proto` changes | geosint-contracts |
| Direct calls to services other than the gateway | **not allowed** |

Need something out of scope? **Stop.** Add a row to `docs/questions.md`.

## 3. Hard rules (break only with a new ADR)

1. **Only the gateway is called, except the temporary OSM basemap POC exception in ADR-0004.** CSP enforces the allowlist.
2. **Everything is self-hosted, except temporary public OSM raster tiles for the map POC (ADR-0004).** Fonts, icons, glyphs and sprites stay local; no other CDN or map provider is permitted without a new ADR. OSM tiles are online-only and disclose viewed tile coordinates to OSMF.
3. **No case, no queries.** Every request carries `ctx.case_id` and `purpose` via the interceptor (contracts ADR-0003).
4. **Every fact shows confidence and source. Dummy data shows a DUMMY badge.**
5. **Stylometry and face results are labelled "indicator".** Merges always need a reason.
6. **No PII or record values in console logs or telemetry.**
7. **Mocks stay typed against contracts.** A contract bump must compile the mocks.
8. **Accessibility:** keyboard navigable, WCAG AA contrast, i18n for every string (id default, en).
9. **Markdown and user content render sanitized.** No raw HTML.
10. **Neutral naming** (contracts ADR-0007).
    Versions meet `../geosint-contracts/docs/versions.md` (contracts ADR-0008): Node ≥ 26.13.1, pnpm ≥ 11.28.8, React ≥ 19.2.9.
    Every new dependency is licence-checked and bundled offline.

## 4. Stack

| Concern | Choice |
|---|---|
| Runtime / pkg | Node ≥ 26.13.1 LTS, pnpm ≥ 11.28.8 |
| Framework | React ≥ 19.2.9 + TypeScript (strict), Vite (SPA) |
| Routing / data | React Router, TanStack Query + Connect-Query, Zustand |
| Transport | @connectrpc/connect-web (+ router transport for mocks) |
| UI | shadcn/ui (Radix + Tailwind 4), lucide icons (bundled); tokens in `src/styles/theme.css` |
| Fonts | IBM Plex Sans (variable) + Plex Sans Condensed + Plex Mono, self-hosted (`@fontsource`) |
| Graph | Cytoscape.js (+ fcose) |
| Map | MapLibre GL JS + deck.gl, temporary public OSM raster basemap (ADR-0004) |
| Charts | Apache ECharts |
| Auth | oidc-client-ts (Keycloak PKCE) |
| Lint/format/hooks | Biome 2.6 (Tailwind token rules), husky + lint-staged, commitlint, `.editorconfig` |
| Tests | Vitest + Testing Library, Playwright |
| Tasks / toolchain | pnpm scripts, wrapped by go-task; mise |

## 5. Commands

`dev:live` arrives with the transport in 001/02.

```bash
task setup            # mise (Node) + pnpm install
pnpm dev              # dev server, mock API (VITE_API_MODE=mock)
pnpm dev:live         # dev server against local gateway
pnpm lint             # biome check (works now; hooks run it on commit/push)
pnpm format           # biome format --write
pnpm typecheck        # tsc --noEmit
pnpm test             # vitest
pnpm e2e              # playwright (mock + live projects)
pnpm build            # static build (dist/)
task ci               # lint + typecheck + test + build + e2e(mock)
```

## 6. Repo layout (target)

```
src/
  app/ (routes, layout, providers)   features/{search,entity,graph,map,timeline,cases,audit,admin}/
  components/ (shared UI, ConfidenceBadge, SourceList, DummyBadge)   styles/ (theme.css tokens, fonts.css)
  lib/ (transport, interceptors, auth, i18n, selection-bus)
  mocks/ (router transports, fixtures/)
public/assets/ (fonts, icons, glyphs, sprites)   e2e/
biome.json  vite.config.ts  tsconfig.json  package.json  Taskfile.yml  mise.toml  CHANGELOG.md
```
Details: [docs/architecture.md](docs/architecture.md).

## 7. Workflow (humans and agents follow the same steps)

**Pick your path** (same rules, same Definition of Done):
- **Claude Code:** `/triage <spec>`, then `/feature-flow <spec> <issue NN>` (`.claude/skills/`, `.claude/agents/`).
- **Other AI tools:** [AGENTS.md](AGENTS.md), then the `.agents/agents/` roles and `.agents/skills/` guides (model names are placeholders).
- **No AI:** [docs/workflow.md](docs/workflow.md) section 2 (manual path, step by step to DoD).

**Analysis gate:** no code for an issue unless its file `docs/specs/<nnn>-*/issues/NN-*.md` says `Status: ready-for-agent`.
Code-health checks once code exists: `/thermo-nuclear-code-quality-review`, `/improve-codebase-architecture`.

1. **Find the spec** in `docs/specs/<nnn>-<name>/`. No spec, no code.
2. **Read** `spec.md` → `plan.md` → `tasks.md` → `checklists/`.
3. **Work the tasks in order.** Mark `[~]` while in progress and `[x]` when done. Tick the checklists.
4. **Build it in mock mode first**, then verify live when the backend exists. **UI work follows the `geosint-ui` skill** (tokens only, depth, light + dark screenshots).
5. **Log** to `implementation-log.md`. Create it on first use. Problems or bugs become an issue file in the spec's `issues/` folder.
6. **Unknown?** Add a row to `docs/questions.md`. **Never guess.** Stop if blocked.
7. **Real decision?** Write an ADR in `docs/adr/`.
8. **Finish:**
   - Run `pnpm lint && pnpm typecheck && pnpm test`, plus e2e for affected flows.
   - Attach a screenshot to the PR.
   - Update `CHANGELOG.md`, `docs/project-state.md`, and section 10 below.
9. **Stay in scope.**

Commits use Conventional Commits (`feat(map): satellite date slider`). One issue per PR into `development` (branch `<type>/<spec>-<NN>-<slug>`, `Closes #N`); the spec is the milestone. See [docs/workflow.md](docs/workflow.md) section 5.

## 8. Docs index

| Doc | Purpose |
|---|---|
| [README.md](README.md) | Code guide |
| [docs/project-state.md](docs/project-state.md) | Context, role, status |
| [docs/architecture.md](docs/architecture.md) | Layers, state, offline rules |
| [docs/design/design-system.md](docs/design/design-system.md) | Palette (tone-fixed), semantic tokens, fonts, light/dark, enforcement |
| [docs/checklists.md](docs/checklists.md) | DoD, PR, release, demo readiness |
| [docs/questions.md](docs/questions.md) | Open questions (WQ-…) |
| [docs/workflow.md](docs/workflow.md) | Spec → issue → DoD, for Claude Code, other AI tools and no-AI |
| [docs/adr/](docs/adr/README.md) | Repo ADRs + platform links |
| [Version register](../geosint-contracts/docs/versions.md) | Patched-LTS floors |
| [API surface](../geosint-contracts/docs/api-surface.md) | **Every RPC, Kafka topic and gateway route between repos** (who serves, who calls, draft protos) |

### Specs
| # | Spec | Status |
|---|---|---|
| 001 | [App shell, auth, case context, mock API](docs/specs/001-app-shell-mock-api/spec.md) | Verified in mock mode (01, 02, 03) |
| 002 | [Entity search + detail](docs/specs/002-entity-search-detail/spec.md) | Verified in mock mode (01 active; 02 `wontfix` for POC) |
| 003 | [Link chart](docs/specs/003-link-chart/spec.md) | Verified in mock mode (01, 02) |
| 004 | [Map + satellite layer](docs/specs/004-map-satellite-layer/spec.md) | Verified in mock mode (01, 02, 03; temporary OSM tiles) |
| 005 | [Timeline view](docs/specs/005-timeline-view/spec.md) | Verified in mock mode (01) |
| 006 | [Case files + audit view](docs/specs/006-case-files-audit-view/spec.md) | Out of scope for POC (`wontfix`) |
| 007 | [Seven-layer tactical GEOSINT & removal of anonymous profiling](docs/specs/007-tactical-geosint-layers/spec.md) | Verified in mock mode (01, 02; live rasters checked) |

## 9. Related repos

| Repo | Relationship |
|---|---|
| `../geosint-contracts` | TS clients (pinned) and mock typing |
| `../geosint-core` | Gateway, the only API we call |
| `../geosint-intel` | Tiles (via gateway), geo and intel RPC results |
| `../geosint-records` | Persona manifest used for mock fixtures (no record data in fixtures beyond dummy) |
| `../geosint-deploy` | nginx image, CSP headers, basemap, Keycloak client config |

## 10. Last update

- **Date:** 2026-12-01
- **Last change:** Delivered Spec `007/02`: remote-sensing rasters now render in MapLibre above OSM and below tactical overlays; sensor modes, optical presets, acquisition scenes, visibility, and opacity synchronize without rebuilding the map. Mock SAR/UAV scenes now use decodable local PNGs. The focused map test (7 tests), typecheck, targeted Biome checks, and live browser checks passed.
- **Earlier 2026-12-01:** Added a temporary public OSM raster basemap to the MapLibre map without replacing the existing overlays. ADR-0004 records the online-only POC exception; CSP permits only `tile.openstreetmap.org`, and cross-origin Referer is limited to the app origin. OSM receives requested tile coordinates, so use demo locations only. `pnpm lint`, `pnpm typecheck`, `pnpm test` (224 tests), and `pnpm e2e:mock` (30 tests across Chromium + Firefox, OSM intercepted) pass; one live tile request returned HTTP 200.
- **Earlier 2026-12-01:** Delivered and verified Spec `007/01` — added all 7 GEOSINT tactical & strategic layers (`1a–7b`), replaced the left sidebar with a unified Command-Room Top Bar (`TopNav` inside `AppHeader`), and removed anonymous social-media deep profiling (`personas.json`, `@handle` accounts, `HourOfWeekGrid`). `pnpm lint`, `pnpm typecheck`, `pnpm test` (224 tests), `pnpm build`, and `pnpm e2e:mock` (30 tests across Chromium + Firefox) all green.
- **Earlier 2026-11-28:** Delivered and verified all 7 satellite-led GEOSINT POC issues (`001/03`, `002/01`, `004/01`, `004/02`, `005/01`, `003/01`, `003/02`) in mock mode; `pnpm lint`, `pnpm typecheck`, `pnpm test` (223 tests), `pnpm build`, and `pnpm e2e:mock` (30 tests across Chromium + Firefox, zero external requests) all green.
- **Earlier 2026-11-28:** Triage aligned to satellite-led GEOSINT POC scope: `002/02`, `006/01`, `006/02` set to `wontfix` (`docs/out-of-scope/`).
- **Earlier 2026-11-23:** 001/02 PR review follow-ups: protos re-vendored from the built contracts (contracts 002/02 verified; ADR-0010 time-range renames, no mock impact); AuditService made case-less (WQ-009); Testing Library async timeout raised to 3 s (flaky role-guard test); `@bufbuild/protobuf` licence corrected. Release-age excludes kept: removing them fails `pnpm install --frozen-lockfile` until 2026-11-27.
- **Earlier 2026-11-23:** 001/02 built (not verified): Keycloak auth, case picker and guard, Connect interceptors, typed mock API for nine services, app layout with Ctrl+K palette; preferences cleanup (option lists, shared Select, density, favicon).
- **Earlier 2026-11-23:** 001/01 verified: Vite/React scaffold, pinned deps, theme wiring, id/en i18n, CSP headers; lint, typecheck, unit tests and e2e (chromium + firefox) green; TC-005, TC-006, TC-009 pass.
- **Earlier 2026-11-22:** docs scaffold: CLAUDE.md, README, project-state, architecture, checklists, questions, ADRs 0001–0003, specs 001–006.
- **Also 2026-11-22:** agents + skills added (`.claude/`, tool-neutral `.agents/` + `AGENTS.md`), `docs/workflow.md`; plan moved to `geosint-contracts/docs/platform/`.
- **Currently working on:** POC map with a temporary public OSM raster basemap (004/03 verified); use demo locations only because tile coordinates are sent to OSM.
- **Next step:** Google Maps is a future provider decision; review API credentials, billing, privacy and CSP in a separate ADR before integrating it.
- **Blocked by:** none for mock POC.
