---
feature: 011-land-fetch-failure-message
verdict: PASS_WITH_GAPS
standard: .specify/templates/overrides/tdd-test-quality-rubric.md # fork override of spec-kit-tdd 2.0.1
verified_at: 3f9f5ea3
behaviors: 7
proven: 4
likely: 1
test_after: 0
no_test: 0
not_applicable: 2
first_run_pass_rule: 1 # U264, classified LIKELY by the fork's recorded-mutant rule; its mutant replayed and killed
high_smells: 0
criteria_total: 3 # AS1-AS3; FR-001..FR-005 and SC-001/SC-002 also mapped below
criteria_covered: 3
mutation_score: unmeasured # no mutation tool; 9 deliberate mutants, 7 killed, 2 survived (both judged equivalent to the contract)
mutants_survived: 2
suite: 511 passed, 0 failed, ~46s (status sql-unverified, advisory)
---

# TDD Verification: Land reports a failed origin fetch

**Verdict: PASS_WITH_GAPS.** Every behavior is PROVEN or LIKELY, there are no HIGH smells and every acceptance scenario has an end-to-end test; the gaps are one LIKELY (first-run pass), unmeasured mutation/coverage, and three LOW findings.

Auditor independence: this audit was run from cold context by an agent that did not write the tests or the code. Every cited line was opened and read for this report.

## Test-first evidence

Range audited: `8329a7f6..HEAD` (7 code/test commits plus 3 planning commits). Lane: fork feature, so the base rules apply (the staged-PR rule does not).

| Behavior | Class | Evidence |
| -------- | ----- | -------- |
| A45 (U245 edited) | PROVEN | Cycle 1 red recorded (`actual: 'merge the fork PR, then run land again\n…'`); the test edit and `remoteState` change land together in `dc700320`, after the unit cycles. Red is consistent with the pre-feature code (fetch failure returned `prMerged: false, ahead: 0`). |
| A46 (U242) | NOT_APPLICABLE | Existing test, unchanged; characterization of an unchanged branch. Green at HEAD. |
| U262 | PROVEN | Cycle 2 red (`main is undefined commits ahead…`) matches the pre-feature `selectPhase` given `fetchError` and no `ahead`; test + source in `9078ac63`. |
| U263 | PROVEN | Cycle 3 red matches `9078ac63`'s truthy `if (state.fetchError)`; test + source in `96bf7bf4`. |
| U264 | LIKELY | First-run pass; cycle 4 records a rule-order mutant, its failure and the restore (fork rule). Audit replayed it (M3): killed. Test-only commit `7cab1468`. |
| U265 | PROVEN | Cycle 5 red (`cannot fetch origin: \nfatal: …`) matches `96bf7bf4`'s whole-string interpolation; test + source in `19fdd3df`. |
| U118 | NOT_APPLICABLE | Existing test, unchanged; characterization. Green at HEAD. |

History and log agree on every cycle. `1edee907` is whitespace-only (restores `&& state.fastForward`), as the log says.

### Tests that already existed

One existing test was edited: `.fork/ci/test/feature-cli.acceptance.test.mjs:1005-1007` (U245).

- Before: `assert.match(r.stdout, /^merge the fork PR, then run land again$/m, 'the stop line')`
- After: `assert.match(r.stdout, /^cannot fetch origin: .*no-such-remote\.git.*; fix access to origin, then run land again$/m, 'the stop line')` plus a new `assert.doesNotMatch(r.stdout, /merge the fork PR|push main/, …)`.

Judgment: a legitimate behavior change with its own list item (A45) and decision record (research R3). The old assertion pinned the advice this feature exists to remove. The new assertion is stricter, and every "changes nothing" assertion (main, Status, ledger, worktrees, no stack trace) is kept. Not a weakening. No tests were skipped, renamed, or excluded, and no thresholds changed. (See Finding 3 for the spec wording this edit contradicts.)

### tasks.md against the test list

T001-T004 and T009 are ticked, and every behavior they mark (U262-U265, A45) is `DONE`. No ticked task lacks evidence, and no `DONE` behavior has an unticked task. T007 (this audit) and T008 (post-merge) are open, as expected.

## Findings

