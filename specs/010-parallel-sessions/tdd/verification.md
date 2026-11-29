---
feature: 010-parallel-sessions
verdict: FAIL
standard: .specify/templates/overrides/tdd-test-quality-rubric.md # fork override of spec-kit-tdd 2.0.1, with the T069 first-run rule; fork lane, so the staged-PR rule does not apply
verified_at: 0a1d3ba8
behaviors: 285 # 282 DONE + 3 BASELINE
proven: 197
likely: 85 # 84 by the fork first-run rule (69 + 15 new: U223-U228, U233-U241), 1 by the base rule (U212)
test_after: 0
no_test: 0
not_applicable: 3
high_smells: 0 # catalogue smells; the 2 HIGH findings are surviving mutants inside DONE behaviors (N14, SN5)
mutants_survived_in_done: 7 # N14, SN5 (HIGH); B2, FM7, FG9, FS10, N8a (MED, fail safe or display only)
weakened_existing_tests: 0
criteria_total: 45 # 39 acceptance scenarios + 6 success criteria
criteria_covered: 42 # SC-001, SC-005, SC-006 manual by the test list
mutation_score: null # no mutation tool (profile mutation: null); 53 deliberate mutants, 40 killed, 13 survived (2 HIGH, 8 MED, 3 LOW); plus 7 red replays
mutants_survived: 13
suite: 487 passed, 0 failed, 31s
---

# TDD Verification: Safe parallel sessions (re-audit, T125)

**Verdict: FAIL.** Two mutants survive inside `DONE` behaviors, and each lets one piece of work take effect on another's:

- **N14.** `land` treats **any** fork PR merge on `origin/main` as this feature's. All 72 acceptance tests pass under it, because every staged-lane fixture's origin holds exactly one PR merge, the feature's own #41. On the real fork, `origin/main` holds dozens of `Merge pull request #N from mfelker/…` merges. So `land` would take phase 2 straight after phase 1: it would fast-forward main, write `Landed … via fork PR #<another PR>` and a wrong ledger row, and remove the worktrees (FR-018, A27/A28).
- **SN5.** `--bash-post` deletes its **whole session folder**, not only its own snapshot, and U232 passes. Claude Code runs Bash calls in parallel within one session. One call's post-hook would delete the snapshots of the calls still running, and race their `writeSnapshot`. That is the class of race T114 just fixed for pruning (FR-011, FR-015).

**What Phase 12 fixed.** All 16 findings of T107 are cleared, and the fixes hold:

- every non-equivalent T107 survivor is killed, each by the test its remediation named: F7, AB, F6, S3, S3b, S4 (as M2), S4b (as M1), S1 (as D1), W1, L1, SC, SE, UP1, UP2, F11 and X1;
- the mutants the loop recorded for the 19 new behaviors were replayed and are killed (C1, R1, K1–K3, D2, D3, W2, LB1, LB2, V7, V8, F10, P1);
- the three real-code reds the cycle log records (T114, T115, T118) were replayed against the pre-fix source, and each fails with the recorded line;
- Phase 12 weakened no existing test.

**Why this audit still finds survivors.** T112's negative-control sweep was keyword driven: rows saying *every*, *only*, *release(s)*, *remove(s)* or *keep(s)*. It fixed every row it reached. Both HIGHs sit in rows the keywords miss. A27/A28 say "after a simulated fork PR merge", and nothing says the merge must be *this feature's* PR. U232 says "deletes the snapshot of its tool call", and no test has a second snapshot that must survive. The shape is the same as in every earlier audit: a positive assertion with no bystander. The lightly sampled pure modules (`feature-model`, `feature-guard`, `feature-shell`) were sampled here for the first time, and 4 of their 4 mutants survived (MED and LOW).

**Independence.** This audit ran in a fresh session (T125) that wrote none of the tests. A separate fresh-context subagent did the smell pass and proposed mutants. It read source only through `git show HEAD:`, because mutants were applied to the tree at the same time, and it was told not to read the earlier report or the cycle log. Every line it cited was re-opened here, and every mutant it proposed was run (batch 2).

## Test-first evidence

