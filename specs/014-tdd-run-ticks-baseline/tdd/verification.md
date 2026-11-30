---
feature: 014-tdd-run-ticks-baseline
verdict: FAIL
standard: .specify/templates/overrides/tdd-test-quality-rubric.md # fork override of spec-kit-tdd 2.0.1
verified_at: 3dc21f88
round: 1
behaviors: 3
proven: 2
likely: 0
not_applicable: 1 # A3 characterization (BASELINE)
test_after: 0
no_test: 0
high_smells: 2
criteria_total: 5 # US1-AS1..AS5
criteria_covered: 4 # AS4 is traced by A1 but nothing asserts it (Finding 2)
mutation_score: unmeasured # no mutation tool; 7 deliberate mutants on the 2 changed command files, 4 killed, 3 survived
mutants_survived: 3 # M2, M3 inside DONE A1 (HIGH); M7 inside DONE A2 (MED)
suite: 518 passed, 0 failed, 44s
---

# TDD Verification: the TDD loop ticks a verified characterization task

**Verdict: FAIL.** Two deliberate mutants that turn the tick rule's meaning around survive inside `DONE` behavior A1:
`never tick` → `always tick` (M3) and `all of them qualify` → `any of them qualify` (M2). A1 checks that certain phrases
appear, not which way the rule points, and US1-AS4 (the several-behaviors rule) has no assertion at all.

The discipline itself holds. A1 and A2 each have a recorded red, which this audit reproduced independently. Each test
landed with its source in one per-cycle commit. A3 is a proper characterization with a recorded killed mutant, and
this audit replayed that mutant. No existing test was touched.

**Independence:** this audit ran from cold context in a session that wrote none of the feature's tests or prose.
Every cited line was opened directly.

## Test-first evidence

| Behavior | Class | Evidence |
| -------- | ----- | -------- |
| A1 | PROVEN | cycle 1 red recorded (`expected one baseline-tick fork block in "### Phase 6"`); `af4ae14b` adds the test and both copies' Phase 6 edit together; red reproduced by this audit: HEAD's test against the copies at `7c3bb79d` → `not ok 1 … source copy: expected one baseline-tick fork block in "### Phase 6"` |
| A2 | PROVEN | cycle 2 red recorded (`… in "### Phase 1"`), plus a second recorded red after the first wording; `bcc36b71` adds the test and both copies' Phase 1 edit together; red reproduced the same way: `not ok 2 … in "### Phase 1"` |
| A3 | NOT_APPLICABLE | characterization (`BASELINE`); the symlink is unchanged by the feature; baseline pass, mutant (link repointed to the source copy), failure and restore recorded in cycle 3; replayed here in a scratch copy: caught |

Behaviors classified by the first-run-mutant fork rule: 0. The staged-PR fork rule does not apply (`**Lane**: fork
feature`).

Existing tests vs `2cc2822f`: none changed. The feature adds one test file (`.fork/ci/test/tdd-run-baseline.test.mjs`).
The one config change is a comment in `.specify/extensions/.markdownlint-cli2.jsonc` (`"default": false` is
unchanged). No skip, filter, exclusion or threshold change.

tasks.md vs list: T002/T004 `[A1]` `[X]` with A1 `DONE`; T003/T005 `[A2]` `[X]` with A2 `DONE`; T001 `[A3]` `[X]` with
A3 `BASELINE` and a recorded killed mutant (cycle 3), which is exactly what the amended Phase 6 permits (SC-001
dogfood, ticked in `28c18967` alongside its cycle entry). No unearned tick.

## Findings

