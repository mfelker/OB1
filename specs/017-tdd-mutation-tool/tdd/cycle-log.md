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