| Class | Count | Behaviors | Evidence |
|-------|-------|-----------|----------|
| PROVEN | 197 | the previous 193, plus **U229, U230, U231, U232** | The previous 193 stand. U229–U232: the cycle log records reds against `600f0863` before the T114 fix, and the test and source changes land together in `3e93895f`. Replayed here: with `lib/feature-state.mjs` and `bin/feature-guard.mjs` at `600f0863`, U229 `Got unwanted exception: an unparsable snapshot does not stop the prune`, U230 `the emptied session folder is kept`, U231 `parallel --bash-pre 1`, U232 `deleted after an unchanged command`. Tightened rows keep their class: U221 (T115 red replayed: `reported as feature: refused:`) and U180 (T118 red replayed: `Expected values to be strictly equal`). |
| LIKELY (fork rule) | 84 | the previous 69, plus **U223–U228, U233–U241** (15) | Each passed on its first run against existing code, and the cycle log records a killed mutant with its failure line and restore. All 15 were replayed and killed here: U223 (AB), U224 (F6), U225 (S3b), U226 (S3, S3b, LB2), U227 (M1, M2), U228 (P1), U233 (D2, D3), U234 (SC), U235 (SE), U236 (UP1), U237 (F10), U238 (UP2), U239 (F11), U240 (V7), U241 (V8). U226's own red in T115 is an import error (`does not provide an export named 'LockBusy'`), which does not count as a behavior red, so its class rests on the mutants. |
| LIKELY (base) | 1 | U212 | Unchanged. |
| TEST_AFTER | 0 | — | — |
| NOT_APPLICABLE | 3 | U114, U196, U200 (BASELINE) | Characterization; their tests pass. |
| NO_TEST | 0 | — | — |

**History shape.** Every Phase 12 commit pairs its tests with any source change in one commit. T114–T124 are 11 commits in 22 minutes (12:23–12:45, 2026-11-29), so history cannot show the order within a cycle. For the four `PROVEN` additions, the replayed reds stand in for it.

**Existing tests changed by Phase 12** (range `ffb5a469..0a1d3ba8`). Every change tightens the test or keeps its strength:

- U180: three line regexes become exact equality of the whole output.
- U181: the end-anchored holder regex now requires both holders.
- U203: runs under `Pacific/Kiritimati` and `Pacific/Pago_Pago`. The run with no TZ is gone; A22 and A30 still land without TZ.
- U170, U165, A22 and U176 gain bystander controls. A24 gains its ledger-row assertions. U221 gains the `feature: refused:` form and an `ESRCH` check on its dead pid.
- U125's two later cases move verbatim into U240 and U241, with the same inputs and expected lists.
- U207 and U208: the literal dates become named constants. Equivalent.

**`tasks.md` against the test list.** T108–T124 are ticked, and every behavior they name is DONE, with its proof replayed above. T113–T124's notes say "Done 2026-11-28", but all of their commits are dated 2026-11-29 (Finding 13). T063, T082, T094, T107 and T125 remain open under pre-merge headings, which keeps `land`'s gate shut, correctly.

## Findings

Severity rule, as in the earlier audits: a survivor inside a `DONE` behavior is HIGH when it breaks the row's claim or the FR it traces, with consequences. Survivors that fail safe or only change display are MED or LOW. The rubric's verdict table makes any survivor inside a `DONE` behavior a `FAIL` condition either way.

