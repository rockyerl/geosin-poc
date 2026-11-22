# Workflow: from spec to Definition of Done

Same process for everyone. Only the tooling differs. Pick your path:

| You use | Start here |
|---|---|
| **Claude Code** | `/triage <spec>`, then `/feature-flow <spec> <issue NN>` (`.claude/skills/`, `.claude/agents/`) |
| **Another AI coding tool** (Codex, Gemini CLI, Cursor, Copilot, ...) | [`AGENTS.md`](../AGENTS.md), then the roles in `.agents/agents/` and the guides in `.agents/skills/` |
| **No AI** | This document, section 2 (manual path) |

The rules are the same on every path: [`CLAUDE.md`](../CLAUDE.md) §2 scope, §3 hard rules, §5 commands, and
[`docs/checklists.md`](checklists.md) (Definition of Done). The skills and agents are just automation of the steps below.

## 1. The phases

```
Analysis (no code)                         Delivery (one issue at a time)
spec ─► issues ─► gate ─► ready-for-agent ─► plan ─► build ─► tests ─► review ─► verify ─► commit
                         (or ready-for-human)
```

- **Analysis is finished before any code.** An issue is only buildable when its status is `ready-for-agent`
  (or `ready-for-human` for work that needs a person).
- **One issue = one plan = one reviewable change = one commit/PR.**

## 2. Manual path (no AI)

### Step A: Analysis (triage)
1. Read the spec folder: `docs/specs/<nnn>-<name>/` (`spec.md`, `plan.md`, `tasks.md`, `checklists/`, plus
   `data-model.md`, `contracts/`, `research.md` if present).
2. Split the tasks into issues (about 3–6 tasks each, one reviewable diff). Create one file per issue:
   `docs/specs/<nnn>-<name>/issues/<NN>-<slug>.md`, using the template in section 3.
3. Check the **analysis gate** for each issue. All must hold before `Status: ready-for-agent`:
   - [ ] "Spec quality" boxes in `checklists/requirements.md` are ticked; each FR has `TC-xxx` test cases
   - [ ] every related question in `docs/questions.md` (and the platform `geosint-contracts/docs/questions.md`)
         is answered, or its proof default is accepted and written in the `Assumptions:` line
   - [ ] every component it uses has a verified floor in `geosint-contracts/docs/versions.md` (no ⚠️)
   - [ ] every `Blocked by:` issue exists and is triaged; no `Proposed` ADR it depends on is still open
   - [ ] nothing in it belongs to another repo (CLAUDE.md §2)
4. If something fails, set `Status: needs-info` and add or link the question. Don't start building.

### Step B: Plan
Write the plan under `## Plan` in the issue file (or in your PR description) **before coding**:
- files to change, types and functions to reuse, exact names (RPCs, topics, config keys, migrations)
- exact versions of anything added (from the version register)
- the tests: `TC-xxx` IDs plus security, determinism, offline and failure-path tests that apply
- the commands you will run (CLAUDE.md §5) and the commit message
Ask a teammate or lead to read it when the change is non-trivial.

### Step C: Build
- Follow the plan and CLAUDE.md §3. If the plan turns out wrong, stop, fix the plan, then continue.
- Update working docs in the same change: `tasks.md` (`[x]` = built), `checklists/requirements.md`,
  `implementation-log.md` (create on first use), the issue's `Status: built`, `docs/project-state.md`,
  the CLAUDE.md §10 "Last update" block, and a `docs/questions.md` row for any assumption you took.

### Step D: Tests
- One test per covered `TC-xxx`, named starting with the ID, written as a behavior sentence.
- Follow the README "Testing strategy" table. Synthetic data only, no live network in tests.

### Step E: Self-review (before asking for review)
- [ ] Every item of `docs/checklists.md` → Definition of Done
- [ ] Every CLAUDE.md §3 hard rule
- [ ] Structural quality, using `.claude/skills/thermo-nuclear-code-quality-review/SKILL.md` as a checklist
      (simplify, no files over ~1k lines, no thin wrappers, logic in the right layer, clean types and boundaries)
- [ ] No secrets, payloads, record values or personal data in code, fixtures or logs

### Step F: Verify, then commit
1. Run the commands from CLAUDE.md §5 (at least `task lint`, `task test`, plus `task test:integration` where it applies; finally `task ci`).
2. All green: tick the `TC-xxx` rows' `Pass` column and set the issue to `Status: verified`.
   **Soft dependencies:** if the issue marks a dependency soft (`Contract dependencies are soft` / `Soft cross-domain dependency`), you may build before it is done, using mocks or fixtures from the contract drafts ([api-surface](../../geosint-contracts/docs/api-surface.md)). Set `Status: built` and log "integration test pending"; set `verified` only after that dependency is verified and the integration test passes.
3. Commit with Conventional Commits (`feat(scope): …`, header ≤ 100 chars, no work-item IDs in the header).
   Open a PR using `docs/checklists.md` → Pull request.

## 3. Issue file template

```markdown
# <NN> <Title>

Status: needs-triage            # needs-info | ready-for-agent | ready-for-human | built | verified | wontfix
Category: enhancement           # or bug
Spec: <nnn> · Tasks: T001–T004 · Requirements: FR-001, FR-003
Blocked by: geosint-contracts/001/01, Q-001
Contract dependencies are soft: build against the drafts …   # optional; see Step F for what "soft" allows
Assumptions: ASSUMPTION (Q-xxx): <default used>

## Agent Brief
**Summary:** …
**Current behavior:** …
**Desired behavior:** …
**Key interfaces:** …
**Platform rules touched:** …
**Acceptance criteria:**
- [ ] TC-001: …
**Out of scope:** …

## Plan
(written in step B)

## Comments
```

Full guidance on writing the brief: `.claude/skills/triage/AGENT-BRIEF.md` (same file in `.agents/skills/triage/`).

## 4. Statuses

| Status | Meaning | Set by |
|---|---|---|
| `needs-triage` | Written, not evaluated | whoever creates it |
| `needs-info` | Blocked on a question, version or decision | triage |
| `ready-for-agent` | Analysis done; an AI or a developer can build it | triage |
| `ready-for-human` | Analysis done; needs a person (judgment, external access, client contact) | triage |
| `built` | Code and tests written, not yet run | implementer / developer |
| `verified` | Commands green, test cases ticked | developer |
| `wontfix` | Won't be done (already built, or rejected → `docs/out-of-scope/`) | triage |
