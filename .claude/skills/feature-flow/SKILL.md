---
name: feature-flow
description: Deliver one ready-for-agent issue of a spec through model-per-phase agents. Heavy planning in plan mode (Opus main session + Haiku searcher), then light manual-mode build (Sonnet implementer, low effort), tests (Sonnet test-writer, medium effort) and review (Opus reviewer). Use as /feature-flow <spec> <issue NN> or /feature-flow <spec> [task IDs].
disable-model-invocation: true
---

# Feature flow

Deliver one piece of work in fixed phases, each on its own model. The main session (keep it on Opus)
plans and coordinates; it hands each phase to a subagent from `.claude/agents/`.

| Phase                  | Who           | Model      | Effort  | Permission mode             |
| ---------------------- | ------------- | ---------- | ------- | --------------------------- |
| Lookups while planning | `searcher`    | Haiku 5.5  | low     | plan (read-only)            |
| Plan                   | main session  | Opus 5.5   | session | plan mode                   |
| Build                  | `implementer` | Sonnet 5.5 | low     | manual (each edit approved) |
| Tests                  | `test-writer` | Sonnet 5.5 | medium  | manual                      |
| Review                 | `reviewer`    | Opus 5.5   | default | manual                      |

**Plan heavy, execute light.** Tokens go into the plan (Opus, advisor at most once). The implementer and
test-writer follow it without re-deriving anything; the reviewer catches what they missed.
**One issue per session:** when the report is done, tell the developer to `/clear` before the next item.

**Analysis before code.** This skill only builds work whose analysis is done: an issue file with
`Status: ready-for-agent`, written by `/triage`. It never starts from an untriaged spec.

**Manual mode needs the main session in default mode.** A subagent's `permissionMode` applies only while the
main session is in default mode. If the session is in `acceptEdits`, auto or `bypassPermissions`, the subagents
inherit that and nothing is asked; while it is in plan mode, they stay in plan mode. Before step 4, check that
the session is in default mode (not plan mode) and ask the developer to switch with Shift+Tab if not.
Background subagents show each permission prompt in the main session and name the agent asking.

**Small tasks** (one or two files, an obvious change): skip the agents and do the work in the main session,
still in plan mode first and manual mode after. Each agent launch costs tokens to rebuild context.

## Input

- `/feature-flow <spec> <issue NN>`, e.g. `/feature-flow 002 01`: read
  `docs/specs/<spec>-*/issues/<NN>-*.md`. Its **Agent Brief** is the contract; the spec, plan, tasks and
  checklists are context.
- `/feature-flow <spec> [task IDs]`: find the issue file that covers those tasks and continue as above.
- **Work on the issue branch.** If the current branch is `main` or `development`, tell the developer to create the issue
  branch first (`<type>/<spec>-<NN>-<slug>` from `development`, via the GitHub issue or `gh issue develop <N> --base development --name <branch> --checkout`) and stop.
- If no issue file exists, or its status isn't `ready-for-agent`, tell the developer to run `/triage <spec>`
  first, and stop. (`ready-for-human` issues are for a person, not this flow.)
- If any `Blocked by:` item isn't `verified`, report the blocker and stop. **Exception: soft dependencies.** If the issue says `Contract dependencies are soft` or `Soft cross-domain dependency`, those items don't block: build against the contract drafts with mocks or fixtures as the note describes, and log in `implementation-log.md` that the integration test is pending. The issue can reach `built`, but not `verified`, until those dependencies are verified and the integration test passes. Same-repo blockers and dependencies without a soft note still stop you.

## Steps

1. **Check what to do.** Read `CLAUDE.md` (§2 scope, §3 hard rules, §5 commands, §10 last update),
   `docs/project-state.md`, `docs/questions.md`, the issue file, and the spec folder
   (`spec.md`, `plan.md`, `tasks.md`, `checklists/`, plus `data-model.md`, `contracts/`, `research.md`,
   `quickstart.md` if present). Check the platform files the issue touches:
   `geosint-contracts/docs/adr/`, `geosint-contracts/docs/versions.md` (no ⚠️ item the change depends on),
   and `geosint-contracts/docs/questions.md`. An open question never silently blocks: if it changes the design,
   ask the developer; otherwise use the default recorded in the issue as `ASSUMPTION (Qn)`.

2. **Enter plan mode** (EnterPlanMode) and stay in it until the plan is approved.
   Send the `searcher` agent for every code and doc lookup. **This skill overrides the default plan-mode agent
   choice: use `searcher`, not the built-in `Explore` or `Plan` agents**, so lookups run on Haiku.
   Send independent lookups in parallel, in one message. Give each one a precise question; it starts with no context.

