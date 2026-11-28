# Test cases 001

| ID | Case | Expected | Pass |
|---|---|---|---|
| TC-001 | Open app logged out | Redirect to Keycloak | [x] unit (mocked oidc-client); live e2e pending a gateway/Keycloak stack |
| TC-002 | Logged in, no case | Data routes blocked, case picker shown | [x] |
| TC-003 | Any RPC | Request message has ctx.case_id and purpose | [x] unit over vendored built protos (contracts 002/02); re-run on `@geosint/contracts` |
| TC-004 | Main navigation & routes | Only the four GEOSINT views (Map, Search, Graph, Timeline) are exposed; out-of-scope `/notes`, `/audit`, `/admin/sources` routes are absent | [x] |
| TC-005 | Playwright full session | 0 requests outside origin/gateway | [x] |
| TC-006 | Switch language | All visible strings translated | [x] |
| TC-007 | Gateway returns PERMISSION_DENIED | Friendly message with request_id | [x] mock gateway (`x-request-id`, WQ-008) |
| TC-008 | Mock mode | All nav views load fixture data | [x] |
| TC-009 | First visit, no stored preference; then set light and reload | Dark on first paint, no light flash; light persists after reload | [x] |
| TC-010 | Case picker 1-click preset & Map landing | First open case and localized default purpose are pre-populated so 1 click opens `/cases/case-001/map`; clearing purpose still disables Open | [x] |
| TC-011 | Unified GEOSINT scenario fixtures | Deterministic fixture DB includes narrative, location (high + low confidence), event, media, device, person and account entities with `is_dummy` sources and coordinated links | [x] |

Last run 2026-11-23: `pnpm lint`, `pnpm typecheck`, `pnpm test` (200 tests), `pnpm e2e:mock` (Chromium + Firefox), `task ci`, live-build mock-leak check, all green. The live variants of TC-001, TC-003 and TC-007 are pending the 001/02 merge gate.
