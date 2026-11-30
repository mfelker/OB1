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
