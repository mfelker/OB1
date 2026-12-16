---
feature: 010-parallel-sessions
verdict: PASS_WITH_GAPS # owner closure 2026-11-29 at a98d2db9, NOT an independent audit; the T139 audit below read FAIL at b0afb276
closed_by: owner # ended the audit loop after 6 rounds (T063, T082, T094, T107, T125, T139); T156 not run
closed_at: a98d2db9
standard: .specify/templates/overrides/tdd-test-quality-rubric.md # fork override of spec-kit-tdd 2.0.1, with the T069 first-run rule; fork lane, so the staged-PR rule does not apply
verified_at: b0afb276
behaviors: 292 # 289 DONE + 3 BASELINE
proven: 197
likely: 92 # 91 by the fork first-run rule (84 + 7 new: U242-U248), 1 by the base rule (U212)
test_after: 0
no_test: 0
not_applicable: 3
high_smells: 2 # U172/U173 re-implemented expectation (hides a real defect); U246 tautological assertion
mutants_survived_in_done: 14 # X1, X30, X29, X45 (HIGH); X9, X13, X15, X16, X20, X37, Y1 (MED); X2, X10, X44 (LOW)
weakened_existing_tests: 0
criteria_total: 45 # 39 acceptance scenarios + 6 success criteria
criteria_covered: 42 # SC-001, SC-005, SC-006 manual by the test list
mutation_score: null # no mutation tool (profile mutation: null); 73 deliberate mutants, 57 killed, 16 survived (2 judged equivalent)
mutants_survived: 16
suite: 494 passed, 0 failed, 43s
---

## Owner closure (2026-11-29, at `a98d2db9`)

**This is the owner's decision, not an independent audit.** The owner ended the audit loop after six rounds (T063, T082, T094, T107, T125, T139) because the later rounds were finding untested mutants in code nobody had sampled yet, not defects in the deliverable. The verdict above is set to `PASS_WITH_GAPS` on that basis. T156, the seventh re-audit, was not run.