| # | Severity | Finding | Evidence |
|---|----------|---------|----------|
| 1 | HIGH (surviving mutant in DONE A27/A28; wrong data on main) | **N14**: in `forkPrNumber()`, ``/^Merge pull request #\d+ /.test(sub) && sub.endsWith(`/${codeBranch}`)`` → `/^Merge pull request #\d+ /.test(sub)` passes all 72 acceptance tests. Every staged fixture's origin holds only the feature's own PR merge (#41). This one function decides `prMerged` (phase 2 or stop) and the PR number written to the Status and the ledger. Add a fixture whose `origin/main` also holds another feature's PR merge (for example `mergeRemotePr(origin, 'stage/pr-700-other', 52)`): before this feature's PR merges, `land` must stop with "merge the fork PR"; after it merges, the Status and ledger must name #41, not #52. | `bin/feature.mjs:148, 169`; `feature-cli.acceptance.test.mjs` A27, A28 (fixtures at `:819`, `:838`) |
| 2 | HIGH (surviving mutant in DONE U232; Phase 12 code) | **SN5**: in `deleteSnapshot()`, ``rmSync(join(snapshotDir(stateDir, sessionId), `${toolUseId}.json`), { force: true })`` → `rmSync(snapshotDir(stateDir, sessionId), { recursive: true, force: true })` passes `feature-state` and all 39 guard acceptance tests. U232 checks that its own snapshot is gone, never that another one survives. Under the mutant, parallel Bash calls in one session lose each other's pre-snapshots, so their post-hooks can't check (FR-011). A concurrent `writeSnapshot` can also hit `ENOENT`, which `--bash-pre` turns into a deny: T107 Finding 6's race again. U232 (or a new row) should write a second snapshot `tu-other` in the same session, and assert it still exists after `tu-same`'s `--bash-post`. | `lib/feature-state.mjs:130`; `feature-guard.acceptance.test.mjs:460-472` |
| 3 | MED (untested guard; fails closed, breaks CI) | **N7**: dropping ``if (!files.includes(`specs/${id}/spec.md`)) continue;`` from `check-status` passes. Without it, `check-status` crashes on a spec folder that holds only `reservation.json`, which is main's state right after every `new` (spec 010 itself, `5c9906d3`). fork-ci's Spec Status check (U194) would then go red on every reservation push. A32/A33's fixtures have no reservation-only folder. Add one to A33's "shaped like specs 001–009" fixture (as 010 is), and expect exit 0. | `bin/feature.mjs:83`; A33 |
| 4 | MED (surviving mutant in DONE U181; display) | **B2**: in `list()`, ``holders.filter(h => h.held === `specs/${folder}`)`` → `holders.filter(h => h.held)` passes. Every feature would be listed as held by every held checkout. U181's `009-f9` line, `/^009-f9\s+Draft\s+-/m`, isn't end-anchored, so `held in …` after it still matches. Anchor it: `/^009-f9\s+Draft\s+-$/m`. | `bin/feature.mjs:357`; `feature-cli.acceptance.test.mjs:351` |
| 5 | MED (surviving mutant in DONE U158) | **N8a**: ``b.endsWith(`/${name}`) \|\| b.endsWith(`-${name}`)`` → ``b.endsWith(`/${name}`)`` passes. U158 uses only `contrib/mfelker/foo-bar`. An existing `fork/spec-012-foo-bar` or `stage/pr-N-foo-bar` branch with no spec folder on main (a deleted folder, a branch from another clone) would not be refused (FR-010). Add the `-<name>` case. | `bin/feature.mjs:395`; U158 |
| 6 | MED (surviving mutants in DONE U77/U93; both fail closed) | **FG9**: in `decide()`, `/^specs\/([^/]+)\//` → `/specs\/([^/]+)\//` passes. A held checkout's write to a nested path such as `docs/specs/009-x/a.md` would be refused as another feature's folder. **FS10**: in the in-place-edit form, `(?:sed\|perl)\s+(?:-\w*\s+)*-\w*i` → `(?:sed\|perl)\s` passes. A read such as `sed -n 1p .specify/feature.json` would be denied. Add a nested `specs/` path to U77's allowed cases, and `sed -n` and `perl -ne` reads to U93's. | `lib/feature-guard.mjs:22`; `lib/feature-shell.mjs:17` |
| 7 | MED (surviving mutant in DONE status parsing) | **FM7**: `if (sha && isDate(sha[1]))` → `if (sha)` passes `feature-model`, `feature-status` and acceptance. `Landed 2026-13-01 via abc1234` would parse as landed, and `check-status` would accept it (FR-026 requires a calendar date; the PR form is already checked by U34). Add the invalid-date case for the SHA form. | `lib/feature-model.mjs:73` |
| 8 | MED (Phase 12 contract clause untested) | **SN6**: `deleteSnapshot(…)` → `if (snap.holder) deleteSnapshot(…)` passes. Unheld checkouts' snapshots would pile up until the 24 h prune, against `data-model.md`'s "read and deleted by `--bash-post`". U232 uses a held repo only. Add the unheld case. | `bin/feature-guard.mjs:83` |
| 9 | MED (untested branch; wrong data on main when offline) | **RS11**: the fetch-failed fallback in `remoteState()` returning `prMerged: true` passes. No test runs `land` on a PR-lane feature with an unreachable `origin`. Under the mutant, phase 2 runs on a stale `origin/main` with `forkPr` null. Add an offline `land` that must stop and change nothing. | `bin/feature.mjs:155-158` |
| 10 | MED (guard gap, second layer holds) | The Bash guard's `backfill-status` exemption matches `--dry-run` **anywhere** in the command. `ownerOnlyCommand` returns `null` for `feature.mjs backfill-status && git push --dry-run origin x` and for `…; echo --dry-run`, both probed here against HEAD's `lib/feature-shell.mjs`. The `CLAUDECODE` check in `feature.mjs` (U206) still refuses, so only layer 1 of FR-025 is defeated. Match `--dry-run` only within that command's own arguments (up to `;`, `&&`, `\|\|` or `\|`), and add both commands as owner-only cases to the shell unit tests. | `lib/feature-shell.mjs:7` |
| 11 | MED (probabilistic test) | U231 (6 parallel `--bash-pre` runs over 2,000 old snapshots) is a stress probe, not a deterministic check: it passes whether or not the race occurred. It was the only test that killed K4 (`rmSync` without `force`), and it is the slowest new test. U229 and U230 are the deterministic proofs. Keep U231, but record it as a probe, and pin `force` deterministically (prune a file deleted between `readdir` and `rm`, through an injected `rm` or a pre-removed file in the listed set). | `feature-guard.acceptance.test.mjs:446-458` |
| 12 | LOW | **FM8** (`via fork PR #(\d+)$` accepts `#0`) and **RU12** (used-name check by substring over-refuses) survive, both minor. **K5**: the tolerant `readdirSync` of a session folder is near-equivalent now that session folders are never removed. Smells: in A24 (`:878-887`), the cell-layout regex overlaps U172/U173, so X1 failed four tests (T107 Finding 14 asked for this assertion; consider trimming it to the row count and position). In U180 (`:331-340`), holder source and lane share one labelled test. U226 (`feature-git.test.mjs:141`) captures the error through `assert.throws(fn, e => (err = e, true))`, not the exemplar's matcher form. U235 (`:419`) matches the refusal loosely: `/^feature: refused: .*010-f10/m`. The `side` holder setup is hand-built four times (U165, U170, U223, U234). `bystanderWorktree` sits between `finishedFeature`'s JSDoc and its function, so that comment now documents the wrong function (`:623-631`). | as named |
| 13 | LOW (record) | `tasks.md` T113–T124 say "Done 2026-11-28"; their commits are all dated 2026-11-29. | `tasks.md:509-532`; `git log ffb5a469..0a1d3ba8` |

