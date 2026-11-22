# AGENTS.md

Entry point for **AI coding tools other than Claude Code** (Codex, Gemini CLI, Cursor, Copilot agents, and others).
Claude Code users: use `CLAUDE.md` and `.claude/`. Developers without AI: read `docs/workflow.md` (manual path).

## 1. Rules: read `CLAUDE.md` first
`CLAUDE.md` is the single source of the rules for this repo, whatever tool you use:
§2 scope (what is not ours), §3 hard rules (all blocking), §5 commands, §7 workflow, §10 last update.
Platform rules and version floors: `geosint-contracts/docs/adr/` and `geosint-contracts/docs/versions.md`.

## 2. Process: `docs/workflow.md`
Analysis first (issues with `Status: ready-for-agent`), then plan → build → tests → review → verify.
Never write code for an issue that isn't `ready-for-agent`.

## 3. Roles: `.agents/agents/`
Tool-neutral copies of the Claude Code agents. Run each role as a separate session, sub-agent or mode in
your tool, with the model you map below. If your tool has no sub-agents, do the phases yourself in order,
following each role file as a checklist.

| Role file | Phase | Model placeholder | Pick in your tool |
|---|---|---|---|
| (main session) | plan, coordinate | `<PLANNER_MODEL>` | your strongest reasoning model |
| `searcher.md` | lookups while planning or triaging | `<FAST_MODEL>` | a fast, cheap model; read-only access |
| `implementer.md` | build the approved plan | `<CODER_MODEL>` | a solid coding model; edits approved by a human |
| `test-writer.md` | write the tests | `<CODER_MODEL>` | same as the implementer |
| `reviewer.md` | review the diff | `<REVIEWER_MODEL>` | your strongest model; read-only access |

## 4. Guides: `.agents/skills/`
Tool-neutral copies of the Claude Code skills. If your tool supports skills or custom commands, register them;
otherwise open the `SKILL.md` and follow it step by step.

| Guide | Use it to |
|---|---|
| `triage/` | turn a spec into issue files and run the analysis gate |
| `feature-flow/` | deliver one `ready-for-agent` issue through plan → build → tests → review |
| `thermo-nuclear-code-quality-review/` | strict structural code review (also the reviewer's pass 2) |
| `improve-codebase-architecture/` | find deepening/refactor opportunities once code exists |
| `codebase-design/` | shared deep-module vocabulary (module, interface, seam, adapter); used by `improve-codebase-architecture` |
| `domain-modeling/` | keep `GLOSSARY.md` and ADRs current while designing |
| `grilling/` | stress-test a plan or decision in rounds of numbered questions with recommended answers |
| `geosint-ui/` | design and build screens (tokens, depth, shadcn blocks, data-viz, light/dark) and review them before a PR |
| `frontend-design/` | general aesthetic judgement (Apache-2.0, from anthropics/skills); `geosint-ui` wins where they differ |
| `playwright-cli/` | drive a browser for UI checks (only in repos that ship a UI or E2E) |

## 5. Never (any tool)
- Never run with auto-approve for edits: a human approves every change outside planning.
- Never commit, push, or edit another repo. Never edit accepted ADRs or `geosint-contracts/docs/platform/`.
- Never pick a dependency version from memory: use the version register.
- Never put secrets, record values, lookup keys or personal data in code, fixtures, logs or prompts.
