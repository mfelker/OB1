---
feature: 010-parallel-sessions
verdict: FAIL
standard: .specify/templates/overrides/tdd-test-quality-rubric.md # fork override of spec-kit-tdd 2.0.1, with the T069 first-run rule; fork lane, so the staged-PR rule does not apply
verified_at: ffb5a469
behaviors: 266 # 263 DONE + 3 BASELINE
proven: 193
likely: 70 # 69 by the fork first-run rule (64 + A42, A43, A44, U217, U220), 1 by the base rule (U212)
test_after: 0
no_test: 0
not_applicable: 3
high_smells: 4 # surviving mutants inside DONE behaviors: U170, A31 (x2), U220/U221
mutants_survived_in_done: 5 # F7, AB, F6, S3, S3b
weakened_existing_tests: 0
criteria_total: 45 # 39 acceptance scenarios + 6 success criteria
criteria_covered: 42 # SC-001, SC-005, SC-006 manual by the test list
mutation_score: null # no mutation tool (profile mutation: null); 45 valid deliberate mutants, 29 killed, 16 survived (5 HIGH, 9 MED, 1 LOW, 1 equivalent)
mutants_survived: 16
suite: 468 passed, 0 failed, 29-32s (3 runs)
---

# TDD Verification: Safe parallel sessions (re-audit, T107)

**Verdict: FAIL.** Five deliberate mutants survive inside `DONE` behaviors, and each lets one session's command damage another's state, which is what this feature exists to prevent:

- `land` releasing **every** held checkout, not only the landed feature's, passes U170 (F7);
- `abandon` clearing the fork-main checkout's hold, whatever feature holds it, and leaving the feature's other holders in place, passes A31 (AB);
- `abandon` replacing the whole committed `spec.md` with a stub, not changing only its Status line, passes A31 (F6);
- `acquireLock` reporting a **live** session's old lock as stale, and telling the owner to `rm -r` it, passes U220 and U221 (S3, S3b).

**What Phase 11 fixed.** All 14 findings of the T094 re-audit are cleared, and the fixes hold:

- all nine of its surviving mutants (V1–V8, I5) and P6 are killed now, each by the assertion its remediation named (R1–R10 below);
- the mutants the loop recorded for the six new behaviors and for A42–A44 and U166 were replayed and are killed (L1–L8);
- `TEST_AFTER` is 0: A42, A43 and A44 now carry recorded, replayed killed mutants, so they are `LIKELY` under the fork rule.

Phase 11 weakened no existing test. Its renames (A25, U204, U61) narrow names to what the tests assert, and every changed assertion is stricter.

**Independence.** This audit ran in a fresh session (T107) that wrote none of the tests. The smell pass went to a separate fresh-context subagent. It was told not to read the earlier report or the cycle log, and to read source only through `git show HEAD:`, because mutants were being applied at the same time. Every finding it returned was re-opened here. All 12 survivors it claimed were run as mutants (batch S/W/L1/SC/SE/AB/UP) and all 12 survived. It found the AB and S3 HIGHs. This session found F7 and F6 independently.

**Why this audit finds what three earlier audits missed.** Each audit kills its predecessor's survivors and then finds new ones wherever it samples for the first time. T094 listed `list`, `where`, `set`, `abandon`'s keep-or-remove paths and the ledger upsert as lightly sampled, and this audit sampled them first. 13 of the 16 survivors are there. The four HIGHs share one shape: the acceptance test asserts the positive outcome ("the landed feature's holder was released", "the Status reads Abandoned") and has no negative control ("another feature's holder was not", "nothing else in spec.md changed"). A mutant that over-applies an action always survives that shape. **Recommendation:** before the next re-audit, sweep every test whose row says *every*, *only*, *releases*, *removes* or *keeps* for a missing negative control, rather than fixing only the four named mutants. Otherwise a fifth audit will probably find the next set.

## Test-first evidence

