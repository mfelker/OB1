# Cycle Log: `new` names the worktree that failed

Append only. Newest last. Every entry's `red` block is the evidence that the test
existed and failed before the implementation.

## Baseline

- suite: `node .fork/ci/bin/tdd.mjs suite` -> tests=507 pass=507 fail=0 (sql-unverified, advisory)
- commit: `656a0993`
- recorded: cycle 0, before any change

## Cycle 1: A3 a blocked code worktree says "code worktree failed", not "spec worktree failed" (characterization)

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U161 new exits 3 when the code worktree fails after the reservation, and a rerun finishes with the same number` (extended with `doesNotMatch(/spec worktree failed/)`)
- baseline: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U161 new exits 3 when the code worktree fails after the reservation, and a rerun finishes with the same number"`
  -> `tests=1 pass=1 fail=0 → pass` against untouched `feature.mjs`
- mutant: `feature.mjs:44` label changed to `code worktree failed (spec worktree failed?)` -> `AssertionError [ERR_ASSERTION]: spec 012 A3: only the code worktree failed` (`tests=1 pass=0 fail=1`); restored with `git checkout`, re-run -> pass
- suite: `node .fork/ci/bin/tdd.mjs suite` -> tests=508 pass=507 fail=1; the one failure is the uncommitted S012-A1 red (cycle 2), not in this commit
- refactor: none
- note: the profile's `single` anchors the name (`^…$`), so the full test title is needed; a bare `U161` matches nothing

## Cycle 2: A1 a fork-lane spec-worktree failure says "spec worktree failed" and no code worktree

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::S012-A1 a fork-lane new whose spec worktree cannot be created says the spec worktree failed and never mentions a code worktree` (new, with helper `newWithSpecWorktreeBlocked`: `.worktrees/` read-only, the U254 technique)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "S012-A1 a fork-lane new whose spec worktree cannot be created says the spec worktree failed and never mentions a code worktree"`
  -> `AssertionError [ERR_ASSERTION]: the failed step and git's error text` with actual `feature: partial: reserved 011-foo and created no worktree; code worktree failed: fatal: could not create leading directories of '…/.worktrees/spec-011-foo/.git': Permission denied. …` (1 failed)