What stands behind it:
- Every finding of the T139 audit below was remediated in Phase 14 (T140–T155). Each fix is recorded in `cycle-log.md` with its red, or its killed mutant, and a check that HEAD's test file passed that mutant (so each gap was real).
- The one real defect T139 found (Finding 1: the ledger merge SHA was `origin/main`'s tip) is fixed in T140. T148 and T152 also changed code: a `1 commit` count, and an owner-only check that reads every `feature.mjs` call.
- Suite: 507 of 507 at `a98d2db9`; a run now leaves no fixture folders (T154).

The gaps accepted with this closure:
- No audit has read the Phase 14 work cold. Its smells and mutation strength are unmeasured, except where the cycle log records a mutant.
- Code not sampled by any of the six audits may still hold surviving mutants of the kinds Phase 14 fixed (a missing negative control, or a boundary).
- Left as noted in the cycle log: X2 (near-equivalent); a failed fetch's stop line names the PR, not the fetch; a fork-lane spec worktree failure says `code worktree failed`.

The T139 report follows unchanged, as the record of the last independent audit.

# TDD Verification: Safe parallel sessions (re-audit, T139)

**Verdict: FAIL.** `land` writes the wrong merge commit into the ledger whenever another fork PR merges after the feature's own. The two tests that check that cell compute their expected value with the code's own rule, so they can't see it.

- **Merge SHA (Finding 1).** Phase 2 records `git rev-parse --short=8 origin/main` (`bin/feature.mjs:144`), which is the tip of `origin/main`. Research R15 says the cell is the **fork PR's merge SHA**. U172 (`feature-cli.acceptance.test.mjs:911`) and U173 (`:936`) build their expected value from the same `origin/main` tip. Every fixture's origin ends with the feature's own PR merge, so they agree. On the real fork the owner merges the PR, and other PRs can merge before `land` runs. This is the same shape as T125's N14: a value that is right only when the fixture's origin holds one merge. U242 merges #52 *before* #41, so it can't see this either.
- **Three more HIGH survivors, each untested on a path that fails open or writes wrong data:**
  - **X1 (Finding 3).** If the file hook ignores `MultiEdit`'s `edits`, a MultiEdit that switches a held checkout's `feature.json` is allowed. `MultiEdit` is in the hook's matcher, and `contracts/guard.md:23` says it is judged by the file after the edit.
  - **X30 (Finding 4).** `{"feature_directory": ""}` is read as "not held", against U55's row ("never 'not held'").
  - **X29/X45 (Finding 5).** No test lands an upstream-bound feature's ledger row, so its Kind and PR cells are unpinned.

**What Phase 13 fixed.** All 13 T125 findings are cleared, and the fixes hold. Every mutant Phase 13 recorded was replayed here against the whole suite, and each is killed by the test its task named:

| Mutant | Test |
|--------|------|
| N14 | U242 |
| SN5 | U232 |
| N7 | A33 |
| B2 | U181 |
| N8a | U158 |
| FG9 | U77 |
| FS10 | U93 |
| FM7 | U34 |
| FM8 | U243 |
| SN6 | U244 |
| RS11 | U245 |
| K4 | U246, and the U231 probe |
| B3, B4, B5 | U247 |
| B8 | U248 |
| S3 | U220, U225, U226 |
| the plain-`Error` timeout (T137) | U226 |

The two real-code reds Phase 13 records were replayed against the pre-fix code: T135's `--dry-run` anywhere fails U86, and T137's `set` without `refuseEnvHold()` fails U235. No existing test was weakened.

**Why this audit still finds survivors.** T138's sweep was by data, but it covered only *selecting* functions: which items a function picks. The HIGHs here are of other kinds:
- an expected value the test derives the same way as the code (Finding 1);
- a hooked tool's input shape no test sends (Finding 3);
- an edge value of a validated field (Finding 4);
- a lane no ledger test lands (Finding 5).
This run sampled the code the T125 report listed as unsampled: the file hook's `contentAfter`/`activeAfter`, `--staged` with grants, `proposeStatus`/`statusProblem`, `reportAhead`, `today()`, `cleanUp`'s keep paths, `abandon`'s landed guard, and the model, state and git helpers. Of 53 fresh mutants, 16 survived. Every survivor sits where no test has a second case of the right shape: another lane, another input form, the boundary value, or the rerun after the last phase.

**Independence.** This audit ran in a fresh session (T139) that wrote none of the tests. A fresh-context subagent did the smell pass. It read the tests in place and the source from pristine copies (mutants were live in the tree), and it was told not to read the earlier report or the cycle log. Every line it cited was re-opened here. Its two claims that rest on mutants (U245's swallowed fetch error, U226's untimed wait) were run as Y1 and Y2.

## Test-first evidence

| Class | Count | Behaviors | Evidence |
|-------|-------|-----------|----------|
| PROVEN | 197 | unchanged from T125 | History unchanged. Rows changed by Phase 13 keep their class: U86 and U235 gained real-code reds (T135, T137), both replayed here. |
| LIKELY (fork rule) | 91 | the previous 84, plus **U242–U248** (7) | Each passed on its first run against existing code, and the cycle log records a killed mutant with its failure line and restore. All 7 were replayed here against the full suite and killed: U242 (N14), U243 (FM8), U244 (SN6), U245 (RS11), U246 (K4), U247 (B3, B4, B5), U248 (B8). The new cases in U232, U77, U93, U34, U158, U181 and A33 were replayed the same way (SN5, FG9, FS10, FM7, N8a, B2, N7). |
| LIKELY (base) | 1 | U212 | Unchanged. |
| TEST_AFTER | 0 | — | — |
| NOT_APPLICABLE | 3 | U114, U196, U200 (BASELINE) | Characterization; their tests pass. |
| NO_TEST | 0 | — | — |

**History shape.** Phase 13 is 13 commits in 46 minutes (15:11–15:57, 2026-11-29). Each pairs its test with any source change in one commit, so history can't show the order within a cycle. The replayed mutants and reds stand in for it.

**Existing tests changed by Phase 13** (range `0a1d3ba8..b0afb276`). Every change tightens a test or keeps its strength:
- U181's `009-f9` line is end-anchored.
- U235 matches the whole refusal line, where it used to match `.*010-f10`.
- U226 replaces the captured-error pattern with `assert.throws(fn, { constructor: LockBusy, message: /^…: <lock>$/ })`. The end-anchored message rules out the stale form (`…; it looks stale`), which `doesNotMatch(/stale/)` used to check. S3 still fails it.
- A33's failure message now includes stderr.
- U158, U77, U93, U34 and U232 gain cases.
- The `heldCheckout` refactor (U165, U170, U223, U234) changes setup only, not assertions.

**`tasks.md` against the test list.** T126–T138 are ticked, and every behavior they name is DONE, with its proof replayed above. T063, T082, T094, T107, T125 and T139 stay open under pre-merge headings, which correctly keeps `land`'s gate shut.

## Findings

Severity rule, as in the earlier audits: a survivor inside a `DONE` behavior is HIGH when it breaks the row's claim, or its FR or contract clause, and the consequence is wrong data on main or a guard that fails open. Survivors that fail closed or only change display are MED or LOW. The rubric's verdict table makes any survivor inside a `DONE` behavior a `FAIL` condition either way.

| # | Severity | Finding | Evidence |
|---|----------|---------|----------|
| 1 | HIGH (real defect, hidden by a re-implemented expectation) | **Merge SHA.** Phase 2's ledger row takes the "Merged into fork" SHA from `origin/main`'s tip, not from the feature's fork PR merge (research R15: "date via fork PR merge SHA"). U172 and U173 compute the expected SHA with the same `rev-parse --short=8 origin/main`, so they pass for any code that reads the tip. **Fix:** take the merge commit whose subject `forkPrNumber` matched, rather than reading the tip. U172 and U173 should take their expected SHA from the fixture's known merge commit (return it from `mergeRemotePr`), and a new case should merge #52 **after** #41 and expect #41's merge SHA. This was confirmed by reading the code against R15. It was not run as a fixture here, because the auditor writes no tests. | `bin/feature.mjs:144`; `feature-cli.acceptance.test.mjs:911`, `:936`; `research.md:120` |
| 2 | HIGH (tautological assertion) | **U246.** `assert.ok(!existsSync(old))` (`:173`) checks a deletion that the test's own `readFileSync` wrapper makes (`:163`). It holds whatever `pruneSnapshots` does. The test still proves its row through `doesNotThrow` (`:168`), which kills K4 (replayed), so the defect is that one line. **Fix:** replace it with assertions that mean something: the wrapper fired exactly once, and a second old snapshot in the same folder is still removed, which proves the prune carries on after the race. Move the patch assignment (`:161-166`) inside the `try`. | `feature-state.test.mjs:161-173` |
| 3 | HIGH (surviving mutant; fails open) | **X1.** In `contentAfter()`, `toolInput.edits ?? [toolInput]` → `[toolInput]` passes all 494 tests. Under it, a `MultiEdit` is read as `text.replace(undefined, undefined)`, so the file is judged unchanged and a MultiEdit that switches a held checkout's `feature_directory` is **allowed**. `MultiEdit` is in the hook's matcher (`.claude/settings.json:5`), and `contracts/guard.md:23` says it is judged by the file after the edit. U97 sends only an `Edit`. Add a MultiEdit case: switching is denied, and an edit that keeps the holder is allowed (SC-003, FR-011). | `bin/feature-guard.mjs:25`; U97 |
| 4 | HIGH (surviving mutant in DONE U55; fails open) | **X30.** In `holder()`, `typeof dir !== 'string' \|\| dir === ''` → `typeof dir !== 'string'` passes. `{"feature_directory": ""}` is then returned as `''`, which every caller reads as "not held", so all guards allow cross-feature writes. U55's row says an invalid `feature.json` is "an error, never 'not held'". Add the empty-string case (FR-015). | `lib/feature-state.mjs:25`; U55 |
| 5 | HIGH (surviving mutants in DONE A24; wrong data on main) | **X29, X45.** `ledgerRow` with Kind always `staged`, or with the PR cell always `UPSTREAM_PR(record.pr)`, passes. For an upstream-bound feature, the row would read `staged` and `[#undefined](…/pull/undefined)` instead of `own` and `to be opened`. A24, A28, U172, U173 and U233 all land the **staged** lane. Add an upstream-bound phase-2 landing (or a `ledgerRow` unit test for `lane: 'upstream'`) asserting both cells (FR-019). | `lib/feature-land.mjs:58`; A24 |
| 6 | MED (surviving mutant; FR-021 clause unpinned in phase 2) | **X20.** Dropping `refuseBusyMain(main, 'origin/main')` from `phase2` passes. FR-021 requires the refusal "before any merge **or fast-forward**". A35 and U129–U131 cover only the phase-1 merge. Under the mutant, git's own checks still stop an overwrite, but the owner gets a raw git error or a fast-forward over another session's staged work, instead of the listed refusal. Add a phase-2 run with a staged file in the fork-main checkout: it refuses, lists the file, and changes nothing. | `bin/feature.mjs:137`; A35 |
| 7 | MED (surviving mutant; row half asserted) | **Y1, and U245 not asserting "stops".** Dropping `remoteState`'s fetch `catch` passes. Offline, `land` then dies with a stack trace, while U245's row says it "stops". U245 throws away `land`'s result (`:893`). Its fixture never merges #41 on origin, so it can't tell the fallback from a fetch that succeeds and finds nothing. Assert the exit status and the stop line, and that no `^\s+at ` appears. Merge and fetch #41 before breaking the URL, so a stale `origin/main` would wrongly start phase 2. | `bin/feature.mjs:161-165`; `feature-cli.acceptance.test.mjs:886-898` <!-- markdownlint-disable-line MD038 --> |
| 8 | MED (surviving mutant; FR-010) | **X16.** `resumableReservation` ignoring the lane passes. `new foo --lane upstream`, rerun after a partial `new foo --lane fork`, resumes the fork reservation and builds fork-lane worktrees. U239 pins this for `--pr` only. Add the different-`--lane` rerun: it is refused as a used name. | `bin/feature.mjs:387`; U239 |
| 9 | MED (surviving mutant; boundary, constitution VII) | **X15.** `behind > 0` → `behind > 1` passes. A9 uses 3 commits behind, so an upstream-bound branch can start from a `main` 1 commit behind `upstream/main`. Add the 1-commit case (FR-005). | `bin/feature.mjs:421`; A9 |
| 10 | MED (surviving mutant; rerun after landing) | **X13.** `land` reading the Status from `branch` instead of `specMerged ? 'main' : branch` passes. After a full landing the spec branch is deleted, so a rerun of `land` would crash on `git show`, where it should report "has already landed". The report path is pinned only by the `selectPhase` unit test U120. Add an end-to-end rerun of `land` on a landed fork-lane feature: exit 0, the report line, nothing changed. | `bin/feature.mjs:105`; U120 |
| 11 | MED (surviving mutant; contract clause "added") | **X9.** In `--bash-post`, skipping `rmSync` when the snapshot's `featureJson` was `null` passes. A session held through `SPECIFY_FEATURE_DIRECTORY` (no `feature.json` before) whose command **creates** one keeps the new file, while the block message says "it was restored". `contracts/guard.md:34` covers "changed, removed **or added**". U101/U102 cover changed and removed. | `bin/feature-guard.mjs:88`; U101, U102 |
| 12 | MED (surviving mutant; over-refusal) | **X37.** `held && writesActiveFeature(…)` → `writesActiveFeature(…)` passes. In an **unheld** checkout, a shell write to `.specify/feature.json` then crashes on `held.replace` and is denied as `feature-guard failed`. `contracts/guard.md:29` limits the denial to "held checkouts only". Add an unheld-checkout write that is allowed. | `bin/feature-guard.mjs:61` |
| 13 | MED (guard gap; layer 2 holds) | **The Bash guard reads only the first `feature.mjs` subcommand.** `ownerOnlyCommand` uses one `exec`. These return `null` against HEAD's library: `F backfill-status --dry-run && F backfill-status`, `F backfill-status --dry-run; F land 010-x`, and `F backfill-status # --dry-run` (the shell drops the comment). `contracts/guard.md:28` says such commands are denied "in every checkout". The `CLAUDECODE` refusal (U206) still stops all three: X48, which disables it, fails U206 and U212. T135 fixed the case it was given, not the first-match shape. Check every `feature.mjs` occurrence, and end the argument scan at `#` too. | `lib/feature-shell.mjs:6-9` |
| 14 | MED (eager test, misleading label) | **U232** checks three behaviors in one test: delete after an unchanged command, keep a parallel call's snapshot, delete after a restore. Its label at `:481` ("the parallel call checks against its own snapshot") can't hold, because `tu-other` and `tu-same` carry identical data, so the newest-snapshot fallback gives the same result. Split it, and give `tu-other` a different `featureJson`. | `feature-guard.acceptance.test.mjs:470-487` |
| 15 | MED (suite property: leaks) | **The suite leaves 110–124 MiB of fixture repos in `$TMPDIR` per full run** (measured over 55 runs with a per-run `TMPDIR`). The first mutant batch of this audit filled the disk after 20 runs (`ENOSPC`). The Bash guard then failed closed, and a mutant had to be restored by the owner. Remove fixtures after each test (`t.after` in the git-fixture helpers or the feature tests). | `.fork/ci/test/helpers/git-fixture.mjs`; the feature test files |
| 16 | LOW | **Survivors:** X10 (`reportAhead` writes "1 commits"; FR-021's count still stated); X44 (an apply-based rebase, `rebase-apply`, isn't reported; U39 uses `rebase-merge` only); X2 (`replace_all` ignored; near-equivalent for a one-key `feature.json`). **Smells:** U226's name says it "waits out its timeout" but nothing measures the wait (Y2's instant throw is killed by A4 and A40, not U226), and `:144` hand-rolls the regex escaper. U86 and U93's names no longer describe their cases (U86 also pins the separator rule; only `&&` and `;` are exercised). **Record:** research R15 says the ledger Title is "the fork PR subject", but the code writes the spec's `#` heading. Either the code or R15 should change. | as named |