| Class | Count | Behaviors | Evidence |
|-------|-------|-----------|----------|
| PROVEN | 193 | the previous 189, plus **U218, U219, U221, U222** | The previous 189 stand. Phase 11 changed production code only in `972422f7` (T101) and `5743c092` (T102), each together with its tests. U218, U219: red `AssertionError [ERR_ASSERTION]: <anonymous_script>:1` (the guard exited 1 with a raw parse error), then green; replayed here (L3, L4: the bare dispatch fails with the same line). U221: red `refused without waiting out the 30 s lock timeout`; replayed (L1). U222: red `the 25 h old snapshot is removed`; replayed (L2). |
| LIKELY (fork rule) | 69 | the previous 64, plus **A42, A43, A44, U217, U220** | Each passed on its first run, and the cycle log records a killed mutant with its failure line and restore. All five were replayed and killed here: A42 (L5, `Expected values to be strictly equal`), A43 (L6, `feature.json restored`), A44 (L7, `…not ready to land…`), U217 (V4, `the pre-commit hook ran both guards, in order`), U220 (V1, `Expected values to be strictly equal`). |
| LIKELY (base) | 1 | U212 | Unchanged. |
| TEST_AFTER | 0 | — | Finding 5 of T094 is cleared. |
| NOT_APPLICABLE | 3 | U114, U196, U200 (BASELINE) | Characterization; their tests (spec 003 and 005 files) pass. |
| NO_TEST | 0 | — | — |

**Existing tests changed by Phase 11** (range `7466acf1..ffb5a469`, test files and `helpers/git-fixture.mjs`). Every change tightens or is neutral:

- U125, U94, U110, A13, A28, U61, U166 gain assertions (cases, negatives, a control, `assertAllowed`, exact boundaries).
- U177, U178, U207, U208: `\d{4}-\d{2}-\d{2}` becomes exact past dates, on fixtures that merge with a fixed `GIT_AUTHOR_DATE`/`GIT_COMMITTER_DATE` (`merge(…, { date })`).
- U203, U204: `feature()` becomes `mustRun()`. A24: a bare `git()` becomes `assert.doesNotThrow` (same strength, now labelled).
- `git-fixture.test.mjs:71`: the matcher `/Needed a single revision|unknown revision|fatal/` becomes `/Needed a single revision/`.
- Renames: A25 (drops "or unmerged", which A31 covers) and U204 (drops "land and"). No assertion changed. U204's rename does remove the only row that claimed `land` writes the local, not the UTC, date (Finding 9), but the test never asserted it.

**`tasks.md` against the test list.** Every `[Uxx]`/`[Axx]` marker names a listed behavior, and no ticked task covers a non-DONE behavior. T095–T106 are ticked, and their proofs were replayed (R1–R10, L1–L8). One overstatement: T101's note says "The code now matches `contracts/guard.md:5`". The tests pin fail-closed only for unparseable stdin, and two mutants show the rest of the clause is unpinned (Finding 5).

**Open earlier audit tasks.** T063 (Phase 7), T082 (Phase 9) and T094 (Phase 10) are unticked and sit under pre-merge headings, so `land`'s gate lists them as open pre-merge tasks, correctly now that U125 pins the gate. Their condition, a PASS or PASS_WITH_GAPS report, is the same as T107's. The owner ticks all four when an audit passes.

## Findings

Severity rule used here, as in the earlier audits: a survivor inside a `DONE` behavior is HIGH when it breaks the row's claim or the FR it traces, with consequences. Survivors that fail safe or only change display are MED or LOW.

