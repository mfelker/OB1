# Cycle Log: a refusal for a landed spec names routes that work

Append only. Newest last. Every entry's `red` block is the evidence that the test
existed and failed before the implementation.

## Baseline

- suite: `node .fork/ci/bin/tdd.mjs suite` -> tests=526 pass=526 fail=0 (sql-unverified, advisory)
- commit: `96e49ec8`
- recorded: cycle 0, before any change

## Opening: reds A1, A2, A5, U6, U10 and baseline runs A3, A4, U7, U8, U9, U11

Every test here was written and run before any change to the guard. The reds are `{ todo: true }` so the suite
stays green (spec 010 precedent); each is flipped to a plain test in the cycle that makes it pass.

- tests: `.fork/ci/test/feature-guard.acceptance.test.mjs::S016-…` (new); expected texts in the new helper
  `.fork/ci/test/helpers/guard-text.mjs`, written out from the contract
- red: `node --test --test-name-pattern="^S016-<id> " .fork/ci/test/feature-guard.acceptance.test.mjs`
  - A1, A2, U6, U10 -> `AssertionError [ERR_ASSERTION]`, actual
    `specs/009-f9 belongs to feature 009-f9; this session is held by 011-foo; work on 009-f9 from its own worktree`,
    expected `specs/009-f9 belongs to feature 009-f9, which has landed; …`
  - A5 -> `AssertionError [ERR_ASSERTION]: The input was expected to not match the regular expression /--no-verify/`
- baseline: A3, A4, U7, U8, U9, U11 pass on the untouched guard. They stay PENDING until a killed mutant is recorded.
- suite: `node --test .fork/ci/test/*.test.mjs` -> tests=537 pass=532 fail=0 todo=5. (The adapter's `suite` prints
  `tests=?` while `todo` tests fail, because their diagnostics follow the summary; spec 010 log.)
- notes: two test-code faults were fixed before these results counted.
  - The first run of A1, A2, U6 and U10 failed with `TypeError [ERR_INVALID_ARG_TYPE]: The "message" argument must be
    one of type string or function`: the helper passed an undefined label. That is not a valid red; the label now
    defaults to the spec id, and the reds above are from the rerun.
  - A3 and A4 first failed in setup: `hookedRepo` puts `specs/009-f9` in `upstream/main`, so the Principle V guard
    refused the setup commit. They use a fork-only spec, `012-bar`, as real specs are.

## Cycle 1: U5 statusOf reads a spec's Status line

- test: `.fork/ci/test/feature-model.test.mjs::S016-U5 …` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "S016-U5 …"` with the stub
  `export const statusOf = () => undefined` (without it the import fails: `does not provide an export named 'statusOf'`)
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: + undefined - 'Landed 2026-11-24 via abc1234'`
  (tests=1 pass=0 fail=1)
- green: moved `statusOf` unchanged from `bin/feature.mjs` to an export of `lib/feature-model.mjs`; the CLI imports it.
  Suite -> tests=538 pass=533 fail=0 todo=5
- refactor: none; the move left one copy

## Cycle 2: U1 decide() words the refusal of a landed spec, with baselines U2, U3, U4

- test: `.fork/ci/test/feature-guard.test.mjs::S016-U1 …` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.test.mjs "S016-U1 …"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal`, actual reason `… work on 009-f9 from its
  own worktree`, expected `landed: true` and the landed reason (tests=1 pass=0 fail=1)
- green: `decide()` takes `landed` (default: empty set) and, inside the branch that already refuses, returns the landed
  reason and mark for a spec in it. Suite -> tests=542 pass=537 fail=0 todo=5
- refactor: none
- baselines U2, U3, U4 (new, same file): passed on the untouched `decide()` before this change. Mutants of
  `lib/feature-guard.mjs`, each restored from the saved bytes (same checksum, 17/17 pass after):
  - U2, `if (landed.has(folder))` -> `if (true)`: killed, `AssertionError: no set`, actual carries `landed: true`
  - U3, the folder check also taken when `landed.has(folder)`, whoever holds: killed, actual `allowed: false`,
    expected `allowed: true`
  - U4, the same check also taken with no holder: killed, actual `allowed: false`, expected `allowed: true`

## Cycle 3: A1, A2, U6, U10 the commit guard looks up landed specs on main, with baselines U7, U8, U9

- tests: `.fork/ci/test/feature-guard.acceptance.test.mjs::S016-A1`, `A2`, `U6`, `U10`
- red: recorded in "Opening" above (commit `90b01f26`), each for the old message where the landed reason is expected
- green: `landedSpecs()` in `bin/feature-guard.mjs` reads each touched spec's Status from `main`; `stagedCheck()` passes the
  result to `decide()`. All four flipped from `todo`; A5 still red on the closing line. Suite -> tests=542 pass=541 fail=0
  todo=1
- refactor: the folder pattern now appears in `decide()` and `landedSpecs()`; extracted in the next structural commit
- baselines U7, U8, U9: mutants of `bin/feature-guard.mjs`, each restored from the saved bytes (same checksum):
  - U7, `main:specs/…` -> `HEAD:specs/…` (the checkout's copy): killed, actual landed reason, expected today's message
  - U8, `?.kind === 'landed'` -> `!== null` (any recognized Status): killed at `Draft`, actual landed reason
  - U9, the lookup's `catch` rethrows: killed at `no spec.md on main`, actual `undefined` (a `feature-guard failed:`
    refusal has no line for the path)
- note: one lookup turned all four green together. Each had its own red on the untouched guard first.

## Cycle 4: A5 no --no-verify line when every refused path is landed, with baselines A3, A4, U11

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::S016-A5 …`
- red: recorded in "Opening"; rerun just before this change, still
  `AssertionError [ERR_ASSERTION]: The input was expected to not match the regular expression /--no-verify/`
