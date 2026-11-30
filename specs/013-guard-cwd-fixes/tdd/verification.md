---
feature: 013-guard-cwd-fixes
verdict: PASS_WITH_GAPS
standard: .specify/templates/overrides/tdd-test-quality-rubric.md # fork override of spec-kit-tdd 2.0.1
verified_at: bc6b2b1b
behaviors: 8
proven: 5
likely: 2 # A2, A6: first-run pass with a recorded killed mutant (fork rule, spec 010 T069); both replayed
test_after: 0
no_test: 0
not_applicable: 1 # A3 = existing U101
high_smells: 0
criteria_total: 7 # acceptance scenarios US1-AS1..3, US2-AS1..4
criteria_covered: 7
mutation_score: unmeasured # no mutation tool; 10 deliberate mutants, 8 killed, 2 survived (1 equivalent, 1 real)
mutants_survived: 2
suite: 522 passed, 0 failed, 42s (sql-unverified, advisory)
---

# TDD Verification: shell guard follows the snapshotted checkout and survives a removed cwd

**Verdict: PASS_WITH_GAPS.** Every behavior has a recorded red or a replayed killed mutant, no existing test was weakened,
and all 7 acceptance scenarios reach the real CLI; the gap is one surviving mutant: the post-check's "absent or relative
cwd still fails closed" half has no test (Finding 1).

The audit ran from cold context in a fresh agent that did not write these tests or this code. Every test and the guard
source were re-read as they stand at `bc6b2b1b`.

## Test-first evidence

Lane is `fork feature` (plan.md:19), so the base rules plus the fork's first-run-pass rule apply; the staged-PR rule does
not.

