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

## Cycle 24: U8 the copy has tracked, modified and new files as they are now, without deleted ones

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U8 the copy has tracked, modified and new files as they are now, without deleted ones` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U8 the copy has tracked, modified and new files as they are now, without deleted ones"`
  -> `Error: not implemented: makeRun`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 24 passed, 0 failed
- refactor: none needed
- commit: `72397538`

## Cycle 25: U9 the copy has no ignored files: no .env, no node_modules

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U9 the copy has no ignored files: no .env, no node_modules` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U9 the copy has no ignored files: no .env, no node_modules"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: / + actual - expected / [ / 'a', / +   'SECRET=1', / +   'x'`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 25 passed, 0 failed
- refactor: none needed
- commit: `00640aea`

## Cycle 26: U10 a link inside the tree stays a link; one that leads outside is left out and listed

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U10 a link inside the tree stays a link; one that leads outside is left out and listed` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U10 a link inside the tree stays a link; one that leads outside is left out and listed"`
  -> `Error: ENOENT: no such file or directory, copyfile '/private/var/folders/w3/c6_14tkx6mz6yqh_qp53jvh80000gn/T/fork-ci-run-TY9RPo/fork-ci-TilrAt/docs/outside' -> '/private/var/folders/w3/c6_14tkx6mz6yqh_qp53jvh80000gn/T/fork-ci-run-TY9RPo/fork-mutate-luAd6Q/copy/docs/outside'`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 26 passed, 0 failed
- refactor: none needed
- commit: `c98abe4b`

## Cycle 27: U11 the copy is its own repository: one commit, no remote, nothing uncommitted

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U11 the copy is its own repository: one commit, no remote, nothing uncommitted` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U11 the copy is its own repository: one commit, no remote, nothing uncommitted"`
  -> `Error: Command failed: git rev-parse --show-toplevel`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 27 passed, 0 failed
- refactor: none needed
- commit: `874c63ff`

## Cycle 28: U12 a temporary folder inside the real worktree is refused, and nothing is left in it

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U12 a temporary folder inside the real worktree is refused, and nothing is left in it` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U12 a temporary folder inside the real worktree is refused, and nothing is left in it"`
  -> `AssertionError [ERR_ASSERTION]: Missing expected exception.`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 28 passed, 0 failed
- refactor: none needed
- commit: `c6193bd0`

## Cycle 29: U13 an edit whose text occurs exactly once is applied, taking the replacement literally

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U13 an edit whose text occurs exactly once is applied, taking the replacement literally` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U13 an edit whose text occurs exactly once is applied, taking the replacement literally"`
  -> `Error: not implemented: applyMutant`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 29 passed, 0 failed
- refactor: none needed
- commit: `2a47ee5d`

## Cycle 30: U14 text that occurs zero times or twice is refused with the count

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U14 text that occurs zero times or twice is refused with the count` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U14 text that occurs zero times or twice is refused with the count"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: / + actual - expected / { / +   files: [ / +     'src/m.mjs' / +   ]`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 30 passed, 0 failed
- refactor: none needed
- commit: `69f92f78`

## Cycle 31: U15 an edit whose replacement is the same as its text is refused

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U15 an edit whose replacement is the same as its text is refused` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U15 an edit whose replacement is the same as its text is refused"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: / + actual - expected / { / +   files: [ / +     'src/m.mjs' / +   ]`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 31 passed, 0 failed
- refactor: none needed
- commit: `a2cb8423`

## Cycle 32: U16 several edits, in one file and in two, are all matched against the original text

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U16 several edits, in one file and in two, are all matched against the original text` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U16 several edits, in one file and in two, are all matched against the original text"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: / + actual - expected / { / +   refused: 'text found 2 times in src/m.mjs' / -   files: [ / -     'src/m.mjs',`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 32 passed, 0 failed
- refactor: none needed
- commit: `1fce77d0`

## Cycle 33: U17 edits that overlap are refused; edits that only touch are applied

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U17 edits that overlap are refused; edits that only touch are applied` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U17 edits that overlap are refused; edits that only touch are applied"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: / + actual - expected / { / +   files: [ / +     'src/m.mjs' / +   ]`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 33 passed, 0 failed
- refactor: none needed
- commit: `8c3f150b`

## Cycle 34: U18 a file outside the tree, ignored, missing, not regular or behind a link is refused with its own reason

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U18 a file outside the tree, ignored, missing, not regular or behind a link is refused with its own reason` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U18 a file outside the tree, ignored, missing, not regular or behind a link is refused with its own reason"`
  -> `Error: ENOENT: no such file or directory, open '/private/var/folders/w3/c6_14tkx6mz6yqh_qp53jvh80000gn/T/fork-ci-run-cwUMQI/fork-mutate-4z5OMZ/m.mjs'`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 34 passed, 0 failed
- refactor: none needed
- commit: `f67f0616`

## Cycle 35: U19 a test file is refused; a similar name that is not a test is accepted

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U19 a test file is refused; a similar name that is not a test is accepted` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U19 a test file is refused; a similar name that is not a test is accepted"`
  -> `AssertionError [ERR_ASSERTION]: a.test.mjs`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 35 passed, 0 failed
- refactor: none needed
- commit: `557324f1`

## Cycle 36: U20 when one edit is refused, the valid ones are not left in the copy

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U20 when one edit is refused, the valid ones are not left in the copy` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U20 when one edit is refused, the valid ones are not left in the copy"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: / + actual - expected / + 'const a = 2;\nconst b = 2;\n' / - 'const a = 1;\nconst b = 2;\n' / ^ / generatedMessage: true,`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 36 passed, 0 failed
- refactor: none needed
- commit: `635328f2`

## Cycle 37: U83 a file that is not UTF-8 text is refused

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U83 a file that is not UTF-8 text is refused` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U83 a file that is not UTF-8 text is refused"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: / + actual - expected / { / +   files: [ / +     'latin1.txt' / +   ]`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 37 passed, 0 failed
- refactor: none needed
- commit: `486786fc`

## Note before cycle 38: S017-U19's setup

- The first run of U21's change turned S017-U19 red: that test applied five mutants to one copy without a reset, which the new confirmation rightly refuses (`latest.mjs changed too`). The test now makes a fresh copy for each accepted file. Its assertions are unchanged. Commit `5bf4c3c6`, made while green and before U21's code.

