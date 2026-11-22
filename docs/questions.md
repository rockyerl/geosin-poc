# Open Questions: geosint-web

Rule: **unknown means ask here, never guess.** Platform questions: `../geosint-contracts/docs/questions.md`.

| ID | Question | Owner | Status | Blocks | Answer / Decision |
|---|---|---|---|---|---|
| WQ-001 | Browser protocol (platform Q-002): Connect assumed | core + web | **Accepted 2026-11-22** | spec 001 | Connect (platform Q-002, accepted). The mock transport is identical. |
| WQ-002 | UI language: Bahasa Indonesia, English, or both (i18n)? | PM / client | **Decided 2026-11-22 (user)** | spec 001 | **Both, default Bahasa Indonesia.** i18n from day one (id + en), all strings externalized. |
| WQ-003 | Target browsers and screen sizes in the client's ops room (multi-monitor?) | Client | **Proof default accepted 2026-11-22. Client to confirm** | specs 003, 004 | ASSUMPTION (proof): Assume latest Chromium/Firefox ESR, 1920×1080 and up |
| WQ-004 | Basemap detail level: Indonesia PMTiles extract at max zoom 14 (~GBs). Acceptable bundle size? | deploy + PM | **Decided 2026-11-22 (user)** | spec 004 | **Zoom 0–14, Indonesia only** (street level, several GB in the offline bundle). Satellite layers cover closer detail. |
| WQ-005 | Vite, TypeScript and build tooling versions: verify the latest patched releases (version register ⚠️) | web | **Answered 2026-11-22** | spec 001 | Vite **≥ 8.3.8** (critical dev-server RCE fixed). TypeScript **7.0.2** for type-checking; tools needing the compiler API pin 6.0.x until 7.1 is stable. MapLibre 6.19.0, deck.gl 9.4.1, Cytoscape 3.35.0. |
