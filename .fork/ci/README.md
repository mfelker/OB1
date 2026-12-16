# fork-ci

Fork-only CI for `mfelker/OB1` that enforces constitution Principle IV (Test-First). Upstream CI runs no contribution tests; fork-ci runs them for every changed contribution folder.
Design, decisions and validation evidence: [`specs/001-fork-ci/`](../../specs/001-fork-ci/plan.md) (see `research.md` for R1–R13 and the spike results).

## What it does

On every pull request into `main` and every push to `main`, the workflow [`.github/workflows/fork-ci.yml`](../../.github/workflows/fork-ci.yml) runs:

| Job | Does |
|-----|------|
| `detect` | Finds changed contribution folders (`recipes/`, `schemas/`, `integrations/`, `dashboards/`, `skills/`, `extensions/`, `primitives/`, `server/`); skips fork-only paths and `_template/`; decides **strict** or **advisory** per folder |
| `test` | One matrix job per folder: runs each runtime's tests |
| `test-sql` | Folders with `tests/verify.sql`, against a throwaway Postgres + pgvector |
| `self-test` | fork-ci's own tests plus `actionlint`, only when `.fork/ci/**` or the workflow changed (spec 003 also adds the TDD overrides, the installed extension, the constitution and `.fork/README.md`, which the drift and docs tests read) |
| `fork-ci-verdict` | Always runs; aggregates results into the job summary, including the advisory TDD status. **This is the only required check.** |

## Runtimes and runners

| Runtime | Detected by | Test files | Runs |
|---------|-------------|-----------|------|
| `deno` | `deno.json` / `deno.jsonc` | `*_test.*`, `*.test.*`, `*.spec.*` (`.ts .tsx .js .mjs`) | `deno test --node-modules-dir=none --no-prompt --allow-env --allow-read` (**no network**) |
| `node-script` | `package.json` with a real `test` script | `*.test.*`, `*.spec.*`, `test-*.mjs` | `npm install` then `npm test` |
| `node-plain` | JS/TS code outside any of the above | `*.test.*`, `*.spec.*`, `test-*.mjs` (runnable: `.js .mjs .cjs`) | `node --test <files>` |
| `python` | any `.py` | `test_*.py`, `*_test.py` | `pytest` in a throwaway venv (`requirements.txt` installed if present) |
| `sql` | any `.sql` | `tests/verify.sql` | `bootstrap.sql`, then `psql -v ON_ERROR_STOP=1 -f tests/verify.sql` |

