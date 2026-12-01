# geosint-web

The analyst interface of the GEOSINT platform, used for searching entities, exploring networks on an i2/Maltego-style link chart, mapping narrative hotspots over satellite imagery, reading timelines, and managing cases with signed evidence export. The POC map temporarily uses public OpenStreetMap raster tiles; application APIs still go through the core gateway. A mock API generated from the contracts lets it work before the backend exists.

> **Status:** docs scaffold only. Code lands with specs 001–006. Items marked *(planned)* don't exist yet.

## Table of contents
- [Project structure](#project-structure)
- [Technology stack](#technology-stack)
- [Requirements](#requirements)
- [Getting started](#getting-started)
- [Available scripts](#available-scripts)
- [Versioning](#versioning)
- [Testing strategy](#testing-strategy)
- [Logging](#logging)
- [Linting and formatting](#linting-and-formatting)
- [Customizing configuration](#customizing-configuration)
- [Documentation](#documentation)
- [License](#license)

## Project structure
```
geosint-web/
├── src/
│   ├── app/                 # routes, layout, providers (planned)
│   ├── features/            # search, entity, graph, map, timeline, cases, audit, admin
│   ├── components/          # shared UI (ConfidenceBadge, SourceList, DummyBadge, ...)
│   ├── lib/                 # transport, interceptors, auth, i18n, selection bus
│   └── mocks/               # Connect router transports + fixtures
├── public/assets/           # self-hosted fonts, icons, glyphs, sprites
├── e2e/                     # Playwright
├── biome.json  vite.config.ts  tsconfig.json  package.json   (planned)
├── Taskfile.yml  mise.toml  CHANGELOG.md                      (planned)
├── CLAUDE.md
└── docs/
```

## Technology stack
| Concern | Technology |
|---|---|
| Runtime / package manager | [Node.js](https://nodejs.org) LTS, [pnpm](https://pnpm.io) |
| Framework / build | [React](https://react.dev), [TypeScript](https://www.typescriptlang.org), [Vite](https://vite.dev) |
| Routing / server state | [React Router](https://reactrouter.com), [TanStack Query](https://tanstack.com/query), [Connect-Query](https://github.com/connectrpc/connect-query-es), [Zustand](https://zustand.docs.pmnd.rs) |
| API transport | [Connect for Web](https://connectrpc.com/docs/web/getting-started) |
| UI kit | [shadcn/ui](https://ui.shadcn.com), [Radix](https://www.radix-ui.com), [Tailwind CSS](https://tailwindcss.com), [lucide](https://lucide.dev) |
| Graph | [Cytoscape.js](https://js.cytoscape.org) |
| Map | [MapLibre GL JS](https://maplibre.org), [deck.gl](https://deck.gl), temporary public OSM raster tiles for the POC; [PMTiles](https://docs.protomaps.com/pmtiles/) remains the offline option |
| Charts | [Apache ECharts](https://echarts.apache.org) |
| Auth | [oidc-client-ts](https://github.com/authts/oidc-client-ts) (Keycloak) |
| Lint/format | [Biome](https://biomejs.dev) |
| Tests | [Vitest](https://vitest.dev), [Testing Library](https://testing-library.com), [Playwright](https://playwright.dev) |

## Requirements
Floors from the [platform version register](../geosint-contracts/docs/versions.md) (latest security-patched LTS, checked 2026-11-22):

| Tool | Floor (≥) | Note |
|---|---|---|
| Node.js | **26.13.1** (Active LTS) | Nov 2026 security release. Node 22/24 not used. |
| pnpm | **11.28.8** | Fixes CVE-2026-130756 and CVE-2026-82392 |
| React | **19.2.9** | Patched for CVE-2026-126187 |
| TypeScript | **7.0.2** | Go-native compiler. Tools needing the compiler API pin 6.0.x until 7.1 |`n| Vite | **8.3.8** | Fixes critical dev-server RCE GHSA-p4f5-76q4-ffq7. Dev server binds to localhost |`n| MapLibre GL JS / deck.gl / Cytoscape.js | **6.19.0** / **9.4.1** / **3.35.0** | |`n| Chromium (Playwright) | **158.0.8127.36** | |
| mise / go-task | **2026.11.12** / **3.54.0** | Tooling |

## Getting started
```bash
git clone <git-server>/geosint/geosint-web.git
cd geosint-web

mise install          # pinned Node
task setup            # pnpm install (from the internal registry mirror)

pnpm dev              # http://127.0.0.1:5173 with the MOCK API (no backend needed)

# Against a local backend (core gateway + Keycloak via geosint-deploy):
task -d ../geosint-deploy up:analysis
pnpm dev:live
```
Environment variables are documented in `.env.example`: `VITE_API_MODE`, `VITE_GATEWAY_URL`, `VITE_OIDC_AUTHORITY`, `VITE_OIDC_CLIENT_ID`, `VITE_MOCK_ROLES`.

In mock mode the user's roles come from `?mockRoles=auditor,admin` in the URL, else `VITE_MOCK_ROLES`, else `analyst`.

## Available scripts
| Script | Description |
|---|---|
| `pnpm dev` | Dev server with the mock API |
| `pnpm dev:live` | Dev server against `VITE_GATEWAY_URL` (`--mode live`) |
| `pnpm build:live` | Static build for a live gateway; the live build must use `--mode live` |
| `pnpm gen:contracts` | Vendor contract protos from `../geosint-contracts` and generate TS into `src/gen` (temporary) |
| `pnpm e2e:mock` | Playwright against the mock API (chromium + firefox) |
| `pnpm e2e:live` | Playwright live project (needs a gateway and `GEOSINT_LIVE`) |
| `pnpm lint` | `biome check` (lint + format check + import sorting) |
| `pnpm format` | `biome format --write` |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm test` | Vitest unit and component tests |
| `pnpm e2e` | Playwright (mock and live projects, external-request assertion) |
| `pnpm build` | Production static build into `dist/` |
| `pnpm preview` | Serve the production build locally |
| `task setup` / `task ci` | Toolchain + install / full CI pipeline |

## Versioning
- [SemVer](https://semver.org); [Conventional Commits](https://www.conventionalcommits.org) with a scope from `commitlint.config.mjs` (e.g. `feat(map): satellite date slider`), enforced by the `commit-msg` hook.
- The contracts dependency (`@geosint/contracts`) is pinned. Bumps go in a dedicated PR, and the mocks must compile.
- Static asset versions (basemap, fonts, glyphs) are recorded in the CHANGELOG.

## Testing strategy
| Level | Scope | Tooling |
|---|---|---|
| Unit | Interceptors (ctx injection), stores, formatters | Vitest |
| Component | ConfidenceBadge, SourceList, dialogs (merge reason) | Vitest + Testing Library |
| E2E (mock) | Scenario A and B walkthroughs | Playwright |
| E2E (live) | Same flows against the demo stack | Playwright (live project) |
| Security | CSP allowlist, OSM-only map tile exception, sanitized markdown | Playwright network assertions with OSM tile interception |
| Performance | Link chart 2k/5k harness, map interaction | Perf harness pages |

## Logging
- Production builds strip debug logs. Errors show user-friendly messages with the gateway `request_id` for support.
- **Never logged:** entity attributes, record values, tokens.
- No third-party telemetry.

## Linting and formatting
| Language | Tool | Script |
|---|---|---|
| TypeScript / TSX / JSON / CSS | Biome 2.6 (`biome.json`, incl. Tailwind design-token rules) | `pnpm lint`, `pnpm format`, `pnpm check:fix` |
| Commit messages | commitlint (Conventional Commits, repo scopes in `commitlint.config.mjs`) | runs in the `commit-msg` hook |
| Editors | `.editorconfig` (LF, UTF-8, 2 spaces) | honoured by VS Code (EditorConfig extension) and Zed |

**Git hooks (husky, installed by `pnpm install`):** `pre-commit` runs Biome on staged files (lint-staged); `commit-msg` runs commitlint; `pre-push` runs `biome ci` plus typecheck and tests once they exist. Don't bypass them with `--no-verify`.

**Design system:** tokens in `src/styles/theme.css`, rules in [docs/design/design-system.md](docs/design/design-system.md). UI work follows the `geosint-ui` skill.

**VS Code** (`.vscode/settings.json`; extension `biomejs.biome`):
```json
{
  "editor.defaultFormatter": "biomejs.biome",
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.biome": "explicit",
    "source.organizeImports.biome": "explicit"
  },
  "typescript.tsdk": "node_modules/typescript/lib"
}
```

**Zed** (`.zed/settings.json`; Biome extension installed):
```json
{
  "formatter": { "language_server": { "name": "biome" } },
  "code_actions_on_format": {
    "source.fixAll.biome": true,
    "source.organizeImports.biome": true
  },
  "format_on_save": "on"
}
```

## Customizing configuration
| Area | File | Docs |
|---|---|---|
| Lint and format rules | `biome.json` | [Biome configuration](https://biomejs.dev/reference/configuration/) |
| Build, dev server, proxy | `vite.config.ts` | [Vite config](https://vite.dev/config/) |
| TypeScript | `tsconfig.json` | [TSConfig reference](https://www.typescriptlang.org/tsconfig/) |
| Theme and tokens | `tailwind` config / CSS variables | [Tailwind](https://tailwindcss.com/docs/theme), [shadcn theming](https://ui.shadcn.com/docs/theming) |
| Components | `components.json` | [shadcn/ui CLI](https://ui.shadcn.com/docs/cli) |
| Map styles and basemap | `src/features/map/style.json` | [MapLibre style spec](https://maplibre.org/maplibre-style-spec/), [PMTiles](https://docs.protomaps.com/pmtiles/maplibre) |
| Graph styles | `src/features/graph/style.ts` | [Cytoscape styling](https://js.cytoscape.org/#style) |
| Unit tests | `vitest.config.ts` | [Vitest config](https://vitest.dev/config/) |
| E2E tests | `playwright.config.ts` | [Playwright config](https://playwright.dev/docs/test-configuration) |
| Toolchain | `mise.toml`, `Taskfile.yml` | [mise](https://mise.jdx.dev/configuration.html), [Taskfile](https://taskfile.dev/usage/) |

## Documentation
- [CLAUDE.md](CLAUDE.md) · [docs/project-state.md](docs/project-state.md) · [docs/architecture.md](docs/architecture.md)
- [docs/adr/](docs/adr/README.md) · [docs/specs/](docs/specs/) · [docs/questions.md](docs/questions.md)

## License
**Proprietary. All rights reserved.** Use is governed by the client contract. Basemap data © OpenStreetMap contributors (ODbL), shown in the map attribution.
