# Writing Agent Briefs

An agent brief is the body of a local issue file (`docs/specs/<nnn>-<name>/issues/<NN>-<slug>.md`) when it moves to
`ready-for-agent`. It is the authoritative specification that `/feature-flow` plans from. The spec folder is
context: the agent brief is the contract.

## Principles

### Durability over precision

The issue may sit in `ready-for-agent` for days or weeks, and the code will change meanwhile. Write the brief so it
stays useful even as files are renamed, moved or refactored.

- **Do** describe interfaces, types, RPCs, topics and behavioral contracts
- **Do** name specific types, function signatures, proto messages or config shapes to look for or change
- **Don't** reference file paths or line numbers in code: they go stale (doc paths like a spec or ADR are fine)
- **Don't** assume the current implementation structure will remain the same

### Behavioral, not procedural

Describe **what** the system should do, not **how** to implement it. The planner explores the code fresh.

- **Good:** "`GetTimeline` rejects more than 50 entity IDs with `INVALID_ARGUMENT`"
- **Bad:** "Add an if-statement at the top of the handler"

### Complete acceptance criteria

Every brief has concrete, independently verifiable acceptance criteria, mapped to the spec's `TC-xxx` IDs.

- **Good:** "TC-005: a user who isn't a case member gets `PERMISSION_DENIED`"
- **Bad:** "Auth should work correctly"

### Explicit scope boundaries

State what is out of scope, including work owned by another repo (CLAUDE.md §2).

### GEOSINT specifics

- Name the **platform rules** the work touches: RequestContext/audit, zone boundary, neutral naming, version floors,
  S3 API, dummy flag, indicators.
- List **assumptions** with their question IDs, exactly as in the issue header.
- Use neutral names only (contracts ADR-0007), except in `geosint-records` restricted docs.

## Template

```markdown
## Agent Brief

**Category:** bug / enhancement
**Summary:** one-line description of what needs to happen

**Current behavior:**
What happens now (for a new feature: the status quo it builds on, or "not built").

**Desired behavior:**
What should happen after the work is done. Be specific about edge cases and error conditions.

**Key interfaces:**
- `TypeName` / `Rpc` / topic / bucket: what changes and why
- Config shape: any new options (neutral names)

**Platform rules touched:**
- e.g. RequestContext + audit (ADR-0003), S3 API only (ADR-0009)

**Assumptions:**
- ASSUMPTION (Q-xxx): the default used, and the swap point if it changes

**Acceptance criteria:**
- [ ] TC-001: specific, testable criterion
- [ ] TC-002: specific, testable criterion

**Out of scope:**
- Thing that should NOT be changed in this issue
- Adjacent work owned by another repo or a later issue
```

## Example (enhancement)

```markdown
## Agent Brief

**Category:** enhancement
**Summary:** Gateway rejects queries without a valid case context and audits every routed call

**Current behavior:**
Not built. Contracts define `RequestContext` (geosint-contracts spec 001).

**Desired behavior:**
Every RPC through the gateway requires a verified JWT and a `ctx.case_id` the user is a member of, except the
case-less RPCs `CreateCase` and `ListCases`. The gateway overwrites `user_id`, `roles` and `request_id`. Each
executed query writes one audit record before results return; if the audit write fails, the call fails.

**Key interfaces:**
- `RequestContext` (geosint.common.v1): populated by the gateway
- Audit writer: `Record(ctx, action, targets, resultCount)`, sync DB insert plus async `audit.events`

**Platform rules touched:**
- RequestContext + mandatory audit (ADR-0003), neutral naming in log fields (ADR-0007)

**Assumptions:**
- ASSUMPTION (CQ-001): per-user case membership, plus a supervisor role that sees all cases

**Acceptance criteria:**
- [ ] TC-003: empty case_id on GetEntity → INVALID_ARGUMENT
- [ ] TC-005: non-member → PERMISSION_DENIED
- [ ] TC-009: audit DB down → UNAVAILABLE and no data returned
- [ ] TC-013: exactly one audit row per routed call

**Out of scope:**
- Keycloak realm configuration (geosint-deploy)
- Tile and download passthrough (issue 02 of this spec)
```

## Bad brief

```markdown
## Agent Brief
**Summary:** Fix the gateway
Look at gateway.go around line 150 and make auth work.
```

Bad because: no category, vague, file paths and line numbers, no acceptance criteria, no scope boundaries,
no current vs desired behavior, no platform rules or assumptions.
