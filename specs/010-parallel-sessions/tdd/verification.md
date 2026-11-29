---
feature: 010-parallel-sessions
verdict: FAIL
standard: .specify/templates/overrides/tdd-test-quality-rubric.md # fork override of spec-kit-tdd 2.0.1, including the first-run rule added by T069; fork lane, so the staged-PR rule does not apply
verified_at: 8b9e5624
behaviors: 254 # 251 DONE + 3 BASELINE
proven: 188
likely: 63 # 62 by the fork first-run rule (61 + U213), 1 by the base rule (U212)
test_after: 0
no_test: 0
not_applicable: 3
high_smells: 1 # U103 (vacuous: a crashing --bash-post passes)
mutants_survived_in_done: 2 # U103 (crash path), U126 ("any case")
weakened_existing_tests: 1 # spec 003 U35, loosened beyond the T069 need and not compensated
criteria_total: 45 # 39 acceptance scenarios + 6 success criteria
criteria_covered: 42 # SC-001, SC-005, SC-006 manual by the test list
mutation_score: null # no mutation tool (profile mutation: null); 27 deliberate mutants, 22 killed by the suite, 5 survived (2 HIGH, 1 weakened-test, 2 MED)
mutants_survived: 5
suite: 456 passed, 0 failed, 47.2s
---

# TDD Verification: Safe parallel sessions (re-audit, T082)

**Verdict: FAIL.** Two deliberate mutants survive inside `DONE` behaviors:
- a `--bash-post` that crashes on every unheld command passes all 93 acceptance tests (U103);
- a case-sensitive "post-merge" heading match passes U126, which claims "any case".

Separately, spec 003's U35 was loosened further than the T069 rule needed.

The rest is in good shape:
- the Phase 9 remediation landed as recorded;
- all 254 `traces` cells resolve to passing tests in the named file;
- no behavior is `TEST_AFTER`;
- 22 of 27 mutants were killed.

**Independence.** This audit ran in a fresh session (T082) that wrote none of the tests. The smell pass went to a separate fresh-context subagent that was told not to read the earlier report or the cycle log. Every line it cited was re-opened here before being reported. One of its two HIGHs was rejected; see "Rejected".

**Standard changed by the feature under audit.** T069 added the rubric's "first-run pass with a recorded mutant" rule. Without that rule, 62 of the 63 `LIKELY` would be `TEST_AFTER`. The rule is an owner decision. It settles a real conflict between the spec 005 and spec 007 audits, it is pinned by U211, and it applies to every fork feature from 010 on. As the rule requires, this audit replayed a sample of the recorded mutants (9 of 62, all killed; see Mutation results). It is reported here so the `LIKELY` count is read against the rule that produced it.

## Test-first evidence

| Class | Count | Behaviors | Evidence |
|-------|-------|-----------|----------|
| PROVEN | 188 | every DONE behavior not listed below | The previous audit's 187 stand: history is unchanged, and only test files moved since `3c663096`. Its red replay (14 of 15) still applies. **U211** (new): red recorded with the override restored to HEAD (`first-run fork section missing`); test and override land together in `2b2b076c`. |
| LIKELY (fork rule) | 62 | A10–A18, A20, A21, A24, A27, A30, A31, A34, A36; U3, U27–U30, U32, U43, U45, U47, U48, U51, U61, U68, U70, U73, U76–U78, U80, U81, U88, U93–U95, U103, U106, U109, U110, U113, U123, U124, U128, U131, U137, U139, U141–U143, U156, U171, U172, U190, U191, U199; U213 | Each cycle entry was mapped mechanically: it says "passed on first run" and records a deliberate mutant, a failure and the restore. Many later entries record only `1 failed` rather than the assertion line (Finding 13). Nine of these mutants were replayed and all were killed. U213's mutant (dry run exits 2) is in the T070 entry. |
| LIKELY (base) | 1 | U212 | U212's assertion was part of U206's test when U206's red (`release:`) was recorded. Test and code land together in `ef9aaf53`, but the recorded red belongs to the sibling direct-`release` assertion, and T070 records no mutant for U212. Audit replay: with `refuseAgentShell(args)` removed (the pre-U206 path), U212 fails (`Expected values to be strictly equal`). That corroborates the order, but the red is the audit's, not the loop's (Finding 13). |
| NOT_APPLICABLE | 3 | U114, U196, U200 (BASELINE) | Characterization, green against untouched code. |
| TEST_AFTER / NO_TEST | 0 | — | — |