## Mutation results

There is no mutation tool, so these are deliberate mutants. Each mutant was:
- one exact-match replacement, refused unless the old text occurs exactly once;
- run against the **whole suite** (`node --test --test-isolation=none test/` in `.fork/ci`, 494 tests), so a kill anywhere counts;
- restored by writing back the original bytes and running `git checkout`. The harness then checked `git diff --quiet` and byte equality.

A no-op control (C0, a comment edit) ran twice and survived both times with 494 of 494.

**The interruption.** The first batch stopped at its 21st run, R-T137b, because the disk filled (Finding 15). The restore write failed, and the harness stopped on the failed restore check, as designed. The owner freed the space and the mutant was restored by `git checkout`, then confirmed byte-identical to a pristine copy. R-T137b was rerun. From then on each run had its own `TMPDIR`, removed afterwards. All 75 recorded runs end `restored=true`. Suite afterwards: 494 of 494, tree clean.

**Replays (must be killed): 20 of 20 killed.**

| Mutant | Killed by | Decisive line |
|--------|-----------|---------------|
| N14 any PR merge counts | U242 | `another PR merge does not count as the feature PR` |
| SN5 delete the session folder | U232 | `the snapshot of a parallel call in the same session is kept` |
| N7 no reservation-only skip | A33 | `git … show HEAD:specs/010-reserved/spec.md` fails |
| B2 holders unfiltered | U181 | `an unheld feature lists no holders` |
| N8a `/<name>` branches only | U158 | `a name used only by a fork/spec-<n>-<name> branch is refused` |
| FG9 unanchored `specs/` | U77 | `docs/specs/009-x/a.md` |
| FS10 any `sed`/`perl` writes | U93 | `sed -n 1p .specify/feature.json` |
| FM7 SHA-form date unchecked | U34 | `the SHA form checks its date too` |
| FM8 `#0` accepted | U243 | `#0` |
| SN6 delete only when held | U244 | `the snapshot is deleted` |
| RS11 offline `prMerged: true` | U245 | `main unchanged` |
| K4 prune without `force` | U246, U231 | `parallel --bash-pre 0` / ENOENT |
| T135 red: `--dry-run` anywhere | U86 | `… backfill-status && git push --dry-run origin x` |
| T137 red: `set` without `refuseEnvHold` | U235 | the full refusal line |
| B3 / B4 / B5 used name by substring | U247 | `already used by specs/010-foo-bar` / `branch contrib/mfelker/foo-bar` / `worktree …/contrib-foo-bar` |
| B8 `namesBranch` unanchored | U248 | `Expected values to be strictly equal` |
| S3 stale ignores liveness | U220, U225, U226 | `Expected values to be strictly equal` |
| T137b timeout throws plain `Error` | U226 | `Expected values to be strictly deep-equal` |

