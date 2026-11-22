# Spec 006: Case files, evidence export and audit view

- Status: Ready · Owner: web · Depends on: spec 001, contracts specs 001–002 (CaseService, AuditService), core specs 002, 006

## Summary
The deliverable the client judges most: the case workspace (members, pinned entities, notes, saved graph layouts, exports), plus the **auditor's view** of everything queried under a case.

## Functional requirements
| ID | Requirement |
|---|---|
| FR-001 | Case list (member cases, or all for supervisors), with create, close and reopen, and member management for the owner or supervisor. |
| FR-002 | Case workspace: pinned entities board (by type), notes (markdown, versioned, author and time), saved graph layouts, recent activity. |
| FR-003 | Evidence export: choose pinned or selected entities, include graph/map snapshots, run `ExportEvidence` (async), download via the gateway (the ZIP contains the signed PDF case report, CQ-002), offer a "preview PDF" action, and show the verification instructions from the manifest. `contains_dummy` is shown prominently. |
| FR-004 | Audit view (auditor role only): `ListAuditRecords` with filters (case, user, action, time range), a table with request_id, user, action, purpose, result count and time, plus CSV export of the filtered view. Lookup targets show as hashes. |
| FR-005 | Admin panel (admin role): records source modes (`GetSourceModes` / `SetSourceMode`) with a confirmation dialog and reason. |
| FR-006 | Every case action shows a subtle "logged" indicator (transparency for analysts). |

## Acceptance criteria
- AC-1: Export a case package. The UI shows the verification command, and the package verifies (with core).
- AC-2: An auditor sees all queries for the scenario case. An analyst can't open the audit view.
- AC-3: [test cases](checklists/test-case.md) pass.

## Out of scope
PDF rendering itself (core spec 006). Package format (core spec 006).