## Mutation results

There is no mutation tool, so these are deliberate mutants. Each was one exact-match replacement, refused unless the target appears exactly once, and run through `node .fork/ci/bin/tdd.mjs file`. Each was restored with `git checkout`, and the harness checked `git diff --quiet` and byte equality before moving on: 53 of 53 restored clean. Afterwards: suite 487 of 487, tree clean.

**Replays of T107's survivors (must now be killed):**

| Mutant | Behaviors | Survived | Decisive line |
|--------|-----------|----------|---------------|
| F7 `releaseEverywhere` releases all | U170, U223 | No | `a checkout holding another feature keeps its feature.json` |
| AB `abandon` clears fork-main only | U223 | No | `the worktree holding the abandoned feature is released` |
| F6 `abandon` replaces the spec body | U224 | No | `only the Status line of spec.md changed` |
| S3 `acquireLock` ignores liveness | U226 | No | `a live session's lock is never called stale` (acceptance alone: passes) |
| S3b `pidAlive` always false | U225, U226 | No | `a lock owned by a live pid is not stale` |
| M1 (was S4b) holder error swallowed | U227 | No | `a command in a checkout with an unreadable feature.json is denied` |
| M2 (was S4) deny only `SyntaxError` | U227 | No | the same line |
| D1 (was S1) fork-lane date UTC | U203 | No | `Pacific/Kiritimati` |
| D2 phase-2 Status date UTC | U233 | No | `Pacific/Kiritimati: Status` |
| D3 ledger row date UTC | U233 | No | `Pacific/Kiritimati: ledger row` |
| W1 `where` drops the checkout | U180 | No | `Expected values to be strictly equal` |
| L1 `list` first holder only | U181 | No | `both holders, fork-main first` |
| SC `set` ignores `--checkout` | U234 | No | `did not match /^set 009-f9 in …/` |
| SE `set` ignores an env holder | U235 | No | `Expected values to be strictly equal` |
| UP1 upsert keeps trailing newlines | U236–U238 | No | `"\n"` (acceptance alone: passes) |
| UP2 upsert matches a prose line | U238 | No | `Expected values to be strictly equal` |
| F11 resume ignores the PR | U239 | No | `did not match /^feature: refused: name "foo-bar" is already used …/` |
| X1 ledger not upserted | A24, U172, U173, U233 | No | `one ledger row for the spec` (A24 now kills it alone) |