- green: `stagedCheck()` prints the closing line only when some refused path is not marked landed; a path outside a commit
  grant never is. Flipped from `todo`. Suite -> tests=542 pass=542 fail=0 todo=0
- refactor: next commit
- baselines (mutants restored from the saved bytes, same checksums):
  - U11, the grant branch no longer counts as not landed: killed, `The input did not match the regular expression
    /^Bypass deliberately with git commit --no-verify\.$/m`
  - A3, `set` in `bin/feature.mjs` skips `setActive`: killed, `ENOENT … .specify/feature.json` when the test reads which
    feature holds the checkout at the end
  - A4, `stagedCheck()` takes the holder from the main checkout: killed, the worktree's commit is refused

## Cycle 5: A6, A7 the agent edit guard gives the same refusal, with baseline U12

- tests: `.fork/ci/test/feature-guard.acceptance.test.mjs::S016-A6`, `S016-A7` (new)
- red: `node --test --test-name-pattern="^S016-<id> " …`, with `hook()` not yet wired
  - A6 -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal`, actual `… work on 009-f9 from its own
    worktree`, expected the landed reason
  - A7 -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /\(1\) the owner, in their own
    terminal, releases 011-foo/`
- green: `hook()` passes `landedSpecs(root, [relPath])` to `decide()`. Suite -> tests=545 pass=545 fail=0
- refactor: none. The structural commit before this cycle (`80bf787a`) had already made the refusals a list and shared
  `specFolder`, with 542/542 before and after and no test changed
- A7's second assertion never failed in the red, so it was checked with a mutant: "(or run release yourself)" added to
  route 1 -> killed, `expected to not match …|\brun release\b/`
- baseline U12: passed before `hook()` was wired. Mutant, the lookup tests `/landed/i` on the Status text instead of
  `parseStatus`: killed, actual landed reason for `Spec landed — awaiting fork PR`. Files restored from the saved bytes
- note: one wiring change turned A6 and A7 green together; each had its own red first

## Cycle 6: A8, U13, U14 the README documents both routes

- tests: `.fork/ci/test/feature-docs.test.mjs::S016-A8`, `S016-U13`, `S016-U14` (new)
- red: `node --test --test-name-pattern="^S016-<id> " .fork/ci/test/feature-docs.test.mjs`
  - A8, U14 -> `AssertionError [ERR_ASSERTION]: no "### Change a landed spec's folder" section under Parallel sessions`
  - U13 -> `AssertionError [ERR_ASSERTION]: no "### Change a landed spec's folder" heading in .fork/README.md`
- green: added the section to `.fork/README.md` after "Abandon a feature". Suite -> tests=548 pass=548 fail=0
- refactor: none
- A8 and U14 went red on the missing section, not on their own detail, so each was also checked with a mutant of the
  README (restored, same checksum): route 1 without its last `set` -> A8 killed; "can use neither route" reworded -> U14
  killed. Renaming the heading kills U13.
- note: one section turned all three green together; each had its own red first

## Cycle 7: audit remediation T040 to T047, with U15, U16, U17

- red, new behaviors (README, finding 6 and 7): `node --test .fork/ci/test/feature-docs.test.mjs`
  - U16 -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal`, actual `git worktree add …`,
    expected `cd ~/Projects/ob1`
  - U17 -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression`, the one for the `where`
    and `set` sentence
- green: `.fork/README.md` route 2 starts in the fork-`main` checkout, and route 1 says which id `set` takes and when to
  skip the last one. Suite -> tests=551 pass=551 fail=0
- strengthened tests, where the code was already right, so each passed at once. The evidence is the audit's surviving
  mutant, replayed in a throwaway clone and now killed:
  - A8 (T040, T041): what each route fits, and the commands' arguments. R1, R2, R3, R4, M18 killed
  - U5 (T042): a Status quoted mid-line. M14 killed
  - U80, an existing test (T044): gained the landed refusal as one more case; nothing removed. Mutant, route 1 reworded to
    "run release on X": killed by U80 and U1
  - U8 (T046): compares the whole output. R6 killed
- baseline U15 (T043, characterization): an agent edit in an unheld worktree from a session in the held checkout, allowed
  on untouched code. Mutant R5, `hook()` takes the holder from `input.cwd`: killed, `expected an allow`
- refactor, tests only (T046): `assertRefusedWith` reports stderr; `stageTasks` and `parallelSessionsText` are shared
  instead of repeated; U7 uses `linkedWorktree`'s holder argument. Suite unchanged at 551/551
- commits of the earlier cycles, which their entries did not name: opening `90b01f26`, 1 `30697729`, 2 `4f1c0021`,
  3 `e49d41f4`, 4 `e8c48801`, structural `80bf787a`, 5 `cbae8bbc`, 6 `16ac9748`

## Cycle 8: re-audit remediation T048, A8 compares whole command lists

- evidence: the README was already right, so the stronger A8 passed at once. At `3c2780cd` four mutants survived A8:
  `git add` removed from route 1 (F1a) or route 2 (F1c), route 1's commit without `-- specs/<landed id>` (F1b), and no
  `where` step (F1d). All four are killed by the new A8, replayed in a throwaway clone
- change: A8 compares the full command list of each route, comments stripped, and matches the prose with whitespace
  collapsed. The earlier README mutants (M16 to M18, R1 to R4, N1 to N4) are still killed
- U16 is DROPPED: its check, that both routes start in the fork-`main` checkout, is the first line of both lists. N1, its
  mutant, is killed by A8
- correction to cycle 7: T041 was not complete there. It asserted the arguments the first audit named, not the commands