| # | Severity | Finding | Evidence |
| - | -------- | ------- | -------- |
| 1 | HIGH | Vacuous assertion (survivor M3): A1 asserts that the phrases `` `BASELINE` without a recorded killed mutant ``, `` `RED`, `GREEN`, or `BLOCKED` `` and `no behavior marker` occur in the Phase 6 block, but not that they are forbidden. Rewriting both copies to `Always tick a task with no behavior marker, always tick one whose behavior is …` passes 3/3. A1's name promises "keep the rest open" (US1-AS2, AS3, FR-002). It should match the prohibition itself, e.g. `/Never tick a task with no behavior marker, never tick one whose behavior is `RED`, `GREEN`, or `BLOCKED`, or `BASELINE` without a recorded killed mutant/` on the flattened block, or compare the whole block to a fixed expected text taken from contracts/tick-rule.md | `.fork/ci/test/tdd-run-baseline.test.mjs:43-45`; prose at `speckit.tdd.run.md:270-272`, `SKILL.md:278-280` |
| 2 | HIGH | Untested criterion (survivor M2): A1 traces US1-AS4 ("if any is in another state, it stays open"), but nothing asserts the several-behaviors rule. Changing `ticked only when all of them qualify` to `… any of them qualify` in both copies passes 3/3. The test list overstates its coverage. It should assert `/A task that names several behaviors is ticked only when all of them qualify/` (or the fixed-text comparison from Finding 1) | `.fork/ci/test/tdd-run-baseline.test.mjs:37-52` (no assertion); prose at `speckit.tdd.run.md:268-269`, `SKILL.md:276-277`; `tdd/test-list.md:24` traces |
| 3 | MED | Survivor M7 in A2: the block's "Verify it with a deliberate mutant" clause is not pinned. `Skip the deliberate mutant; just record the mutant, …` passes 3/3. A2's literal claim (record the mutant, output and restore before `BASELINE`) still holds under M7, and the clause is upstream text, so this is graded MED rather than HIGH. But the fork block exists to keep the characterization verified, and contracts/tick-rule.md says "verifies it with a deliberate mutant … and records". It should add `assert.match(block, /Verify it with a deliberate mutant, and record/)` | `.fork/ci/test/tdd-run-baseline.test.mjs:58-62`; prose at `speckit.tdd.run.md:173`, `SKILL.md:181` |
| 4 | LOW | Test list `updated_at` was left at the planning commit `4fd424a7`, although A1–A3 changed state in `af4ae14b`, `bcc36b71` and `28c18967` | `specs/014-tdd-run-ticks-baseline/tdd/test-list.md:7` |

Smells checked and not found: assertion free, tautological, re-implemented expectation, doubled subject, over-mocked,
snapshot, conditional logic (the `for` loop at `:47-51` asserts for each fixed copy and always runs both), skipped,
implementation coupled, assertion roulette (every assertion is labelled), magic values, non-determinism, sleepy,
redundant, framework under test, duplicated setup, unclear names. Style matches its sibling doc test
`.fork/ci/test/tdd-docs.test.mjs` (same `temp-root` import, `ROOT`, `node:assert/strict`, labelled `assert.match`). The
private `phase()` slicer, written instead of reusing `section()`, is justified in cycle 1's note: `section()` is exported
from a test file and collapses whitespace, and it is not one of the profile's `helpers`. So it is not a bypassed utility.
Mystery guest does not apply: the real command files are the feature's entry point (test list, outer loop preamble).

Properties: the tests are isolated (read-only, no shared state), deterministic and fast (3 tests in ~7 ms), and every
failure names the copy and the rule that broke. They are sensitive to rewording by design (they pin vendored prose). A
reflow of the fork block's line breaks is tolerated through `flat()`, except in the raw identity check, which is the
point.

## Mutation results

No mutation tool in the profile. These were deliberate mutants, one at a time, on the two changed command files only.
Each was applied with `perl -pi`, run with `node .fork/ci/bin/tdd.mjs file .fork/ci/test/tdd-run-baseline.test.mjs`,
restored with `git checkout -- <both copies>`, and confirmed by `git status --short` coming back empty.

