---
feature: 010-parallel-sessions
verdict: FAIL
standard: .specify/templates/overrides/tdd-test-quality-rubric.md # fork override of spec-kit-tdd 2.0.1, with the T069 first-run rule; fork lane, so the staged-PR rule does not apply
verified_at: 7466acf1
behaviors: 260 # 257 DONE + 3 BASELINE
proven: 189
likely: 65 # 64 by the fork first-run rule (62 + U214, U216), 1 by the base rule (U212)
test_after: 3 # A42, A43, A44 (halves split out of A15, A19, A35 by T092)
no_test: 0
not_applicable: 3
high_smells: 4 # surviving mutants inside DONE behaviors: A28, U164, U125, U177/U207/U208
mutants_survived_in_done: 4
weakened_existing_tests: 0
criteria_total: 45 # 39 acceptance scenarios + 6 success criteria
criteria_covered: 42 # SC-001, SC-005, SC-006 manual by the test list
mutation_score: null # no mutation tool (profile mutation: null); 34 deliberate mutants, 25 killed, 9 survived (4 HIGH, 3 MED, 2 LOW)
mutants_survived: 9
suite: 462 passed, 0 failed, 51.9s
---

# TDD Verification: Safe parallel sessions (re-audit, T094)

**Verdict: FAIL.** Four deliberate mutants survive inside `DONE` behaviors, and three of them sit in code the owner is about to run:
- a sticky "post-merge" heading lets this feature's own open T082 and T094 stop blocking `land` (U125);
- tool commits made with `--no-verify` pass every test, so the Principle V check could be skipped silently (U164);
- `backfill-status` writing today's date instead of the merge date passes every test (U177, U207, U208), and T064 runs it next;
- phase 2 merging `origin/main` with `--no-ff` instead of fast-forward only passes A28, whose name says "fast-forwards".

Separately, the three tests T092 split out (A42, A43, A44) have no red and no recorded mutant of their own, so by the rubric they are `TEST_AFTER`.

**What Phase 10 fixed.** All three HIGHs from the previous audit are cleared, and the fixes hold:
- the five mutants that survived it (U103 crash, U126 case, U35 unreviewed section, U214 prefix both ways, U92 `--eval`) are all killed now;
- the six mutants Phase 10 recorded were replayed and are killed too.

Phase 10 changed only test files and test helpers, and no existing assertion was weakened. Every split carries its parent's assertions over unchanged.

**Independence.** This audit ran in a fresh session (T094) that wrote none of the tests. The smell pass went to a separate fresh-context subagent. It was told not to read the earlier report or the cycle log, and to read source only through `git show HEAD:`, because mutants were being applied at the same time. Every finding it returned was re-opened here, and its claimed survivors were run as mutants (V1–V8). All eight survived, which is how three of the four HIGHs were found. Its own HIGH on U61 and two MEDs were rejected; see "Rejected".

**Why this audit finds what two earlier audits missed.** The earlier audits chose their mutants by reading the code that refuses things: holds, refusals, gates and hooks. The four new survivors are in git plumbing and data flow instead: the commit flags, the merge flags, a parser's loop state, and where a date comes from. That is where the tests check outcomes like "a commit exists" or "a Status matches `\d{4}-\d{2}-\d{2}`" without pinning the property the requirement names.

## Test-first evidence

