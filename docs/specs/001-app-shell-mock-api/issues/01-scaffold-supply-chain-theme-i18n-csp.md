# 01 Scaffold with supply-chain rules, version pins, theme, i18n and CSP

Status: verified
Category: enhancement
Spec: 001 · Tasks: T001, T002, T007, T008 · Requirements: FR-001, FR-002, FR-007, FR-008
Blocked by: –
Tracker: #1
Assumptions: ASSUMPTION (WQ-003): latest Chromium/Firefox ESR, ≥ 1920×1080 (client to confirm)

## Agent Brief
**Summary:** Create the SPA foundation: pinned toolchain and libraries with supply-chain protection, the command-room design system, Indonesian/English i18n, and a strict CSP that keeps the app offline-only.

**Current behavior:**
Pre-task done (2026-11-22): `package.json` with pinned Biome 2.6.7, husky 9.1.7, lint-staged 17.6.0, commitlint 21.2.4; `pnpm-workspace.yaml` (7-day release age); `biome.json` (incl. Tailwind token rules); husky hooks (pre-commit, commit-msg, pre-push); `commitlint.config.mjs` (scopes); `.editorconfig`; design tokens `src/styles/theme.css` and `src/styles/fonts.css` ([design system](../../../design/design-system.md)); `geosint-ui` and `frontend-design` skills. No app code yet.

**Desired behavior:**
- **Toolchain:** add Vite ≥ 8.3.8, React ≥ 19.2.9, TypeScript 7.0.2 (strict), Vitest ≥ 5.1.1, Playwright ≥ 1.65.1, Tailwind ≥ 4.3.3 to the existing `package.json` (Biome, husky, commitlint already there); Node ≥ 26.13.1 via mise. Add `typecheck` and `test` scripts (the pre-push hook picks them up automatically). Dev server bound to localhost.
- **Supply chain:**
  - `pnpm-workspace.yaml` sets `minimumReleaseAge: 10080`
  - lockfile committed; CI uses `--frozen-lockfile`
  - **Release-age vs register floors (tested 2026-11-22):** a floor younger than 7 days can't be installed (`ERR_PNPM_NO_MATURE_MATCHING_VERSION`). Today that's `@tanstack/react-query` 5.108.1 (installable from 2026-11-26), react-i18next 18.0.3 (2026-11-26) and lucide-react 1.77.0 (2026-11-27). Default: wait until the floor ages out. Only for an urgent security floor: a reviewed `minimumReleaseAgeExclude` entry in `pnpm-workspace.yaml` listing the exact versions **including transitive packages** (e.g. `@tanstack/query-core@5.108.1`), removed once aged.
  - **React Router, not TanStack Router**
- **Version pins:**
  - Confirmed in the pre-task (registry + audit clean): zustand 5.1.0 (no runtime dependencies), @tanstack/react-query 5.108.1, @tanstack/react-virtual 3.14.26, IBM Plex `@fontsource*` 5.3.0, shadcn CLI 4.23.0. react-router: newest 8.5.x older than 7 days at install.
  - **First step:** pin react-markdown, terra-draw, cytoscape-fcose and @connectrpc/connect-query with `pnpm view`, and add them to `geosint-contracts/docs/versions.md` (cross-repo doc change: PR there or ask the tech lead).
  - Others already registered: TanStack Query 5.108.1, Table 9.3.1, oidc-client-ts 3.5.0, ECharts 6.1.0, pmtiles 4.5.0, i18next 27.2.2 + react-i18next 18.0.3, DOMPurify 3.4.18, lucide-react 1.77.0, radix-ui newest.
- **Design system:** import `src/styles/fonts.css` and `src/styles/theme.css` after `tailwindcss` in `src/index.css`; install the three IBM Plex `@fontsource*` packages; `shadcn init` against the existing tokens (don't let it overwrite `theme.css`; re-tokenise copied components: `bg-black/50` → an overlay token, `text-white` → the matching `*-foreground`); `src/lib/utils.ts` (`cn`); `src/lib/preferences.ts` (Zustand `persist`: theme `system|light|dark`, default dark, density, language). **Dark by default with no flash, CSP-safe:** `index.html` ships `<html lang="id" class="dark">`, so a first visit (or JS off) is dark with no script at all; a small same-origin, render-blocking `public/theme-init.js` in `<head>` (no inline script, allowed by `script-src 'self'`) reads the persisted preference and removes `dark` only when it resolves to light (`light`, or `system` + `prefers-color-scheme: light`). `preferences.ts` keeps the class in sync on change. Follow the `geosint-ui` skill.
- **i18n:** react-i18next with `id` default and `en`. All strings externalized (WQ-002 decided).
- **CSP:** `default-src 'self'`, `connect-src 'self' <gateway>`, no inline scripts, `Referrer-Policy: no-referrer` (Vite dev headers and the nginx config draft for deploy).

**API surface (contracts):**
- None yet (scaffold). Codegen of TS clients comes in 001/02.
- Drafts: [common.proto](../../../../../geosint-contracts/docs/specs/001-common-context-audit/contracts/common.proto) · Index: [api-surface.md](../../../../../geosint-contracts/docs/api-surface.md)

**Key interfaces:**
- Theme tokens (existing `theme.css`), `@/lib/preferences`, `@/lib/utils` (`cn`), i18n namespaces, the CSP header string

**Platform rules touched:**
- Self-hosted everything (CLAUDE.md §3 rule 2); version register (ADR-0008); supply-chain rule (register, web section)

**Assumptions:**
- ASSUMPTION (WQ-003) as in the header.

**Acceptance criteria:**
- [x] TC-005: a Playwright session makes 0 requests outside origin and gateway
- [x] TC-006: switching language translates every visible string
- [x] TC-009: first visit with no stored preference renders dark on first paint (no light flash); a stored `light` preference survives reload
- [x] The 7 previously unconfirmed libraries are pinned and recorded in the register (react-router by the register's install-time rule; see implementation-log)
- [x] `pnpm install --frozen-lockfile` passes. The release-age rule is active.

**Out of scope:**
- Auth, case context, transport, mocks, layout (issue 02)

## Comments
> *This was generated by AI during triage.*
Triage 2026-11-22: gate passes on the condition that the first task pins the 7 unconfirmed libraries before any use. Supply-chain rules were added after the CVE-2026-45321 TanStack incident.