## Cycle 38: U21 the confirmation fails when a file is not as expected or another file changed too

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U21 the confirmation fails when a file is not as expected or another file changed too` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U21 the confirmation fails when a file is not as expected or another file changed too"`
  -> `Error: not implemented: confirmEdits`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 38 passed, 0 failed
- refactor: none needed
- commit: `efec982f`

## Cycle 39: U22 a reset undoes edits, new files, ignored files and a commit a test made

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U22 a reset undoes edits, new files, ignored files and a commit a test made` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U22 a reset undoes edits, new files, ignored files and a commit a test made"`
  -> `Error: not implemented: resetCopy`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 39 passed, 0 failed
- refactor: none needed
- commit: `2404ce47`

## Cycle 40: U23 a reset empties the temporary folder, read-only folders included

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U23 a reset empties the temporary folder, read-only folders included` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U23 a reset empties the temporary folder, read-only folders included"`
  -> `TypeError [ERR_INVALID_ARG_TYPE]: The "path" argument must be of type string. Received undefined`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 40 passed, 0 failed
- refactor: none needed
- commit: `f8ea3ecd`

## Cycle 41: U84 a reset works although a stopped test left the git lock file behind

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U84 a reset works although a stopped test left the git lock file behind` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U84 a reset works although a stopped test left the git lock file behind"`
  -> `Error: Command failed: git -c core.hooksPath=/dev/null -c commit.gpgsign=false -c core.autocrlf=false -c user.name=mutate -c user.email=mutate@example.test reset -q --hard 54c43c4e41121807bc3a80e648db4a1c365261e0`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 41 passed, 0 failed
- refactor: none needed
- commit: `6f2f06a7`

## Cycle 42: U24 a reset that cannot be confirmed is an error

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U24 a reset that cannot be confirmed is an error` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U24 a reset that cannot be confirmed is an error"`
  -> `AssertionError [ERR_ASSERTION]: The "failed" validation function is expected to return "true". Received false`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 42 passed, 0 failed
- refactor: none needed
- commit: `c2018660`

## Cycle 43: U25 removal deletes the run folder, and gives its path when it cannot

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U25 removal deletes the run folder, and gives its path when it cannot` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U25 removal deletes the run folder, and gives its path when it cannot"`
  -> `Error: not implemented: removeRun`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 43 passed, 0 failed
- refactor: none needed
- commit: `38fd8453`

## Cycle 44: U26 the syntax check fails broken .mjs, .py, .sh and .json files and passes valid ones

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U26 the syntax check fails broken .mjs, .py, .sh and .json files and passes valid ones` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U26 the syntax check fails broken .mjs, .py, .sh and .json files and passes valid ones"`
  -> `Error: not implemented: checkSyntax`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 44 passed, 0 failed
- refactor: none needed
- commit: `a15b6271`

## Cycle 45: U27 for TypeScript only a SyntaxError from Deno fails the check

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U27 for TypeScript only a SyntaxError from Deno fails the check` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U27 for TypeScript only a SyntaxError from Deno fails the check"`
  -> `TypeError: CHECKS[CHECK_FOR[extname]] is not a function or its return value is not iterable`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 45 passed, 0 failed
- refactor: none needed
- commit: `1693f9c5`

## Cycle 46: U28 with an unknown file type or no checking program the check is not available

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U28 with an unknown file type or no checking program the check is not available` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U28 with an unknown file type or no checking program the check is not available"`
  -> `TypeError: CHECKS[CHECK_FOR[ext]] is not a function or its return value is not iterable`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 46 passed, 0 failed
- refactor: none needed
- commit: `5815187b`

## Cycle 47: U29 when the original file fails the same check, the check is skipped

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U29 when the original file fails the same check, the check is skipped` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U29 when the original file fails the same check, the check is skipped"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: / + actual - expected / + 'failed' / - 'skipped' / generatedMessage: true, / actual: 'failed',`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 47 passed, 0 failed
- refactor: none needed
- commit: `065f6a46`

## Cycle 48: U30 the real-worktree check names changed, added and deleted files, sorted

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U30 the real-worktree check names changed, added and deleted files, sorted` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U30 the real-worktree check names changed, added and deleted files, sorted"`
  -> `Error: not implemented: snapshot`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 48 passed, 0 failed
- refactor: none needed
- commit: `bd784a70`

## Cycle 49: U31 the real-worktree check ignores the run report

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U31 the real-worktree check ignores the run report` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U31 the real-worktree check ignores the run report"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: / + actual - expected / [ / 'changed a.txt', / +   'changed specs/1/tdd/mutation-report.json' / ]`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 49 passed, 0 failed
- refactor: none needed
- commit: `7af31328`

## Suite after the copy module

- `node --test .fork/ci/test/*.test.mjs` -> tests=627 pass=599 fail=0 todo=28, exit 0

## Correction to cycles 39 and 42: S017-U24's test

- Cycle 42's test had a conditional assertion and never reached the "still changed" branch. It now leaves a git filter in
  the copy, so that branch decides. The index-flag case moved to its own test, `S017-U22 a reset brings back a file that
  a test told git to ignore changes in`. No production change.
- These two tests pass on their first run, so each was checked with a mutant, restored exactly from a saved copy:
  - `if (left) throw` -> `if (false) throw`: U24 fails, `Missing expected exception.`
  - removing the index before the reset dropped: the new U22 test fails, `+ 'changed'`, `- 'const a = 1;…'`
- commit: `3e53f2ae`

## Cycle 50: U32 the run stops when the adapter would not test the copy

- test: `.fork/ci/test/mutate-run.test.mjs::S017-U32 the run stops when the adapter would not test the copy` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-run.test.mjs "S017-U32 the run stops when the adapter would not test the copy"`
  -> `Error: not implemented: pointAt`
- green: `.fork/ci/lib/mutate-copy.mjs`, `.fork/ci/lib/mutate-run.mjs`; unit files 51 passed, 0 failed
- refactor: none needed
- commit: `2093ba8b`
- note: `expected` exists so the test can make the adapter name another tree; the command never passes it

## Cycle 51: U33 one test, one file and the suite run through this checkout's adapter, with the whole output

- test: `.fork/ci/test/mutate-run.test.mjs::S017-U33 one test, one file and the suite run through this checkout's adapter, with the whole output` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-run.test.mjs "S017-U33 one test, one file and the suite run through this checkout's adapter, with the whole output"`
  -> `Error: not implemented: runTests`
