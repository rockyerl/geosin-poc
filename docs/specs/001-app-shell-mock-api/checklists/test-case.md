# Test cases 001

| ID | Case | Expected | Pass |
|---|---|---|---|
| TC-001 | Open app logged out | Redirect to Keycloak | [ ] |
| TC-002 | Logged in, no case | Data routes blocked, case picker shown | [ ] |
| TC-003 | Any RPC | Request message has ctx.case_id and purpose | [ ] |
| TC-004 | Analyst role | Audit nav hidden | [ ] |
| TC-005 | Playwright full session | 0 requests outside origin/gateway | [x] |
| TC-006 | Switch language | All visible strings translated | [x] |
| TC-007 | Gateway returns PERMISSION_DENIED | Friendly message with request_id | [ ] |
| TC-008 | Mock mode | All nav views load fixture data | [ ] |
| TC-009 | First visit, no stored preference; then set light and reload | Dark on first paint, no light flash; light persists after reload | [x] |
