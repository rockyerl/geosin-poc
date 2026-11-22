# 0003. Mock API via Connect router transport generated from contracts

- Status: Accepted · Date: 2026-11-22 · Scope: geosint-web

## Context
The frontend must start in week 1, before core, intel and records exist. Hand-written mocks drift from the real API.

## Decision
- Use `createRouterTransport` from `@connectrpc/connect` to implement each service in-browser with **typed handlers generated from geosint-contracts**. Handlers serve fixtures from `src/mocks/fixtures/`.
- Fixtures reuse the dummy persona set (geosint-records persona manifest plus collector replay data), so mock demos match the real Scenario A and B stories.
- Switch with `VITE_API_MODE=mock|live`. Playwright runs against both.
- A contract bump breaks mock compile, which surfaces drift immediately.

## Consequences
✅ The UI isn't blocked by backend progress, and mocks are type-checked against contracts. ⚠️ Fixture maintenance is needed.