| # | Severity | Finding | Evidence |
|---|----------|---------|----------|
| 1 | HIGH (surviving mutant in DONE U170) | U170's fixture puts the landed feature in **both** checkouts and has no checkout holding another feature. **F7**, ``if (held === `specs/${id}`) clearActive(path);`` → `if (held) clearActive(path);`, passes all 66 acceptance tests. Under it, `land` releases every parallel session's hold in the clone. That breaks FR-014 (a hold ends only through its own release or landing) and FR-025. U170 should add a third checkout holding another feature (for example `specs/009-f9`) whose `feature.json` must be byte-identical after `land`. | `feature-cli.acceptance.test.mjs:609-617`; `bin/feature.mjs:264` |
| 2 | HIGH (surviving mutant in DONE A31) | A31 says abandon "releases the feature", and FR-030 says "in every checkout where it is active". **AB**, `releaseEverywhere(main, id);` → `clearActive(main);`, passes all 66 acceptance tests. It clears the fork-main checkout's hold whatever feature holds it, and leaves the abandoned feature's holders in other worktrees. No abandon test has a second checkout holding the feature, or a fork-main checkout held by another feature that is checked afterwards. A31, or a new row, should have both and assert both outcomes. | `feature-cli.acceptance.test.mjs:849-870`; `bin/feature.mjs:196` |
| 3 | HIGH (surviving mutant in DONE A31; data loss in the path) | spec.md:256 says "Abandon: Status commit only", and FR-030 says it MUST commit the Status. A31 checks only that the Status line matches `Abandoned \d{4}-\d{2}-\d{2}`. **F6** writes `# <id>\n\n**Status**: Abandoned …` over an existing `spec.md` (the `if (specText)` branch), which drops the whole specification from `main`. It passes all 66 tests. A31 should assert that the committed `spec.md` equals the previous one with only the Status line changed (for example, `git diff main~1 main -- spec.md` shows exactly one changed line). | `feature-cli.acceptance.test.mjs:862`; `bin/feature.mjs:190` |
| 4 | HIGH (surviving mutants in DONE U220/U221) | U220's row: "a lock older than 10 minutes whose pid is still alive is not reported stale". The report happens in `acquireLock()`, which no test exercises with a live pid, and U44, U45 and U220 all stub `isAlive`. **S3**, `if (lockIsStale(dir)) {` → `if (lockIsStale(dir, { isAlive: () => false })) {`, and **S3b**, `pidAlive()` always `false`, both pass all `feature-git` and acceptance tests. Under either one, a `new` that meets a live session's lock older than 10 minutes tells the owner it "looks stale" and to `rm -r` it. Doing so allows two concurrent reservations, which breaks FR-002. Add tests that use the real `pidAlive`: `lockIsStale()` with an old lock owned by `process.pid` is false, and with an exited pid is true. Also add an `acquireLock(dir, { timeoutMs: 300 })` call on an old lock owned by `process.pid` that throws `lock is held by` and does not mention `stale`. | `feature-git.test.mjs:111-116`; `lib/feature-git.mjs:78, 98-110` |
| 5 | MED (untested contract clause; one fails open) | `contracts/guard.md:5` ("Every mode fails closed") is pinned for `--bash-pre` and `--bash-post` only on unparseable stdin. **S4**, denying only on `SyntaxError`, passes all 35 guard acceptance tests. **S4b**, `const held = holder(root)` wrapped in `try {} catch {}`, passes too. Under it, a checkout whose `.specify/feature.json` is corrupt *allows* a direct shell write of it (fails open). Add a case with `.specify/feature.json` = `{broken` that expects a deny from `--bash-pre` and a block from `--bash-post`. | `feature-guard.acceptance.test.mjs:380-394`; `bin/feature-guard.mjs:60, 144, 153` |
| 6 | MED (new code, concurrency untested; contract gap) | Since T102, every agent Bash call in any session prunes the clone-wide `snapshots/` directory, and `bashPreGuarded` turns any error into a deny. A stress run in a temp directory against the real `lib/feature-state.mjs` showed two races. Three simultaneous `pruneSnapshots()` calls on old snapshots: two threw `ENOENT` (`rmSync` without `force`, and the `readFileSync` of a file another prune removed). A prune also removed a new session's empty directory between `writeSnapshot`'s `mkdirSync` and its write, so the write failed with `ENOENT`. By reading the code: one corrupt snapshot file makes `JSON.parse` throw in every prune, which denies every Bash command in every session of the clone, without naming the file. Also, `data-model.md:82` says snapshots are "read and deleted by `--bash-post`", but `bashPost()` never deletes them, so each pre-hook rescans up to 24 h of them (about 13 ms per 1,000 here). The owner decides: make pruning tolerant (skip `ENOENT` and unparsable files, `force: true`, and never remove another session's directory), or amend the data model. Either way, add a test with parallel `--bash-pre` runs over old snapshots, every one of which must allow. | `lib/feature-state.mjs:103-113`; `bin/feature-guard.mjs:66`; `data-model.md:82` |
| 7 | MED (contract violation the test accepts) | `acquireLock()` throws a plain `Error`. `feature.mjs` re-throws anything that is not a `Refusal`, `Partial` or `UsageError`, so the stale-lock refusal (and the older lock-timeout one) prints a Node stack trace with exit 1, not `feature: refused: …` (`contracts/feature-cli.md:8`). U221 matches its message anywhere in stderr, so it passes. U221 should assert `/^feature: refused: lock is held by/m` and no stack-trace (`at …`) lines. | `lib/feature-git.mjs:80, 83`; `bin/feature.mjs:463-475`; `feature-cli.acceptance.test.mjs:404-416` |
| 8 | MED (surviving mutant in DONE U181, display only) | U181's row says `list` prints "the checkouts holding it", plural, and parallel holders are the case this feature is about. Its fixture has one holder. **L1**, `held.join(', ')` → `held[0]`, passes. Add a second holding checkout. | `feature-cli.acceptance.test.mjs` U181; `bin/feature.mjs:351` |
| 9 | MED (untested requirement; time-dependent) | `land` must write the local calendar date (the `today()` comment, and the status contract). U203 and A30 run in the host's zone, and since T106 no row claims the local date for `land`. **S1**, `date: new Date().toISOString().slice(0, 10)` at the fork-lane Status, passes whenever the host's date equals UTC's: at this audit's hour, and on every UTC CI runner. Phase 2 (`bin/feature.mjs:134`) has the same gap. Run U203's and A30's lands under `TZ=Pacific/Kiritimati` and `TZ=Pacific/Pago_Pago`, as U204 does. | `feature-cli.acceptance.test.mjs:602-607`; `bin/feature.mjs:117, 134` |
| 10 | MED (contract clause unimplemented and untested) | `contracts/feature-cli.md:79` says `where` prints "the checkout and the lane". The code prints no lane, and **W1** (drop the checkout line) passes U180. Either print the lane and pin both lines, or amend the contract. | `bin/feature.mjs:322-328`; `contracts/feature-cli.md:79` |
| 11 | MED (untested branches of `set`) | **SC**, `set` ignoring `--checkout`, passes every test (only a docs test mentions the flag). **SE**, `holder(root)` → `holder(root, {})` in `set`, passes. Under it, a session held through `SPECIFY_FEATURE_DIRECTORY` (FR-014: held "for its whole life") can `set` another feature into an unheld checkout, and `set` is agent-runnable (U88). Add `set --checkout <other>` and an env-held `set` that must exit 1. | `bin/feature.mjs:68-74` |
| 12 | MED (no unit tests; survivor corrupts the ledger) | `upsertLedger()` and `ledgerRow()` have no unit tests. **UP1**, `text.replace(/\n*$/, '').split('\n')` → `text.split('\n')`, passes. It appends the row after a blank line, which ends the Markdown table in `.fork/staged-prs.md`. U172 reads `.trim().split('\n').at(-1)`, so it can't see the blank line. Add `upsertLedger` units: append to a ledger ending in `\n`, replace a matching row, and leave a non-table line that mentions the spec link alone (UP2, LOW). | `lib/feature-land.mjs:63-70`; `feature-cli.acceptance.test.mjs:753` |
| 13 | MED (untested condition of FR-010's retry) | **F11**, dropping `&& samePr` from `resumableReservation()`, passes. A `new foo --lane staged --pr 601` after a failed `--pr 600` would then resume 600's reservation, with the wrong PR head. Add a rerun with a different `--pr` that must not resume. | `bin/feature.mjs:374` |
| 14 | MED (redundant test) | A24 and A28 build the same `finishedStaged()` fixture through the same two `land` runs. A28 asserts a superset (the ledger is the last commit, and `main~2 == origin/main`, which implies A24's ancestry check). A24 never checks its own row's "added or updated". Make A24 assert the committed ledger row for its spec link, or merge it into A28. | `feature-cli.acceptance.test.mjs:726-745, 784-792` |
| 15 | MED (eager test) | U125 now pins three behaviors: an open pre-merge task, a later pre-merge heading that ends the exemption, and the exact `(post-merge)` marker. The assertions are labelled, so a failure names its case. Split it when next touched. Low priority. | `feature-land.test.mjs:59-69` |
| 16 | LOW | U207 and U208 write their merge dates inline, while U177 names `PR9_DATE`. U221's "dead" pid can be reused by the OS, and its `< 10_000` ms check uses the real clock. `acquireLock` re-reads `owner.json` after `lockIsStale()`, so a lock removed in between gives a raw `ENOENT`. `upsertLedger` appends at the end of the file, but its comment says the end of the table (true for today's ledger). U217's `existsSync(log) ? … : []` is conditional, but both branches reach `deepEqual`, so it is not vacuous. | as named |

**Rejected or downgraded after re-opening.**

- **F8** (`branch -d` → `-D` in `cleanUp`) is an equivalent mutant: the `merge-base --is-ancestor` check just above it guarantees the branch is merged.
- **F15** (an allow on any `--bash-pre` error) was malformed: the replacement broke the file's syntax and killed 34 tests for the wrong reason. It is discarded, and S4 tests the same intent.
- The subagent's partial-read race (a snapshot read mid-write): not reproduced in 3,000 prune calls against two writers. Kept in Finding 6 only as the corrupt-file case, which follows from the code.

## Mutation results

There is no mutation tool, so these are deliberate mutants. Each was one exact-match replacement, refused unless the target appears exactly once, and run through `node .fork/ci/bin/tdd.mjs single` or `file`. Each was restored with `git checkout`, and `git diff --quiet` was checked after each one. After all of them, the suite was run twice: 468 of 468 both times, tree clean.

**Replays of the T094 survivors and P6 (must now be killed):**

| Mutant | Behaviors | Survived | Decisive line |
|--------|-----------|----------|---------------|
| R1 V7 sticky post-merge heading | U125 | No | `a later pre-merge section` |
| R2 V8 `(post-merge)` loosened | U125 | No | `a task that only mentions post-merge` |
| R3 V4 tool commits `--no-verify` | U217 | No | `the pre-commit hook ran both guards, in order` |
| R4 V6 backfill date = today | U177, U178, U207, U208 | No | 4 failed; `…"Landed 2026-11-24 via fork PR #9"…` |
| R5 I5 phase 2 `--no-ff` | A28 | No | `phase 2 adds no merge commit` |
| R6 V1 stale ignores pid liveness | U220 | No | `Expected values to be strictly equal` |
| R7 V2 grant TTL 59.5 s | U61 | No | `1 ms before expiry` |
| R8 V3 grant expiry `>=` | U61 | No | `at the expiry instant` |
| R9 V5 `ACTIVE` without boundary | U94 | No | `x.specify/` |
| R10 P6 `--hook` exits 1 at load | A13 | No | `specs/009-f9/tasks.md: exit 1: mutant` |

**Replays of the mutants recorded by Phase 11:**

| Mutant | Behaviors | Survived | Decisive line |
|--------|-----------|----------|---------------|
| L1 stale check off in `acquireLock` | U221 | No | `refused without waiting out the 30 s lock timeout` |
| L2 `pruneSnapshots` call removed | U222 | No | `the 25 h old snapshot is removed` |
| L3 bare `bashPre()` dispatch | U218 | No | `<anonymous_script>:1 {not json` |
| L4 bare `bashPost()` dispatch | U219 | No | `<anonymous_script>:1 {not json` |
| L5 `--staged` catch exit 0 | A42 | No | `Expected values to be strictly equal` |
| L6 post-hook skips the restore | A43 | No | `feature.json restored` |
| L7 every unstaged edit blocks | A44 | No | `…not ready to land; nothing was changed: modified…` |
| L8 unheld `release` writes feature.json | U166 | No | `no feature.json created` |

**Fresh mutants, chosen by risk and by T094's "lightly sampled" list:**

| Mutant | File | Run | Survived | Judgment |
|--------|------|-----|----------|----------|
| F1 `where` source flipped | `bin/feature.mjs:325` | acceptance file | No | |
| F2 `list` drops holders | `bin/feature.mjs:351` | acceptance file | No | |
| F3 `list` lane constant | `bin/feature.mjs:349` | acceptance file | No | |
| F4 `set` ignores the refusal | `bin/feature.mjs:71` | acceptance, guard acceptance | No (U169) | |
| F5 `abandon` allows a landed feature | `bin/feature.mjs:185` | acceptance file | No (U174) | |
| F6 `abandon` replaces the spec body | `bin/feature.mjs:190` | acceptance file | **Yes** | Finding 3 (HIGH) |
| F7 `releaseEverywhere` releases all | `bin/feature.mjs:264` | acceptance file | **Yes** | Finding 1 (HIGH) |
| F8 `branch -d` → `-D` | `bin/feature.mjs:251` | acceptance file | Yes | Equivalent |
| F9 `cleanUp` ancestry against itself | `bin/feature.mjs:245` | acceptance file | No | |
| F10 upsert always appends | `lib/feature-land.mjs:67` | acceptance, `feature-land` | No (acceptance) | No unit catches it (Finding 12) |
| F11 resume ignores the PR | `bin/feature.mjs:374` | acceptance file | **Yes** | Finding 13 (MED) |
| F12 prune removes everything | `lib/feature-state.mjs:110` | guard acceptance, `feature-state` | No | |
| F13 stale bound 10 → 1 min | `lib/feature-git.mjs:91` | `feature-git`, U221 | No (`feature-git`) | |
| F14 stale refusal removes the lock | `lib/feature-git.mjs:79` | U221 | No | |

**Vetting the smell subagent's claimed survivors:**

| Mutant | File | Run | Survived | Judgment |
|--------|------|-----|----------|----------|
| S1 fork-lane `land` date = UTC | `bin/feature.mjs:117` | acceptance file | **Yes** | Finding 9 (MED) |
| S3 `acquireLock` treats any old lock as stale | `lib/feature-git.mjs:78` | `feature-git`, acceptance | **Yes** | Finding 4 (HIGH) |
| S3b `pidAlive` always false | `lib/feature-git.mjs:107` | `feature-git`, acceptance | **Yes** | Finding 4 (HIGH) |
| S4 `--bash-pre` denies only `SyntaxError` | `bin/feature-guard.mjs:144` | guard acceptance | **Yes** | Finding 5 (MED) |
| S4b `--bash-pre` swallows a holder error | `bin/feature-guard.mjs:60` | guard acceptance, `feature-guard` | **Yes** | Finding 5 (MED, fails open) |
| W1 `where` drops the checkout line | `bin/feature.mjs:327` | acceptance file | **Yes** | Finding 10 (MED) |
| L1 `list` shows the first holder only | `bin/feature.mjs:351` | acceptance file | **Yes** | Finding 8 (MED) |
| SC `set` ignores `--checkout` | `bin/feature.mjs:69` | acceptance, `feature-docs` | **Yes** | Finding 11 (MED) |
| SE `set` ignores an env holder | `bin/feature.mjs:70` | acceptance file | **Yes** | Finding 11 (MED) |
| AB `abandon` releases fork-main only | `bin/feature.mjs:196` | acceptance file | **Yes** | Finding 2 (HIGH) |
| UP1 upsert keeps trailing newlines | `lib/feature-land.mjs:65` | acceptance, `feature-land` | **Yes** | Finding 12 (MED) |
| UP2 upsert matches a non-table line | `lib/feature-land.mjs:66` | acceptance, `feature-land` | **Yes** | Finding 12 (LOW) |
| X1 the ledger is not upserted (row never written) | `bin/feature.mjs:140` | A24 alone, then the acceptance file | A24 alone: yes; file: no (2 failed, U172 among them) | Finding 14 (A24 doesn't check its own row) |

The totals: 45 valid mutants (plus the discarded F15), 29 killed and 16 survived. 5 of the survivors are inside DONE behaviors and break their claim (HIGH, 4 findings), 9 are MED, 1 is LOW and 1 is equivalent. The fork-rule sample: 5 of the 69 first-run behaviors were replayed this time (A42, A43, A44, U217, U220), on top of the 12 replayed by earlier audits. This is a risk sample, not an exhaustive run.

**Concurrency evidence (Finding 6).** This ran outside the tree, in temp directories, and imported the real `lib/feature-state.mjs`:

- two writers made 20,000 `writeSnapshot()` calls each against one pruner making 3,000 calls: both writers died with `ENOENT` on their first snapshot file;
- three simultaneous `pruneSnapshots()` calls over 3,000 snapshots 25 h old: two threw `ENOENT`;
- timing of one prune: 100 young snapshots 2.0 ms, 1,000 12.9 ms, 5,000 65.3 ms.

## Traceability

| Criterion | Tests | End to end |
|-----------|-------|------------|
| US1-AS1 to AS9 | A1–A9 (plus U1–U68, U153–U163, U217, U220, U221) | Yes: `feature.mjs` spawned in fixture repos |
| US2-AS1 to AS12 | A10–A21, A42, A43 (plus U69–U113, U205, U214, U218, U219, U222) | Yes: the real `feature-guard.mjs` modes and `pre-commit`. The shell modes' fail-closed is pinned only for unparseable stdin (Finding 5). |
| US3-AS1 to AS14 | A22–A35, A44 (plus U114–U181, U201–U210, U212, U213) | Yes. US3-AS10 (abandon, A31) pins neither release-everywhere nor Status-only (Findings 2, 3). The landing release (U170) has no negative control (Finding 1). |
| US4-AS1 to AS4 | A36–A39 (plus U182–U199) | Yes: the docs themselves |
| SC-002 | A40 | Yes. The stale path's liveness check is unpinned (Finding 4). |
| SC-004 | A41, U217 | Yes. U217 now pins the hook's part in tool commits. |
| SC-003 | the A10–A21 aggregate | Yes, by composition |
| SC-001, SC-005, SC-006 | none (manual: quickstart §2, dogfood T067, a cold read) | No: out of scope by the test list |

**Mechanical check.** Each `test` cell was run with the TAP reporter and its name matched exactly:

- all 266 rows name a test that exists in the named file and passed;
- the three BASELINE rows use `.fork/ci`-relative paths, and their tests pass when run from there;
- U79 and U162 share another row's test, and the list says so.

No feature test is untraced. The unnumbered tests in `git-fixture.test.mjs` and `self-test-needed.test.mjs` are helper tests from spec 003.

**FR coverage.**

- 31 of 32 FRs trace to a test (FR-029 is an owner act).
- FR-027 is a text pin (accepted, T080).
- FR-030 (abandon) and FR-025/FR-014 (release) are covered but under-pinned (Findings 1–3).
- FR-002 (the lock) is under-pinned on the stale path (Finding 4).

## What was not audited

- **Live sessions.** Hook behavior inside real Claude Code sessions was checked once by the owner (T062), not by these tests. The pruning races (Finding 6) were shown on the library, not through two live sessions.
- **SC-005, the dogfood run.** Not done yet (T067).
- **Mutation.** 45 deliberate mutants, not a tool run. There is no mutation score and no coverage tool. This sample favors the release and cleanup side and the CLI commands earlier audits skipped. Not sampled: `check-status` beyond I9, `new`'s name refusals (U157–U159), the staged lane's PR fetch, and `feature-model.mjs`'s derivations, beyond what the earlier audits ran.
- **Red replay.** Not repeated for the 189 carried-over `PROVEN` behaviors, since their history is unchanged. Of the 69 fork-rule `LIKELY` behaviors, 5 were replayed here and 12 by earlier audits. The rest rest on the log.
- **The flake noted in the T097 cycle entry** (one unnamed `fail=1` suite run) did not recur in 3 suite runs and about 40 file-level runs here. It is unidentified, not disproved.
- **Performance.** Wall time only: 29–32 s through the adapter, against 51.9 s at the last audit, on a less loaded host. A40 still runs 20 processes against a 30 s lock timeout.
- **Platforms.** macOS (Darwin 24.6, Node 26.13) only; CI runs Ubuntu, where Finding 9's mutant always survives.
- **Out of scope.** Upstream code, other features' tests beyond the BASELINE rows, and the `.planning/` layer.
