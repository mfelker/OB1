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