- green: `.fork/ci/bin/feature.mjs` `newFeature`: `let step = 'spec'` before the spec step, `step = 'code'` before the code step, message uses `${step} worktree failed`. Single -> pass; suite `node .fork/ci/bin/tdd.mjs suite` -> tests=508 pass=508 fail=0
- refactor: none needed (U254's chmod block wraps two calls in one window, so it does not take the one-call helper)

## Cycle 3: A2 an upstream-lane spec-worktree failure says "spec worktree failed", not "code worktree failed"

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::S012-A2 an upstream-lane new whose spec worktree cannot be created says the spec worktree failed, not the code worktree` (new)
- first run: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "S012-A2 an upstream-lane new whose spec worktree cannot be created says the spec worktree failed, not the code worktree"` -> `tests=1 pass=1 fail=0 → pass`. Expected: cycle 2's fix is lane-independent, so A2 was already implemented when its test was written. Recorded as a first-run pass, not a red.
- mutant 1: `let step = 'spec'` -> `'code'` -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /^feature: partial: reserved 011-foo and created no worktree; spec worktree failed: \S/m` with actual `…; code worktree failed: fatal: could not create leading directories …` (1 failed); restored, re-run -> pass
- mutant 2 (pins the code step): deleted `step = 'code';` -> U161 `AssertionError … /…; code worktree failed/m` (1 failed); restored
- suite: `node .fork/ci/bin/tdd.mjs suite` -> tests=509 pass=509 fail=0
- refactor: none

## Notes and deviations

- Commits: cycle 1 `c189c9a3`, cycle 2 `f36ec26d`, cycle 3 is the commit that adds this entry.
- A4 (rerun keeps the number) was credited DONE at planning to U161's existing rerun assertions; it still passes in every suite run above.
- New tests are named `S012-A<n>`, not the next `U2xx`, so they cannot collide with a parallel feature (011) taking the same next U-number.

## Cycle 4: T008 remediation, audit Finding 1: A1 and A2 pin git's error text (FR-004)

- corrects: cycles 2 and 3, whose `spec worktree failed: \S` let mutant M4 survive (`tdd/verification.md` at `f84ae82d`)
- test: S012-A1 and S012-A2 now assert the shared `GIT_SPEC_FAILURE` regex (`…; spec worktree failed: fatal: .*Permission denied\. Fix the cause`); assertions labelled with their FR. Behavior unchanged, test strengthened
- first run on the real code: both `tests=1 pass=1 fail=0 → pass`
- red (mutant M4, `feature.mjs:47` drops `${(e.stderr ?? e.message).trim()}`): `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "S012-A1 …"` -> `AssertionError [ERR_ASSERTION]: the failed step and git's error text (FR-004)`; `"S012-A2 …"` -> `AssertionError [ERR_ASSERTION]: FR-001 names the spec step, with git's error text (FR-004)` (each 1 failed). Restored with `git checkout`, diff clean
- suite: `node .fork/ci/bin/tdd.mjs suite` -> tests=509 pass=509 fail=0
- refactor: the regex is one named constant used by both tests

## Cycle 5: T012 remediation, audit round 2 Finding 1: S012-A1/A2 hold under a non-English locale

- corrects: cycle 4, whose `GIT_SPEC_FAILURE` assumed English git messages and strerror while `feature()` passed the host locale through
- red: `LC_ALL=de_DE.UTF-8 LANG=de_DE.UTF-8 node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "S012-A1 …"` -> `AssertionError [ERR_ASSERTION]: the failed step and git's error text (FR-004)`, actual `…; spec worktree failed: Schwerwiegend: Konnte führende Verzeichnisse von '…` (1 failed)
- green: `newWithSpecWorktreeBlocked` spawns `new` with `C_LOCALE = { LC_ALL: 'C', LANGUAGE: '' }`. S012-A1 and S012-A2 pass under de_DE (`LANGUAGE=de` too) and under the host locale. M4 under de_DE still fails both (`… git's error text (FR-004)`, `FR-001 names the spec step, with git's error text (FR-004)`); restored, diff clean
- suite: `node .fork/ci/bin/tdd.mjs suite` -> tests=509 pass=509 fail=0
- refactor: none
- note (pre-existing, not fixed, out of scope): under `LC_ALL=de_DE.UTF-8`, `node --test .fork/ci/test/` -> pass 507, fail 2: spec 010 `A2 new --lane upstream also creates contrib/mfelker/<name> …` and git-fixture `bareRemote with no branches creates an empty remote under the given name`. Neither is in this branch's diff; they depend on English git output the same way

## Cycle 6: T009 remediation, audit Finding 2: A5 a rerun after a spec-worktree partial keeps the number

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::S012-A5 after a spec-worktree partial, the same command run again creates the spec worktree with the same number` (new; `forkRepo()`, the blocked-spec helper, then a plain rerun)
- first run: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "S012-A5 after a spec-worktree partial, the same command run again creates the spec worktree with the same number"` -> `tests=1 pass=1 fail=0 → pass`. Expected: the resume path is spec 010's and unchanged here; this pins its spec-step half (AS4 "any of the above"), which U161 (code-step rerun) cannot reach. Recorded as a first-run pass, not a red
- mutant a (`feature.mjs:390` resume never matches, `? null : null`) -> `AssertionError [ERR_ASSERTION]: feature: refused: name "foo" is already used by specs/011-foo`; restored, clean
- mutant b (resumed run skips the spec step, `if (!resumed && !existsSync(wt))`) -> `Error: spawnSync git ENOENT` (the test's `git symbolic-ref` in the missing spec worktree); restored, clean. Caught, but by a thrown error rather than a labelled assertion
- mutant c (resumed spec step skips `setActive`) -> `Error: ENOENT: no such file or directory, open '…/.worktrees/spec-011-foo/.specify/feature.json'`; restored, clean. Caught likewise by a throw
- suite: `node .fork/ci/bin/tdd.mjs suite` -> tests=510 pass=510 fail=0
- refactor: none

## Structural: T010, audit Findings 3 and 6: one read-only helper and a stated skip

- change: `withWorktreesReadOnly(repo, fn)` holds the only chmod 0555/0755 try/finally; U254 and `newWithSpecWorktreeBlocked` use it. `READ_ONLY_DIRS_IGNORED` (root via `process.getuid?.() === 0`, or win32) makes U254, S012-A1, S012-A2 and S012-A5 `t.skip` with that reason instead of going falsely red, the `t.skip` pattern of `principle-v-guard.test.mjs:103`
- no behavior change: `git diff` changes no `assert` line; the four tests pass (pass 4, skipped 0) via `node --test --test-name-pattern='^(U254|S012-A1|S012-A2|S012-A5) ' .fork/ci/test/feature-cli.acceptance.test.mjs`
- wiring check: with the reason forced non-null -> pass 0, fail 0, skipped 4; file restored byte-for-byte (`cmp`)
- suite: `node .fork/ci/bin/tdd.mjs suite` -> tests=510 pass=510 fail=0
- not run: a real root or Windows host

## Cycle 7: T011 remediation, round-1 Findings 4, 5, 9 and round-2 Finding 5: naming, labels, A2 tightened

- docs/labels (no behavior change): file header explains the `S<spec>-` id prefix; U161 gets a comment that it also carries spec 012 A3 (commented, not renamed, so spec 010's references to `U161 …` still resolve); its label is now `S012-A3: … (FR-002, FR-003)`; A1's last `match` and A2's assertions carry their FR
- test strengthened: S012-A2 `doesNotMatch(/code worktree failed/)` -> `doesNotMatch(/code worktree/, 'FR-003 names no worktree that did not fail')`, as A1 already does
- first run on the real code: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "S012-A2 …"` -> pass
- red (mutant: `feature.mjs:47` appends ` (code worktree not attempted)` to a spec-step partial): new A2 -> `AssertionError [ERR_ASSERTION]: FR-003 names no worktree that did not fail` (1 failed); the old regex is blind to that text (`/code worktree failed/` does not match it). Restored, diff clean <!-- markdownlint-disable-line MD038 -->
- suite: `node .fork/ci/bin/tdd.mjs suite` -> tests=510 pass=510 fail=0

## Notes and deviations (2)

- T003 `[A3]` was ticked by hand on the owner's say-so (2026-11-30). A3 is a `BASELINE` characterization (cycle 1, `c189c9a3`), and the loop's rule never ticks a `BASELINE` task, so `land`'s open-task gate would otherwise refuse the feature.