**Existing tests changed by the feature** (range `89bfd059..8b9e5624`):
- **spec 005 U29** (`principle-v-docs.test.mjs:28-39`), **amended, compensated.** Before: one exact `exec node "$(git rev-parse --show-toplevel)/…principle-v-guard.mjs" --staged` line. After: three unconditional exact pins (`root=…`, `node "$root/…" --staged || status=1`, `exit $status`). T073 records three hook mutants killed. This is at least as strict, against the chained form, so it is no longer weakened.
- **spec 005 U28** (`principle-v-docs.test.mjs:15-25`), **amended, mostly compensated** (owner decision T069(b)). The removed checks were `entries.length === 1` and `entries[0].hooks.length === 1`. U195 (`feature-docs.test.mjs:174-183`) `deepEqual`s the hook list of each registered matcher, which covers the hooks-per-entry count. The PreToolUse *entry* count is no longer pinned, so a third entry under a new matcher passes. This is accepted by the owner's decision and reported as LOW (Finding 17).
- **spec 003 U35** (`tdd-overrides.test.mjs:17-43`), **weakened** (Finding 3):
  - Before, the check was `exactly one fork section` plus exactly one start and one end delimiter.
  - Now any number of further `<!-- fork: … -->` sections are allowed, as long as each one is delimited.
  - Mutant: an unreviewed section (`<!-- fork: unreviewed -->` / "Any agent may skip the red step.") appended to `tdd-loop-playbook.md` passes U35 (4 of 4). The pre-feature U35 refuses it. The cycle log's "U35 amended" records an owner decision to amend, but only the new section's content is pinned (U211). The *set* of sections is not.
- `principle-v-guard.acceptance.test.mjs` (`gitCommit`, A8) and `tdd-cli.test.mjs` (`tdd()`, `profile`): env only (`hookSafeEnv()` or `CLAUDECODE` stripping). No assertion changed.
- `git-fixture.test.mjs`, `helpers/git-fixture.mjs`, `self-test-needed.test.mjs`: additions only. No test was skipped, renamed out of a filter, or excluded.

**`tasks.md` against the test list.** Checked mechanically: every `[Uxx]`/`[Axx]` marker names a listed behavior, no ticked task covers a behavior that is not DONE, and no open task has all its behaviors DONE. Open: T063 (this gate), T064–T068 (Phase 8, post-merge), T082 (this re-audit).

## Findings

