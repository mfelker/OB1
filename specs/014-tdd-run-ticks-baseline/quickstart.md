# Quickstart: validate spec 014

From the worktree root `/Users/mfelker/Projects/ob1/.worktrees/spec-014-tdd-run-ticks-baseline`:

1. Pin test: `node .fork/ci/bin/tdd.mjs file .fork/ci/test/tdd-run-baseline.test.mjs`, expect all pass.
2. Copies agree: `grep -c 'fork: baseline tick (spec 014)' .specify/extensions/tdd/commands/speckit.tdd.run.md .claude/skills/speckit-tdd-run/SKILL.md`, expect 2 in each.
3. The old absolute ban is gone: `grep -n 'never tick one' .claude/skills/speckit-tdd-run/SKILL.md` no longer lists `BASELINE` as never-ticked.
4. Full suite: `node .fork/ci/bin/tdd.mjs suite`, expect no failures and one more test file than before.
5. Dogfood (optional): this feature's own test list has no characterization behavior; the next feature that has
   one should reach "all tasks ticked" with no manual tick (SC-001).
