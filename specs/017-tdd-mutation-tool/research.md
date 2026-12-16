# Research: A mutation tool for the TDD audit

Tests ran on 2026-12-15 at `78707bc4`, on macOS with Node 26 and Deno 2.9.8, in a scratch folder that has been removed.
Each used the unmodified adapter from this checkout.

## What was measured

| Question | Result |
|----------|--------|
| Can the adapter be pointed at a copy without changing it? | Yes. With `SPECIFY_FEATURE_DIRECTORY` set to a generated folder, `where` reported the copy as `tree` |
| Does this repository's suite pass in a standalone copy with no history? | Yes: 550 of 550, in 39 s |
| What does a copy cost? | 1,721 files: 0.5 s to copy, 2.7 s to commit |
| Do the adapter's counts separate a caught mutant from code that can't load? | No. A failed assertion and a missing export both give `tests=1 pass=0 fail=1` |
| Does killing the adapter's process group stop a hung test? | For `single`, yes. For `suite`, no: two processes kept running. Killing every descendant left none |
| Does `suite` show the failing test's output? | No. It is only in `result.json` in the adapter's temporary folder |
| Can Python run old code after an edit? | Yes. After an edit of the same size and modification time, plain `python3` still ran the old code from its cached bytecode |
| Does turning bytecode off fix that? | Yes. The same kind of edit was then caught through the adapter, with no `.pyc` file left |
| Can `node --check` check TypeScript? | No. It rejects valid TypeScript. `deno fmt --check` on standard input reports `SyntaxError` only for broken code |

## R1: How is the copy made?

- **Decision**: list the files with git (tracked, plus untracked and not ignored), copy them into a run folder, then
  create a new git repository there with one commit. Copy symbolic links as links, except links that lead outside the
  tree: leave those out and list them in the report.
- **Rationale**: it includes uncommitted work and excludes ignored files (FR-004, FR-005). The adapter needs a git work
  tree. A new repository shares no branches, stash, settings or remotes with the real one (FR-002).
- **Alternatives considered**: `git worktree add` shares branches and the stash, and adds to the list of worktrees.
  `git clone` leaves out uncommitted work and keeps the real repository as its remote, so a test could push to it. A
  plain folder is refused by the adapter.

The run folder has four parts: the copy, the temporary folder, the cache for Python environments, and the generated
feature folder. Keeping the temporary folder outside the copy stops git commands in tests from finding the copy's
repository by accident. The folder is created in the system's temporary folder; the tool stops if that is inside the
real worktree.

Deno and npm keep using their shared download caches. Separate ones would mean downloading every package again on each
run.

## R2: How are tests pointed at the copy?

- **Decision**: generate a `plan.md` that names the copy as its worktree and the feature's contribution folder, and set
  `SPECIFY_FEATURE_DIRECTORY` for the adapter's process only. Before any mutant, run `where` and require `tree` to be the
  copy. Pass test files as absolute paths inside the copy.
- **Rationale**: the adapter stays unmodified and runs from the real checkout, so a mutant in `.fork/ci` can't change the
  judge (FR-011, FR-012). It also works for staged and upstream-bound code, which has no `.fork/`.
- **Alternatives considered**: running the copy's adapter fails when the adapter is the mutated code, and when the copy
  has none. Adding a target option to the adapter breaks FR-011.

## R3: How is an edit applied, confirmed and undone?

- **Decision**: look for every edit's text in the original file. Each must occur exactly once, and edits must not
  overlap. After writing, require that the file's contents are exactly as expected and that git reports only the listed
  files as changed. After the tests, put back the saved git state (refs, index, settings, hooks), reset the copy to its
  commit, delete everything untracked or ignored, empty the temporary folder and the cache, and require git to report no
  change. The adapter's Python environments stay in the cache, because each new one needs a pip install.
- **Rationale**: an edit that doesn't apply looks like a survivor. Emptying the temporary folder matters too: spec 010's
  audit filled the disk with leftover test files.
- **Exact bytes**: the copy's own git attributes turn off line-ending changes and filters.
- **If a reset can't be confirmed**: stop testing, mark the remaining mutants *could not run*, and report that the tool
  failed.
- **Python**: set `PYTHONDONTWRITEBYTECODE=1` so that old bytecode is never used.

## R4: Which files get a syntax check?

| Files | Check |
|-------|-------|
| `.js`, `.mjs`, `.cjs` | `node --check` |
| `.ts`, `.tsx`, `.jsx` | `deno fmt --check` on standard input; only a `SyntaxError` counts |
| `.py` | Python's own parser, without writing bytecode |
| `.sh` | `bash -n` |
| `.json` | parsed |
| Anything else, or the checking program isn't installed | no check; the report says so |

The check first runs on the original file. If that fails too, the check isn't reliable for the file and is skipped.

## R5: How is the verdict decided?

- **Decision**: use the adapter's exit code and its final summary line, as set out in
  [data-model.md](data-model.md#verdict-rules). A kill needs at least one reported failure. A survival needs a pass with
  the same number of passing tests as on the unmodified copy.
- **Rationale**: a mutant that makes tests disappear or be skipped has not been survived, and a non-zero exit with no
  reported failure is unclear. One exception: the adapter keeps only the last 60 lines of a suite's output, so a suite
  with many failures has no readable counts. That is a kill only when the suite's result file shows failed tests, or shows that Node's output was
  cut short. Deno and pytest print their counts last, so without them no test ran (findings 1 and 2 of the two audits).
- **Failures that aren't assertions**: the tool looks for an assertion failure in the output. If there is none, the kill
  is flagged. It isn't rejected, because a crash is often the honest result of a fault.

## R6: When is the full suite used?

- **Decision**: only for survivors, and only when the suite passed on the unmodified copy with at least one test and the
  folder has no database check (`tests/verify.sql`). The unmodified suite runs once, when the first survivor appears.
- **Rationale**: it costs nothing when every mutant is killed by its own tests.

## R7: How is a run stopped?

- **Decision**: at the time limit, list every descendant of the adapter's process, then stop them all. On Ctrl-C, a
  termination request or a closed terminal, do the same, remove the run folder and exit. A forced kill of the tool itself can't be handled and
  leaves the run folder behind; it is safe to delete.
- **Time limit**: four times what the same tests took on the unmodified copy, and at least 20 s. `--timeout-sec`
  replaces it. The unmodified run itself has 600 s, or `--timeout-sec` when given.
- **Limit of this approach**: a test process that has already detached itself from its parent isn't found.

## R8: Where do the audit's new instructions go?

- **Decision**: in four places, each with its own job: the profile names the command; the rubric override covers choosing
  mutants, judging survivors and recording the score; the playbook override covers loop use; and marked fork blocks in
  the `speckit.tdd.verify` command allow the two new files and point to the rubric.
- **Rationale**: the command's hard rule 1 lists the only files an audit may write, so a rubric section alone would
  contradict it. Spec 014 already amended `speckit.tdd.run` in the same way. The command exists as two files plus a link,
  and a test keeps the blocks the same.
- **CI**: the new wording tests read the TDD profile, so a change to the profile must trigger fork-ci's own tests.

## R9: What are the list and report formats?

- **Decision**: JSON, at `tdd/mutants.json` and `tdd/mutation-report.json` in the feature's folder.
- **Rationale**: it needs no package, keeps exact text exact, and matches the lists spec 008 made by hand. Markdown would
  need escaping rules for code that contains backticks or table bars.
- **Paths in the report**: the run folder's path is replaced by `<run>`, so reports of two runs can be compared.
