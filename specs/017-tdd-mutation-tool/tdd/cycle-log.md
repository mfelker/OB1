# Cycle Log: a mutation tool for the TDD audit

Append only. Newest last. Every entry's `red` block is the evidence that the test
existed and failed before the implementation.

## Baseline

- suite: `node .fork/ci/bin/tdd.mjs suite` -> tests=550 pass=550 fail=0 (sql-unverified, advisory)
- commit: `78707bc4`
- recorded: cycle 0, before any change

## Opening: the 28 tests that run the command

Written before any module existed, as `{ todo: true }` (spec 010 precedent), against a stub command that prints
`mutate: not implemented` and exits 2. Each is made plain in the cycle that passes it.

- tests: `.fork/ci/test/mutate-cli.acceptance.test.mjs` (new), with the fixture `.fork/ci/test/helpers/mutate-fixture.mjs` (T002)
- red: `node --test --test-reporter=tap .fork/ci/test/mutate-cli.acceptance.test.mjs` -> 28 todo, all failing. The first
  line of each failure (the message is the command's output, where the test passes it):
  - A1 -> `mutate: not implemented`
  - A2 -> `mutate: not implemented`
  - A3 -> `mutate: not implemented`
  - A4 -> `mutate: not implemented`
  - A5 -> `mutate: not implemented`
  - U57 -> `The input did not match the regular expression /^mutate: .*could not reset the copy/m. Input:`
  - U58 -> `ended before the interrupt: 2 mutate: not implemented`
  - U59 -> `ended before the interrupt: 2 mutate: not implemented`
  - A6 -> `mutate: not implemented`
  - U60 -> `mutate: not implemented`
  - U61 -> `mutate: not implemented`
  - U62 -> `mutate: not implemented`
  - A10 -> `mutate: not implemented`
  - A7 -> `mutate: not implemented`
  - U63 -> `mutate: not implemented`
  - U64 -> `The input did not match the regular expression /^mutate: mutant list not found: specs\/001-a\/tdd\/mutants\.json\n$/. Input:`
  - U65 -> `+ actual - expected; + 'mutate: not implemented\n'; - 'mutate: plan not found: specs/999-none/plan.md\n'`
  - U66 -> `The input did not match the regular expression /^mutate: .*recipes\/x\/meddled\.txt/m. Input:`
  - U67 -> `mutate: not implemented`
  - U68 -> `recipes/x/report.json`
  - U69 -> `mutate: not implemented`
  - U70 -> `+ actual - expected; + undefined; - false`
  - A13 -> `+ actual - expected; + undefined; - 'sampled 2/3'`
  - A14 -> `+ actual - expected; + undefined; - 'killed'`
  - U78 -> `+ actual - expected; + undefined; - 'survived'`
  - A15 -> `mutate: not implemented`
  - U79 -> `mutate: not implemented`
  - U80 -> `+ actual - expected; + 'mutate: not implemented\n'; - 'mutate: --only: no mutant NOPE in specs/001-a/tdd/mutants.json\n'`
- contract: the output example in `contracts/mutate-cli.md` was simplified to the layout S017-U69 pins, and
  `syntaxCheck` gained `skipped`, before any code was written

## How cycles 1 onwards were run

- red: the adapter's `single` on the new test, before the change. A new module starts with exports that throw
  `not implemented`, the stub signal the playbook allows.
- green: after each cycle, every `mutate-*` unit test file. Nothing outside these files imports the new modules, so the
  full suite runs at the end of each component instead of each cycle. This is a deviation from the playbook; the suite
  runs are recorded below.
- commit: one commit per cycle for the test and its code; this log, the test list and the ticks are committed per
  component.

## Cycle 1: U1 a valid list keeps every edit and reads each form of tests

- test: `.fork/ci/test/mutate-list.test.mjs::S017-U1 a valid list keeps every edit and reads each form of tests` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-list.test.mjs "S017-U1 a valid list keeps every edit and reads each form of tests"`
  -> `Error: not implemented`
- green: `.fork/ci/lib/mutate-list.mjs`; unit files 1 passed, 0 failed
- refactor: none needed
- commit: `0c076806`

## Cycle 2: U2 a missing or repeated id is refused, naming the mutant and the field

- test: `.fork/ci/test/mutate-list.test.mjs::S017-U2 a missing or repeated id is refused, naming the mutant and the field` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-list.test.mjs "S017-U2 a missing or repeated id is refused, naming the mutant and the field"`
  -> `AssertionError [ERR_ASSERTION]: Missing expected exception.`
- green: `.fork/ci/lib/mutate-list.mjs`; unit files 2 passed, 0 failed
- refactor: none needed
- commit: `3ef35261`

## Cycle 3: U3 missing or empty edits, files and find texts are refused, naming the field

- test: `.fork/ci/test/mutate-list.test.mjs::S017-U3 missing or empty edits, files and find texts are refused, naming the field` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-list.test.mjs "S017-U3 missing or empty edits, files and find texts are refused, naming the field"`
  -> `AssertionError [ERR_ASSERTION]: Missing expected exception.`
- green: `.fork/ci/lib/mutate-list.mjs`; unit files 3 passed, 0 failed
- refactor: none needed
- commit: `5fc4009d`

## Cycle 4: U4 an empty replace is accepted: it deletes the text

- test: `.fork/ci/test/mutate-list.test.mjs::S017-U4 an empty replace is accepted: it deletes the text` (new)
- red: none. The test passed on its first run: the accept side of the check U3 added
- mutant: `typeof e.replace !== 'string'` -> `!filled(e.replace)` in `.fork/ci/lib/mutate-list.mjs` -> `ListError: mutant M1: edits[0].replace is missing`; restored exactly from the saved copy
- green: no change; unit files 4 passed, 0 failed
- refactor: none needed
- commit: `0527ead1`

## Cycle 5: U5 missing or empty tests, and any other form, are refused

- test: `.fork/ci/test/mutate-list.test.mjs::S017-U5 missing or empty tests, and any other form, are refused` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-list.test.mjs "S017-U5 missing or empty tests, and any other form, are refused"`
  -> `AssertionError [ERR_ASSERTION]: Missing expected exception.`
- green: `.fork/ci/lib/mutate-list.mjs`; unit files 5 passed, 0 failed
- refactor: none needed
- commit: `e7a79157`

## Cycle 6: U6 an unknown field is refused where it stands

- test: `.fork/ci/test/mutate-list.test.mjs::S017-U6 an unknown field is refused where it stands` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-list.test.mjs "S017-U6 an unknown field is refused where it stands"`
  -> `AssertionError [ERR_ASSERTION]: Missing expected exception.`
- green: `.fork/ci/lib/mutate-list.mjs`; unit files 6 passed, 0 failed
- refactor: none needed
- commit: `42c2c6d1`

## Cycle 7: U7 text that is not JSON, a missing mutants field and an empty list are refused

- test: `.fork/ci/test/mutate-list.test.mjs::S017-U7 text that is not JSON, a missing mutants field and an empty list are refused` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-list.test.mjs "S017-U7 text that is not JSON, a missing mutants field and an empty list are refused"`
  -> `AssertionError [ERR_ASSERTION]: The validation function is expected to return "true". Received false`
- green: `.fork/ci/lib/mutate-list.mjs`; unit files 7 passed, 0 failed
- refactor: none needed
- commit: `465b8cdc`

## Cycle 8: U41 at least one reported failure is killed

- test: `.fork/ci/test/mutate-verdict.test.mjs::S017-U41 at least one reported failure is killed` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-verdict.test.mjs "S017-U41 at least one reported failure is killed"`
  -> `Error: not implemented: judge`
- green: `.fork/ci/lib/mutate-verdict.mjs`; unit files 8 passed, 0 failed
- refactor: none needed
- commit: `518fb0f1`

## Cycle 9: U42 a pass with as many passing tests as on the unmodified copy survived

- test: `.fork/ci/test/mutate-verdict.test.mjs::S017-U42 a pass with as many passing tests as on the unmodified copy survived` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-verdict.test.mjs "S017-U42 a pass with as many passing tests as on the unmodified copy survived"`
  -> `Error: not implemented: no failure`
- green: `.fork/ci/lib/mutate-verdict.mjs`; unit files 9 passed, 0 failed
- refactor: none needed
- commit: `14afd4ee`

## Cycle 10: U43 a pass with fewer passing tests than on the unmodified copy could not run

- test: `.fork/ci/test/mutate-verdict.test.mjs::S017-U43 a pass with fewer passing tests than on the unmodified copy could not run` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-verdict.test.mjs "S017-U43 a pass with fewer passing tests than on the unmodified copy could not run"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: / + actual - expected / { / +   verdict: 'survived' / -   reason: 'only 1 of 2 tests passed, and none failed', / -   verdict: 'could not run'`
- green: `.fork/ci/lib/mutate-verdict.mjs`; unit files 10 passed, 0 failed
- refactor: none needed
- commit: `38c10da0`

## Cycle 11: U44 counts the adapter could not read could not run

- test: `.fork/ci/test/mutate-verdict.test.mjs::S017-U44 counts the adapter could not read could not run` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-verdict.test.mjs "S017-U44 counts the adapter could not read could not run"`
  -> `TypeError: Cannot read properties of null (reading 'failed')`
- green: `.fork/ci/lib/mutate-verdict.mjs`; unit files 11 passed, 0 failed
- refactor: none needed
- commit: `5d0609fe`

## Cycle 12: U45 a non-zero exit with no reported failure could not run

- test: `.fork/ci/test/mutate-verdict.test.mjs::S017-U45 a non-zero exit with no reported failure could not run` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-verdict.test.mjs "S017-U45 a non-zero exit with no reported failure could not run"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: / + actual - expected / { / +   verdict: 'survived' / -   reason: 'the test run failed (exit 1) but reported no failed test', / -   verdict: 'could not run'`
- green: `.fork/ci/lib/mutate-verdict.mjs`; unit files 12 passed, 0 failed
- refactor: none needed
- commit: `42f589aa`

## Cycle 13: U46 a test that fails or matches nothing on the unmodified copy is a baseline problem, each with its own reason

- test: `.fork/ci/test/mutate-verdict.test.mjs::S017-U46 a test that fails or matches nothing on the unmodified copy is a baseline problem, each with its own reason` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-verdict.test.mjs "S017-U46 a test that fails or matches nothing on the unmodified copy is a baseline problem, each with its own reason"`
  -> `Error: not implemented: baselineProblem`
- green: `.fork/ci/lib/mutate-verdict.mjs`; unit files 13 passed, 0 failed
- refactor: none needed
- commit: `c4ec677c`

## Cycle 14: U47 a run stopped at the time limit could not run

- test: `.fork/ci/test/mutate-verdict.test.mjs::S017-U47 a run stopped at the time limit could not run` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-verdict.test.mjs "S017-U47 a run stopped at the time limit could not run"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: / + actual - expected / { / +   reason: 'the test counts could not be read', / -   reason: 'timed out after 20 s', / verdict: 'could not run'`
- green: `.fork/ci/lib/mutate-verdict.mjs`; unit files 14 passed, 0 failed
- refactor: none needed
- commit: `06d86a95`

## Cycle 15: U48 a relevant test that needs a database is named as such

- test: `.fork/ci/test/mutate-verdict.test.mjs::S017-U48 a relevant test that needs a database is named as such` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-verdict.test.mjs "S017-U48 a relevant test that needs a database is named as such"`
  -> `Error: not implemented: databaseReason`
- green: `.fork/ci/lib/mutate-verdict.mjs`; unit files 15 passed, 0 failed
- refactor: none needed
- commit: `f1c87889`

## Cycle 16: U49 an assertion failure is told apart from any other error in Node, Deno and pytest output

- test: `.fork/ci/test/mutate-verdict.test.mjs::S017-U49 an assertion failure is told apart from any other error in Node, Deno and pytest output` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-verdict.test.mjs "S017-U49 an assertion failure is told apart from any other error in Node, Deno and pytest output"`
  -> `Error: not implemented: nonAssertion`
- green: `.fork/ci/lib/mutate-verdict.mjs`; unit files 16 passed, 0 failed
- refactor: none needed
- commit: `1861d51c`

## Cycle 17: U50 the first relevant test that fails or is unclear decides, and later ones do not run

- test: `.fork/ci/test/mutate-verdict.test.mjs::S017-U50 the first relevant test that fails or is unclear decides, and later ones do not run` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-verdict.test.mjs "S017-U50 the first relevant test that fails or is unclear decides, and later ones do not run"`
  -> `Error: not implemented: judgeTests`
- green: `.fork/ci/lib/mutate-verdict.mjs`; unit files 17 passed, 0 failed
- refactor: none needed
- commit: `f57ef748`

## Cycle 18: U51 a survivor the full suite fails on is killed, marked suiteOnly

- test: `.fork/ci/test/mutate-verdict.test.mjs::S017-U51 a survivor the full suite fails on is killed, marked suiteOnly` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-verdict.test.mjs "S017-U51 a survivor the full suite fails on is killed, marked suiteOnly"`
  -> `Error: not implemented: judgeSurvivor`
- green: `.fork/ci/lib/mutate-verdict.mjs`; unit files 18 passed, 0 failed
- refactor: none needed
- commit: `8f8ec8de`

## Cycle 19: U52 a survivor stays survived, saying whether the full suite passed or why it was no help

- test: `.fork/ci/test/mutate-verdict.test.mjs::S017-U52 a survivor stays survived, saying whether the full suite passed or why it was no help` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-verdict.test.mjs "S017-U52 a survivor stays survived, saying whether the full suite passed or why it was no help"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: / + actual - expected / + undefined / - 'passed' / generatedMessage: true, / actual: undefined,`
- green: `.fork/ci/lib/mutate-verdict.mjs`; unit files 19 passed, 0 failed
- refactor: none needed
- commit: `c5a936ae`

## Cycle 20: U53 the score is a sample that leaves out mutants that could not run

- test: `.fork/ci/test/mutate-verdict.test.mjs::S017-U53 the score is a sample that leaves out mutants that could not run` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-verdict.test.mjs "S017-U53 the score is a sample that leaves out mutants that could not run"`
  -> `Error: not implemented: score`
- green: `.fork/ci/lib/mutate-verdict.mjs`; unit files 20 passed, 0 failed
- refactor: none needed
- commit: `05f0467b`

## Cycle 21: U54 with nothing killed or survived the score is unmeasured

- test: `.fork/ci/test/mutate-verdict.test.mjs::S017-U54 with nothing killed or survived the score is unmeasured` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-verdict.test.mjs "S017-U54 with nothing killed or survived the score is unmeasured"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: / + actual - expected / + 'sampled 0/0' / - 'unmeasured' / generatedMessage: true, / actual: 'sampled 0/0',`
- green: `.fork/ci/lib/mutate-verdict.mjs`; unit files 21 passed, 0 failed
- refactor: none needed
- commit: `189b2ef8`

## Cycle 22: U55 each overall result has its own exit code

- test: `.fork/ci/test/mutate-verdict.test.mjs::S017-U55 each overall result has its own exit code` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-verdict.test.mjs "S017-U55 each overall result has its own exit code"`
  -> `Error: not implemented: overall`
- green: `.fork/ci/lib/mutate-verdict.mjs`; unit files 22 passed, 0 failed
- refactor: none needed
- commit: `9521462e`

## Cycle 23: U56 a failure of the tool wins over every other result

- test: `.fork/ci/test/mutate-verdict.test.mjs::S017-U56 a failure of the tool wins over every other result` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-verdict.test.mjs "S017-U56 a failure of the tool wins over every other result"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: / + actual - expected / { / +   exit: 0, / +   result: 'all-killed' / -   exit: 2,`
- green: `.fork/ci/lib/mutate-verdict.mjs`; unit files 23 passed, 0 failed
- refactor: none needed
- commit: `3d79083d`

## Suite after the list and verdict modules (cycles 1 to 23)

- `node --test .fork/ci/test/*.test.mjs` -> tests=601 pass=573 fail=0 todo=28, exit 0