**Replays of mutants recorded by Phase 12:**

| Mutant | Behaviors | Survived | Decisive line |
|--------|-----------|----------|---------------|
| C1 `cleanUp` over every `fork/*` branch | A22, U176 | No | `another feature's clean worktree is kept` |
| R1 `release` releases everywhere | U165 | No | `another checkout holding the same feature keeps its hold` |
| K1 prune rethrows a parse error | U229 | No | `Got unwanted exception` |
| K2 prune removes emptied folders | U230 | No | `the emptied session folder is kept` |
| K3 no `deleteSnapshot` | U232 | No | `deleted after an unchanged command` |
| FS1 `findSnapshot` without `?? null` | U67 | No | `Expected values to be strictly equal` |
| W2 `lane: -` always | U180 | No | `the lane from the reservation record on main` |
| LB1 handler without `LockBusy` | U221 | No | `reported as feature: refused:` |
| LB2 timeout throws plain `Error` | U226 | No | `the timeout refusal is a LockBusy …` |
| V7 sticky post-merge heading | U240 only | No | `Expected values to be strictly deep-equal` |
| V8 any `post-merge` mention exempts | U241 only | No | the same |
| F10 upsert always appends | U237 | No | `Expected values to be strictly equal` |
| P1 post-hook returns on holder error | U228 | No | `the post-hook blocks` |