| # | Severity | Finding | Evidence |
|---|----------|---------|----------|
| 1 | HIGH (surviving mutant in a DONE behavior; vacuous assertion) | U103 asserts only `stdout === ''` and that `feature.json` is unchanged. `--bash-post` has no error wrapper: `--hook` and `--staged` do, but `bashPost()` is called bare. So a guard that crashes exits 1 with empty stdout and passes. Mutant `if (!snap.holder) throw new Error('mutant')` passed all 30 `feature-guard.acceptance` and all 63 `feature-cli.acceptance` tests. In a real session, every agent shell command in an unheld checkout would then report a hook error. U103 should also assert `status === 0` and `stderr === ''`. | `.fork/ci/test/feature-guard.acceptance.test.mjs:125`; `bin/feature-guard.mjs:73, 82, 140` |
| 2 | HIGH (surviving mutant in a DONE behavior) | U126 claims a heading containing "Post-merge" in *any case* exempts open tasks. Its only fixture is lowercase (`## Phase 8: Landing and post-merge recording`). Mutant `/post-merge/i` → `/post-merge/` passes U126. The tasks template's own heading is `Post-merge recording` (U193), so a case-sensitive gate would block every feature built from the template, and no test would see it. U126 should add a heading with a capital `Post-merge` (and, say, `POST-MERGE`). | `.fork/ci/test/feature-land.test.mjs:64-67`; `lib/feature-land.mjs:35` |
| 3 | HIGH (weakened existing test) | Spec 003 U35 now accepts any delimited fork section, not just the two the fork has reviewed. An unreviewed section in either override passes (mutant above). The T069 rule needed exactly one more named section. U35 should pin the exact list of section names per file: rubric `staged-pr evidence` and `first-run pass with a recorded mutant …`; playbook `staged-pr evidence`. | `.fork/ci/test/tdd-overrides.test.mjs:17-18, 36-38` |
| 4 | MED (surviving mutant, untested boundary) | The own-folder check compares names exactly. A prefix mutant (`!name(holder).startsWith(folder)`) survives U73, U74 and A12: held by `011-foo-bar`, a write to an existing `specs/011-foo/` would be allowed. Unique numbering (FR-002) makes a real feature id that is a strict prefix of another unlikely, so this is MED, not HIGH. U146 pins the same boundary for Status matching; the guard has no counterpart. Add a decide() case with a prefix-named existing folder. | `.fork/ci/test/feature-guard.test.mjs:30-38`; `lib/feature-guard.mjs:23` |
| 5 | MED (code path without a behavior) | `node --eval` is accepted as an inline-code write form, but U92 (and its behavior text) covers only `node -e`. Mutant dropping `--eval` survives. Either add `--eval` to U92 or drop it from the code. | `.fork/ci/test/feature-shell.test.mjs:52-58`; `lib/feature-shell.mjs:18` |
| 6 | MED (specificity) | Seven "allowed" checks on `--hook` assert only `stdout === ''`. The risk is lower than in Finding 1: `hookGuarded()` turns errors into deny JSON, so only a load-time crash gets through. U95 is the only one that also checks status. A shared `assertAllowed(r)` (status 0, empty stdout and stderr) would close it. | `feature-guard.acceptance.test.mjs:68, 271, 281, 300, 308, 336`; `feature-cli.acceptance.test.mjs:403` |
| 7 | MED (Bypassed test utility) | The spawn helpers hand-strip `NODE_TEST_CONTEXT`, `SPECIFY_FEATURE_DIRECTORY` and `CLAUDECODE` instead of using `hookSafeEnv()`. None of them strips `FORK_FEATURE_GRANT`, which `--staged` reads (T074 shows a bogus value is harmless today). `principle-v-guard.acceptance` still hard-codes the identity instead of `identityEnv()`. | `feature-cli.acceptance.test.mjs:49, 107, 393, 849`; `feature-guard.acceptance.test.mjs:29`; `tdd-cli.test.mjs:51, 261`; `principle-v-guard.acceptance.test.mjs:110, 209` |
| 8 | MED (Redundant test; re-judged as T077 asked) | A30's three Status checks are each already made at the same (acceptance) level, more tightly: U203 (fork lane, exact sha and date), A23 (Spec landed), A28 (via fork PR #41). A30 also ignores each `land` exit status. T077 kept it as "two-lane end to end". This audit does not agree: A23 and A28 are themselves end to end. Either drop A30 and trace US3-AS9 to U203, A23 and A28, or have A30 pin what they don't. | `feature-cli.acceptance.test.mjs:730-741` |
| 9 | MED (Magic placeholder hides values) | U172 replaces the merged-into-fork date and merge sha with `DATE` and `MERGE` before comparing, so a wrong sha or date passes. It should compare against `git rev-parse --short=8 origin/main` and `datesAround(…)`. U173 checks only that one row exists and the old head is gone (LOW). | `feature-cli.acceptance.test.mjs:696-703, 705-718` |
| 10 | MED (specificity) | U65's newer snapshot is also the last written and sorts last by name, so "take the last file" passes. Write the newer one first, with an id that sorts first. (The sort-direction mutant is killed; this is about other wrong implementations.) | `feature-state.test.mjs:110-115` |
| 11 | MED (Eager test / assertion roulette) | A35 runs two repos and two scenarios; A15 the file hook and the commit hook; A19 the pre-hook deny and the post-hook restore. A1 (about 9) and A28 (7) carry unlabelled assertions. A31 shows the labelled style to copy. | `feature-cli.acceptance.test.mjs:56, 608, 675`; `feature-guard.acceptance.test.mjs:284, 320` |
| 12 | MED (untested helper) | `hookSafeEnv()` and `identityEnv()` are new, and T074's fix rests on them, but `git-fixture.test.mjs` has no test for either. A regression would quietly bring back the env leak. | `.fork/ci/test/helpers/git-fixture.mjs:24-27`; `git-fixture.test.mjs` |
| 13 | LOW (evidence quality) | Many first-run entries record a mutant's result as `1 failed` with no failure line (for example cycle-log lines 854, 891–954, 1018–1082, 1431–1624). U212 has no loop-recorded red or mutant (audit replay only). The 9 replays all killed, so the evidence holds, but the loop should record the decisive line. | `tdd/cycle-log.md` |
| 14 | LOW (Unclear name) | U197 says "a change under `.specify/templates/`" triggers the self-test, but the code matches only the plan and tasks templates, and U36 asserts `spec-template.md` → false. `plan-template.md` (read by U192) is not pinned. | `self-test-needed.test.mjs:57-59, 30` |
| 15 | LOW (specificity) | A10 and A16 `JSON.parse` the hook stdout before asserting, so a wrong allow fails as `SyntaxError: Unexpected end of JSON input` rather than "expected deny" (seen in replay R2). | `feature-guard.acceptance.test.mjs` A10, A16 |
| 16 | LOW (Readability, Duplicated setup) | Several small issues:<br>• Unescaped paths in `new RegExp` (`:255, :323, :331`), although the file has `escape()`.<br>• Unchecked setup `land`/`new` exit codes (U171, U172, U173, A24, A30, U174–U176).<br>• Ancestry asserted by letting `git()` throw (A24 `:727`, A28 `:683`).<br>• Matcher-less `assert.throws` (`git-fixture.test.mjs:71, 82`).<br>• `realpathSync(makeRepo().dir)` repeated in 5 places.<br>• U68's name says "younger than", but it tests the exact 24 h boundary. | `feature-cli.acceptance.test.mjs`; `git-fixture.test.mjs`; `feature-state.test.mjs:132` |
| 17 | LOW (accepted) | U28's PreToolUse entry count is no longer pinned anywhere (see Existing tests). Accepted by owner decision T069(b). | `principle-v-docs.test.mjs:15-25` |

