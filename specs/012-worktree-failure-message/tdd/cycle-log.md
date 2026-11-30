# Cycle Log: `new` names the worktree that failed

Append only. Newest last. Every entry's `red` block is the evidence that the test
existed and failed before the implementation.

## Baseline

- suite: `node .fork/ci/bin/tdd.mjs suite` -> tests=507 pass=507 fail=0 (sql-unverified, advisory)
- commit: `656a0993`
- recorded: cycle 0, before any change
