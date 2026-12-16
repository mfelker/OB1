# Quickstart: checking the mutation tool

Run from the spec worktree with Node 26 or later. Formats and exit codes are in [data-model.md](data-model.md); options
are in [contracts/mutate-cli.md](contracts/mutate-cli.md).

## 1. The automated tests

```bash
node .fork/ci/bin/tdd.mjs suite
```

Expected: everything passes, including the adapter's existing tests, unchanged.

## 2. One of each verdict

Write a list with three mutants for a small `.fork/ci` module: one that its test catches, one in a message that no test
reads, and one whose `find` text doesn't exist.

```bash
git status --short > /tmp/before.txt
node .fork/ci/bin/mutate.mjs --list <list> --report <file outside the worktree>; echo "exit $?"
git status --short | diff /tmp/before.txt - && echo unchanged
```

Expected: one killed, one survived, one could not run; `sampled 1/2`; exit 4; `unchanged`.

## 3. A mutant in the adapter itself

Add a mutant that breaks `.fork/ci/lib/tdd-target.mjs`, with a test from `tdd-target.test.mjs`.

Expected: killed, and later mutants in the list still get correct verdicts.

## 4. Interrupt

Start a run whose relevant test is `"suite"` and press Ctrl-C while the tests run.

Expected: exit 130, no `fork-mutate-*` folder left in the temporary folder, no test process left, no report written and
the worktree unchanged.

## 5. A real feature

Write `tdd/mutants.json` for this feature from its own test list, then run `/speckit-tdd-verify`.

Expected: `tdd/verification.md` records `sampled K/N` with the counts from `tdd/mutation-report.json`, the verdict is at
best `PASS_WITH_GAPS`, and no code was edited by hand. Run the audit's list again: the verdicts are the same.