| Class | Count | Behaviors | Evidence |
|-------|-------|-----------|----------|
| PROVEN | 189 | every DONE behavior not listed below | The previous audit's 188 stand: Phase 10 changed no production source (`git diff 8b9e5624..HEAD -- .fork/ci/lib .fork/ci/bin .fork/githooks` is empty). **U215** (new): red `AssertionError [ERR_ASSERTION]: NODE_TEST_CONTEXT`, then green; test and helper change together in `abb8b88b`. |
| LIKELY (fork rule) | 64 | the previous audit's 62, plus **U214** and **U216** | U214: first-run pass, two recorded mutants with failure lines (`specs/011-foo-bar writing specs/011-foo` and the reverse), both replayed and killed here (R4a, R4b). U216: first-run pass, recorded mutant `GIT_COMMITTER_EMAIL: author.email` → `Expected values to be strictly equal`. That one was not replayed. |
| LIKELY (base) | 1 | U212 | Unchanged from the previous audit. |
| TEST_AFTER | 3 | **A42, A43, A44** | Each is half of an older test, split out by T092. Its code landed in an earlier commit, and the loop never recorded a red or a mutant for that half (Finding 5). Details below. |
| NOT_APPLICABLE | 3 | U114, U196, U200 (BASELINE) | Characterization. |
| NO_TEST | 0 | — | — |

