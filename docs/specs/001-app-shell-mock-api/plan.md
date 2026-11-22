# Plan 001: App shell

1. `pnpm create vite` (react-ts), then add Tailwind and shadcn/ui init, Biome config, Vitest + Testing Library, Playwright.
2. Generated TS clients from geosint-contracts (pinned npm package, or local gen before publishing).
3. `src/lib/transport.ts`: a Connect web transport with interceptors. The context interceptor sets `ctx` on request messages by reflection over field 1 (`RequestContext`), with a unit test across all services.
4. `src/mocks/`: a router transport per service and fixtures loaded from JSON (generated from the persona manifest via a script).
5. Router: protected routes with a case guard. Zustand store for the case session.
6. CSP set via the nginx config in the deploy image, plus a dev-server header for parity.
