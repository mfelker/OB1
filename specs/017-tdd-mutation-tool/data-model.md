# Data Model: A mutation tool for the TDD audit

## Mutant list

`specs/<feature>/tdd/mutants.json`, written by the auditor and never by the tool.

```json
{
  "mutants": [
    {
      "id": "M1",
      "behavior": "U12",
      "note": "boundary of the threshold",
      "edits": [
        { "file": ".fork/ci/lib/example.mjs", "find": "n < LIMIT", "replace": "n <= LIMIT" }
      ],
      "tests": [
        { "file": ".fork/ci/test/example.test.mjs", "name": "U12 the limit is exclusive" }
      ]
    }
  ]
}
```

| Field | Rule |
|-------|------|
| `id` | required, unique in the list |
| `behavior`, `note` | optional text |
| `edits` | at least one |
| `edits[].file` | path from the root of the feature's tree |
| `edits[].find` | not empty |
| `edits[].replace` | may be empty (deletes the text) |
| `tests` | at least one `{ file }` or `{ file, name }`, or the text `"suite"` |

A breach of these rules, an unknown field or an empty list is a list error: the tool stops before making a copy and
names the mutant and the field. Problems with the code rather than the list, such as text that isn't found, affect only
that mutant, which is *could not run*.

## Verdict rules

Checked in this order. The first match decides.

| # | Condition | Verdict |
|---|-----------|---------|
| 1 | A file is outside the tree, ignored, missing, not a regular file, or a test file | could not run |
| 2 | `find` and `replace` are the same, the text isn't found exactly once, or edits overlap | could not run |
| 3 | A relevant test needs a database | could not run |
| 4 | A relevant test doesn't pass on the unmodified copy, or matches no test | could not run |
| 5 | The edit can't be confirmed in the copy | could not run |
| 6 | An edited file fails its syntax check | could not run |
| 7 | The relevant tests reach the time limit | could not run |
| 8 | The adapter reports at least one failed test, or reports that the suite's tests failed when their output was too long for it to keep the counts | killed |
| 9 | Any other result that isn't a pass with the unmodified copy's number of passing tests | could not run |
| 10 | The relevant tests pass, and the full suite reports at least one failed test | killed, marked `suiteOnly` |
| 11 | The relevant tests pass | survived |

Relevant tests run in the order listed and stop at the first that decides rules 7 to 9.

For rule 11, `suiteCheck` says whether the full suite also passed, or why it wasn't used: the suite was already the
relevant test, it needs a database, it fails on the unmodified copy, it timed out, or its result was unclear.

## Run report

`specs/<feature>/tdd/mutation-report.json`, replaced by each full run.

| Field | Content |
|-------|---------|
| `tool` | name and version |
| `feature`, `commit`, `uncommitted` | what was tested. `uncommitted` ignores the list and the report themselves |
| `startedAt`, `durationMs` | when, and how long |
| `score` | `sampled K/N`, or `unmeasured` when nothing was killed or survived |
| `counts` | `killed`, `survived`, `couldNotRun`, `total` |
| `files` | the files the mutants edited |
| `result` | the overall result (below) |
| `changedInRealWorktree` | files that changed during the run, single ignored files such as `.env` included; normally empty |
| `skippedLinks` | links left out of the copy |
| `mutants` | one record per mutant |

Each mutant record has:

| Field | Content |
|-------|---------|
| `id`, `behavior`, `note`, `edits` | from the list |
| `verdict`, `reason` | the verdict; the reason when it is *could not run* |
| `tests` | each test that ran, with its counts, time and time limit (`limitSec`) |
| `failure` | when killed: the decisive output |
| `nonAssertion` | true when no assertion failure was found in the output of a kill |
| `suiteOnly`, `suiteCheck` | see the verdict rules |
| `syntaxCheck` | passed, failed, not available, or skipped (the original file fails the check too) |
| `restored` | true when the copy was confirmed clean afterwards |

## Overall result

| Result | When | Exit code |
|--------|------|-----------|
| `all-killed` | every mutant was killed | 0 |
| `survived` | at least one survived, and all ran | 1 |
| `tool-failed` | usage, list or target error, a copy or reset that failed, or a changed real worktree | 2 |
| `could-not-run` | none survived, and at least one could not run | 3 |
| `survived-and-could-not-run` | both | 4 |

`tool-failed` wins over the others.