**Fresh mutants: 53, of which 37 killed and 16 survived.**

| Mutant | File | Survived | Judgment |
|--------|------|----------|----------|
| X1 MultiEdit `edits` ignored | `bin/feature-guard.mjs:25` | **Yes** | Finding 3 (HIGH) |
| X2 `replace_all` ignored | `bin/feature-guard.mjs:26` | **Yes** | Finding 16 (LOW, near-equivalent) |
| X3 Edit judged on an empty file | `bin/feature-guard.mjs:24` | No (U97) | |
| X4 local spec folders ignored | `bin/feature-guard.mjs:18` | No (U109, A20) | |
| X5 grant also runs the folder check | `bin/feature-guard.mjs:115` | No (U164, A21, A41, U107) | |
| X6 `--staged` judges `feature.json` | `bin/feature-guard.mjs:116` | **Yes** | Equivalent in practice: `.specify/.gitignore` ignores `feature.json` |
| X7 grant checkout unchecked | `lib/feature-state.mjs:72` | No (U62) | |
| X8 grant expiry unchecked | `lib/feature-state.mjs:72` | No (U60, U109) | |
| X9 created `feature.json` not removed | `bin/feature-guard.mjs:88` | **Yes** | Finding 11 (MED) |
| X10 "1 commits" in `reportAhead` | `bin/feature.mjs:232` | **Yes** | Finding 16 (LOW) |
| X11 no-origin report throws | `bin/feature.mjs:230` | No (A22 and 7 more) | |
| X12 month off by one in `today()` | `bin/feature.mjs:277` | No (U203 and 6 more) | |
| X13 Status read from the branch | `bin/feature.mjs:105` | **Yes** | Finding 10 (MED) |
| X14 `**Feature Branch**` ignored | `bin/feature.mjs:306` | No (U177, U178, U207, U208, U213) | |
| X15 `behind > 1` | `bin/feature.mjs:421` | **Yes** | Finding 9 (MED) |
| X16 resume ignores the lane | `bin/feature.mjs:387` | **Yes** | Finding 8 (MED) |
| X17 abandon of a landed feature | `bin/feature.mjs:191` | No (U174) | |
| X18 dirty worktree not kept | `bin/feature.mjs:245` | No (A25, A31) | |
| X19 unmerged branch not kept | `bin/feature.mjs:251` | No (A31) | |
| X20 phase 2 without `refuseBusyMain` | `bin/feature.mjs:137` | **Yes** | Finding 6 (MED) |
| X21 `(reserved)` → `-` in `list` | `bin/feature.mjs:361` | No (U181) | |
| X22 non-fast-forward stop dropped | `lib/feature-land.mjs:13` | No (U132) | |
| X23 "1 commits" in `selectPhase` | `lib/feature-land.mjs:18` | No (U117) | |
| X24 `BLOCKED` passes the gate | `lib/feature-land.mjs:31` | No (A29, U123) | |
| X25 no-spec-branch exemption dropped | `lib/feature-status.mjs:17` | No (A33, A34, U143) | |
| X26 Spec-landed-without-merge passes | `lib/feature-status.mjs:19` | No (A34, U138) | |
| X27 backfill always via SHA | `lib/feature-status.mjs:51` | No (7 tests) | |
| X28 a stale Draft is kept | `lib/feature-status.mjs:48` | No (6 tests) | |
| X29 Kind always `staged` | `lib/feature-land.mjs:58` | **Yes** | Finding 5 (HIGH) |
| X30 empty `feature_directory` accepted | `lib/feature-state.mjs:25` | **Yes** | Finding 4 (HIGH) |
| X31 name limit 41 | `lib/feature-model.mjs:10` | No (U4) | |
| X32 PR `0` accepted by `checkLane` | `lib/feature-model.mjs:57` | No (U21) | |
| X33 `isDate` day check dropped | `lib/feature-model.mjs:65` | **Yes** | Equivalent: any day overflow also changes the month or year, which are still checked |
| X34 commit takes every staged file | `lib/feature-git.mjs:124` | No (A7, A21, A41, U46, U47) | |
| X35 `abandon` not owner-only | `bin/feature.mjs:458` | No (U206) | |
| X36 `truncate` not a write form | `lib/feature-shell.mjs:17` | No (U90) | |
| X37 shell write denied when unheld | `bin/feature-guard.mjs:61` | **Yes** | Finding 12 (MED) |
| X38 cherry-pick not reported | `lib/feature-git.mjs:41` | No (U40) | |
| X39 Abandoned date unchecked | `lib/feature-model.mjs:77` | No (U34) | |
| X40 two Status lines pass | `lib/feature-status.mjs:13` | No (U135) | |
| X41 oldest snapshot as fallback | `lib/feature-state.mjs:97` | No (U65) | |
| X42 `countAhead` reversed | `lib/feature-git.mjs:135` | No (A2, A9 and 6 more) | |
| X43 `where` source always `feature.json` | `bin/feature.mjs:331` | No (U180) | |
| X44 `rebase-apply` not reported | `lib/feature-git.mjs:40` | **Yes** | Finding 16 (LOW) |
| X45 PR cell for the upstream lane | `lib/feature-land.mjs:58` | **Yes** | Finding 5 (HIGH) |
| X46 new-folder message never chosen | `lib/feature-guard.mjs:25` | No (A10, U75) | |
| X47 next number = folder count | `lib/feature-model.mjs:46` | No (U15, U17, U247) | |
| X48 `CLAUDECODE` refusal disabled | `bin/feature.mjs:459` | No (U206, U212) | layer 2 of FR-025 is pinned |
| Y1 fetch failure uncaught | `bin/feature.mjs:161` | **Yes** | Finding 7 (MED) |
| Y2 lock timeout throws at once | `lib/feature-git.mjs:91` | No (A4, A40) | not by U226 (Finding 16) |
| Y3 prune stops after one delete | `lib/feature-state.mjs:123` | No (U231) | |
| Y4 `findSnapshot` without the exact match | `lib/feature-state.mjs:95` | No (U64) | |
| Y5 fork-lane Status names `HEAD~1` | `bin/feature.mjs:123` | No (U203, A30) | |

