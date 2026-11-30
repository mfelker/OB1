# Cycle Log: shell guard follows the snapshotted checkout and survives a removed cwd

Append only. Newest last. Every entry's `red` block is the evidence that the test
existed and failed before the implementation.

## Baseline

- suite: `node .fork/ci/bin/tdd.mjs suite` -> tests=515 pass=515 fail=0 (sql-unverified, advisory)
- commit: `bc283be9`
- recorded: cycle 0, before any change

## Cycle 1: A1 a cd from a checkout held by X into a worktree held by Y leaves both active features alone (dogfood step 4)

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::S013-A1 a command that cds from a checkout held by X into a worktree held by Y leaves both active features alone and says nothing`
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "S013-A1 …"`
  -> `AssertionError [ERR_ASSERTION]: FR-002: Y keeps its own active feature` / `actual: '{"feature_directory":"specs/011-foo"}', expected: '{"feature_directory":"specs/009-f9"}'` (`tests=1 pass=0 fail=1`): X's active feature copied over Y's, exactly as in the dogfood run
- green: `bashPost` compares and restores `activePath(snap.checkout)` instead of `activePath(root)` (one line, `.fork/ci/bin/feature-guard.mjs`); single -> pass; suite -> tests=516 pass=516 fail=0
- refactor: none (`root` still locates the clone's snapshot store, research R1)

## Cycle 2: A2 a command that changes X then cds into Y restores X and leaves Y alone

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::S013-A2 a command that changes X then cds into a worktree held by Y restores X, leaves Y alone, and names X`
- red: none observed. The test passed on its first run (`tests=1 pass=1 fail=0`), because cycle 1's one-line change already covers it
- mutant (playbook Step 3): `bashPost`'s `activePath(snap.checkout)` -> `activePath(root)` (applied, confirmed by grep) -> `AssertionError [ERR_ASSERTION]: FR-001: the snapshotted checkout X is restored` / `actual: '{"feature_directory":"specs/009-f9"}', expected: '{"feature_directory":"specs/011-foo"}'` (`tests=1 pass=0 fail=1`); restored with `git checkout`, diff empty
- green: no source change; suite -> tests=517 pass=517 fail=0
- refactor: none
- note: test-only cycle; A2 pins the restore half of FR-001 (A1 pins the leave-alone half)

## Cycle 3: A4 a command that removes the held worktree it ran in does not get it recreated

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::S013-A4 a command that removes the held worktree it ran in does not have that worktree recreated, and says nothing`
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "S013-A4 …"`
  -> `AssertionError [ERR_ASSERTION]: FR-003: the removed worktree is not recreated` / `actual: false, expected: true` (`tests=1 pass=0 fail=1`): the restore path's recursive `mkdirSync` recreated the removed worktree directory to write `feature.json` into it
- green: `bashPost` returns after deleting the snapshot when `snap.checkout` no longer exists (one line); single -> pass; suite -> tests=518 pass=518 fail=0
- refactor: none

## Cycle 4: A5 --bash-pre in a removed cwd allows the command with a warning (dogfood step 6)

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::S013-A5 --bash-pre in a cwd that no longer exists allows the command with a warning naming it and writes no snapshot`
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "S013-A5 …"`
  -> `AssertionError [ERR_ASSERTION]: not a deny` / `actual: 'deny', expected: undefined` (`tests=1 pass=0 fail=1`): the pre-hook fails closed on the missing cwd, as in the dogfood run
- green: after the owner-only check, `if (!existsSync(input.cwd))` prints a PreToolUse `additionalContext` (`removedCwdNote`) and returns before any snapshot; single -> pass; suite -> tests=519 pass=519 fail=0
- refactor: none
- note: the check is deliberately the smallest one. It also lets an *absent* `cwd` through (`existsSync(undefined)` is false), which no existing test catches (U218 sends unparseable JSON). Cycle 5 (A8) pins FR-006 against exactly this

## Cycle 5: A8 --bash-pre still fails closed for an absent, relative or non-checkout cwd

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::S013-A8 --bash-pre still fails closed when cwd is absent, relative, or an existing directory outside any checkout`
- red (against cycle 4's minimal green): `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "S013-A8 …"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: + undefined - 'deny'` at `reasonOf` (`tests=1 pass=0 fail=1`): the absent-cwd case was allowed with the removed-cwd warning
- green: `cwdRemoved(cwd) = typeof cwd === 'string' && isAbsolute(cwd) && !existsSync(cwd)` replaces the bare `!existsSync` (`.fork/ci/bin/feature-guard.mjs`)
- test correction (before green was reached, stated): the first green run still failed with `FR-006: absent cwd`, `actual: "feature-guard failed: Command failed: git -C  rev-parse …\nfatal: cannot change to 'undefined' …"`. The behavior was right (denied). The test's `/^feature-guard failed: .*The command was refused/` could not cross the newline in git's stderr, so the regex gained the `s` flag. Same text asserted, not loosened
- mutant: drop `isAbsolute(cwd) &&` (applied, confirmed by grep) -> `actual: undefined, expected: 'deny'` (`tests=1 pass=0 fail=1`): the relative case is allowed; restored, diff empty
- suite -> tests=520 pass=520 fail=0
- refactor: none
- note: mid-cycle the live session's own Bash hook (`$CLAUDE_PROJECT_DIR` = this worktree) ran the half-edited guard and refused every shell command (`feature-guard failed: isAbsolute is not defined`) until the import was added with the file tool. Fail closed worked as designed; an editor of the guard should add imports first

## Cycle 6: A6 a removed cwd still refuses an owner-only subcommand

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::S013-A6 --bash-pre in a cwd that no longer exists still refuses an owner-only subcommand`
- red: none observed. The test passed on its first run (`tests=1 pass=1 fail=0`), because cycle 4 placed the removed-cwd check after the owner-only check
- mutant: owner check made `if (owner && !cwdRemoved(input.cwd)) return …` (applied, confirmed by grep) -> `AssertionError … actual: undefined, expected: 'deny'` (`tests=1 pass=0 fail=1`); restored, diff empty
- green: no source change; suite: see cycle 7
- refactor: none
- note: test-only cycle; it pins the ordering cycle 4 chose (FR-004's "after the owner-only check")

## Cycle 7: A7 --bash-post in a removed cwd warns instead of blocking

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::S013-A7 --bash-post in a cwd that no longer exists returns a warning naming it, not a feature-guard failed block`
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "S013-A7 …"`
  -> `AssertionError [ERR_ASSERTION]: FR-005: no block` / `actual: 'block', expected: undefined` (`tests=1 pass=0 fail=1`)
- green: `bashPost` returns `removedCwdNote('PostToolUse', …)` first when `cwdRemoved(input.cwd)`; single -> pass; suite -> tests=522 pass=522 fail=0 (cycle 6's suite, run before its commit, was 521/521)
- refactor: none (`cwdRemoved` and `removedCwdNote` already shared with `bashPre`)

## Cycle 8: A9 (audit remediation T013-T015) --bash-post still fails closed for an absent or relative cwd

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::S013-A9 --bash-post still blocks with feature-guard failed when cwd is absent or relative`
- red: none observed, by design. This is a test-only remediation of the audit's surviving mutant M10 (`verification.md` Finding 1), on code already written in cycle 7. First run `tests=1 pass=1 fail=0`
- mutant M10: `bashPost`'s `if (cwdRemoved(input.cwd))` -> `if (!existsSync(input.cwd ?? ''))` (applied, grep count 1) -> `AssertionError [ERR_ASSERTION]: FR-005: absent cwd is not a removed cwd` (`tests=1 pass=0 fail=1`); restored with `git checkout`, diff empty
- T015: S013-A8 now builds its input from `heldRepo('specs/011-foo')` instead of the unused `removedCwd()` fixture; A8 single -> pass
- T014: test list notes U218 and U227 as the other two US2-AS4 conditions
- suite -> tests=523 pass=523 fail=0
- refactor: none
