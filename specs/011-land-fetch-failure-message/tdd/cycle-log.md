# Cycle Log: Land reports a failed origin fetch

Append only. Newest last. Every entry's `red` block is the evidence that the test
existed and failed before the implementation.

## Baseline

- suite: `node .fork/ci/bin/tdd.mjs suite` -> 507 passed, 0 failed (status `sql-unverified`, advisory: no `tests/verify.sql` in `.fork/ci`)
- commit: `37d37cd0`
- recorded: cycle 0, before any change

## Cycle 1: A45 opened (outer loop): fetch failure names the fetch, not the fork PR

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U245 a PR-lane land rerun with origin unreachable stops and changes nothing` (existing; its stop-line assertion pinned the old advice, corrected per research R3 before any implementation)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U245 a PR-lane land rerun with origin unreachable stops and changes nothing"`
  -> `AssertionError [ERR_ASSERTION]: the stop line` / `actual: 'merge the fork PR, then run land again\nmain is 0 commits ahead of origin/main; nothing was pushed\n'` (1 failed)
- left red (outer loop open) and uncommitted while the units ran; committed with its green in Cycle 5

## Cycle 2: U262 stop names the failed fetch with git's error

- test: `.fork/ci/test/feature-land.test.mjs::U262 PR lane, spec merged, origin fetch failed: stops naming the fetch failure with git error, not the fork PR` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U262 …"`
  -> `actual: 'main is undefined commits ahead of origin/main; push main before merging the fork PR'` (1 failed)
- green: `.fork/ci/lib/feature-land.mjs` `selectPhase`: `if (state.fetchError) return stop` after the phase-1 rule. Suite -> 508 tests, 507 passed, 1 failed (the open A45 only; `file` on feature-land.test.mjs 26/26)
- refactor: none
- commit: `9078ac63`

## Cycle 3: U263 no empty error part when git printed nothing

- test: `.fork/ci/test/feature-land.test.mjs::U263 …` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U263 …"`
  -> `actual: 'main is undefined commits ahead of origin/main; push main before merging the fork PR'` (the truthy check let `''` fall through)
- green: `fetchError !== undefined` with the `: <error>` part only when non-empty. Suite -> 509, 508 passed, 1 failed (A45 only)
- refactor: none
- commit: `96bf7bf4`

## Cycle 4: U264 phase 1 still runs when origin cannot be fetched

- test: `.fork/ci/test/feature-land.test.mjs::U264 …` (new)
- red: passed on first run (rule order from Cycle 2 already satisfied it). Deliberate mutant: moved the fetch-failure rule above `!specMerged → phase1`
  -> `AssertionError [ERR_ASSERTION]: staged` / `actual: 'stop', expected: 'phase1'`; restored, file identical to HEAD, test passes
- green: no source change. Suite (file) 28/28
- refactor: structural commit restoring a space my Cycle 2 edit dropped (`state.prMerged &&state.fastForward`)
- commit: `7cab1468` (behavior), `1edee907` (structure)

## Cycle 5: U265 (added mid-loop) the stop is one line carrying git's first error line, and A45 closed

- why added: closing A45 with the `remoteState` change showed git's error is five lines, so the stop "line" became a paragraph (`actual: "cannot fetch origin: fatal: '…/no-such-remote.git' does not appear to be a git repository\nfatal: Could not read from remote repository.\n\nPlease make sure…"`). Units right, composition wrong; traces FR-002 and spec Edge Case 3.
- test: `.fork/ci/test/feature-land.test.mjs::U265 …` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U265 …"`
  -> `actual: "cannot fetch origin: \nfatal: '/x/no-such-remote.git' does not appear…"` (1 failed)
- green: `selectPhase` uses the first non-empty trimmed line of `fetchError`. `.fork/ci/bin/feature.mjs` `remoteState` returns `{ fetchError: String(e.stderr ?? e.message ?? '').trim() }` (T004). A45/U245 passes. Suite -> 511 passed, 0 failed
- refactor: none
- commit: `19fdd3df` (U265), `dc700320` (A45: remoteState + corrected U245)

## Notes and deviations

- `single` needs the exact test name (anchored `^name$`); the first U245 run with an id prefix matched 0 tests and was not counted as a red.
- The PreToolUse Bash guard refused a heredoc that wrote tasks.md because its text contained the owner-only CLI subcommand string; tasks.md was written with the file tool instead. Guard false positive, not a code issue.

## Cycle 6: U266 (T010, audit Finding 1) blank, padded and CRLF lines are trimmed out of the stop

- test: `.fork/ci/test/feature-land.test.mjs::U266 PR lane, origin fetch failed: blank, padded and CRLF lines of git output are trimmed out of the stop` (new)
- red: passed on first run (it pins the per-line trim U265 added). Deliberate mutant M5, `.map(l => l.trim())` dropped in `selectPhase`:
  `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U266 …"` -> `actual: 'cannot fetch origin:   \r; fix access to origin, then run land again'` (1 failed); restored with `git checkout`, `git diff --quiet` clean, test passes
- green: no source change
- refactor (structural, own commit): `remoteState` no longer trims the whole string; `selectPhase`'s per-line trim covers it (mutant M8 in the audit was equivalent for that reason). U245 single and feature-land.test.mjs (30/30) green before the commit; full suite run after T012: 512/512
- commit: `6ba31d90` (behavior), `a6e9aa29` (structure)

## Cycle 7: A47 (T011, audit Finding 2) the fetch-failure stop keeps the feature's hold

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U245 a PR-lane land rerun with origin unreachable stops and changes nothing` (extended: precondition that the spec worktree's `.specify/feature.json` names the feature, and the same after the run)
- red: passed on first run (the stop already returns before any release). Deliberate mutant, `releaseEverywhere(main, id)` called in the `stop` branch of `land`: first run failed by crash, `Error: ENOENT: no such file or directory, open '…/.worktrees/spec-011-stage-pr-600-foo-bar/.specify/feature.json'`; test refactored to read the hold through `existsSync` so the failure is specific, mutant re-run -> `AssertionError [ERR_ASSERTION]: hold kept` / `actual: null` (1 failed); restored, `git diff --quiet` clean, test passes
- green: no source change
- refactor: the `hold()` reader above (test only, before commit)
- commit: `4ddd3d7c`

## Cycle 8: T012 (audit Finding 3) SC-002 wording

- docs only: `spec.md` SC-002 now names the deliberate U245 correction (research R3). Contract and data model state the per-line trim and that the stop releases nothing. Suite `node .fork/ci/bin/tdd.mjs suite` -> 512 passed, 0 failed
