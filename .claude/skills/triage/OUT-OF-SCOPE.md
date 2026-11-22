# Out-of-Scope Knowledge Base

The `docs/out-of-scope/` directory in each repo stores persistent records of rejected enhancements. It serves two purposes:

1. **Institutional memory**: why something was rejected, so the reasoning isn't lost
2. **Deduplication**: when a new request matches a prior rejection, triage surfaces the earlier decision instead of re-litigating it

Platform-wide rejections that should never come back belong in an ADR in `geosint-contracts/docs/adr/` instead
(for example, "Drop Rust" is ADR-0002, not an out-of-scope file).

## Directory structure

```
docs/out-of-scope/
├── captcha-solving.md
├── whatsapp-group-collection.md
└── neo4j-gds-analytics.md
```

One file per **concept**, not per issue. Several issues asking for the same thing are grouped under one file.

## File format

Write it like a short design note: readable paragraphs, with examples where they help.

```markdown
# Captcha solving in scrapers

The collector does not solve captchas or attempt anti-bot evasion.

## Why this is out of scope

Collection is limited to public data gathered without circumventing platform protections
(collector spec 003, hard rule 6). A challenge page stops the worker and sets source health to DEGRADED.
Evasion would add legal risk and an arms race the proof does not need. If coverage is too low,
the answer is a commercial feed or a client-provided feed (collector KQ-002), not evasion.

## Prior requests

- 003/04: "Retry TikTok with a captcha service"
```

### Naming the file

A short, descriptive kebab-case concept name, recognizable without opening the file.

### Writing the reason

Substantive and durable: scope or philosophy, a technical constraint, a strategic decision or an ADR.
Not "too busy right now"; that's a deferral, not a rejection.

## When to check `docs/out-of-scope/`

During triage step 1, read all files. Match by concept, not keyword. On a match, tell the developer:
"This is similar to `docs/out-of-scope/<file>.md`. We rejected it because [reason]. Still the case?"

- **Confirm**: append the issue to "Prior requests" and set it to `wontfix`
- **Reconsider**: delete or update the file, and triage the issue normally
- **Disagree**: related but distinct, so triage normally

## When to write

Only when an **enhancement** is *rejected* as `wontfix`. Never for "already implemented": point to where it lives instead.

1. Developer decides it is out of scope
2. Existing matching file? Append to "Prior requests". Otherwise create one
3. Append a triage comment to the issue linking the file
4. Set `Status: wontfix`

## Updating or removing

If the decision changes, delete or edit the file. Old issues stay as historical records.