| Mutant | File(s) | Behavior | Survived | Judgment |
| ------ | ------- | -------- | -------- | -------- |
| M1 `all of them qualify` → `any of them qualify`, rendered copy only | `SKILL.md:277` | A1 | No | Caught by the identity check (`the Phase 6 fork block must be identical in both copies`) |
| M2 same change, both copies | `speckit.tdd.run.md:269`, `SKILL.md:277` | A1 | **Yes** | Real: the multi-behavior quantifier (US1-AS4) is unpinned. Finding 2 |
| M3 `Never tick … never tick one` → `Always tick … always tick one`, both copies | `speckit.tdd.run.md:270`, `SKILL.md:278` | A1 | **Yes** | Real: the stay-open polarity (US1-AS2, AS3) is unpinned. Finding 1 |
| M4 `` `BASELINE` with a recorded killed mutant (the `` → `without`, both copies | `speckit.tdd.run.md:266`, `SKILL.md:274` | A1 | No | Caught (`ticks DONE or BASELINE with a recorded killed mutant`) |
| M5 `then set the state to `BASELINE`` → `` `DONE` ``, both copies | `speckit.tdd.run.md:175`, `SKILL.md:183` | A2 | No | Caught (`BASELINE is set after the mutant is recorded`) |
| M6 drop `the test's failure output under it,`, both copies | `speckit.tdd.run.md:174`, `SKILL.md:182` | A2 | No | Caught (`the mutant, its failure output and the restore are recorded in the cycle log`) |
| M7 `Verify it with a deliberate mutant, and record` → `Skip the deliberate mutant; just record`, both copies | `speckit.tdd.run.md:173`, `SKILL.md:181` | A2 | **Yes** | Real but outside A2's literal claim. Finding 3 |
| A3 replay: link repointed to the source copy | scratch copy only | A3 | No | Caught (`the project skill must be the rendered copy the test pins`) |

Red replays: HEAD's test file run against the three command and link paths exported from `7c3bb79d` (before the
feature) in a scratch directory. Result: A1 and A2 failed with their recorded messages, and A3 passed. The A3 mutant was
replayed in that same scratch copy, not in the tree, because the symlink is not a file the feature changed (Hard Rule 4).

Sampled: both `DONE` behaviors, 7 mutants on the two changed files, plus the A3 replay. After the last restore, the full
suite ran green (518/518) and `git status --short` was clean.

## Traceability

| Criterion | Tests | End to end | Note |
| --------- | ----- | ---------- | ---- |
| US1-AS1 | A1 | Yes (reads the real command files) | the positive tick phrase is pinned (M4 caught) |
| US1-AS2 | A1 | Weak | the phrase is present, but its polarity is unpinned (M3). Finding 1 |
| US1-AS3 | A1 | Weak | same as AS2 (M3). Finding 1 |
| US1-AS4 | A1 (traced only) | **No** | no assertion (M2). Finding 2 |
| US1-AS5 | A1, A2, A3 | Yes | identity (M1), presence (block regex) and link (A3 replay) all caught |
| FR-001 | A1 | Partial | quantifier unpinned (Finding 2) |
| FR-002 | A1 | Partial | polarity unpinned (Finding 1) |
| FR-003 | A2 | Yes | M5, M6 caught |
| FR-004, FR-005 | A1, A2, A3 | Yes | |
| FR-006 | A1, A2 | Yes | the `<!-- fork: baseline tick (spec 014) -->` marker is required by `BLOCK` |
| SC-001 | none (dogfood T007, cycle 3 note) | n/a | agent behavior, declared out of the suite's scope in the test list |
| SC-002 | A1, A2, A3 | Yes | |
| SC-003 | full suite | Yes | 518/518 (515 baseline + 3 new) |

Untested criteria: US1-AS4. Tests tracing to nothing: none.

## What was not audited

- Whether an agent actually obeys the amended prose (SC-001) is not testable by the suite. It rests on the
  single dogfood run in cycle 3. That run was a self-report, and this audit did not re-run the loop.
- Mutation coverage was 7 hand mutants on the two changed command files, not exhaustive. There is no mutation or
  coverage tool. Wording changes outside the two fork blocks were not sampled.
- `.specify/extensions/.markdownlint-cli2.jsonc` (comment-only change) and the spec docs (research.md R1, quickstart)
  were read for consistency, not graded.
- Other installed copies of the command for agents other than Claude (if any are rendered later) are out of scope. Only
  the Claude rendering exists in this tree.
- Performance: no criterion, not assessed beyond the suite's wall time (44 s, dominated by other fork-ci tests).