- green: `.fork/ci/lib/mutate-run.mjs`; unit files 52 passed, 0 failed
- refactor: none needed
- commit: `ea161528`

## Cycle 52: U34 tests run with Python bytecode off and their temporary files and environments in the run folder

- test: `.fork/ci/test/mutate-run.test.mjs::S017-U34 tests run with Python bytecode off and their temporary files and environments in the run folder` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-run.test.mjs "S017-U34 tests run with Python bytecode off and their temporary files and environments in the run folder"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: / + actual - expected / [ / +   undefined, / +   '/var/folders/w3/c6_14tkx6mz6yqh_qp53jvh80000gn/T/fork-ci-run-rVDWsg', / +   undefined`
- green: `.fork/ci/lib/mutate-copy.mjs`, `.fork/ci/lib/mutate-run.mjs`; unit files 53 passed, 0 failed
- refactor: none needed
- commit: `1705f308`

## Note before cycle 53: a red that never ended

- S017-U35 was first run without a bound of its own. With no time limit in the code yet, the hung test simply hung, so that run gave no red and was stopped by hand. The helper now gives up after 10 s and stops the process itself. Commit `7189ee5e`, before U35's code.

## Cycle 53: U35 a hung single test is stopped at the time limit, leaving no process

- test: `.fork/ci/test/mutate-run.test.mjs::S017-U35 a hung single test is stopped at the time limit, leaving no process` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-run.test.mjs "S017-U35 a hung single test is stopped at the time limit, leaving no process"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: / + actual - expected / { / +   gone: false, / +   timedOut: 'never', / +   timeoutSec: undefined`
- green: `.fork/ci/lib/mutate-run.mjs`; unit files 54 passed, 0 failed
- refactor: none needed
- commit: `eac8cbf6`

## Cycle 54: U36 a hung suite is stopped at the time limit, leaving no process

- test: `.fork/ci/test/mutate-run.test.mjs::S017-U36 a hung suite is stopped at the time limit, leaving no process` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-run.test.mjs "S017-U36 a hung suite is stopped at the time limit, leaving no process"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: / + actual - expected / { / +   gone: false, / -   gone: true, / timedOut: true,`
- green: `.fork/ci/lib/mutate-run.mjs`; unit files 55 passed, 0 failed
- refactor: none needed
- commit: `5f85b16f`

## Cycle 55: U37 the time limit is four times the unmodified run, never below 20 s

- test: `.fork/ci/test/mutate-run.test.mjs::S017-U37 the time limit is four times the unmodified run, never below 20 s` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-run.test.mjs "S017-U37 the time limit is four times the unmodified run, never below 20 s"`
  -> `Error: not implemented: timeLimit`
- green: `.fork/ci/lib/mutate-run.mjs`; unit files 56 passed, 0 failed
- refactor: none needed
- commit: `1c4ab204`

## Cycle 56: U38 --timeout-sec replaces the calculated limit, below the minimum too

- test: `.fork/ci/test/mutate-run.test.mjs::S017-U38 --timeout-sec replaces the calculated limit, below the minimum too` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-run.test.mjs "S017-U38 --timeout-sec replaces the calculated limit, below the minimum too"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: / + actual - expected / [ / +   160, / +   20 / -   3,`
- green: `.fork/ci/lib/mutate-run.mjs`; unit files 57 passed, 0 failed
- refactor: none needed
- commit: `8262013f`

## Cycle 57: U39 a failing suite gives the failing test's own output

- test: `.fork/ci/test/mutate-run.test.mjs::S017-U39 a failing suite gives the failing test's own output` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-run.test.mjs "S017-U39 a failing suite gives the failing test's own output"`
  -> `Error: not implemented: suiteFailure`
- green: `.fork/ci/lib/mutate-run.mjs`; unit files 58 passed, 0 failed
- refactor: none needed
- commit: `7768ee10`

## Cycle 58: U40 without the adapter's result file the failure is the adapter's own output

- test: `.fork/ci/test/mutate-run.test.mjs::S017-U40 without the adapter's result file the failure is the adapter's own output` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-run.test.mjs "S017-U40 without the adapter's result file the failure is the adapter's own output"`
  -> `TypeError [ERR_INVALID_ARG_TYPE]: The "path" argument must be of type string. Received undefined`
- green: `.fork/ci/lib/mutate-run.mjs`; unit files 59 passed, 0 failed
- refactor: none needed
- commit: `804c87cf`

## Cycle 59: U85 output beyond the limit keeps its end

- test: `.fork/ci/test/mutate-run.test.mjs::S017-U85 output beyond the limit keeps its end` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-run.test.mjs "S017-U85 output beyond the limit keeps its end"`
  -> `AssertionError [ERR_ASSERTION]: 29203`
- green: `.fork/ci/lib/mutate-run.mjs`; unit files 60 passed, 0 failed
- refactor: none needed
- commit: `7df37907`

## Suite after the runner module

- `node --test .fork/ci/test/*.test.mjs` -> tests=638 pass=610 fail=0 todo=28, exit 0

## Refactor after cycle 59: U32

- `pointAt` lost its `expected` option, which only the test used; the test now reaches the mismatch through a link. Unit files 60 passed. With the check removed (`if (false) throw`) U32 fails: `AssertionError [ERR_ASSERTION]: Missing expected rejection.`; restored exactly. Commit `2c0aab73`.

## Cycle 60: U86 when copying fails part-way the run folder is removed and the error says why

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U86 when copying fails part-way the run folder is removed and the error says why` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U86 when copying fails part-way the run folder is removed and the error says why"`
  -> `AssertionError [ERR_ASSERTION]: The validation function is expected to return "true". Received false`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 61 passed, 0 failed
- refactor: none needed
- commit: `2351480e`

## Cycle 61: the outer loop closes: A1 to A7, A10, A13 to A15, U57 to U70 and U78 to U80

- tests: the 28 tests in `.fork/ci/test/mutate-cli.acceptance.test.mjs`, made plain (the `todo` option removed, assertions unchanged)
- red: recorded in "Opening", against the stub, before any module existed
- green: `.fork/ci/bin/mutate.mjs`, with `stopAll` in `mutate-run.mjs` and `worktreeState` in `mutate-copy.mjs` -> 28 passed, 0 failed
- deviation: one step for 28 behaviors. The units they compose were done in cycles 1 to 60; the command joins them, and a
  partial command could not have passed most of these tests. T054 (`--only`) was written here too, with its reds (A15, U79,
  U80) already recorded.
- refactor: `changedFiles` is shared by the edit confirmation and the report's `uncommitted`
- commit: `b635856e`

## Suite after the command

- `node --test .fork/ci/test/*.test.mjs` -> tests=639 pass=639 fail=0 todo=0, exit 0

## Refactor before the document cycles

- `section()` moved unchanged from `tdd-docs.test.mjs` to `helpers/text.mjs`, so the new document tests can use it. Its tests pass. Commit `16945d50`.

## Cycle 62: U76 the rubric's fork sections include the mutation tool

- test: `.fork/ci/test/tdd-overrides.test.mjs::U35 tdd-test-quality-rubric.md override pins its base and adds only delimited fork sections` (existing, amended: `REVIEWED` lists the new section; nothing removed)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/tdd-overrides.test.mjs "U35 tdd-test-quality-rubric.md override pins its base and adds only delimited fork sections"`
  -> `AssertionError [ERR_ASSERTION]: fork sections must be exactly the reviewed ones`
- green: `.specify/templates/overrides/tdd-test-quality-rubric.md`; that file and the unit files (62) pass
- refactor: none needed
- commit: `010a8b78`

## Cycle 63: A9 the rubric has the auditor copy the score as a sample, with its counts, files, version and who chose the mutants

- test: `.fork/ci/test/mutate-docs.test.mjs::S017-A9 the rubric has the auditor copy the score as a sample, with its counts, files, version and who chose the mutants` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-docs.test.mjs "S017-A9 the rubric has the auditor copy the score as a sample, with its counts, files, version and who chose the mutants"`
  -> `AssertionError [ERR_ASSERTION]: missing: **Score.** Copy 'sampled K/N' from the report, with the killed, survived and could-not-run counts, the files, the tool's version, and the fact that the auditor chose the mutants.`
- green: `.specify/templates/overrides/tdd-test-quality-rubric.md`; unit files 62 passed, 0 failed
- refactor: none needed
- commit: `5752bedb`

## Cycle 64: A11 the rubric keeps an equivalent survivor listed and counted, with the judgment beside it

- test: `.fork/ci/test/mutate-docs.test.mjs::S017-A11 the rubric keeps an equivalent survivor listed and counted, with the judgment beside it` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-docs.test.mjs "S017-A11 the rubric keeps an equivalent survivor listed and counted, with the judgment beside it"`
  -> `AssertionError [ERR_ASSERTION]: missing: **Survivors.** Judge each one. An equivalent mutant stays listed and counted, with the judgment beside it. One inside a 'DONE' behavior is still a 'HIGH' finding.`
- green: `.specify/templates/overrides/tdd-test-quality-rubric.md`; unit files 63 passed, 0 failed
- refactor: none needed
- commit: `ab3306da`

## Cycle 65: A12 the rubric makes a sampled score a gap, so the verdict is at best PASS_WITH_GAPS

- test: `.fork/ci/test/mutate-docs.test.mjs::S017-A12 the rubric makes a sampled score a gap, so the verdict is at best PASS_WITH_GAPS` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-docs.test.mjs "S017-A12 the rubric makes a sampled score a gap, so the verdict is at best PASS_WITH_GAPS"`
  -> `AssertionError [ERR_ASSERTION]: missing: **Verdict.** A sampled score is always a gap: the verdict is at best 'PASS_WITH_GAPS', even when every mutant was killed.`
- green: `.specify/templates/overrides/tdd-test-quality-rubric.md`; unit files 64 passed, 0 failed
- refactor: none needed
- commit: `9da22eaf`

## Cycle 66: U73 the rubric covers choosing mutants, suite-only and crash kills, could not run, SQL and comparing scores

- test: `.fork/ci/test/mutate-docs.test.mjs::S017-U73 the rubric covers choosing mutants, suite-only and crash kills, could not run, SQL and comparing scores` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-docs.test.mjs "S017-U73 the rubric covers choosing mutants, suite-only and crash kills, could not run, SQL and comparing scores"`
  -> `AssertionError [ERR_ASSERTION]: missing: **Choosing mutants.** Aim at behaviors an acceptance criterion depends on, and at security, data-loss and failure paths. Make one small fault for each, and name the behavior's own tests.`
- green: `.specify/templates/overrides/tdd-test-quality-rubric.md`; unit files 65 passed, 0 failed
- refactor: none needed
- commit: `3cba8a53`

## Cycle 67: A16 the rubric has a re-audit run the saved list first and add mutants only for code changed since the last audit

- test: `.fork/ci/test/mutate-docs.test.mjs::S017-A16 the rubric has a re-audit run the saved list first and add mutants only for code changed since the last audit` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-docs.test.mjs "S017-A16 the rubric has a re-audit run the saved list first and add mutants only for code changed since the last audit"`
  -> `AssertionError [ERR_ASSERTION]: missing: **Re-audit.** Run the saved list first. Add mutants only for code that changed since the 'verified_at' commit of the last 'verification.md'; if nothing changed, add none. When a saved mutant's text is gone, rewrite it for the new code or remove it, and say which in the report.`
- green: `.specify/templates/overrides/tdd-test-quality-rubric.md`; unit files 66 passed, 0 failed
- refactor: none needed
- commit: `d4da5326`

## Cycle 68: A8 the audit can find the tool in the profile and Phase 4 sends the auditor to it instead of hand edits

- test: `.fork/ci/test/mutate-docs.test.mjs::S017-A8 the audit can find the tool in the profile and Phase 4 sends the auditor to it instead of hand edits` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-docs.test.mjs "S017-A8 the audit can find the tool in the profile and Phase 4 sends the auditor to it instead of hand edits"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: / + actual - expected / + 'null' / - 'node .fork/ci/bin/mutate.mjs' / generatedMessage: true, / actual: 'null',`
- green: `.specify/extensions/tdd/.specify-dev/agent-commands/claude/speckit-tdd-verify/SKILL.md`, `.specify/extensions/tdd/commands/speckit.tdd.verify.md`, `.specify/memory/tdd-profile.md`; unit files 67 passed, 0 failed
- refactor: none needed
- commit: `80c98c59`

## Cycle 69: U72 both copies of the audit command have the same fork blocks, which allow the two mutation files

- test: `.fork/ci/test/mutate-docs.test.mjs::S017-U72 both copies of the audit command have the same fork blocks, which allow the two mutation files` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-docs.test.mjs "S017-U72 both copies of the audit command have the same fork blocks, which allow the two mutation files"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: / 1 !== 2 / generatedMessage: true, / actual: 1, / expected: 2, / operator: 'strictEqual',`
- green: `.specify/extensions/tdd/.specify-dev/agent-commands/claude/speckit-tdd-verify/SKILL.md`, `.specify/extensions/tdd/commands/speckit.tdd.verify.md`; unit files 68 passed, 0 failed
- refactor: none needed
- commit: `b620766a`

## Cycle 70: U71 the profile describes the mutation tool and no longer says there is none

- test: `.fork/ci/test/mutate-docs.test.mjs::S017-U71 the profile describes the mutation tool and no longer says there is none` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-docs.test.mjs "S017-U71 the profile describes the mutation tool and no longer says there is none"`
  -> `AssertionError [ERR_ASSERTION]: the old notes are gone`
- green: `.specify/memory/tdd-profile.md`; unit files 69 passed, 0 failed
- refactor: none needed
- commit: `795d9b9a`

## Cycle 71: U74 the fork-ci README explains the list, the command, the verdicts and the exit codes, with an example that is a valid list

- test: `.fork/ci/test/mutate-docs.test.mjs::S017-U74 the fork-ci README explains the list, the command, the verdicts and the exit codes, with an example that is a valid list` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-docs.test.mjs "S017-U74 the fork-ci README explains the list, the command, the verdicts and the exit codes, with an example that is a valid list"`
  -> `AssertionError [ERR_ASSERTION]: the section exists`
- green: `.fork/ci/README.md`; unit files 70 passed, 0 failed
- refactor: none needed
- commit: `8eeddd76`

## Cycle 72: U75 the runbook names the tool in the TDD workflow and allows pinned fork blocks in the vendored extension

- test: `.fork/ci/test/mutate-docs.test.mjs::S017-U75 the runbook names the tool in the TDD workflow and allows pinned fork blocks in the vendored extension` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-docs.test.mjs "S017-U75 the runbook names the tool in the TDD workflow and allows pinned fork blocks in the vendored extension"`
  -> `AssertionError [ERR_ASSERTION]: missing: **Mutants**: the audit checks test strength with 'node .fork/ci/bin/mutate.mjs'`
- green: `.fork/README.md`; unit files 71 passed, 0 failed
- refactor: none needed
- commit: `b54fd5c7`

## Cycle 73: U77 a change to the TDD profile triggers fork-ci's own tests

- test: `.fork/ci/test/self-test-needed.test.mjs::U36 true for TDD overrides, the tdd extension, the constitution and .fork/README.md` (existing, amended: the profile moved from the look-alikes to the positive cases, because a test now reads it; a new look-alike took its place)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/self-test-needed.test.mjs "U36 true for TDD overrides, the tdd extension, the constitution and .fork/README.md"`
  -> `AssertionError [ERR_ASSERTION]: .specify/memory/tdd-profile.md`
- green: `.fork/ci/lib/self-test-needed.mjs`; that file and the unit files (71) pass
- refactor: none needed
- commit: `e7f6a121`

## Cycle 74: U82 the playbook's fork sections include the recorded mutant

- test: `.fork/ci/test/tdd-overrides.test.mjs::U35 tdd-loop-playbook.md override pins its base and adds only delimited fork sections` (existing, amended: `REVIEWED` lists the new section; nothing removed)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/tdd-overrides.test.mjs "U35 tdd-loop-playbook.md override pins its base and adds only delimited fork sections"`
  -> `AssertionError [ERR_ASSERTION]: fork sections must be exactly the reviewed ones`
- green: `.specify/templates/overrides/tdd-loop-playbook.md`; that file and the unit files (71) pass
- refactor: none needed
- commit: `1c36d902`

## Cycle 75: U81 the playbook says how --only gives the recorded mutant, and that staged PRs keep the base-red procedure

- test: `.fork/ci/test/mutate-docs.test.mjs::S017-U81 the playbook says how --only gives the recorded mutant, and that staged PRs keep the base-red procedure` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-docs.test.mjs "S017-U81 the playbook says how --only gives the recorded mutant, and that staged PRs keep the base-red procedure"`
  -> `AssertionError [ERR_ASSERTION]: missing: Add the mutant to the feature's 'tdd/mutants.json' with the new test as its relevant test, and run 'node .fork/ci/bin/mutate.mjs --only <id>'; uncommitted changes are included.`
- green: `.specify/templates/overrides/tdd-loop-playbook.md`; unit files 72 passed, 0 failed
- refactor: none needed
- commit: `988a1db3`

## Suite after the audit documents

- `node --test .fork/ci/test/*.test.mjs` -> tests=650 pass=650 fail=0 todo=0, exit 0

## The tool's first run on its own code, and three stronger tests

- `node .fork/ci/bin/mutate.mjs` with 33 mutants (`tdd/mutants.json`) at `dee65283` -> `sampled 30/33`, 3 survived, 0 could not run, 6 min
- survivors, all real gaps in the tests, with no production change:
  - M3 (U12): the temporary folder being the worktree itself was untested. The test now covers it.
  - M9 (U21): nothing tested that `applyMutant` calls the confirmation. New test `S017-U21 applying a mutant to a copy
    that is not clean is refused by the confirmation`; M9 now names it.
  - M16 (U34): the test could pass on an inherited `PYTHONDONTWRITEBYTECODE`, as it does when the tool runs it. The test
    now removes the variable first.
- proof, `mutate.mjs --only M3,M9,M16` with the new tests uncommitted -> all three killed, `restored: true`:
  - M3: `AssertionError [ERR_ASSERTION]: Missing expected exception.`
  - M9: `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: / + actual - expected / { / +   files: [ / +     'src/m.mjs' / +   ]`
  - M16: `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: / + actual - expected / [ / +   undefined, / -   '1', / '<run>/tmp/fork-ci-run-06V3Lo/fork-mutate-aEkg6z/tmp',`
- commit: `4af58d2b`

## Suite after the refactor, before the audit

- `node --test .fork/ci/test/*.test.mjs` -> tests=651 pass=651 fail=0 todo=0, exit 0

## Cycle 76: U87 a suite with more failing output than the adapter keeps still kills the mutant

- test: `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U87 a suite with more failing output than the adapter keeps still kills the mutant` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-cli.acceptance.test.mjs "S017-U87 a suite with more failing output than the adapter keeps still kills the mutant"`
  -> `AssertionError [ERR_ASSERTION]: [mutate] SUITE survived: the limit is exclusive; full suite: unclear: the test counts could not be read`
- green: `.fork/ci/lib/mutate-verdict.mjs`; unit files 73 passed, 0 failed
- refactor: none needed
- commit: `81cea171`

## Cycle 77: U88 --report cannot reach a worktree file through a link or other letter case, and is never the list

- test: `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U88 --report cannot reach a worktree file through a link or other letter case, and is never the list` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-cli.acceptance.test.mjs "S017-U88 --report cannot reach a worktree file through a link or other letter case, and is never the list"`
  -> `AssertionError [ERR_ASSERTION]: --report /var/folders/w3/c6_14tkx6mz6yqh_qp53jvh80000gn/T/fork-ci-run-FVSza5/fork-ci-ZZAD9S/file-link.json`
- green: `.fork/ci/bin/mutate.mjs`, `.fork/ci/test/mutate-cli.acceptance.test.mjs`; unit files 73 passed, 0 failed
- refactor: none needed
- commit: `2bac82b6`

## Cycle 78: U89 a reset restores the copy's git state and empties the cache, apart from the adapter's environments

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U89 a reset restores the copy's git state and empties the cache, apart from the adapter's environments` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U89 a reset restores the copy's git state and empties the cache, apart from the adapter's environments"`
  -> `TypeError [ERR_INVALID_ARG_TYPE]: The "path" argument must be of type string. Received undefined`
- green: `.fork/ci/lib/mutate-copy.mjs`, `.fork/ci/lib/mutate-run.mjs`, `.fork/ci/test/mutate-copy.test.mjs`; unit files 74 passed, 0 failed
- refactor: none needed
- commit: `77dbaee3`
- note: S017-U24's second case changed with it: a git filter left in the copy is now undone by the reset, so the case that a reset leaves something behind uses a `git clean` that does nothing

## Cycle 79: U90 a closed output pipe does not stop the run: the report is written and the run folder removed

- test: `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U90 a closed output pipe does not stop the run: the report is written and the run folder removed` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-cli.acceptance.test.mjs "S017-U90 a closed output pipe does not stop the run: the report is written and the run folder removed"`
  -> `AssertionError [ERR_ASSERTION]: [mutate] CAUGHT killed: the limit is exclusive`
- green: `.fork/ci/bin/mutate.mjs`; unit files 74 passed, 0 failed
- refactor: none needed
- commit: `842d17db`

## Cycle 80: U91 closing the terminal exits 129, stops the tests, keeps the earlier report and cleans up

- test: `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U91 closing the terminal exits 129, stops the tests, keeps the earlier report and cleans up` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-cli.acceptance.test.mjs "S017-U91 closing the terminal exits 129, stops the tests, keeps the earlier report and cleans up"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: / null !== 129 / generatedMessage: true, / actual: null, / expected: 129, / operator: 'strictEqual',`
- green: `.fork/ci/bin/mutate.mjs`; unit files 74 passed, 0 failed
- refactor: none needed
- commit: `dc943134`

## Cycle 81: U92 a report folder that does not exist is refused before the run

- test: `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U92 a report folder that does not exist is refused before the run` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-cli.acceptance.test.mjs "S017-U92 a report folder that does not exist is refused before the run"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: / + actual - expected / + "mutate: internal error: Error: ENOENT: no such file or directory, open '/private/var/folders/w3/c6_14tkx6mz6yqh_qp53jvh80000gn/T/fork-ci-run-UORfA0/fork-ci-k3YuH4/none/report.json'     at writeFileSync (node:fs:3028:20)     at main (`
- green: `.fork/ci/bin/mutate.mjs`; unit files 74 passed, 0 failed
- refactor: none needed
- commit: `bd0959cf`

## Cycle 82: U93 a --timeout-sec above one day is refused, and one day is accepted

- test: `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U93 a --timeout-sec above one day is refused, and one day is accepted` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-cli.acceptance.test.mjs "S017-U93 a --timeout-sec above one day is refused, and one day is accepted"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: / + actual - expected / + '' / - 'mutate: --timeout-sec must be a whole number of seconds, from 1 to 86400: 86401\n' / generatedMessage: true, / actual: '',`
- green: `.fork/ci/bin/mutate.mjs`; unit files 74 passed, 0 failed
- refactor: none needed
- commit: `013a6154`

## Cycle 83: U94 a null edit and an unreadable worktree file are each named in one line

- test: `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U94 a null edit and an unreadable worktree file are each named in one line` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-cli.acceptance.test.mjs "S017-U94 a null edit and an unreadable worktree file are each named in one line"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: / + actual - expected / + "mutate: internal error: TypeError: Cannot read properties of null (reading 'file')     at checkEdits (file:///private/var/folders/w3/c6_14tkx6mz6yqh_qp53jvh80000gn/T/fork-ci-run-v7t2W3/fork-ci-ignMZW/.fork/ci/lib/mutate-list.mjs:17:5`
- green: `.fork/ci/lib/mutate-copy.mjs`, `.fork/ci/lib/mutate-list.mjs`; unit files 74 passed, 0 failed
- refactor: none needed
- commit: `edc38e05`

## Cycle 84: U95 files keep their exact bytes through copy and reset, whatever .gitattributes says

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U95 files keep their exact bytes through copy and reset, whatever .gitattributes says` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U95 files keep their exact bytes through copy and reset, whatever .gitattributes says"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: / + actual - expected / [ / +   'one\ntwo\n', / +   '$Id: 055c8729cdcc372500a08db659c045e16c4409fb $\n' / -   'one\r\ntwo\r\n',`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 75 passed, 0 failed
- refactor: none needed
- commit: `c42e9746`

## Cycle 85: U96 a changed ignored file is named; what is inside ignored folders is not checked

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U96 a changed ignored file is named; what is inside ignored folders is not checked` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U96 a changed ignored file is named; what is inside ignored folders is not checked"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: / + actual - expected / + [] / - [ / -   'changed .env' / - ]`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 76 passed, 0 failed
- refactor: none needed
- commit: `c7097791`

## Cycle 86: U97 the copy's git commands ignore the caller's GIT_* variables and the user's own hooks

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U97 the copy's git commands ignore the caller's GIT_* variables and the user's own hooks` (new)
- red: none. The test passed on its first run: a test gap the audit found (M37, M39); the code was already right
- mutant: `env: gitFreeEnv(), maxBuffer` -> `env: process.env, maxBuffer` in `.fork/ci/lib/mutate-copy.mjs` -> `CopyError: could not make the copy: ENOENT: no such file or directory, open '/private/var/folders/w3/c6_14tkx6mz6yqh_qp53jvh80000gn/T/fork-ci-run-Aqncwt/fork-mutate-SAscFK/copy/.git/info/attributes'`; restored exactly from the saved copy
- green: no change; unit files 77 passed, 0 failed
- refactor: none needed
- commit: `e4141042`

## Cycle 87: U98 each test in the report gives its time limit, and --timeout-sec also limits the unmodified run

- test: `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U98 each test in the report gives its time limit, and --timeout-sec also limits the unmodified run` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-cli.acceptance.test.mjs "S017-U98 each test in the report gives its time limit, and --timeout-sec also limits the unmodified run"`
  -> `AssertionError [ERR_ASSERTION]: the calculated limit`
- green: `.fork/ci/bin/mutate.mjs`, `.fork/ci/test/mutate-cli.acceptance.test.mjs`; unit files 77 passed, 0 failed
- refactor: none needed
- commit: `e9e962bc`

## Correction to cycles 76 to 87: how their green was checked

- The script that ran these cycles reran only the unit files after each change, not the command-level test of the cycle.
  Cycle 81 (U92) was therefore logged as green when it wasn't: its test compared a path with one that goes through a link
  (`/var` and `/private/var`), and the new check ran before the list was read, which broke S017-U64. Both are fixed in
  `00089c95`: the test uses the real path, and the folder is checked after the list. The other cycles' tests were green when
  all command-level tests were run. The script now reruns the cycle's own test.

## Cycle 88: U58 Ctrl-C during the last reset keeps the earlier report (audit finding 17)

- test: `.fork/ci/test/mutate-cli.acceptance.test.mjs::S017-U58 Ctrl-C during the last reset keeps the earlier report` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-cli.acceptance.test.mjs "S017-U58 Ctrl-C during the last reset keeps the earlier report"`
  -> `AssertionError [ERR_ASSERTION]: [mutate] MISSED killed: last.test.mjs`
- green: `.fork/ci/bin/mutate.mjs` waits for two immediates instead of one; all 45 command-level tests and 77 unit tests pass
- note: the audit reported this as a test gap. It is a defect: the signal was lost and the earlier report overwritten.
- commit: `00089c95`

## Refactor: two files of command-level tests

- The 17 command-level tests written after the audit moved unchanged to `.fork/ci/test/mutate-audit.acceptance.test.mjs`, and `interrupted()` to the fixture helper, so the two files run side by side. Both files: 45 passed. Commit `ef1ebb46`.

## Suite after the audit remediation

- `node --test .fork/ci/test/*.test.mjs` -> tests=672 pass=672 fail=0 todo=0, exit 0

## Cycle 89: U100 the copy can be made and reset for a user with core.fsmonitor turned on

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U100 the copy can be made and reset for a user with core.fsmonitor turned on` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U100 the copy can be made and reset for a user with core.fsmonitor turned on"`
  -> `CopyError: could not make the copy: Please open an issue with this stack trace at https://github.com/nodejs/node/issues`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 78 passed, 0 failed
- refactor: none needed
- commit: `2aeee86e`
- note: seen on macOS, where git runs a monitor with a socket in `.git`; on Linux this test passes either way

## Cycle 90: U101 a failed suite shows failed tests only when its output was cut short or names them

- test: `.fork/ci/test/mutate-run.test.mjs::S017-U101 a failed suite shows failed tests only when its output was cut short or names them` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-run.test.mjs "S017-U101 a failed suite shows failed tests only when its output was cut short or names them"`
  -> `Error: not implemented: showsFailedTests`
- green: `.fork/ci/lib/mutate-run.mjs`; unit files 79 passed, 0 failed
- refactor: none needed
- commit: `9e9e07bf`

## Cycle 91: U101 a TypeScript type error in a suite run could not run, as it does with the test file

- test: `.fork/ci/test/mutate-audit.acceptance.test.mjs::S017-U101 a TypeScript type error in a suite run could not run, as it does with the test file` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-audit.acceptance.test.mjs "S017-U101 a TypeScript type error in a suite run could not run, as it does with the test file"`
  -> `AssertionError [ERR_ASSERTION]: [mutate] FILE could not run: the test counts could not be read`
- green: `.fork/ci/lib/mutate-run.mjs`, `.fork/ci/lib/mutate-verdict.mjs`; unit files 79 passed, 0 failed
- refactor: none needed
- commit: `d74190f6`

## Cycle 92: U102 --report through a link to a missing file, or to a folder, is refused before the run

- test: `.fork/ci/test/mutate-audit.acceptance.test.mjs::S017-U102 --report through a link to a missing file, or to a folder, is refused before the run` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-audit.acceptance.test.mjs "S017-U102 --report through a link to a missing file, or to a folder, is refused before the run"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /^mutate: --report must be /. Input: / '' / generatedMessage: true, / actual: '', / expected: /^mutate: --report must be /, / operator: 'match',`
- green: `.fork/ci/bin/mutate.mjs`; unit files 79 passed, 0 failed
- refactor: none needed
- commit: `eaa603c6`

## Cycle 93: U103 an ignored file that cannot be read does not stop the run, and its change is still named

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U103 an ignored file that cannot be read does not stop the run, and its change is still named` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U103 an ignored file that cannot be read does not stop the run, and its change is still named"`
  -> `CopyError: could not read .env in the worktree (EACCES)`
- green: `.fork/ci/lib/mutate-copy.mjs`; unit files 80 passed, 0 failed
- refactor: none needed
- commit: `62b3c4cf`

## Test gaps from the re-audit: U90, U95 and U99

No production change. Each test passed on its first run, so each is proven by a mutant, run with
`mutate.mjs --only` while the tests were uncommitted; every record says `restored: true`.

- U95, new test for git filters and `working-tree-encoding`:
  - M73 (`-filter` removed) -> `CopyError: could not reset the copy: still changed: M a.f`
  - M74 (`-working-tree-encoding` removed) -> `CopyError: could not make the copy: fatal: BOM is required in 'a.u' if encoded as UTF-16`
- U90, new test that closes standard error: M68 -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: / 1 !== 4 / generatedMessage: true, / actual: 1, / expected: 4, / operator: 'strictEqual',`
- U99 had no red or mutant on record. Its tests now also check that broken code is refused by the syntax check:
  - Python, M80 (`E  assert` no longer read as an assertion) -> `AssertionError [ERR_ASSERTION]: pytest, bare assert`
  - Deno, M81 (broken TypeScript passes the check) -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /fails its syntax check$/. Input: / 'the test counts could not be read' / generatedMessage:`
- commit: `072aeb00`

## Suite after the second remediation

- `node --test .fork/ci/test/*.test.mjs` -> tests=679 pass=679 fail=0 todo=0, exit 0

## Correction: the mutant for U99's Python test

- The entry above says M80 proves the Python test. It didn't: the report marks that kill as `suiteOnly`, so the test itself
  missed the fault. M80 is now another mutant, `'.py': 'py',` removed (Python files get no syntax check).
- `mutate.mjs --only M80` -> killed by `S017-U99 Python mutants get correct verdicts through the command`, `suiteOnly: false`, `restored: true`:
  `AssertionError [ERR_ASSERTION]: [mutate] SAME survived: test_p.py; full suite: passed`

## Test gaps from the third audit: U101, U102 and U103

No production change. Each stronger test passed on its first run, so each is proven by a mutant, run with
`mutate.mjs --only` while the test was uncommitted; every record says `restored: true`.

- U102 also follows a link whose target is relative to the link's own folder (T094). M83 ->
  `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /^mutate: --report must be /`
- U101 also checks each mutant's reason (T095). M98, new ->
  `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: + 'd_test.ts fails on the unmodified copy' - 'the test counts could not be read'`
- commit of both: `da0cbdc9`
- U103 also changes an unreadable file without changing its size. After cycle 95 only unreadable files are compared by
  size and time, so M87 moved from U96's test to this one: killed, an assertion failure.

## Cycle 94: U104 a default report path that links to another file of the worktree is refused, and that file is kept

- test: `.fork/ci/test/mutate-audit.acceptance.test.mjs::S017-U104 a default report path that links to another file of the worktree is refused, and that file is kept` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-audit.acceptance.test.mjs "S017-U104 a default report path that links to another file of the worktree is refused, and that file is kept"`
  -> AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: the linked `data.json` held the report (`"name": "mutate.mjs"`) instead of `{"kept":true}`
- green: `.fork/ci/bin/mutate.mjs`; all `mutate-*` test files pass
- refactor: none needed
- commit: `e7cd4e9d`

## Cycle 95: U105 an ignored file that is only touched is not a change; new content is, even at the same size and time

- test: `.fork/ci/test/mutate-copy.test.mjs::S017-U105 an ignored file that is only touched is not a change; new content is, even at the same size and time` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-copy.test.mjs "S017-U105 an ignored file that is only touched is not a change; new content is, even at the same size and time"`
  -> AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: + [ 'changed .env' ] - []
- green: `.fork/ci/lib/mutate-copy.mjs`; all `mutate-*` test files pass
- refactor: none needed
- commit: `0ed64c3c`

## Cycle 96: U106 a report path that cannot be followed is refused with its reason

- test: `.fork/ci/test/mutate-audit.acceptance.test.mjs::S017-U106 a report path that cannot be followed is refused with its reason` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-audit.acceptance.test.mjs "S017-U106 a report path that cannot be followed is refused with its reason"`
  -> AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: the message was `mutate: internal error: ...`
- green: `.fork/ci/bin/mutate.mjs`; all `mutate-*` test files pass
- refactor: none needed
- commit: `4a75b211`

## Cycle 97: U107 a test that passed without counts on the unmodified copy is named as such, not as having no passing test

- test: `.fork/ci/test/mutate-verdict.test.mjs::S017-U107 a test that passed without counts on the unmodified copy is named as such, not as having no passing test` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/mutate-verdict.test.mjs "S017-U107 a test that passed without counts on the unmodified copy is named as such, not as having no passing test"`
  -> AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: + 'full suite has no passing test on the unmodified copy' - 'full suite passed on the unmodified copy, but its test counts could not be read'
- green: `.fork/ci/lib/mutate-verdict.mjs`; all `mutate-*` test files pass
- refactor: none needed
- commit: `ac5df95f`

## Mutants rewritten after the third remediation

- M30, M54, M61, M63, M75, M82, M83, M86 and M87 make the same fault in the changed code. M99 to M103 are new, one or two
  for each of U104 to U107. Run together with M64: `sampled 15/15`.

## Correction: the reds of cycles 94 and 96, word for word

- Cycle 94, first lines of the difference: `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:`
  `+ '{\n' + '  "tool": {\n' + '    "name": "mutate.mjs",\n'`
- Cycle 96: `+ 'mutate: internal error: RangeError: Maximum call stack size exceeded`
  `- 'mutate: cannot follow the path <folder>/loop.json: its links form a loop\n'`

## Suite and mutants after the third remediation

- `node --test .fork/ci/test/*.test.mjs` -> tests=683 pass=683 fail=0 todo=0, exit 0
- `node .fork/ci/bin/mutate.mjs` at `6a06b1a5` -> `sampled 103/103`, 0 survived, 0 could not run, exit 0
