---
name: feature-flow
description: Tool-neutral version. Deliver one ready-for-agent issue of a spec in fixed phases (plan, build, tests, review), each run by a role from .agents/agents/ on the model you map in AGENTS.md. Use as "feature-flow <spec> <issue NN>".
---

# Feature flow (tool-neutral)

Claude Code users: use `.claude/skills/feature-flow/` instead. Developers without AI: `docs/workflow.md` section 2.

Deliver one piece of work in fixed phases. The main session (your strongest model) plans and coordinates; it hands
each phase to a role from `.agents/agents/`. If your tool has no sub-agents, run the phases yourself, in order,
using each role file as a checklist.

| Phase | Role | Model placeholder (see AGENTS.md) | Access |
|---|---|---|---|
| Lookups while planning | `searcher` | `<FAST_MODEL>` | read-only |
| Plan | main session | `<PLANNER_MODEL>` | read-only until the plan is approved |
| Build | `implementer` | `<CODER_MODEL>` | edits, each approved by a human |
| Tests | `test-writer` | `<CODER_MODEL>` | edits, each approved by a human |
| Review | `reviewer` | `<REVIEWER_MODEL>` | read-only (diff, status, log) |

**Plan heavy, execute light:** effort goes into the plan; the builder follows it without redesigning; the reviewer
catches what was missed. **One issue per session:** start a fresh session or context for the next item.

**Analysis before code:** only build on the issue branch (`<type>/<spec>-<NN>-<slug>` from `development`; if on `main` or `development`, stop and ask the developer to create it), and only build an issue with `Status: ready-for-agent`, written by the triage guide
(`.agents/skills/triage/`). If it isn't, or a `Blocked by:` item isn't `verified`, stop and say why. Exception: items the issue marks soft (`Contract dependencies are soft`, `Soft cross-domain dependency`) don't block; build with mocks or fixtures from the contract drafts, log the pending integration test, and don't mark the issue `verified` until those dependencies are verified.

## Steps

1. **Check what to do.** Read `CLAUDE.md` (§2, §3, §5, §10), `docs/project-state.md`, `docs/questions.md`, the issue
   file and its spec folder, and the platform files it touches (`geosint-contracts/docs/adr/`,
   `geosint-contracts/docs/versions.md`, `geosint-contracts/docs/questions.md`). An open question that changes the
   design goes to the developer; otherwise use the issue's recorded `ASSUMPTION (Qn)`.

2. **Plan in read-only mode** (your tool's plan or ask mode). Use the `searcher` role for code and doc lookups; give
   each lookup a precise question.

3. **Write an executable plan** (in the issue's `## Plan` section or your tool's plan view):
   - files, types and functions to reuse (with `path:line` from the searcher), where new logic goes, docs to update;
   - exact names and shapes: types, RPCs, topics, buckets, error codes, migrations (full SQL), neutral config keys;
   - exact versions for anything added, from `geosint-contracts/docs/versions.md`;
   - the test list with `TC-xxx` IDs, plus security, determinism, offline and failure-path tests;
   - the line **"Do not deviate from this plan. If it looks wrong or incomplete, stop and report."**;
   - the commands to run (CLAUDE.md §5 `task` targets) and a Conventional Commits message (no work-item IDs in the header).
   - **UI issues:** first read `.agents/skills/geosint-ui/` and `.agents/skills/frontend-design/` (`geosint-ui` wins
     where they differ) and question design-system defaults against their bans; the plan states semantic tokens per
     element, every state (rest, hover, focus, disabled, error, empty, loading), both themes, and the screenshot check.
   **Get the developer's approval before any edit.**

4. **Build:** the `implementer` role gets the full approved plan text. A human approves each edit.
5. **Tests:** the `test-writer` role gets the plan and the list of changed files.
   After 4 and 5, check only whether the role stopped or deviated. A stop goes to the developer.
6. **Review:** the `reviewer` role reviews the uncommitted diff (repo and platform rules, then
   `.agents/skills/thermo-nuclear-code-quality-review/`).
   - Blocking findings: code or docs → implementer; tests → test-writer; **plan wrong** → stop, back to step 3.
   - At most one fix round and one re-review. Never loop further.
   - **UI changes:** after the developer starts the app, screenshot the changed screen with `.agents/skills/playwright-cli/`
     (1920×1080, light and dark, `id` and `en` where text changed, hover and keyboard focus), check each against
     `geosint-ui` `references/review.md`, and treat problems as review findings (same one-round rule). Never start
     or stop servers yourself.
7. **Report:** status **built** (issue `Status: built`), files changed, tests with IDs, review verdict, the
   commands in order ending with `task ci`, the commit message, and the PR (into `development`, body `Closes #<N>` from the issue's `Tracker:` line, squash merge). After the commands are green, the developer sets
   `Status: verified` and ticks the `TC-xxx` rows.

## Never
- Never run builds, tests, Docker or the app yourself unless the developer asks. They run and paste results.
- Never commit or push. Never auto-approve edits. Never edit another repo, an accepted ADR, or `geosint-contracts/docs/platform/`.