In a **strict** folder, every runtime that has code must have tests (for example, `server/`'s Node test does not cover its Deno Edge Function). Tests run without any secrets; a test that needs a live service fails, which signals that it must mock that service.

## Outcomes

| Outcome | Meaning | Fails the verdict? |
|---------|---------|--------------------|
| `pass` | Tests passed | — |
| `fail` | Tests failed | strict only |
| `no-tests` | Code without tests ("no tests for deno code") | strict only |
| `setup` | Install failed, or "tests found but no runner configured" | strict only |
| `timeout` | Exceeded `--timeout-sec` (default 600), or a job lost its result | strict only |
| `sql-unverified` | SQL without `tests/verify.sql` | never (advisory) |
| `exempt` | Docs-only folder | never |
| `lane-bypass` | Push only: a `stage/` or `contrib/` branch was merged locally | yes |

**Advisory mode**: a folder whose content is identical to the upstream commit the change is based on (`merge-base(HEAD, upstream/main)`) is upstream-origin. Its problems are reported as `⚠️ … (from upstream)` but never block, so routine syncs are not held up by untested upstream code.

## SQL verification convention

Add `tests/verify.sql` to a contribution folder. It runs from the folder with `psql`, after `.fork/ci/sql/bootstrap.sql` has created Supabase-like roles, `auth.uid()`/`auth.role()` stubs, `vector`, and the core `thoughts` schema. Include your SQL with `\ir` and fail with `raise exception`:

```sql
\ir ../schema.sql
do $$
begin
  if to_regclass('public.my_table') is null then
    raise exception 'my_table missing';
  end if;
end
$$;
```

## TDD adapter (`bin/tdd.mjs`)

The command the spec-kit-tdd loop calls (the profile `.specify/memory/tdd-profile.md` names it for `single`, `file` and `suite`). It runs a test of the **active feature's** target with fork-ci's own runtime detection, so the loop and CI never disagree about which runner owns a file. Workflow: the "TDD workflow" section of [`.fork/README.md`](../README.md#tdd-workflow). Contract: `specs/003-tdd-extension/contracts/tdd-adapter-cli.md`.

```bash
node .fork/ci/bin/tdd.mjs where                  # print the resolved target as JSON
node .fork/ci/bin/tdd.mjs single <file> <name>   # one named test
node .fork/ci/bin/tdd.mjs file <file>            # one test file
node .fork/ci/bin/tdd.mjs suite                  # the contribution folder, as run-folder would
```

| Exit | Meaning |
|------|---------|
| 0 | Pass (`suite`: `pass`, `sql-unverified`, or an empty baseline) |
| 1 | Tests failed, or the suite is red |
| 2 | Target, usage or Node-version error (Node ≥ 26 required); a single-line `tdd: …` message |
| 3 | Zero tests matched the name or file (never a false green) |
| 4 | The operation is unsupported for that runtime (`single` on SQL, a plain `test-*.mjs` script, or a node-script runner other than vitest/jest): use `file` |

**Target resolution** (the repo root is the checkout the script runs from):

1. **Feature**: `SPECIFY_FEATURE_DIRECTORY`, else `feature_directory` from the checkout's own `.specify/feature.json` (gitignored, per checkout), else exit 2 "no active feature".
2. **Lane**, from the plan's `**Lane**` line: `fork feature` → fork, `upstream-bound` → upstream-bound, `staged upstream PR` → staged. A placeholder (contains `[`) or any other value is an error.
3. **Worktree**, from the `**Worktree**` line (text after the first `:`, `*(…)*` annotations removed): a placeholder is an error; a value starting with `none` means the repo root; otherwise the first backticked token must be an absolute path to an existing git work tree. A missing line means the repo root for a fork feature and is an error for staged and upstream-bound features.
4. **Contribution folder**, from the `**Contribution folder**` line: a placeholder or a value starting with `N/A` is an error (checked before backticks); otherwise the first backticked token without a trailing `/`, repo-relative (no leading `/`, no `..`).
5. **File**: an absolute path is used as is; a relative one is tried against the folder, then the tree, then the repo root (first that exists). In every case it must be inside the tree and be a test file of a runtime that `scanRuntimes` finds in the folder.

**Behavior**:

- Child output is streamed live and captured in full (never truncated). One final summary line follows: `[tdd] <op> <kind> feature=<feature> folder=<folder>: tests=<n> pass=<n> fail=<n> → <result>`.
- Node tests run with `--test-isolation=none --test-reporter=spec` and an anchored, escaped name, so a name that matches nothing reports `tests 0` and exits 3.
- **Credential blanking**: every child (including the Python venv setup and `suite`) runs with `NODE_TEST_CONTEXT` removed and credential variables set to `""`: `OPENROUTER_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ACCESS_TOKEN`, `GH_TOKEN`, `GITHUB_TOKEN`, and any name ending in `_API_KEY`, `_TOKEN`, `_SECRET` or `_SERVICE_ROLE_KEY`. Empty values also override `.env.local` files.
- **Empty baseline**: `suite` treats `no-tests`, `exempt`, and a contribution folder that doesn't exist yet as green (exit 0) with an `empty baseline: …` notice, so the loop can start on a new folder. `single` and `file` on a missing folder exit 2.
- `suite` runs `bin/run-folder.mjs --mode strict --origin fork` in the tree, and restores a lockfile (`package-lock.json`, `deno.lock`) it modified that was clean before.
- Python `single`/`file` use a cached venv in the per-user cache (`$XDG_CACHE_HOME/fork-tdd/`, else `~/.cache/fork-tdd/`), rebuilt when `requirements.txt` changes, and also rebuilt when the cached directory is a symlink, not owned by you, or group/world-writable.

## Mutation tool (`bin/mutate.mjs`)

Checks whether the tests notice a fault. You write the mutants, each one a small deliberate fault; the tool tests each in a throwaway copy and never changes your worktree. The TDD audit uses it, and the loop can use it for the recorded mutant of a first-run pass. Contract: `specs/017-tdd-mutation-tool/contracts/mutate-cli.md`.

1. Write the list in the active feature's `tdd/mutants.json`. `find` must occur exactly once in the file, and `tests` names the tests that should notice: files, single tests, or `"suite"` for all of them. `behavior` and `note` are optional.

   ```json
   {
     "mutants": [
       {
         "id": "M1",
         "behavior": "U37",
         "note": "the limit's multiplier",
         "edits": [{ "file": ".fork/ci/lib/mutate-run.mjs", "find": "baseMs * 4", "replace": "baseMs * 5" }],
         "tests": [{ "file": ".fork/ci/test/mutate-run.test.mjs", "name": "S017-U37 the time limit is four times the unmodified run, never below 20 s" }]
       }
     ]
   }
   ```

2. Run it. The report goes to `tdd/mutation-report.json`.

   ```bash
   node .fork/ci/bin/mutate.mjs                        # the whole list
   node .fork/ci/bin/mutate.mjs --only M1,M4           # only these; prints JSON and writes no report
   node .fork/ci/bin/mutate.mjs --report /tmp/r.json   # another report file
   node .fork/ci/bin/mutate.mjs --timeout-sec 60       # instead of 4 times the normal run (at least 20 s)
   ```

3. Read each verdict:

   | Verdict | Meaning |
   |---------|---------|
   | *killed* | a relevant test failed |
   | *survived* | every relevant test passed, and the full suite caught nothing either |
   | *could not run* | anything else; the reason says what |

   `full suite only` means the named tests missed the fault but another test caught it. `not an assertion` means the test crashed instead of failing a check, so look whether the mutant was a fair one.

| Exit | Meaning |
|------|---------|
| 0 | every mutant was killed |
| 1 | at least one survived |
| 2 | the tool failed: a usage, list or target error, a copy that could not be reset, or a changed real worktree |
| 3 | at least one could not run, none survived |
| 4 | some survived and some could not run |

**Limits**: the copy has your uncommitted changes but nothing that git ignores, so tests that need `node_modules` can't run. Tests that run through `npm test` (runtime `node-script`) can't judge a mutant, in a suite run or as the full-suite check of a survivor, because the adapter reads no counts from npm's output. SQL checks need a database, so their mutants could not run. Don't name tests that connect to a database themselves: the tool can't tell, and the copy doesn't isolate the database. A TypeScript type error gives *could not run*, because Deno prints no test counts for it. Changes to files inside ignored folders of your worktree aren't noticed. In a suite run, a mutant that makes a test file call `process.exit(0)` can look like a pass, because Node counts that file as passed. Closing the terminal stops the tool and cleans up, under `nohup` too. A forced kill leaves a `fork-mutate-*` folder in the temporary folder; it is safe to delete.

## TDD status (advisory)

On `pull_request` runs, `bin/verdict.mjs` adds a "TDD status (advisory)" table to the job summary (`lib/tdd-status.mjs`, from the `HEAD_REF` env var). It has one row per spec whose plan names the PR's branch: cycle log present, audit report (`tdd/verification.md`) present, and the audit verdict (PASS, PASS_WITH_GAPS, FAIL, BLOCKED, `missing` or `unreadable`). With no linked spec it prints one line; on a push it shows nothing; if reading the specs fails it prints `TDD status unavailable: … (advisory)`.

The section is **advisory**: it never changes `fork-ci-verdict`'s conclusion, its exit code or `verdict.json`. Contract: `specs/003-tdd-extension/contracts/fork-ci-tdd-status.md`.

## Principle V guard (`bin/principle-v-guard.mjs`)

Enforces constitution Principle V on the fork-`main` checkout. One CLI, two modes, both calling the same rule (`lib/principle-v.mjs`, with path and git helpers in `lib/principle-v-paths.mjs`). It is not called by CI. Wiring and the enable command are in `.fork/README.md`; contract: `specs/005-principle-v-guard/contracts/guards.md`.

| Mode | Called by | Input | Exit codes and output |
|------|-----------|-------|-----------------------|
| `--hook` | Claude Code `PreToolUse` hook (`.claude/settings.json`) | one hook JSON object on stdin; target is `tool_input.file_path`, else `tool_input.notebook_path`, resolved against `cwd` | always exit 0. Allowed: no output. Denied: a `hookSpecificOutput` JSON with `permissionDecision: "deny"` and the reason plus suggestion |
| `--staged` | git `pre-commit` hook (`.fork/githooks/pre-commit`) | the staged paths (`git diff --cached --name-only -z --no-renames`) | exit 0 and no output when every path is allowed; exit 1 with a header, one line per refused path and a `git commit --no-verify` note on stderr otherwise |

**Fail closed.** Unparseable stdin, a matched tool with no target path, a library that fails to load, or any other exception is a refusal, never a pass: `--hook` prints the deny JSON with a reason starting `principle-v-guard failed:` (still exit 0, because a non-zero exit would let the write through); `--staged` exits 1 with `principle-v-guard failed:` on stderr.

Run the hook by hand: `echo '{"tool_input":{"file_path":"README.md"},"cwd":"."}' | node .fork/ci/bin/principle-v-guard.mjs --hook`.

## Parallel sessions (`bin/feature.mjs`, `bin/feature-guard.mjs`)

Spec 010 lets several Claude Code sessions work on different features of one clone without sharing a checkout. CI calls only `check-status`. Workflow: the "Parallel sessions" section of [`.fork/README.md`](../README.md); contracts: `specs/010-parallel-sessions/contracts/feature-cli.md` and `guard.md`.

### `bin/feature.mjs`

Run it from any checkout of the clone; it finds the fork-`main` checkout itself. Output goes to stdout and every refusal starts with `feature: refused:` and names the next step. It never pushes, stashes, resets, rebases or forces.

| Subcommand | Who | Does |
|------------|-----|------|
| `new <name> --lane fork\|upstream\|staged [--pr <N>]` | agents allowed | Reserves the next spec number with one path-limited commit on `main` (`specs/<id>/reservation.json`), creates the spec worktree (plus a code worktree for `upstream` and `staged`) and prints the `cd '<spec worktree>' && claude` start line. `--pr` is required for, and only allowed with, `staged`. A re-run after exit 3 completes the missing steps with the same number |
| `release [--checkout <path>]` | owner only | Ends the hold of a checkout (default: the current one) by removing its `.specify/feature.json`; refused for a holder that comes from `SPECIFY_FEATURE_DIRECTORY` |
| `set <id> [--checkout <path>]` | agents allowed in unheld checkouts | Sets the active feature of an unheld checkout; refused in a held one |
| `land <id>` | owner only | Gates on the audit verdict, open tasks and a clean fork-`main` checkout, then merges the spec branch (fork lane) or runs phase 1 and phase 2 around the fork PR (upstream and staged lanes); sets Status, releases and cleans up |
| `abandon <id>` | owner only | Sets Status `Abandoned <date>` in one path-limited commit, releases the feature and removes clean, fully merged worktrees and branches; refused once `Landed`; the number stays taken |
| `check-status [--repo <path>]` | anyone; the fork-ci step | Checks the Status line of every `specs/*/spec.md`; exit 1 lists each failing spec and the rule it breaks |
| `backfill-status [--dry-run] [--repo <path>]` | owner only, except `--dry-run` | Proposes a Status with its evidence for each spec without a valid one; without `--dry-run` it commits them as one `[fork] Spec status backfill` commit |
| `where` | anyone | Prints this session's holder and its source (`env`, `feature.json` or `none`), the checkout and the lane |
| `list` | anyone | Prints every feature on `main` with its Status, lane and the worktrees where it is the holder |

| Exit | Meaning |
|------|---------|
| 0 | Success |
| 1 | Refused: a precondition failed and nothing changed unless the output says so |
| 2 | Usage error (unknown subcommand or option, missing `--lane`, bad `--pr`) |
| 3 | Partial failure: something was created, and the report says what and how to retry |

The guard refuses the owner-only subcommands when an agent runs them (`--bash-pre`): run them in your own terminal.

### `bin/feature-guard.mjs`

Keeps a session that holds a feature inside that feature's folder. The holder is `SPECIFY_FEATURE_DIRECTORY` if set, else the checkout's `.specify/feature.json`, else none. It sits next to the Principle V guard and never replaces it.

| Mode | Called by | Does |
|------|-----------|------|
| `--hook` | `PreToolUse` on `Write\|Edit\|MultiEdit\|NotebookEdit`, after the Principle V guard | Denies a write that changes the held feature, touches another feature's `specs/` folder or starts a new one; always exit 0, with a `permissionDecision: "deny"` JSON to refuse. For a spec whose Status on `main` is `Landed`, the reason names the two routes in `.fork/README.md`, "Change a landed spec's folder", instead of the spec's own worktree |
| `--bash-pre` | `PreToolUse` on `Bash` | Denies owner-only `feature.mjs` subcommands, and shell writes to `.specify/feature.json` in a held checkout; otherwise records a snapshot |
| `--bash-post` | `PostToolUse` on `Bash` | Restores the snapshot's `feature.json` if the command changed the active feature of a held checkout, and tells the model; says so when it has no snapshot to compare |
| `--staged` | git `pre-commit`, after `principle-v-guard.mjs --staged` | In a held checkout refuses staged paths under another feature's `specs/` folder; a commit under a valid `FORK_FEATURE_GRANT` may stage only the granted paths. Exit 1 with the paths listed, each with the same reason `--hook` gives; `git commit --no-verify` bypasses it, and the output says so unless every refused path is in a landed spec |

**Fail closed.** If the guard can't read its input, the checkout's state or git, it refuses: hook modes deny with a reason starting `feature-guard failed:`, and `--staged` exits 1.

State shared by every worktree lives under `<git-common-dir>/fork-feature/`: `lock/` (the clone-wide lock held while `feature.mjs` commits in the fork-`main` checkout), `grants/` (commit grants naming the paths a tool commit may stage) and `snapshots/` (per-session copies of `feature.json` for `--bash-post`).

## Run locally

```bash
node --test .fork/ci/test/                       # fork-ci's own tests (Node 26; Deno and Python used if present)
node .fork/ci/bin/run-folder.mjs --path recipes/vercel-neon-telegram \
  --mode strict --origin fork --out /tmp/r.json  # one folder, as CI would run it
git fetch upstream
node .fork/ci/bin/detect.mjs --event push --before <sha> --after HEAD \
  --upstream-ref refs/remotes/upstream/main      # what CI would test for a range
```

SQL verification needs `psql` and `PG*` environment variables pointing at a Postgres with pgvector.

## Layout

| Path | Contents |
|------|----------|
| `lib/` | Logic: `paths`, `changes`, `runtimes`, `exec`, `origin`, `verdict`, `report`, `bypass`, `self-test-needed`, `args`; TDD: `tdd-target`, `tdd-commands`, `tdd-env`, `tdd-status`; mutation: `mutate-list`, `mutate-copy`, `mutate-run`, `mutate-verdict`; Principle V: `principle-v`, `principle-v-paths` |
| `bin/` | CLIs called by the workflow: `detect`, `run-folder`, `verdict`, `self-test-needed` (contract: `specs/001-fork-ci/contracts/cli.md`); `tdd` is called by the TDD loop, `mutate` by the TDD audit, `principle-v-guard` and `feature-guard` by the Claude Code and git hooks, and `feature` by the owner and agents (CI runs only its `check-status`) |
| `sql/bootstrap.sql` | Postgres bootstrap, drift-checked against `docs/01-getting-started.md` |
| `test/` | `node:test` suites; fixtures are in-memory file maps (`fixtures.mjs`) so their sample tests are never picked up by `node --test` |

## Toolchain pins

Node 26, Python 3.13, Deno v2.9.x, `pgvector/pgvector:pg17`, `actionlint` 1.7.12 (checksum-verified). Zero runtime dependencies.
