---
feature: 014-tdd-run-ticks-baseline
verdict: PASS_WITH_GAPS
standard: .specify/templates/overrides/tdd-test-quality-rubric.md # fork override of spec-kit-tdd 2.0.1
verified_at: b56d29fc # plus the uncommitted working tree (T014/T015 test change, cycle 6, tasks ticks)
round: 3 (quick)
behaviors: 3
proven: 2
likely: 0
not_applicable: 1 # A3 characterization (BASELINE)
test_after: 0
no_test: 0
high_smells: 0
criteria_total: 5 # US1-AS1..AS5
criteria_covered: 5
mutation_score: unmeasured # quick: Phase 4 skipped; cycle 6 self-reports M8-M12 killed (not replayed by this run)
mutants_survived: unmeasured
suite: 518 passed, 0 failed, 43s
---

# TDD Verification: the TDD loop ticks a verified characterization task

**Verdict: PASS_WITH_GAPS.** There is no HIGH smell and no untested criterion. Round 2's blocking finding (M8, the
tick action unpinned) is answered by a whole-block comparison. But this run is `quick`, so test strength is
unmeasured. It was also **not independent**: the session running it wrote the T015 assertions, and that work is
uncommitted.

What changed since round 2 (working tree on `b56d29fc`): `.fork/ci/test/tdd-run-baseline.test.mjs` gained two
hand-written constants (`EXPECTED_PHASE1`, `EXPECTED_PHASE6`) and one `assert.equal(block, EXPECTED_*)` at the end of
A1 (`:72`) and of A2 (`:91`). No line was removed (`git diff -U0 HEAD` shows additions only). The command copies and
the symlink are unchanged (`git diff -- .specify .claude` is empty).

**Independence:** not independent. This session wrote T015's test change and its cycle-6 entry. To compensate, the
smell pass was delegated to a fresh-context subagent, and every line it cited was re-opened before grading (two
findings upheld, three rejected; see below). The round-2 full audit, at `b56d29fc` before T015, was independent.

## Test-first evidence

| Behavior | Class | Evidence |
| -------- | ----- | -------- |
| A1 | PROVEN | cycle 1 red recorded and reproduced in round 2 (`af4ae14b`, test and prose together). Strengthening cycles 4 (round 2 replayed M2 and M3 as killed) and 6 (self-reported M8, M9, M10, M11 killed; not replayed here, quick mode, and uncommitted, so history cannot order it) |
| A2 | PROVEN | cycle 2 red recorded and reproduced in round 2 (`bcc36b71`). Cycle 5 M7 replayed in round 2 as killed. Cycle 6 M12 self-reported, not replayed |
| A3 | NOT_APPLICABLE | characterization (`BASELINE`); mutant recorded in cycle 3 and replayed in round 2 in a scratch copy: caught |

The first-run-mutant fork rule applies to the strengthening assertions of cycles 4–6, not to whole behaviors, which
keep their cycle 1–2 reds. The staged-PR rule does not apply (`**Lane**: fork feature`).

Existing tests vs `2cc2822f`: none changed (unchanged since round 2). The working-tree diff is purely additive.

tasks.md vs list: T014 and T015 `[A1]` are `[X]` with A1 `DONE`, and their done-conditions name the mutants cycle 6
records as killed. Every other tick matches round 2. No unearned tick, and no open task with a `DONE` behavior.

Cycle log vs files: consistent. Cycle 6 describes exactly the two `assert.equal` lines and the two constants present
at `:40-57`, `:72`, `:91`, and claims test-only changes, which the empty `.specify`/`.claude` diff confirms.

## Findings

| # | Severity | Finding | Evidence |
| - | -------- | ------- | -------- |
| 1 | LOW | Misleading provenance. The comment and both equality messages say the constants are the blocks "as contracts/tick-rule.md defines them". The contract holds a prose summary and a tick table, not this literal text: the constants were taken from the vendored prose (already pinned by phrase checks and audited in rounds 1–2) and checked against the contract's meaning. They are hand-written literals, so this is not a tautological or re-implemented expectation. But the stated oracle is not where the text lives. Word it as "the approved text of the fork block (contracts/tick-rule.md states its rules)", or quote the literal blocks in the contract | `.fork/ci/test/tdd-run-baseline.test.mjs:37, 72, 91`; `contracts/tick-rule.md:7-24` |
| 2 | LOW | Weak failure specificity on the whole-block checks. When only the equality fails (a flipped verb, an inserted clause), node prints two ~500-character single-line strings, and the changed word must be found by eye. Comparing the arrays of clauses (`deepEqual` on the split block vs the un-joined constant) would point at the sentence | `.fork/ci/test/tdd-run-baseline.test.mjs:72, 91` |

