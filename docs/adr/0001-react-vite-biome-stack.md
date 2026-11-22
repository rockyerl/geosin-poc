# 0001. React + TypeScript + Vite, Biome, shadcn/ui, TanStack Query

- Status: Accepted · Date: 2026-11-22 · Scope: geosint-web

## Decision
- **React ≥ 19.2.9** (patched for CVE-2026-126187, although we don't use Server Components) + **TypeScript** (strict) + **Vite** (SPA build). No SSR framework: the app is behind auth in an air-gapped zone, so SSR adds attack surface and ops with no benefit.
- **Biome** for lint and format (one fast tool, replaces ESLint + Prettier).
- **shadcn/ui** (Radix + Tailwind): components are copied into the repo, so there's no runtime CDN or dependency lock-in.
- **TanStack Query** + **Connect-Query** for server state. **Zustand** for cross-view selection state.
- **pnpm ≥ 11.28.8** on **Node ≥ 26.13.1 LTS** (version register).

## Alternatives
- Next.js: SSR and RSC aren't needed, and they add a server runtime.
- ESLint + Prettier: slower, two configs.
- MUI or AntD: heavier, harder to give a distinctive command-room look.

## Consequences
✅ A simple static deploy and fast DX. ⚠️ We own the component code (that's intended).
