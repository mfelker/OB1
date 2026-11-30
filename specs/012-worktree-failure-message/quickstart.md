# Quickstart: validate `new` names the worktree that failed

Run from the spec worktree.

1. Focused tests (the new ones plus U161 and U254):
   `node .fork/ci/bin/tdd.mjs file .fork/ci/test/feature-cli.acceptance.test.mjs`
   Expected: all pass.
2. Full suite: `node .fork/ci/bin/tdd.mjs suite`. Expected: green, same count plus the new tests.
3. Wording: see [contracts/new-partial-message.md](contracts/new-partial-message.md). A fork-lane failure reads
   `…; spec worktree failed: …`; a blocked code worktree reads `…; code worktree failed: …`.
