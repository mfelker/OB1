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

## Cycle 4: A1 remediation (T010, T011): pin the tick rule's polarity and the several-behaviors rule

- test: `.fork/ci/test/tdd-run-baseline.test.mjs::S014-A1 …` strengthened with two assertions: the full prohibition
  sentence ("Never tick a task with no behavior marker, never tick one whose behavior is `RED`, `GREEN`, or `BLOCKED`,
  or `BASELINE` without a recorded killed mutant") and "A task that names several behaviors is ticked only when all of
  them qualify" (audit Findings 1, 2)
- first run: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/tdd-run-baseline.test.mjs "S014-A1 …"` -> tests=1 pass=1
  fail=0 (the prose already said this; the test strengthening is on green code, so the red is a recorded mutant)
- mutant M3: `perl -0pi -e 's/Never tick a task with no behavior marker, never tick one/Always tick a task with no behavior marker, always tick one/'` on both copies
  -> `AssertionError [ERR_ASSERTION]: the stay-open states are forbidden, not permitted` (tests=1 pass=0 fail=1);
  restored with `git checkout --` on both copies, `git status --short` clean, single -> pass
- mutant M2: `s/only when all of them qualify/only when any of them qualify/` on both copies
  -> `AssertionError [ERR_ASSERTION]: a task naming several behaviors needs every one of them to qualify` (1 failed);
  restored the same way, clean, single -> pass
- refactor: none

## Cycle 5: A2 remediation (T012): pin "Verify it with a deliberate mutant"

- test: `.fork/ci/test/tdd-run-baseline.test.mjs::S014-A2 …` strengthened with
  `/Verify it with a deliberate mutant, and record/` (audit Finding 3)
- first run: single -> tests=1 pass=1 fail=0
- mutant M7: `s/Verify it with a deliberate mutant, and record/Skip the deliberate mutant; just record/` on both copies
  -> `AssertionError [ERR_ASSERTION]: the deliberate mutant is still required` (1 failed); restored, clean, single -> pass
- suite after the last restore: `node .fork/ci/bin/tdd.mjs suite` -> tests=518 pass=518 fail=0
- refactor: none

## Cycle 6: A1/A2 remediation round 2 (T015, clears T014): compare each fork block to fixed expected text

- test: `.fork/ci/test/tdd-run-baseline.test.mjs::S014-A1 …` and `::S014-A2 …` each gain a whole-block check,
  `assert.equal(block, EXPECTED_PHASE6)` / `assert.equal(block, EXPECTED_PHASE1)`, against hand-written constants
  matching contracts/tick-rule.md (not read from the copies). The phrase checks stay first so a failure still names
  the rule that broke (audit round 2, Findings 1, 2)
- first run: `node .fork/ci/bin/tdd.mjs file .fork/ci/test/tdd-run-baseline.test.mjs` -> tests=3 pass=3 fail=0 (the
  prose is unchanged; the red is the recorded mutants)
- mutant M10: append "A `BASELINE` task may also be ticked without a mutant." after "only when all of them qualify." in
  both copies -> A1 single `AssertionError [ERR_ASSERTION]: the Phase 6 block ticks exactly as contracts/tick-rule.md
  says, nothing flipped or added` (tests=1 pass=0 fail=1)
- mutant M8: ``- Mark `[X]` every open task whose text`` -> `- Leave open every task whose text` in both copies -> same
  A1 failure (1 failed)
- mutants M9 (drop Phase 6's "(the characterization entry … exact restore)"), M11 (drop ", and never renumber or reword
  a task") -> same A1 failure; M12 (`expected to pass immediately` -> `expected to fail first`) -> A2 single
  `AssertionError [ERR_ASSERTION]: the Phase 1 block reads exactly as contracts/tick-rule.md says, nothing flipped or added`
- restore: `git checkout --` on both copies after each mutant, `git status --short` on them empty, single -> pass
- suite after the last restore: `node .fork/ci/bin/tdd.mjs suite` -> tests=518 pass=518 fail=0
- refactor: none
