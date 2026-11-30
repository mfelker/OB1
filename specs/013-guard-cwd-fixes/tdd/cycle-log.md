# Cycle Log: shell guard follows the snapshotted checkout and survives a removed cwd

Append only. Newest last. Every entry's `red` block is the evidence that the test
existed and failed before the implementation.

## Baseline

- suite: `node .fork/ci/bin/tdd.mjs suite` -> tests=515 pass=515 fail=0 (sql-unverified, advisory)
- commit: `bc283be9`
- recorded: cycle 0, before any change

## Cycle 1: A1 a cd from a checkout held by X into a worktree held by Y leaves both active features alone (dogfood step 4)

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::S013-A1 a command that cds from a checkout held by X into a worktree held by Y leaves both active features alone and says nothing`
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "S013-A1 …"`
  -> `AssertionError [ERR_ASSERTION]: FR-002: Y keeps its own active feature` / `actual: '{"feature_directory":"specs/011-foo"}', expected: '{"feature_directory":"specs/009-f9"}'` (`tests=1 pass=0 fail=1`): X's active feature copied over Y's, exactly as in the dogfood run
- green: `bashPost` compares and restores `activePath(snap.checkout)` instead of `activePath(root)` (one line, `.fork/ci/bin/feature-guard.mjs`); single -> pass; suite -> tests=516 pass=516 fail=0
- refactor: none (`root` still locates the clone's snapshot store, research R1)