Totals: 73 valid mutants (20 replays and 53 fresh), 57 killed and 16 survived. Of the survivors, 2 are equivalent (X6, X33). The other 14 are inside `DONE` behaviors or their FR or contract clauses: 4 HIGH, 7 MED and 3 LOW. This is a risk sample, not an exhaustive run.

## Traceability

| Criterion | Tests | End to end |
|-----------|-------|------------|
| US1-AS1 to AS9 | A1–A9 (plus U1–U68, U153–U163, U217, U220, U221, U225, U226, U239, U247) | Yes: `feature.mjs` spawned in fixture repos. A rerun with a different `--lane` (Finding 8) and the 1-behind boundary (Finding 9) are unpinned. |
| US2-AS1 to AS12 | A10–A21, A42, A43 (plus U69–U113, U205, U214, U218, U219, U222, U227–U232, U244, U246) | Yes: the real `feature-guard.mjs` modes and `pre-commit`. MultiEdit (Finding 3), an empty holder (Finding 4) and an added `feature.json` (Finding 11) are unpinned. |
| US3-AS1 to AS14 | A22–A35, A44 (plus U114–U181, U201–U210, U212, U213, U223, U224, U233–U243, U245, U248) | Yes. The ledger merge SHA is wrong (Finding 1). The upstream-lane ledger row (Finding 5), phase-2 busy main (Finding 6), offline "stops" (Finding 7) and the post-landing rerun (Finding 10) are unpinned. |
| US4-AS1 to AS4 | A36–A39 (plus U182–U199) | Yes: the docs themselves |
| SC-002 | A40, U225, U226 | Yes |
| SC-004 | A41, U217 | Yes |
| SC-003 | the A10–A21 aggregate | Yes, by composition, except a MultiEdit (Finding 3) |
| SC-001, SC-005, SC-006 | none (manual: quickstart §2, dogfood T067, a cold read) | No: out of scope by the test list |