| Behavior | Class          | Evidence |
| -------- | -------------- | -------- |
| A1       | PROVEN         | Cycle 1 red (`FR-002: Y keeps its own active feature`, X's bytes over Y's); `20cf9226` adds the test and the one-line fix together. Replayed by mutant M1 with the identical failure. |
| A2       | LIKELY         | Cycle 2: no red (cycle 1's fix already covers it); recorded mutant `activePath(snap.checkout)` -> `activePath(root)` killed. Replayed (M1): `FR-001: the snapshotted checkout X is restored`, same actual/expected as logged. Test-only commit `0dad2607`. |
| A3       | NOT_APPLICABLE | Existing `U101` (feature-guard.acceptance.test.mjs:123), unchanged; characterization of unchanged behavior (US1-AS3). No cycle entry, as tasks.md intends (spec 012 audit Finding 6). Note: the code it runs through did change (line 94); U101 still passes, and M1 shows it cannot tell `root` from `snap.checkout` (same checkout), which is expected. |
| A4       | PROVEN         | Cycle 3 red (`FR-003: the removed worktree is not recreated`, `actual: false`); `fc56aba0` test + fix together. Replayed by M2, identical failure. |
| A5       | PROVEN         | Cycle 4 red (`not a deny`, `actual: 'deny'`); `9fd1a9e6` test + fix together. Replayed by M3, identical failure. |
| A6       | LIKELY         | Cycle 6: no red (owner check already first); recorded mutant `owner && !cwdRemoved(...)` killed. Replayed (M6): `actual: undefined, expected: 'deny'`. Test-only commit `942e710d`. |
| A7       | PROVEN         | Cycle 7 red (`FR-005: no block`, `actual: 'block'`); `eb717bc5` test + fix together. Replayed by M7, identical failure. |
| A8       | PROVEN         | Cycle 5 red against cycle 4's minimal green. History corroborates: `9fd1a9e6` has the bare `!existsSync(input.cwd)` (which lets an absent cwd through), `817cd016` adds A8 and `cwdRemoved`. Recorded mutant (drop `isAbsolute`) replayed as M5, killed. The mid-cycle regex `s` flag was added to the new test before its first green, and only lets `.*` cross git's multi-line stderr; it does not loosen what is asserted. |

Behaviors classified by the fork first-run-pass rule: 2 (A2, A6); both mutants replayed, both killed.

**Existing tests.** The feature's diff against `main` removes exactly one line in the test file: the helper import gained
`worktreeAdd` (feature-guard.acceptance.test.mjs:10). No assertion removed or loosened, no test renamed, skipped or
excluded, no config or threshold touched. **None weakened.**

**tasks.md vs test list.** T001-T009 and T012 are ticked and every behavior they mark (A1, A2, A4-A8) is `DONE`. T010
(quickstart) is ticked with its result recorded, and matches this audit's rerun (52/52 file, 522/522 suite). T011 is
unticked and marked post-merge; it is not a behavioral task. No unearned tick, no behavior done but unticked.

**Cycle log vs history.** Suite counts step 515 -> 522 across seven new tests, matching the seven `S013-*` tests in the
file today. No discrepancy found.

## Findings

| # | Severity | Finding | Evidence |
| - | -------- | ------- | -------- |
| 1 | MED | Surviving mutant M10: `bashPost`'s removed-cwd test can be widened to `!existsSync(input.cwd ?? '')` and all 52 guard tests still pass. With that bug, a post-check whose `cwd` is absent or relative returns the "no longer exists" warning instead of the "feature-guard failed" block, contradicting FR-005's "absolute path" qualifier and the spec Assumption that a missing or relative cwd is unreadable input that fails closed. A8 pins this only for `--bash-pre`; the post side shares `cwdRemoved` today, so the gap is latent, not a live bug. Not `HIGH`: no `DONE` behavior claims the post-side fail-closed case (A7 claims the removed-cwd warning, A8 is pre-only). Should assert: `--bash-post` with `cwd` absent, and with a relative `cwd`, returns `decision: "block"` with a `feature-guard failed:` reason. | `.fork/ci/bin/feature-guard.mjs:83`; `.fork/ci/test/feature-guard.acceptance.test.mjs:633` (pre-only); `spec.md` FR-005, Assumptions |
| 2 | LOW | US2-AS4 lists five fail-closed conditions; A8 covers three (absent, relative, not a checkout). The other two ("input it cannot read", "unreadable active-feature file") are pinned by existing U218 and U227, which tasks.md names, but the test list's `traces` for US2-AS4 point at A8 only, so the list understates its own coverage map. | `specs/013-guard-cwd-fixes/tdd/test-list.md:28`; `.fork/ci/test/feature-guard.acceptance.test.mjs:418`, `:434` |
| 3 | LOW | A8 builds the full `removedCwd()` fixture (two checkouts plus a removed worktree) but uses only `x` as a base for the hook input; the removed worktree plays no part in any of its three cases. Heavier setup than the behavior needs, and it reads as if the removed directory mattered. | `.fork/ci/test/feature-guard.acceptance.test.mjs:634` |
| 4 | LOW | The test list marks A3 `DONE` though no cycle produced it; its real class is characterization (existing U101). Intentional per tasks.md, recorded here so the `DONE` is not read as a cycle claim. | `specs/013-guard-cwd-fixes/tdd/test-list.md:23` |

Smell pass, item by item over the seven new tests (feature-guard.acceptance.test.mjs:549-645): no assertion-free,
tautological, re-implemented, doubled-subject, over-mocked, vacuous, snapshot, or skipped tests. Every test drives the
real CLI (`node feature-guard.mjs`) with hook JSON against real git fixtures; nothing is doubled. Message assertions
(A5, A7) match the contract's required content (names the directory, says the feature was not checked), not a whole log
string. A8's loop iterates a fixed, labelled table and asserts on every iteration, the same pattern as the file's
existing owner-only test (line 370); it is not conditional logic. Style matches the file: `test()` per behavior, ids in
titles, `node:assert/strict`, `git-fixture.mjs` helpers (`worktreeAdd` reused, not hand-rolled), shared `guard`/`bash`/
`post`/`reasonOf` helpers. Fixtures (`twoHeldCheckouts`, `removedCwd`) are factories, not copied setup.

Properties: isolated (fresh temp repos per test under `helpers/temp-root.mjs`), deterministic (no clock, network, sleep or
order dependence), fast (guard file 52 tests in 6.7 s), specific (every assertion carries an FR-labelled message), and
refactor-insensitive (observes only stdout, exit status and files on disk).

## Mutation results

No mutation tool in the profile. Deliberate mutants on `.fork/ci/bin/feature-guard.mjs`, the only source file the feature
changed. Each was applied by an exact-match script (target found exactly once), confirmed with `git diff`, run, restored
with `git checkout -- .fork/ci/bin/feature-guard.mjs`, and `git diff --quiet` confirmed clean; full suite re-run green
(522/522) after the last one.

| Mutant | Behavior | Survived | Judgment |
| ------ | -------- | -------- | -------- |
| M1 `:94` `activePath(snap.checkout)` -> `activePath(root)` (the pre-fix code) | A1, A2 | No | A1 and A2 both fail with the logged messages; U101 passes (same checkout, expected) |
| M2 `:93` drop `if (!existsSync(snap.checkout)) return` | A4 | No | `FR-003: the removed worktree is not recreated` |
| M3 `:64` drop the pre-check's removed-cwd branch | A5 | No | `not a deny`; A6 still passes (owner check runs first), as it should |
| M4 `:54` drop `typeof cwd === 'string' &&` | A8 | Yes | Equivalent: `isAbsolute(undefined)` throws, and the existing catch (`:154`) still denies with `feature-guard failed: … The command was refused`. Observable contract unchanged |
| M5 `:54` drop `isAbsolute(cwd) &&` | A8 | No | relative case allowed -> `actual: undefined, expected: 'deny'` |
| M6 `:63` owner check skipped when cwd removed | A6 | No | `actual: undefined, expected: 'deny'` |
| M7 `:83` drop the post-check's removed-cwd branch | A7 | No | `FR-005: no block` |
| M8 `:56` warning text no longer names `${cwd}` | A5, A7 | No | both fail on "names the missing directory" |
| M9 `:83` warning returned with `decision: 'block'` added | A7 | No | `FR-005: no block` |
| M10 `:83` `cwdRemoved(input.cwd)` -> `!existsSync(input.cwd ?? '')` (post only) | none | Yes | **Real survivor**: Finding 1. Whole guard file (52 tests) passes |

Sampled: all 7 new behaviors (A1, A2, A4-A8) plus one boundary probe with no owning behavior (M10). Every changed line of
the source diff had at least one mutant. Coverage: not available (profile `coverage: null`).

## Traceability

| Criterion | Tests | End to end |
| --------- | ----- | ---------- |
| US1-AS1 (FR-001, FR-002, SC-001) | A1 | Yes |
| US1-AS2 (FR-001) | A2 | Yes |
| US1-AS3 | A3 = U101 | Yes |
| US2-AS1 (FR-004, SC-002) | A5 | Yes |
| US2-AS2 (FR-004, SC-002) | A6 | Yes |
| US2-AS3 (FR-005) | A7 | Yes |
| US2-AS4 (FR-006) | A8; also U218, U227 (Finding 2) | Yes |
| EC-1 (FR-003) | A4 | Yes |
| EC-2 | U104 (no-snapshot path; out of scope per test list) | Yes |
| EC-3 | U103 | Yes |
| SC-003 | full suite, 522/522 | n/a |

Every claimed test exists and runs (verified by running each `S013-*` title through `tdd.mjs single` during the mutant
runs, and the whole file). Untested criteria: none. Untested requirement detail: FR-005's "absolute" qualifier on the
post side (Finding 1). Tests tracing to nothing: none.

## What was not audited

- Mutation was by 10 hand-made mutants on the one changed source file, not a tool run; it is a sample, not a score.
- Coverage: no tool in the profile; not measured.
- The spec's stated known limit (a command that removes the session's cwd and also changes another held checkout's
  active feature) has no test by design and was not assessed.
- The real Claude Code harness was not driven: the tests feed hook-shaped JSON to the CLI. Whether the harness actually
  reports the post-command cwd for `--bash-post` (the premise of A1) rests on the dogfood record, not on this audit.
- The live dogfood replays (SC-001, SC-002 in a real session) and post-merge task T011 were not exercised.
- Shared libraries (`feature-state.mjs`, `feature-git.mjs`, `feature-shell.mjs`) were not changed by the feature and were
  not re-graded.
- Performance: no criterion; not assessed beyond wall time (suite 42 s, guard file 6.7 s).
