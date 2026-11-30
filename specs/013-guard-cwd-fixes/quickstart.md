# Quickstart: validate the guard cwd fixes

Prerequisite: this worktree, Node on PATH.

1. New tests only: `node .fork/ci/bin/tdd.mjs file .fork/ci/test/feature-guard.acceptance.test.mjs`. Every test passes,
   including the step 4 replay (cd from a checkout held by X into a worktree held by Y leaves Y alone) and the step 6
   replay (a removed cwd is allowed with a warning; owner-only commands are still refused).
2. Full suite: `node .fork/ci/bin/tdd.mjs suite`. Green, with no existing test changed (SC-003).
3. Contract: compare the outputs in [contracts/guard-cwd.md](contracts/guard-cwd.md) with what the tests assert.