**Rejected.** The subagent graded U61 (`feature-state.test.mjs:85`, `assert.notEqual(validGrant(…), null)`) a HIGH vacuous assertion. It isn't one at the suite level:
- U61's behavior is the boundary, and null vs non-null is exactly that.
- U59 pins the returned grant: the mutant `return true` in `validGrant()` fails U59 (`tests=17 pass=16`).

It is LOW at most, and is not listed separately.

**Phase 9 remediation, re-checked.**
- **Verified, matching their records:** T070 (U206 split; U212, U213), T071 (`Intl` oracle, `datesAround`), T072 (U191's required pairs plus the README table), T073 (U29 unconditional), T074 (`hookSafeEnv`), T075 (all trace cells now resolve: 254 of 254), T076 (U109 matches the reason), T078 (`GRANT_TTL_MS`), T079 (helpers used) and T081 (A31 builds US3-AS10).
- **T077:** this audit agrees on U162 and the five U/A pairs, and disagrees on A30 (Finding 8).
- **T080:** FR-027 stays an accepted gap.

## Mutation results

There is no mutation tool (`mutation: null`), so these are deliberate mutants. Each was one exact-match replacement (refused unless the target appears exactly once), run through `node .fork/ci/bin/tdd.mjs single`, then restored with `git checkout` and `git diff --quiet` checked. The suite was re-run afterwards: 456 of 456, tree clean.

**Replays of recorded first-run mutants (fork rule sample, 9 of 62):**

| Mutant | File | Behaviors | Survived |
|--------|------|-----------|----------|
| R1 deny every `feature.json` write while held | `lib/feature-guard.mjs` | U70, A11 | No |
| R2 new-folder rule allows | `lib/feature-guard.mjs` | A10, A16 | No (fails as a JSON parse error, Finding 15) |
| R3 BLOCKED in the allow-list | `lib/feature-land.mjs` | U123 | No |
| R4 every modified file blocks | `lib/feature-land.mjs` | U131 | No |
| R5 `[x]` counts as open | `lib/feature-land.mjs` | U128 | No |
| R6 no early return without a spec branch | `lib/feature-status.mjs` | U143 | No |
| R7 Abandoned fails when merged | `lib/feature-status.mjs` | U142 | No |
| R8 feature-guard failure not recorded | `.fork/githooks/pre-commit` | U113 | No |
| R9 PASS_WITH_GAPS rejected | `lib/feature-land.mjs` | U124 | No |

**Independent mutants (18, chosen to differ from the previous audit's M1–M10):**

| Mutant | File | Behaviors run | Survived | Judgment |
|--------|------|---------------|----------|----------|
| N1 own-folder check by prefix | `lib/feature-guard.mjs:23` | U73, U74, A12 | **Yes** | Finding 4 (MED) |
| N2 `rm` dropped from write forms | `lib/feature-shell.mjs:16` | U90 | No | |
| N3 `node --eval` not recognized | `lib/feature-shell.mjs:18` | U92 | **Yes** | Outside U92's claim; Finding 5 (MED) |
| N4 next number not zero-padded | `lib/feature-model.mjs:47` | U15, A1 | No | |
| N5 branch-name boundary dropped | `lib/feature-status.mjs:27` | U146, U152 | No | |
| N6 post-merge heading case-sensitive | `lib/feature-land.mjs:35` | U126 | **Yes** | Inside U126's "any case"; Finding 2 (HIGH) |
| N7 1 ahead treated as 0 | `lib/feature-land.mjs:17` | U117, A27 | No | U117 kills it; A27's fixture is not at the boundary |
| N8 snapshot fallback picks the oldest | `lib/feature-state.mjs` `findSnapshot` | U65 | No | |
| N9 grant allows a path outside it | `bin/feature-guard.mjs:109` | U108, A41 | No | U108 kills it; A41 survives |
| N10 pre-commit skip inverted | `.fork/githooks/pre-commit:6` | U205, U112 | No | |
| N11 abandon of a Landed feature allowed | `bin/feature.mjs:185` | U174 | No | |
| N12 agent-shell refusal ignores `land` | `bin/feature.mjs:445` | U206 | No | |
| N13 empty `feature_directory` treated as unheld | `lib/feature-state.mjs` `holder` | U55, A15 | No | U55 kills it |
| N14 snapshot TTL 24 h → 23 h | `lib/feature-state.mjs` | U67, U68 | No | U68 (the exact boundary) kills it |
| N15 `refuseAgentShell` never runs | `bin/feature.mjs:453` | U212, U206 | No | Also U212's order corroboration |
| N16 `--bash-post` crashes when unheld | `bin/feature-guard.mjs:82` | whole `feature-guard.acceptance` and `feature-cli.acceptance` files | **Yes** | Inside U103; Finding 1 (HIGH) |
| N17 `validGrant` returns `true` | `lib/feature-state.mjs` | whole `feature-state.test.mjs` | No | U59 kills it (basis for rejecting the U61 HIGH) |
| N18 unreviewed fork section in the playbook override | `.specify/templates/overrides/tdd-loop-playbook.md` | whole `tdd-overrides.test.mjs` | **Yes** | Finding 3 (weakened U35) |

The sample was chosen by risk: holds, refusals, grants, gates, hooks, landing. It is 27 mutants over roughly 40 of 251 DONE behaviors' code paths, not exhaustive.

## Traceability

| Criterion | Tests | End to end |
|-----------|-------|------------|
| US1-AS1 to AS9 | A1–A9 (plus U1–U68, U153–U163) | Yes: `feature.mjs` spawned in fixture repos |
| US2-AS1 to AS12 | A10–A21 (plus U69–U113, U205) | Yes: `feature-guard.mjs --hook / --bash-pre / --bash-post / --staged` and the real `pre-commit` |
| US3-AS1 to AS14 | A22–A35 (plus U114–U181, U201–U210, U212, U213) | Yes: `feature.mjs land / abandon / check-status / backfill-status` |
| US4-AS1 to AS4 | A36–A39 (plus U182–U199) | Yes: the docs themselves, read from the repo |
| SC-002 | A40 (20 concurrent `new`) | Yes |
| SC-004 | A41 | Yes |
| SC-003 | aggregate of A10–A21 | Yes, by composition |
| SC-001, SC-005, SC-006 | none (manual: quickstart §2, dogfood T067, a cold read) | No: out of scope by the test list |

**Mechanical check:**
- All 254 `traces` cells name a test that exists in the named file and passed in a TAP run of the suite.
- No feature test is untraced.
- A10–A20 now resolve through `single` (T075).

**FR coverage:**
- 31 of 32 FRs trace to a test.
- FR-029 is an owner act (T066).
- FR-027 is pinned only as text (U182), an owner-accepted gap (T080).

## What was not audited

- **Live sessions.** Hook behavior inside real Claude Code sessions was checked once by the owner (quickstart §6, T062), not by these tests.
- **SC-005, the dogfood run.** Not done yet (T067).
- **Mutation.** 27 deliberate mutants, not a tool run. There is no mutation score and no coverage tool.
- **Red replay.** Not repeated for the 187 carried-over PROVEN behaviors, since history is unchanged. The previous audit's 14 of 15 stands.
- **The 62 fork-rule `LIKELY` behaviors.** 9 of their recorded mutants were replayed; the other 53 rest on the log.
- **Performance.** Wall time only: the suite took 47.2 s through the adapter on this machine, against 28.5 s at the previous audit. The slowest tests are A40 (about 2.2 s) and A30 (about 1.9 s). Hook latency is from T062 (40–60 ms).
- **Platforms.** macOS (Darwin 24.6, Node 26.13) only; CI runs Ubuntu.
- **Out of scope.** Upstream code, other features' tests beyond the three amended ones, and the `.planning/` layer.