3. **Write the plan** to the plan file. It must be **executable**, so a low-effort executor can follow it
   without design choices. It must contain:
   - the change itself: files, functions and types to reuse (from the searcher's `path:line` results),
     where new logic goes, and the working docs to update;
   - exact names and shapes: types, fields, function signatures, RPCs, topics, buckets, error codes,
     migrations (next number, full SQL), config keys (neutral names, contracts ADR-0007);
   - exact dependency versions for anything added, taken from `geosint-contracts/docs/versions.md`;
   - the test list: file, `TC-xxx` IDs from `checklists/test-case.md` and behavior sentences, including the
     security, determinism, offline and failure-path tests that apply;
   - the line **"Do not deviate from this plan. If it looks wrong or incomplete, stop and report."**;
   - a **commands summary** for the developer, using the `task` targets from CLAUDE.md §5;
   - the **commit message**: Conventional Commits (`feat`, `fix`, `test`, `docs`, `refactor`, `chore`,
     `build`, `ci`) with a scope from the repo's domain (e.g. `gateway`, `resolver`, `telegram`, `normalizer`,
     `narrative`, `map`, `relay`), header ≤ 100 characters, no work-item IDs (`FR-…`, `T…`, `TC-…`, `Q-…`) in
     the header, the context in words in the body, with no AI attribution line (no `Co-Authored-By`, no "Generated with").
   **UI issues** (any screen, component, style or theme change): before writing the plan, invoke the `geosint-ui`
   and `frontend-design` skills (`geosint-ui` wins where they differ) and question design-system defaults against
   their bans instead of copying them. The plan then states the visual decisions explicitly: semantic tokens per
   element, every state (rest, hover, focus, disabled, error, empty, loading), both themes, and the screenshot
   check from the "UI screenshot check" section below.
   Call the advisor at most once, here, when the analysis is long or uncertain. Ask questions until the need
   is clear. Then call **ExitPlanMode** for the developer's approval. Do nothing else until it is approved.

4. **Build.** Send the `implementer` agent the **full approved plan text** (not a summary) plus any searcher
   findings it needs. It runs in manual mode: the developer approves each edit.

5. **Tests.** Send the `test-writer` agent the plan and the implementer's list of changed files.

   **Between phases, check lightly.** After steps 4 and 5, check only the agent's report: did it stop and
   report, or deviate from the plan? A stop goes to the developer. Otherwise move on. Don't re-read the diff
   yourself; the reviewer does the full check.

6. **Review.** Send the `reviewer` agent: it reviews the uncommitted diff against the repository and platform
   rules and the thermo-nuclear quality rules. The reviewer only reports; you route its findings.
   - **No blocking issues:** go to the report; the reviewer's "Next up" list goes into it.
   - **Blocking issues found:** route each blocking finding by where it lies (each already carries `path:line`,
     so no `searcher` is needed):
     - production code or working docs → `implementer`;
     - tests or `checklists/test-case.md` → `test-writer`;
     - **the plan itself is wrong** (wrong design, wrong scope, an ADR conflict, a contract change needed in
       another repo) → don't patch it; stop and bring it to the developer, because the approved plan must
       change (back to step 3).
     Send each agent all its findings in one message, with the plan text. Then send the `reviewer` **once more**
     on the new diff. If blocking issues remain after that second review, stop and list them for the developer.
     At most one fix round and one re-review; never loop further.

7. **Report** to the developer:
   - status as **built** (not verified: nobody has run it yet); the issue file says `Status: built`;
   - files changed, tests added (with `TC-xxx` IDs), review verdict and any open findings;
   - the commands to run, in order, from CLAUDE.md §5, ending with `task ci`;
   - after they're green, the developer sets the issue to `Status: verified` and ticks the `TC-xxx` rows;
   - for UI changes, the manual checks and the screenshots from the UI screenshot check (see below), with their paths;
   - the commit message;
   - the PR: push the issue branch, open a PR into `development` titled with the commit header, body `Closes #<N>`
     (from the issue file's `Tracker:` line) and `.github/pull_request_template.md`; squash merge;
   - a reminder to `/clear` before the next item.

## UI screenshot check (required for UI changes, in repos that have the `playwright-cli` skill)

Tokens and code review can't show how a screen looks. For every UI change, once the developer has started the app
(`pnpm dev` in geosint-web, or `task demo:run` in geosint-deploy; ask them to if it isn't running), the main session
uses the `playwright-cli` skill (global `playwright-cli`, or `npx --no-install playwright cli` from the repo) to
screenshot the changed screen at 1920×1080, in light and dark, in `id` and `en` where text changed, including the
interactive states the reviewer listed (hover, keyboard focus). Save them in the session scratchpad, look at each
one against the `geosint-ui` rules and its `references/review.md`, and route anything wrong as a review finding
(same one-round rule). The same skill may walk the manual checks or demo steps when the developer asks. It never
starts or stops servers and never edits code during the check.

## Never

- Never run builds, tests, Docker, `task`, package managers or the app yourself; the developer runs them and pastes results.
- Never `git add`, `commit` or `push`. Read-only git (`status`, `diff`, `log`) is fine.
- Never switch to `acceptEdits` or `bypassPermissions`: everything outside planning stays manual.
- Never edit another repo; cross-repo needs become an issue in the owning repo (via `/triage` there).
- Never edit accepted ADRs or the platform plan (`geosint-contracts/docs/platform/`); propose a new ADR instead.
