---
feature: 011-land-fetch-failure-message
loop: outside-in
profile: .specify/memory/tdd-profile.md
spec_criteria: 3
planned_at: 37d37cd0
updated_at: 4ddd3d7c
suite_baseline: green
---

# Test List: Land reports a failed origin fetch

Ids continue the fork-ci series (spec 010 ended at A44 and U261) so each id is also the test's name prefix.
Traces: `AS1`–`AS3` are User Story 1's acceptance scenarios in `spec.md`; `FR-*` and `EC-*` (Edge Cases, in order) as written there.

## Outer loop: acceptance behaviors

| id  | behavior | traces | kind | state | test |
| --- | -------- | ------ | ---- | ----- | ---- |
| A45 | A PR-lane `land` with spec merged and origin's URL broken prints `cannot fetch origin: <git's error>; fix access to origin, then run land again`, never "merge the fork PR", and changes nothing (main, Status, ledger, worktrees) | AS1, AS2, FR-001, FR-002, FR-003, FR-004 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U245` (existing test; its stop-line assertion pinned the old advice and is corrected) |
| A47 | The fetch-failure stop keeps the feature's hold: the spec worktree's active marker still names it (T011, audit Finding 2) | AS2, FR-004 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U245` (extended) |
| A46 | With origin fetchable and the fork PR not merged, land still says "merge the fork PR, then run land again" | AS3, FR-005 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U242` |

## Inner loop: unit behaviors

### `.fork/ci/lib/feature-land.mjs` (`selectPhase`)

| id   | behavior | traces | kind | state | test |
| ---- | -------- | ------ | ---- | ----- | ---- |
| U262 | Spec merged with `fetchError: 'fatal: x'` → `stop` with `cannot fetch origin: fatal: x; fix access to origin, then run land again`, no "merge the fork PR" or "push main" | FR-001, FR-002, FR-003 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U262` |
| U263 | Spec merged with `fetchError: ''` → `stop` with `cannot fetch origin; fix access to origin, then run land again` (no empty `: ` part) | FR-002, EC-3 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U263` |
| U264 | Spec not merged with `fetchError` set → still `phase1` (phase 1 needs no origin) | EC-1, FR-005 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U264` |
| U265 | Spec merged with a multi-line `fetchError` → the stop is one line carrying the first non-empty line (added mid-loop: A45 showed git prints five lines) | FR-002, EC-3 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U265` |
| U266 | Spec merged, `fetchError` with blank, padded and CRLF lines → the stop carries the first line, trimmed (T010, audit Finding 1) | FR-002, EC-3 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U266` |
| U118 | Spec merged, no `fetchError`, PR not merged, 0 ahead → "merge the fork PR, then run land again" | AS3, FR-005 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U118` |

### `.fork/ci/bin/feature.mjs` (`remoteState`)

Covered end to end by A45 (the git error text in the stop line comes from here); it shells out to git, so no unit test.

## Invariants and edge cases still to place

None.

## Out of scope

- Fork-lane features (EC-2): they never fetch origin; covered by the existing U115 / A22.
- The trailing `main is N commits ahead` report after the stop: reads the local ref, changes nothing (research R4).
- Exit code: stops keep exit `0` like the other stops (plan Constraints).

## Verification commands

- Single test: `node .fork/ci/bin/tdd.mjs single {file} "{name}"`
- File: `node .fork/ci/bin/tdd.mjs file {file}`
- Full suite: `node .fork/ci/bin/tdd.mjs suite`
- Coverage: none
- Mutation: none