The three `TEST_AFTER` halves:
- **A42** (commit hook fails closed) came from A15. A15's recorded mutant, "hook failure handler returns silently", is on the file hook only. The `--staged` failure path landed earlier, in `defa7fb3` (U111).
- **A43** (post-hook restore) came from A19. A19's red, `SyntaxError … Unexpected end of JSON input`, is its pre-hook assertion. The restore code landed earlier, in `6dc39600` (U101).
- **A44** (an unstaged edit doesn't block) came from A35. A35's red is the staged-file crash. The `touched` filter landed earlier, in `75cc432b` (U130).

This corrects how the earlier audits graded the combined tests, not a regression: A19 and A35 were graded `PROVEN` as wholes although half their assertions had no red. The tests themselves are strong. The audit's replays I12 (no restore), I13 (`--staged` failure exits 0) and I14 (every unstaged edit blocks) kill A43, A42 and A44 respectively. Under the T069 rule, one loop-recorded mutant per test turns each into `LIKELY`.

**Existing tests changed by Phase 10** (range `8b9e5624..7466acf1`). Every change tightens:
- U103, U126, U92, U65, U172, U173, A30, U35 and A1: stricter assertions.
- U95, U97, U100, A11, A14, A16, A17, A20: `assertAllowed`.
- A10–A20 deny paths: a deny-first `reasonOf`.
- A15, A19, A35 → A42, A43, A44: splits that keep every assertion.
- U171–U176 and A24: `mustRun`.
- The `git-fixture` throws now have matchers.
- The env and identity helpers changed, with no assertions changed.

U197 and U68 were renamed. Their new names say what they test, and the test-list rows match. Nothing was skipped, excluded or loosened.

**`tasks.md` against the test list.** Every `[Uxx]`/`[Axx]` marker names a listed behavior, and no ticked task covers a non-DONE behavior. One ticked remediation task overstates its scope: **T088** names `feature-guard.acceptance.test.mjs:281` (A13), and A13 was not converted (Finding 6). The cycle log is accurate: its T088 entry lists the seven tests it did change.

## Findings

| # | Severity | Finding | Evidence |
|---|----------|---------|----------|
| 1 | HIGH (surviving mutant in DONE U125) | `gateProblems()` resets `postMerge` at every heading. No test has a pre-merge heading *after* a post-merge one. **V7**, `postMerge = postMerge \|\| /post-merge/i.test(line)`, passes all 18 `feature-land` tests and A29. Run against this feature's own `tasks.md`, the real gate lists T063, T082 and T094; the mutant lists only T063. Phase 9 and Phase 10 come after the Phase 8 post-merge heading, so a sticky flag would let `land` run before this re-audit. U125 should add a case: `## Phase 8: … post-merge …` then `## Phase 9: TDD remediation` with an open task, which must fail the gate. | `.fork/ci/test/feature-land.test.mjs:59-62`; `lib/feature-land.mjs:35` |
| 2 | HIGH (surviving mutant in DONE U164) | U164 claims the reservation commit "passes the commit guard through a single-use grant". It checks the commit's paths and that the grants directory is empty. But `grantedCommit()` consumes the grant in `finally` either way, and the paths come from `--only`. **V4** adds `--no-verify` to `commitPaths()`, and every tool commit would skip both guards. It passes all 64 `feature-cli.acceptance`, 16 `feature-git` and 32 `feature-guard.acceptance` tests. FR-016 says every other check, Principle V included, still applies to tool commits. Add a test where the hook visibly runs during a tool commit. For example, a staged upstream path in the fork-main checkout makes `new` (or a tool commit in a fixture) fail through Principle V. Or use the `gitTrace` observation from `principle-v-guard.acceptance`. | `.fork/ci/test/feature-cli.acceptance.test.mjs:387-394`; `lib/feature-git.mjs:110`; `bin/feature.mjs:415-423` |
| 3 | HIGH (surviving mutant in DONE U177, U207, U208) | `backfill-status` takes each `Landed <date>` from the merge's `%ad`. The fixtures merge with the real clock, so the merge date is always today. **V6**, `date: new Date().toLocaleDateString('sv')` (today) in `backfillStatus`, passes all 64 acceptance tests. U147–U149 pin the date only at the pure `proposeStatus()` level, with a date supplied as input. The owner's next step (T064) runs this command on real history, where the dates go back weeks. The fixtures should merge with a fixed past `GIT_AUTHOR_DATE`/`GIT_COMMITTER_DATE`, and U177, U207 and U208 should assert that exact date. | `feature-cli.acceptance.test.mjs:491, 505, 893, 914, 934`; `bin/feature.mjs:288-289` |
| 4 | HIGH (surviving mutant in DONE A28; vacuous assertion) | A28's name and row say phase 2 "fast-forwards main" (FR-018: "fast-forward only"). Its check, labelled `'main contains origin/main (fast-forward)'`, is `merge-base --is-ancestor`, which also holds after a merge commit. **I5**, `--ff-only` → `--no-ff -m 'mutant merge'`, passes A28, A24 and the whole acceptance file (64/64). `selectPhase` is pure, so the unit tests can't see it. A28 should assert `git rev-list --merges origin/main..main` is empty, or `main~2 == origin/main`. | `feature-cli.acceptance.test.mjs:695`; `bin/feature.mjs:132` |
| 5 | FAIL condition (TEST_AFTER) | A42, A43 and A44 have no loop-recorded red or mutant (see Test-first evidence). T092's check ran `single` on each but recorded no mutant. The fix is to record one killed mutant per test in the cycle log, as the fork rule requires. I13, I12 and I14 are ready-made candidates. | `tdd/cycle-log.md` T092 entry; commits `defa7fb3`, `6dc39600`, `75cc432b` |
| 6 | MED (vacuous allow check; T088 overstated) | A13 still asserts only `stdout === ''`. **P6**, a load-time crash of `--hook`, passes A13 on its own; A11 kills it. The previous audit's Finding 6 named `:281` (A13), and T088 is ticked, but A13 is not among the seven tests its cycle entry lists. A13 should use `assertAllowed`. | `feature-guard.acceptance.test.mjs:297`; `tasks.md` T088 |
| 7 | MED (untested contract clause) | `contracts/guard.md:5` says "Every mode fails closed", and FR-025 says the shell guard "fails closed like the rest". `--bash-pre` and `--bash-post` are called bare (`bin/feature-guard.mjs:139-140`), with no `try/catch`, so a crash exits 1 with no decision. U103 now catches a crash on the unheld post path, but no test covers fail-closed for either shell mode. The previous handoff noted the missing wrapper and no task covers it. The owner decides between code plus a test, or a contract amendment. | `bin/feature-guard.mjs:139-140`; `contracts/guard.md:5` |
| 8 | MED (code with no caller) | Neither `lockIsStale()` nor `pruneSnapshots()` has a caller outside `test/` (`git grep`). So the "stale lock is reported" in `data-model.md:70` never reaches a user, and snapshots under `.git/fork-feature/snapshots/` are never pruned. U44, U45, U67 and U68 pin functions nothing runs. Also, **V1** (`&& !isAlive(owner.pid)` → `&& true`) survives, because no test has an old lock with a live pid. Either wire the functions in (the lock-timeout message, `--bash-pre`), with a CLI-level test, or drop them and their rows. | `lib/feature-git.mjs:88-95`; `lib/feature-state.mjs:103` |
| 9 | MED (surviving mutant, widens an exemption) | **V8**: `line.includes("(post-merge)")` → `includes("post-merge")` passes all `feature-land` tests. An open pre-merge task whose text mentions post-merge work would then stop blocking. U125's fixture task should mention "post-merge" in its text. | `lib/feature-land.mjs:37`; `feature-land.test.mjs:59-73` |
| 10 | MED (surviving mutant, fails safe) | **V5** drops the path boundary from `ACTIVE`. U94's near-miss path `not-specify/feature.json` doesn't contain `.specify` at all, so the mutant survives. It would then flag `x.specify/feature.json` as a write (an over-refusal). Add `x.specify/feature.json` and `foo/.specify-old/feature.json` as negatives. | `feature-shell.test.mjs:67-70`; `lib/feature-shell.mjs:12` |
| 11 | MED (no control) | U110 asserts that a `--only` commit succeeded with one path. It would also pass if the hook never ran. Add a refused `--only` commit of the stray path in the same repo. | `feature-guard.acceptance.test.mjs:198-205` |
| 12 | LOW (boundary slack) | **V2** (grant TTL 60 s → 59.5 s) and **V3** (`>` → `>=` at expiry) survive. U60 and U61 probe at TTL+1 ms and TTL−1 s only. | `feature-state.test.mjs:76-86`; `lib/feature-state.mjs:60, 72` |
| 13 | LOW (names and setup) | Names that claim more than the test asserts: A25 (says "or unmerged", tests only uncommitted), U204 (says "land and abandon", runs only abandon), U166 (says "changes nothing", asserts only the message). Unchecked setup in U203 and U204, although `mustRun` exists. A24 still relies on `git()` throwing (`:749`). U212's `sh -c` and `installFeatureHook` interpolate unescaped paths. The `specs/001-010` loop and the tooling copy are duplicated, and `realpathSync(makeRepo().dir)` is repeated 5 times. The `git-fixture.test.mjs:71` matcher includes `fatal`, so it accepts any git failure. | `feature-cli.acceptance.test.mjs`, `feature-guard.acceptance.test.mjs`, `git-fixture.test.mjs` |
| 14 | LOW (mystery guest) | `hookedRepo`, `guardedForkRepo` and U205 copy the working tree's `.fork/ci` and `.fork/githooks`, so they test the working tree, not `HEAD`. Harmless in CI, but a concurrent edit changes the result. | `feature-guard.acceptance.test.mjs`, `feature-cli.acceptance.test.mjs` |

**Rejected after re-opening.**
- **U61 "HIGH vacuous" (`feature-state.test.mjs:85`).** Rejected for the same reason as last time. U59 pins the returned grant, and the mutant `validGrant` → `true` fails U59.
- **U100 "implementation coupled".** The snapshot path it reads is the contract in `data-model.md:78`, not an internal detail.
- **U212 "redundant with U206".** U212 pins FR-025's own clause: a *wrapped* run is refused as well, which is why the CLI check exists at all. U206 runs the command directly.
- **The A26/A27 counts re-implemented with `rev-list`.** I8 (count + 1) kills A26, because the expected text is the literal `3 commits`. LOW at most; not listed.

## Mutation results

There is no mutation tool, so these are deliberate mutants. Each was one exact-match replacement, refused unless the target appears exactly once, and run through `node .fork/ci/bin/tdd.mjs single` or `file`. Each was restored with `git checkout`, and `git diff --quiet` was checked after each one. After all of them, the suite was run again: 462 of 462, tree clean.

**Replays of the previous audit's survivors (must now be killed):**

| Mutant | Behaviors | Survived | Decisive line |
|--------|-----------|----------|---------------|
| R1 `--bash-post` throws when unheld | U103 | No | `AssertionError … feature-guard.mjs:82` |
| R2 `/post-merge/` case-sensitive | U126 | No | `Phase N+1: Post-merge recording` |
| R3 unreviewed `<!-- fork: unreviewed -->` section in the playbook | U35 | No | 1 of 4 failed (the playbook U35) |
| R4a/R4b own-folder by prefix, both directions | U214 | No | `specs/011-foo-bar writing specs/011-foo` and the reverse |
| R5 `node --eval` not recognized | U92 | No | `node --eval "require('fs')…"` |

**Replays of mutants recorded by Phase 10 (and the A13 residue):**

| Mutant | Behaviors | Survived | Decisive line |
|--------|-----------|----------|---------------|
| P1 phase-2 date `2000-01-01` | A30 | No | `staged phase 2: Landed 2000-01-01 via fork PR #41` |
| P2 ledger merge sha = PR head | U172, U173 | No | row mismatch; `Merged into fork replaced` |
| P3 snapshot fallback `all.at(-1)` | U65 | No | `Expected values to be strictly equal` |
| P4 new-folder rule allows | A10 | No | `expected a deny, got an allow (exit 0)` |
| P5 plan template not a trigger | U197 | No | `plan template` |
| P6 `--hook` throws at load | A13, A11 | **A13 alone: yes**; A11: no | Finding 6 |

**Independent mutants, chosen by risk:**

| Mutant | File | Behaviors run | Survived | Judgment |
|--------|------|---------------|----------|----------|
| I1 land merge `--no-ff` → `--ff` | `bin/feature.mjs:114` | A22, U171 | No | |
| I2 fork-lane land skips `releaseEverywhere` | `bin/feature.mjs:118` | U170 | No | |
| I3 `--staged` checks nothing without a grant | `bin/feature-guard.mjs:112` | U105, A21 | No | |
| I4 `SPECIFY_FEATURE_DIRECTORY` holder ignored | `lib/feature-state.mjs:16` | A20 | No | |
| I5 phase 2 `--ff-only` → `--no-ff` | `bin/feature.mjs:132` | A28, A24, then the whole acceptance file | **Yes** | Finding 4 (HIGH) |
| I6 staged files in fork-main ignored | `bin/feature.mjs` `busyMain` | A35 | No | |
| I7 cleanup ignores a dirty worktree | `bin/feature.mjs` `cleanUp` | A25 | No | |
| I8 ahead count + 1 | `bin/feature.mjs:226` | A26 | No | |
| I9 Draft-but-merged not checked | `lib/feature-status.mjs:18` | A32 | No | |
| I10 lock never blocks (`mkdir` recursive) | `lib/feature-git.mjs:73` | A4, A40 | No | Both acceptance tests catch it |
| I11 switching while held allowed | `lib/feature-guard.mjs:14` | A17 | No | |
| I12 `--bash-post` doesn't restore | `bin/feature-guard.mjs:86-89` | A43 | No | Corroborates A43 (Finding 5) |
| I13 `--staged` failure exits 0 | `bin/feature-guard.mjs:146` | A42 | No | Corroborates A42 |
| I14 every unstaged edit blocks | `lib/feature-land.mjs:48` | A44 | No | Corroborates A44 |

**Vetting the smell subagent's claimed survivors:**

| Mutant | File | Run | Survived | Judgment |
|--------|------|-----|----------|----------|
| V1 stale lock ignores pid liveness | `lib/feature-git.mjs:95` | whole `feature-git` | **Yes** | Finding 8 (and the code has no caller) |
| V2 grant TTL 59.5 s | `lib/feature-state.mjs:60` | whole `feature-state` | **Yes** | Finding 12 (LOW) |
| V3 grant expiry `>=` | `lib/feature-state.mjs:72` | whole `feature-state` | **Yes** | Finding 12 (LOW) |
| V4 tool commits `--no-verify` | `lib/feature-git.mjs:110` | whole `feature-cli.acceptance`, `feature-git`, `feature-guard.acceptance` | **Yes** | Finding 2 (HIGH) |
| V5 `ACTIVE` without its boundary | `lib/feature-shell.mjs:12` | whole `feature-shell` | **Yes** | Finding 10 (MED, fails safe) |
| V6 backfill date = today | `bin/feature.mjs:289` | whole `feature-cli.acceptance` | **Yes** | Finding 3 (HIGH) |
| V7 sticky post-merge heading | `lib/feature-land.mjs:35` | whole `feature-land`, A29 | **Yes** | Finding 1 (HIGH) |
| V8 `(post-merge)` tag loosened | `lib/feature-land.mjs:37` | whole `feature-land` | **Yes** | Finding 9 (MED) |

The totals: 34 distinct mutants (I5 was run twice), 25 killed and 9 survived. 4 of the survivors are inside DONE behaviors (HIGH), 3 are MED and 2 are LOW. The fork-rule sample: 3 of the 64 recorded first-run mutants were replayed this time (U214 ×2, plus the A30, U172 and U65 strengthening mutants), on top of the 9 last time. This is a risk sample, not an exhaustive run.

## Traceability

| Criterion | Tests | End to end |
|-----------|-------|------------|
| US1-AS1 to AS9 | A1–A9 (plus U1–U68, U153–U163) | Yes: `feature.mjs` spawned in fixture repos |
| US2-AS1 to AS12 | A10–A21, A42, A43 (plus U69–U113, U205, U214) | Yes: the real `feature-guard.mjs` modes and `pre-commit` |
| US3-AS1 to AS14 | A22–A35, A44 (plus U114–U181, U201–U210, U212, U213) | Yes. US3-AS7 (A28) doesn't pin "fast-forward only" (Finding 4), and the backfill (AS12, A33) doesn't pin dates (Finding 3). |
| US4-AS1 to AS4 | A36–A39 (plus U182–U199) | Yes: the docs themselves |
| SC-002 | A40 | Yes (I10 kills it) |
| SC-004 | A41 | Yes for paths. V4 shows the hook's part in tool commits is unpinned (Finding 2). |
| SC-003 | the A10–A21 aggregate | Yes, by composition |
| SC-001, SC-005, SC-006 | none (manual: quickstart §2, dogfood T067, a cold read) | No: out of scope by the test list |

**Mechanical check:**
- All 260 `traces` cells name a test that exists in the named file and passed in a TAP run.
- No feature test is untraced. The only unlisted names are spec 003 and spec 005 tests (U30, U35, U36, U38), which belong to those specs' lists.

**FR coverage:**
- 31 of 32 FRs trace to a test (FR-029 is an owner act).
- FR-027 is a text pin (accepted, T080).
- FR-025's and `contracts/guard.md`'s "every mode fails closed" has no test for the shell modes (Finding 7).

## What was not audited

- **Live sessions.** Hook behavior inside real Claude Code sessions was checked once by the owner (T062), not by these tests.
- **SC-005, the dogfood run.** Not done yet (T067).
- **Mutation.** 34 deliberate mutants, not a tool run. There is no mutation score and no coverage tool. The sample favors git plumbing and data flow this time, which earlier audits under-sampled. It is not exhaustive: `list`, `where`, `set`, `abandon`'s keep-or-remove paths and the ledger upsert parser were sampled lightly or not at all.
- **Red replay.** Not repeated for the 188 carried-over `PROVEN` behaviors, since their history is unchanged. Of the 64 fork-rule `LIKELY` behaviors, 3 were replayed here and 9 last time; the rest rest on the log.
- **Performance.** Wall time only: the suite took 51.9 s through the adapter, against 47.2 s at the last audit. A40 runs 20 processes against a 30 s lock timeout and could be slow on a loaded CI runner. It is not flaky in the runs here.
- **Platforms.** macOS (Darwin 24.6, Node 26.13) only; CI runs Ubuntu.
- **Out of scope.** Upstream code, other features' tests beyond the amended spec 003 and spec 005 ones, and the `.planning/` layer.