Subagent findings rejected after vetting:

- "Redundant test" (MED) for `:64-71` and `:86-90`: these are overlapping *assertions* inside one test, not a second
  test at the same level, and they run first to name the rule that broke. The subagent itself grants that they earn
  their place.
- "Eager test" (MED) for A1: the test list defines A1 as one behavior that includes the identity and the removal of the
  old wording (`tdd/test-list.md`, A1 row), and every assertion is labelled.
- "Duplicated setup" (LOW) for `phase()`/`flat`: the cycle 1 note justifies the private slicer. `section()`
  (`tdd-docs.test.mjs:15-21`) flattens whitespace, but the raw identity check needs the unflattened text. Both
  earlier rounds accepted this.

Smells checked and not found (subagent pass, vetted): assertion free, tautological, re-implemented expectation,
doubled subject, over-mocked, vacuous, self-approving snapshot (the constants mirror prose that was independently pinned
and audited before T015, so they were not generated and accepted in one step; see Finding 1 for the comment), conditional
logic, skipped, implementation coupled, assertion roulette, magic values, mystery guest, non-deterministic, sleepy,
foreign style, bypassed utility, framework under test, unclear name. No secrets, and no embedded instructions.

Properties: isolated, deterministic, fast (3 tests, about 8 ms). Insensitive to re-wrapping, and sensitive to any
rewording by design. Latent: `phase()` matches `\n### Phase 1` by prefix, so a future `### Phase 10` heading placed
before Phase 1 could be mis-sliced. There is none today (headings Phase 0–7 at `speckit.tdd.run.md:114-285`), so this
is not a finding.

## Mutation results

Not measured in this run (`quick`). For reference only, not re-verified here:

- round 2 (independent, at `b56d29fc`): M2, M3 and M7 killed; M8, M10 survived; M9, M11 and M12 judged outside
  the criteria.
- cycle 6 (self-reported by this session, uncommitted): M8, M9, M10, M11 and M12 killed by the new equality checks,
  with the suite at 518/518 after the restores.

## Traceability

| Criterion | Tests | End to end | Note |
| --------- | ----- | ---------- | ---- |
| US1-AS1 | A1 | Yes | the tick action is now inside the whole-block check (`:72`); M8 killed per cycle 6, not replayed |
| US1-AS2, AS3 | A1 | Yes | `:68` polarity (M3 replayed in round 2) and `:72` |
| US1-AS4 | A1 | Yes | `:70` (M2 replayed in round 2) and `:72` |
| US1-AS5 | A1, A2, A3 | Yes | identity check, block presence, link |
| FR-001, FR-002 | A1 | Yes | `:64-72`; additive contradiction covered by `:72` (M10 per cycle 6) |
| FR-003 | A2 | Yes | `:86-91` |
| FR-004, FR-005 | A1, A2, A3 | Yes | |
| FR-006 | A1, A2 | Yes | the marker is required by `BLOCK` and by both constants |
| SC-001 | none (dogfood T007, cycle 3) | n/a | agent behavior, out of the suite's scope by the test list |
| SC-002 | A1, A2, A3 | Yes | |
| SC-003 | full suite | Yes | 518/518, 43 s |

Untested criteria: none. Tests tracing to nothing: none.

## What was not audited

- **Test strength (Phase 4) was skipped (`quick`).** Cycle 6's kills of M8–M12 are self-reported by the session
  that wrote the change, and no mutant was replayed in this run.
- **Independence:** the auditing session wrote T015. Only the smell pass was done from fresh context.
- **Ordering of cycle 6:** the change is uncommitted, so git history cannot corroborate it.
- Whether an agent obeys the amended prose (SC-001) rests on the single self-reported dogfood run in cycle 3.
- Wording outside the two fork blocks (upstream text) was not sampled. There is no mutation or coverage tool.
- Performance: not assessed beyond the suite's wall time (43 s, dominated by other fork-ci tests).