**Mechanical check.** Every test-list row was matched against a named run of all 36 `.fork/ci` test files (`node --test --test-reporter=spec`: 494 tests, 494 passed):
- all 292 rows name a test that exists and passed;
- U162 names A1's test, with a note, as the list says (T077);
- all 281 `test()` titles in the ten `feature-*.test.mjs` files trace to a row.

**FR coverage.**
- 31 of 32 FRs trace to a test (FR-029 is an owner act), and FR-027 is a text pin (accepted, T080).
- Under-pinned: FR-019 (Findings 1 and 5), FR-011 and FR-014 (Findings 3 and 11), FR-015 (Finding 4), FR-021 (Finding 6), FR-018 (Finding 7), FR-010 (Finding 8), FR-005 (Finding 9) and FR-025's shell layer (Finding 13).

## What was not audited

- **Live sessions.** Hook behavior inside real Claude Code sessions was not run, including a real MultiEdit (Finding 3) and parallel Bash calls. It was reasoned from the code and the mutants.
- **Finding 1 as a fixture.** The wrong merge SHA was established by reading `bin/feature.mjs:144` against research R15, not by running `land` with a later PR merge. The auditor writes no tests.
- **SC-005, the dogfood run.** Not done yet (T067).
- **Mutation.** 73 deliberate mutants, not a tool run. There is no mutation score and no coverage tool. Not sampled: `newFeature`'s partial-failure path (`Partial`, exit 3) beyond earlier audits, `addWorktree`'s existing-branch path, `fetchPrHead`, `checkName`'s kebab rule, `upsertLedger` beyond earlier audits, `where`'s lane lookup failure, the `--hook` NotebookEdit path (`notebook_path`), and `principle-v-paths.mjs`'s `repoRelative`, which is spec 005 code.
- **Smell pass scope.** The full catalogue covered the tests Phase 13 added or changed. The rest of the ten feature test files were checked for HIGH smells only. Earlier audits did full passes over them.
- **Red replay.** Done for T135 and T137, the two Phase 13 cycles with real-code reds. It was not repeated for the 197 carried-over `PROVEN` behaviors, whose history is unchanged.
- **Concurrency.** U231 passed every run. No race was reproduced through live parallel hook processes.
- **Performance.** Wall time only: 43 s through the adapter, up from 31 s at T125 (U242, U245, U246). A full-suite run took 53–72 s under the harness. U233 runs four landings and U231 writes 2,000 snapshots.
- **Platforms.** macOS (Darwin 24.6, Node 26.13) only.
- **Out of scope.** Upstream code, other features' tests beyond the BASELINE rows, and the `.planning/` layer.
