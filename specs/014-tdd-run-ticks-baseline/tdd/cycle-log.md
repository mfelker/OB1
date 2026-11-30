# Cycle Log: the TDD loop ticks a verified characterization task

Append only. Newest last. Every entry's `red` block is the evidence that the test
existed and failed before the implementation.

## Baseline

- suite: `node .fork/ci/bin/tdd.mjs suite` -> tests=515 pass=515 fail=0 (sql-unverified, advisory)
- commit: `4fd424a7`
- recorded: cycle 0, before any change

## Cycle 1: A1 Phase 6 ticks DONE or BASELINE with a recorded killed mutant, in both copies

- test: `.fork/ci/test/tdd-run-baseline.test.mjs::S014-A1 both copies of /speckit-tdd-run tick a task whose behaviors are DONE or BASELINE with a recorded killed mutant, and keep the rest open` (new file)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/tdd-run-baseline.test.mjs "S014-A1 both copies of /speckit-tdd-run tick a task whose behaviors are DONE or BASELINE with a recorded killed mutant, and keep the rest open"`
  -> `AssertionError [ERR_ASSERTION]: source copy: expected one baseline-tick fork block in "### Phase 6"` (tests=1 pass=0 fail=1)
- green: replaced Phase 6's two tick bullets with one `<!-- fork: baseline tick (spec 014) -->` block, identical in
  `.specify/extensions/tdd/commands/speckit.tdd.run.md` and the rendered `…/speckit-tdd-run/SKILL.md`. Single -> pass;
  suite `node .fork/ci/bin/tdd.mjs suite` -> tests=516 pass=516 fail=0
- refactor: none
- note: the test has its own small `phase()` slicer rather than reusing `section()` from `tdd-docs.test.mjs`: that
  one is exported from a test file (importing it would re-register its tests) and collapses whitespace, while the
  identity check here compares raw block text

## Cycle 2: A2 Phase 1 makes a characterization cycle record its killed mutant, in both copies

- test: `.fork/ci/test/tdd-run-baseline.test.mjs::S014-A2 both copies of /speckit-tdd-run make a characterization cycle record its killed mutant before setting BASELINE`
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/tdd-run-baseline.test.mjs "S014-A2 both copies of /speckit-tdd-run make a characterization cycle record its killed mutant before setting BASELINE"`
  -> `AssertionError [ERR_ASSERTION]: source copy: expected one baseline-tick fork block in "### Phase 1"` (tests=1 pass=0 fail=1)
- green: wrapped Phase 1's characterization bullet in a `<!-- fork: baseline tick (spec 014) -->` block, identical in
  both copies, adding "record the mutant, the test's failure output under it, and the exact restore in the behavior's
  cycle-log entry". First wording put the clauses the other way round and failed the same single test
  (`AssertionError [ERR_ASSERTION]: the mutant, its failure output and the restore are recorded in the cycle log`,
  suite 517/516/1); the prose was reordered to the test, the test left as written. Single -> pass; suite -> tests=517
  pass=517 fail=0
- refactor: none

## Cycle 3: A3 the project skill resolves to the rendered copy (characterization)

- test: `.fork/ci/test/tdd-run-baseline.test.mjs::S014-A3 the project skill .claude/skills/speckit-tdd-run/SKILL.md resolves to the rendered copy`
- baseline: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/tdd-run-baseline.test.mjs "S014-A3 the project skill .claude/skills/speckit-tdd-run/SKILL.md resolves to the rendered copy"`
  -> `tests=1 pass=1 fail=0 → pass` against the untouched symlink
- mutant: `ln -sfn ../../../.specify/extensions/tdd/commands/speckit.tdd.run.md .claude/skills/speckit-tdd-run/SKILL.md`
  (project skill pointed at the source copy) -> `AssertionError [ERR_ASSERTION]: the project skill must be the rendered copy the test pins`
  (tests=1 pass=0 fail=1)
- restore: `git checkout -- .claude/skills/speckit-tdd-run/SKILL.md` -> link target back to
  `../../../.specify/extensions/tdd/.specify-dev/agent-commands/claude/speckit-tdd-run/SKILL.md`, `git status --short .claude`
  empty; single -> pass
- suite: `node .fork/ci/bin/tdd.mjs suite` -> tests=518 pass=518 fail=0
- refactor: none
- note (dogfood, SC-001): run after A1/A2 on purpose. Under the amended Phase 1 this entry records the mutant, its
  failure and the restore; under the amended Phase 6, A3 is `BASELINE` with a recorded killed mutant, so the loop
  ticked T001 `[A3]` in this cycle, with no manual tick
