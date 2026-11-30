# Quickstart: Land reports a failed origin fetch

Run from the spec worktree root.

1. Unit rule: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U262"` — passes.
2. End to end: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U245"` — a staged feature with origin's URL broken stops with `cannot fetch origin: …; fix access to origin, then run land again`, exit 0, `main`, Status, ledger and worktrees unchanged.
3. Regression: `node .fork/ci/bin/tdd.mjs suite` — green.