**Fresh mutants (this session and the subagent's candidates):**

| Mutant | File | Survived | Judgment |
|--------|------|----------|----------|
| N14 `forkPrNumber` matches any PR merge | `bin/feature.mjs:148` | **Yes** | Finding 1 (HIGH) |
| SN5 `deleteSnapshot` removes the session folder | `lib/feature-state.mjs:130` | **Yes** | Finding 2 (HIGH) |
| N7 `check-status` without its reservation-only skip | `bin/feature.mjs:83` | **Yes** | Finding 3 (MED) |
| B2 `list` holders unfiltered | `bin/feature.mjs:357` | **Yes** | Finding 4 (MED) |
| N8a used-name branch check, `/<name>` only | `bin/feature.mjs:395` | **Yes** | Finding 5 (MED) |
| N8b used-name branch check, `-<name>` only | `bin/feature.mjs:395` | No (U158) | |
| FG9 `specs/` folder match unanchored | `lib/feature-guard.mjs:22` | **Yes** | Finding 6 (MED) |
| FS10 any `sed`/`perl` is a write | `lib/feature-shell.mjs:17` | **Yes** | Finding 6 (MED) |
| FM7 SHA-form date unchecked | `lib/feature-model.mjs:73` | **Yes** | Finding 7 (MED) |
| SN6 delete only when held | `bin/feature-guard.mjs:83` | **Yes** | Finding 8 (MED) |
| RS11 offline fallback `prMerged: true` | `bin/feature.mjs:158` | **Yes** | Finding 9 (MED) |
| FM8 `#0` accepted | `lib/feature-model.mjs:74` | **Yes** | Finding 12 (LOW) |
| RU12 used-name by substring | `bin/feature.mjs:392` | **Yes** | Finding 12 (LOW) |
| K5 session `readdir` not tolerant | `lib/feature-state.mjs:110-115` | **Yes** | Finding 12 (LOW, near-equivalent) |
| K4 prune `rmSync` without `force` | `lib/feature-state.mjs:123` | No, U231 only | Probabilistic kill (Finding 11) |
| N13 phase 2 keeps the code worktree | `bin/feature.mjs:143` | No (A28) | |
| N18 abandon keeps the code worktree | `bin/feature.mjs:198` | No (A31) | |
| N20 grant never consumed | `bin/feature.mjs:428` | No (U164) | |
| N11 every unstaged edit blocks | `lib/feature-land.mjs:49` | No (U131, A44) | |
| N22 staged files outside the merge pass | `lib/feature-land.mjs:48` | No (U129, A35, U210) | |
| N9 `backfill-status --dry-run` owner-only | `bin/feature.mjs:452` | No (U213) | |
| N12 PR head = `main` | `bin/feature.mjs:408` | No (A3 and 6 more) | |

Totals: 53 valid mutants, 40 killed and 13 survived. Of the survivors, 2 are HIGH, 8 MED and 3 LOW, and 7 are inside `DONE` behaviors (N14, SN5, B2, N8a, FG9, FS10, FM7). The fork-rule sample: all 15 of the new first-run behaviors were replayed, plus the 17 replayed by earlier audits. The other 52 older ones rest on the log. This is a risk sample, not an exhaustive run.

**Red replays** (pre-fix source under today's tests, then restored; the tree was clean after each):

| Cycle | Source at | Test | Decisive line |
|-------|-----------|------|---------------|
| T114 | `600f0863` | U229 / U230 / U231 / U232 | `Got unwanted exception …` / `the emptied session folder is kept` / `parallel --bash-pre 1` / `deleted after an unchanged command` |
| T115 | `3e93895f` | U221 / U226 | `reported as feature: refused:` / `does not provide an export named 'LockBusy'` (an import red) |
| T118 | `61af5754` | U180 | `Expected values to be strictly equal` |

## Traceability

| Criterion | Tests | End to end |
|-----------|-------|------------|
| US1-AS1 to AS9 | A1–A9 (plus U1–U68, U153–U163, U217, U220, U221, U225, U226, U239) | Yes: `feature.mjs` spawned in fixture repos. The `-<name>` branch arm of FR-010 is unpinned (Finding 5). |
| US2-AS1 to AS12 | A10–A21, A42, A43 (plus U69–U113, U205, U214, U218, U219, U222, U227–U232) | Yes: the real `feature-guard.mjs` modes and `pre-commit`. `deleteSnapshot`'s scope is unpinned (Finding 2). |
| US3-AS1 to AS14 | A22–A35, A44 (plus U114–U181, U201–U210, U212, U213, U223, U224, U233–U241) | Yes. US3-AS6/AS7's "the fork PR is merged" is pinned only with the feature's own PR on origin (Finding 1). |
| US4-AS1 to AS4 | A36–A39 (plus U182–U199) | Yes: the docs themselves |
| SC-002 | A40, U225, U226 | Yes |
| SC-004 | A41, U217 | Yes |
| SC-003 | the A10–A21 aggregate | Yes, by composition |
| SC-001, SC-005, SC-006 | none (manual: quickstart §2, dogfood T067, a cold read) | No: out of scope by the test list |

**Mechanical check.** Every test-list row was matched against a named run of all 36 `.fork/ci` test files (`node --test --test-reporter=spec`: 487 tests, 487 passed):

- all 285 rows name a test that exists in the named file and passed;
- U162 names A1's test, with a note, as the list says (T077);
- no feature test is untraced.

**FR coverage.**

- 31 of 32 FRs trace to a test (FR-029 is an owner act), and FR-027 is a text pin (accepted, T080).
- Under-pinned: FR-018 (Finding 1), FR-011 (Finding 2), FR-031 (Finding 3), FR-010 (Finding 5) and FR-026 (Finding 7).

## What was not audited

- **Live sessions.** Hook behavior inside real Claude Code sessions, including parallel Bash calls within one session (the case behind Finding 2), was not run. It was reasoned from the code and the mutant.
- **SC-005, the dogfood run.** Not done yet (T067).
- **Mutation.** 53 deliberate mutants, not a tool run. There is no mutation score and no coverage tool. This run sampled the Phase 12 code, the PR-lane plumbing, `check-status`, `new`'s refusals, and, for the first time, `feature-model`, `feature-guard` and `feature-shell`. Not sampled: `backfill-status`'s proposal logic (`lib/feature-status.mjs` `proposeStatus`) beyond earlier audits, `--staged` grant validation beyond N20, `contentAfter`/`activeAfter` in the file hook, and `reportAhead`.
- **Red replay.** Done for the 6 Phase 12 behaviors with real-code reds. Not repeated for the 193 carried-over `PROVEN` behaviors, whose history is unchanged.
- **Concurrency.** U231 passed every run here (3 suite runs and the mutant runs). The race in Finding 2 was not reproduced through two live `--bash-post` processes.
- **The flake noted in the T097 cycle entry** did not recur in 3 suite runs and about 70 file-level runs.
- **Performance.** Wall time only: 31 s through the adapter. An acceptance-file run takes about 30 s, and U203 and U233 each run two full landings.
- **Platforms.** macOS (Darwin 24.6, Node 26.13) only.
- **Out of scope.** Upstream code, other features' tests beyond the BASELINE rows, and the `.planning/` layer.
