# Cycle Log: shell guard follows the snapshotted checkout and survives a removed cwd

Append only. Newest last. Every entry's `red` block is the evidence that the test
existed and failed before the implementation.

## Baseline

- suite: `node .fork/ci/bin/tdd.mjs suite` -> tests=515 pass=515 fail=0 (sql-unverified, advisory)
- commit: `bc283be9`
- recorded: cycle 0, before any change
