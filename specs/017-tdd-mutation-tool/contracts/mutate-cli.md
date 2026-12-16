# Contract: `mutate.mjs`

```text
node .fork/ci/bin/mutate.mjs [--list <file>] [--only <id>[,<id>…]] [--report <file>] [--timeout-sec <n>]
```

It acts on the active feature, resolved as the TDD adapter does.

| Option | Meaning |
|--------|---------|
| `--list` | the mutant list; default `tdd/mutants.json` in the feature's folder |
| `--only` | run only these mutants. Prints their records as JSON, and writes a report only when `--report` is given |
| `--report` | where to write the report; default `tdd/mutation-report.json` in the feature's folder. Either way, inside a worktree it must be a `.json` file in a feature's `tdd/` folder. It is never the list, its folder must exist, and links and letter case are resolved first |
| `--timeout-sec` | the time limit for each test command, the unmodified runs included, instead of the calculated one; at most 86400 |

Formats, verdict rules and exit codes are in [data-model.md](../data-model.md).

## Output

One line per mutant as it finishes, then a summary. Progress goes to standard error when `--only` prints JSON.

```text
[mutate] M1 killed: U12 the limit is exclusive
[mutate] M2 killed: full suite only
[mutate] M3 survived: example.test.mjs; full suite: passed
[mutate] M4 could not run: text found 2 times in .fork/ci/lib/example.mjs
[mutate] feature=specs/017-tdd-mutation-tool commit=78707bc4 (with uncommitted changes)
[mutate] sampled 2/3: killed=2 survived=1 could-not-run=1 → survived-and-could-not-run
```

A kill whose output has no assertion failure ends with `(not an assertion)`.

## Guarantees

- **C1**: no file in the real worktree changes, apart from the report. If one did change during the run, the tool names
  it and exits 2. The report is still written, because the verdicts came from the copy.
- **C2**: the real repository's branches, stash, worktrees, settings and active feature are never changed.
- **C3**: the mutant list is never written.
- **C4**: tests run only through this checkout's `tdd.mjs`, against the copy. If `where` doesn't name the copy, the tool
  exits 2 and tests nothing.
- **C5**: every mutant in a valid list gets exactly one verdict, and one that could not run doesn't stop the rest.
- **C6**: the run folder is removed when the run ends, fails or is interrupted. If it can't be, its path is printed.
- **C7**: after a time limit or an interrupt, no test process that descends from the tool is left running.
- **C8**: errors are a single line, `mutate: <message>`, on standard error with exit code 2. A target error shows the
  adapter's own message.
- **C9**: an interrupted run writes no report and leaves an earlier one as it was. It exits 130 for Ctrl-C, 143 for a
  termination request and 129 when the terminal closes. A closed output pipe is not an interrupt: the run goes on and
  writes its report.
