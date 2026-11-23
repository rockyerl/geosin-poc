# Changelog

All notable changes to this project are documented here.
Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Vite + React + TypeScript scaffold with pinned dependencies, mise and Taskfile (001/01).
- Design system wired in: Tailwind 4, theme tokens, self-hosted IBM Plex fonts, dark by default with no flash.
- id/en i18n and a persisted preferences store (theme, density, language).
- Strict CSP and security headers from one source, plus an nginx header draft for geosint-deploy.
- Keycloak login (PKCE, tokens in memory), case picker with a required purpose, and a case guard on every data route (001/02).
- Connect transport with auth, case-context and error interceptors; friendly error messages with the gateway request ID (001/02).
- Typed mock API for all nine gateway-facing services, generated from vendored contract protos (`pnpm gen:contracts`, canonical built protos since contracts 002/02) with persona fixtures (001/02).
- App layout: collapsible sidebar, case header with purpose and DUMMY indicator, user menu and Ctrl+K command palette (001/02).
- Density preference now changes row, control and panel sizes; shared `Select` with a visible focus border; self-hosted favicon (001/02).

### Fixed
- An auditor can list audit records with no case open: AuditService RPCs are case-less, as the built contracts define (001/02, WQ-009).
- The user menu no longer shows on first paint: a display class overrode the closed-popover rule (001/02).
- Palette and dialogs focus their first field reliably when opened (001/02).
