# Contract: spec Status lines

The line is `**Status**: <value>` (spec template line 7), one per `specs/*/spec.md`.

## Valid values (FR-026)

| Pattern | Example |
|---------|---------|
| `Draft` | `Draft` |
| `Spec landed — awaiting fork PR` (em dash) | — |
| `Landed YYYY-MM-DD via <7–40 hex SHA>` or `Landed YYYY-MM-DD via fork PR #<N>` | `Landed 2026-11-24 via fork PR #9` |
| `Abandoned YYYY-MM-DD` | `Abandoned 2027-01-10` |

Nothing else is valid: no trailing notes, and not `Implemented` or `Complete (…)`.

## Checks (`feature.mjs check-status`, FR-031)

For every spec at `HEAD`:

1. **Format**: the Status line exists exactly once and matches a pattern above.
2. **Facts**: these apply only when the feature has a spec branch, meaning a `reservation.json` exists or a merge subject on `main` names `fork/spec-<id>`. "Merged" means a merge commit reachable from `HEAD` whose subject names `fork/spec-<id>`.

| Status | Passes when |
|--------|-------------|
| `Draft` | not merged |
| `Spec landed — awaiting fork PR` | merged |
| `Landed …` | merged |
| `Abandoned …` | always |

Output on failure: one line per spec, `specs/<id>: Status "<value>" — <rule broken>`, then exit `1`.

## Backfill (`feature.mjs backfill-status`, FR-032) {#backfill}

For each spec whose Status fails the format check, or reads `Draft` although a merge names its Feature Branch (FR-032):

- **Merge found**: the earliest merge commit on `main`'s first-parent line whose subject names the spec's `**Feature Branch**` value (or, when there is none, the earliest such merge anywhere in `main`'s history) gives `Landed <commit date> via fork PR #N` (from `Merge pull request #N …`), or `via <short SHA>` for a local merge.
- **No merge**: `Draft`.

The dry run prints `specs/<id>: "<old>" → "<new>"  (evidence: <sha> <subject>)`. The real run makes one path-limited commit with exactly those spec files.

Expected result on today's `main`:

| Spec | New Status |
|------|------------|
| 001 | `Landed 2026-11-24 via fork PR #9` |
| 002 | `Landed 2026-11-24 via fork PR #15` |
| 003 | `Landed 2026-11-25 via fork PR #16` |
| 004 | `Landed 2026-11-26 via fork PR #20` |
| 005 | `Landed 2026-11-25 via fork PR #19` |
| 006 | `Landed 2026-11-26 via fork PR #21` |
| 007 | `Landed 2026-11-27 via fork PR #34` |
| 008 | `Landed 2026-11-27 via fork PR #33` |
| 009 | `Draft` (already valid, unchanged) |