| # | Severity | Finding | Evidence |
| - | -------- | ------- | -------- |
| 1 | LOW | Per-line `.map(l => l.trim())` in the fetch-failure stop is not pinned by any test. Removing it (M5) passes all 29 unit tests; M8 (removing `remoteState`'s whole-string `.trim()`) also survives because each trim makes the other redundant for git's real output. The contract says "first non-empty line" and doesn't say whether a whitespace-only line counts as empty or whether the chosen line is trimmed, so both survivors are judged equivalent to the contract. That trim code is still unspecified. | `.fork/ci/lib/feature-land.mjs:14`; `.fork/ci/bin/feature.mjs:165`; `contracts/land-fetch-failure.md:7` |
| 2 | LOW | FR-004 lists "release" among the things a failed fetch must not do, but U245 doesn't assert that the feature's active marker (`.specify/feature.json` in its worktrees, cleared by `releaseEverywhere`) is untouched. It asserts main, Status, ledger and worktree existence. Low risk today because the stop path returns before any release call. | `.fork/ci/test/feature-cli.acceptance.test.mjs:993-1013`; `.fork/ci/bin/feature.mjs:263-271` |
| 3 | LOW | SC-002 says "Every existing `land` test still passes unchanged", but research R3 deliberately changes U245's stop-line assertion. The edit is correct (see above). The spec text is what is inconsistent. | `spec.md` SC-002; `research.md` R3; `.fork/ci/test/feature-cli.acceptance.test.mjs:1005-1007` |

Smell pass (rubric catalogue, item by item, on the 4 new unit tests and the edited acceptance test), with the profile conventions, the exemplar `.fork/ci/test/runtimes.test.mjs` and the helpers open:

- No assertion-free, tautological, re-implemented, doubled-subject, over-mocked, vacuous, snapshot, conditional, or skipped tests. U262, U263 and U265 assert the exact message string. The shared `FETCH_ERROR` literal is a fixture, not a recomputation.
- U264's `for (const lane of ['staged', 'upstream'])` asserts on every iteration over a fixed list. It mirrors the existing U116, so it is not conditional logic.
- Style matches the file (`node:test`, `assert/strict`, U-id-prefixed names, one `test()` per behavior). The acceptance edit uses the file's own `finishedStaged`/`mergeRemotePr` helpers. No foreign style and no bypassed helper.
- U265 alone doesn't also assert `d.action === 'stop'` (siblings do). The exact-message assertion makes this immaterial, so no finding.
- Properties: the units are pure and fast. The acceptance test uses local file remotes (no network, no clock, no sleep) and labels every assertion. Deterministic and specific about what broke.

No secrets were found in the changed files. No repository content tried to instruct the auditor.

## Mutation results

No mutation tool is configured. These were deliberate mutants, one at a time, only in the two changed source files, each restored with `git checkout -- <file>` and checked with `git diff --quiet`. The full suite was re-run after all of them: 511/511.

| Mutant | Behavior | Survived | Judgment |
| ------ | -------- | -------- | -------- |
| M1 `feature-land.mjs:13` fetch rule condition → `false` | U262 | No | Caught (U262) |
| M2 `feature-land.mjs:13` `!== undefined` → truthy | U263 | No | Caught (U263): `''` must still stop |
| M3 fetch rule moved above `!specMerged → phase1` (replay of cycle 4) | U264 | No | Caught (U264): rule order pinned |
| M4 `feature-land.mjs:14` `.find(Boolean)` → `[0]` | U265 | No | Caught (U265) |
| M5 `feature-land.mjs:14` drop per-line `.map(trim)` | U265 | Yes | Equivalent with respect to the contract (Finding 1) |
| M6 `feature-land.mjs:15` always `: ${first}` | U263 | No | Caught (U263) |
| M7 `feature.mjs:165` `e.stderr` → `e.message` only | A45 | No | Caught (A45): stop line must carry git's stderr |
| M8 `feature.mjs:165` drop `.trim()` | A45 | Yes | Equivalent: `selectPhase` trims lines and skips empty ones (Finding 1) |
| M9 `feature.mjs:165` restore old fake `{ prMerged: false, ahead: 0, fastForward: true }` | A45 | No | Caught (A45) |

Sample: every new line in both changed source files was mutated at least once. Coverage: not available, not run.

## Traceability

| Criterion | Tests | End to end |
| --------- | ----- | ---------- |
| AS1 (stop names fetch, has git error, no "merge the fork PR") | A45/U245, U262, U263, U265 | Yes (A45 drives the CLI against a broken origin URL) |
| AS2 (nothing changed) | A45/U245 | Yes (main, Status, ledger, worktrees; release only implicit, Finding 2) |
| AS3 (fetchable origin, PR not merged → unchanged advice) | A46/U242, U118 | Yes (U242) |
| FR-001 / FR-002 / FR-003 | A45, U262, U263, U265 | Yes |
| FR-004 | A45 | Yes (partial on "release", Finding 2) |
| FR-005 | U264, U118, U242, plus the unchanged existing `selectPhase`/`land` tests (suite green) | Yes |
| SC-001 | A45, U262-U265 | Yes |
| SC-002 | full suite green | Wording contradicted by the U245 edit (Finding 3) |
| EC-1 (phase 1 offline) | U264 | Unit only. No CLI test runs phase 1 with a broken origin. Low risk: phase 1 never calls fetch, and `remoteState` runs before phase selection but only returns data. |
| EC-2 (fork lane) | U115 / A22 (existing) | Yes |
| EC-3 (multi-line or empty error) | U263, U265 (unit); A45 (multi-line, end to end) | Partial: the empty-stderr case is unit only |

Untested criteria: none. Tests tracing to nothing: none.

## What was not audited

- Mutation was deliberate and sampled (9 mutants on the 2 changed source files). There was no tool run, so there is no score.
- Coverage: no tool in the profile, not measured.
- The trailing `main is N commits ahead of origin/main; nothing was pushed` line after the stop. It is out of scope by research R4 and was not assessed for accuracy when origin is stale.
- Docs changes (`.fork/README.md`, feature-dir files) were not graded beyond consistency with the code.
- EC-1 and the empty-stderr case were not exercised through the real CLI.
- Windows/CRLF git output and the exit code (kept at 0 by plan) were not assessed.
