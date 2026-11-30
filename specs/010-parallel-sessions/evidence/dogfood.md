# Evidence: dogfood run (T067, SC-005)

- **Date**: 2026-11-29
- **Base**: `main` = `origin/main` = `3aa3fcaa` (clean, 0 ahead / 0 behind)
- **Features**: two small fork-lane fixes in `.fork/ci`, run as parallel sessions
  - A `worktree-failure-message`: `new` says `code worktree failed` even when the spec worktree failed (`bin/feature.mjs:44`)
  - B `land-fetch-failure-message`: `land` says `merge the fork PR` when the cause is a failed fetch (`lib/feature-land.mjs:17`)
- **SC-005 question**: was any manual repair of the active feature, numbering, staging area or tracker pin needed?

## Log

| # | Step | What happened | Manual repair? |
|---|------|---------------|----------------|
| 1 | Reserve both, started together from the main checkout (`new … --lane fork` ×2 with `&`, then `wait`) | B → `011-land-fetch-failure-message` (`8329a7f6`), A → `012-worktree-failure-message` (`a16a1e77`). One commit, one path (`reservation.json`) each; main checkout still clean; both worktrees created on `fork/spec-NNN-*`. Number order follows lock order, not launch order. | None |
| 3 | Sessions run in parallel | 011 session finished: 15 commits on `fork/spec-011-…`, tree clean, 512/512, verdict `PASS_WITH_GAPS` (3 LOW fixed as T010-T012), only T008 (post-merge land) open. specify → plan → tasks → tdd-plan → tdd-run with no repair to active feature, numbering, staging or tracker pin; the adapter resolved 011 from the worktree's `feature.json`. Its notes: (a) the Bash guard's text match refused a heredoc *writing* tasks.md because the text named the owner-only land subcommand (false positive; the Write tool worked); (b) spec 010's U245 had pinned the misleading message, so the fix changed a 010 test; (c) its auditor said remediation tasks don't block land, which is wrong (any open non-post-merge task does). 012 still running. | None (011 session) |
| 4 | **Guard bug: post-hook overwrote 011's active feature** | The coordinating session (cwd = main checkout, held by 009) ran one read-only Bash command that began `cd …/spec-011-…; git status …`. `--bash-pre` snapshotted the main checkout's `feature.json` (009); the command moved the cwd; `--bash-post` compared the snapshot against the **new** cwd's file (011), called it a change, and "restored" it: 011's worktree `feature.json` now reads `specs/009-stage-pr-513-mcp-auth-401`. Message: `the command changed the active feature of a checkout held by 009-…; it was restored`. Nothing in the command wrote any file. The harness then kept the session's cwd in the 011 worktree. | **Yes**: owner rewrote 011's `feature.json` by hand (fixed by spec 013, A1/A2) |
| 5 | Land 011 (owner, real terminal, from the main checkout) | Output `main is 19 commits ahead of origin/main; nothing was pushed`. Reflog: merge `e017bbd1` (`merge fork/spec-011-…`, ort), Status commit `b04e0dad` `[fork] Spec 011: Status Landed 2026-11-30 via e017bbd1`; spec.md line 7 reads `Landed 2026-11-30 via e017bbd1`; worktree and `fork/spec-011-…` branch gone; 19 ahead = 2 reservations + 15 feature commits + merge + Status. 012 branch untouched (`09f2c498`). | None |
| 6 | **Guard fails closed when the session's cwd was removed** | The coordinating session's cwd had been left in the 011 worktree (step 4). `land` removed that worktree, so `--bash-pre` runs `git -C <missing dir> rev-parse --show-toplevel`, fails, and refuses every Bash command (`fatal: cannot change to '…/spec-011-…': No such file or directory`). Read-only file tools still worked. Fail-closed is by design, but a landed worktree that a live session sits in leaves that session with no shell. | **Yes**: session restarted from the main checkout (fixed by spec 013, A5-A8) |
| 7 | First land of 012 (owner) | Refused, nothing changed: `012-worktree-failure-message is not ready to land … open pre-merge task T003`. T003 is a characterization task (A3, `BASELINE`); its test exists (U161 extended with the `S012-A3` assertion, `feature-cli.acceptance.test.mjs:349`) and the audit credited it, but `/speckit-tdd-run` never ticks a `BASELINE` task (012 audit Finding 6, LOW). The gate worked as designed; the gap is in the TDD loop's tick rule. | Box ticked in the 012 session (not a repair of active feature, numbering, staging or tracker pin) |
| 8 | Land 012 (owner, after the 012 session ticked T003 in `fd30ef63`) | Merge `2ad37188` `[fork] Merge fork/spec-012-worktree-failure-message (land spec 012)`, parents `b04e0dad` (011's Status commit) + `fd30ef63`: the second land merged onto a `main` that already held the first landing, with no conflict and no manual rebase. Status `afb652c8` `Landed 2026-11-30 via 2ad37188`; no open task; worktree and branch gone; main checkout clean, still held by 009. Combined `main`: suite 515/515, `feature.mjs check-status` exit 0. main 37 ahead of origin, not pushed. | None |
| 2 | Start this record | Could not write it to `specs/010-parallel-sessions/evidence/` on `main`: the main checkout is held by 009 and 010 has no worktree after landing (fork issue #39). Drafted in the session scratchpad instead. | Workaround (#39) |

Rows are in the order things happened; step 2 is listed last because it was written first.

## Manual repairs

| Step | Area | Repair | Caused by |
|------|------|--------|-----------|
| 4 | **Active feature** | Owner rewrote 011's worktree `feature.json` by hand (it had been overwritten with 009) | Guard bug: `bashPost` (`.fork/ci/bin/feature-guard.mjs`) resolves the checkout from the cwd *after* the command instead of `snap.checkout`, so a command that `cd`s from one held checkout into another copies the first's active feature over the second's |
| 6 | Session shell | Coordinating session restarted from the main checkout | Guard fails closed when the session's cwd is a worktree that `land` removed (`git -C <missing dir>` in `--bash-pre`) |
| 2 | Evidence location | This record was drafted outside the repo and committed by the owner | Fork issue #39: no allowed home for post-land bookkeeping on `main` |

Not repairs, but friction worth noting: the Bash guard's text match refused a heredoc that only mentioned an owner-only subcommand (step 3); `/speckit-tdd-run` never ticks a `BASELINE` (characterization) task, so `land` refused 012 until T003 was ticked by hand (step 7).

Numbering, staging area and tracker pin needed no repair. Both sessions (011, 012) ran specify → plan → tasks → TDD → audit in parallel with no repair of their own.

## Verdict

**SC-005: NOT MET as written** (one manual repair of an active feature, step 4). The parallel-session design held where it was exercised: concurrent reservations got distinct numbers, each session stayed in its own feature, the land gate refused an unfinished feature and changed nothing, and the second land merged cleanly onto a `main` that already held the first. The failure is in the shell guard's post-hook, triggered by the session coordinating the run rather than by either feature session; the two guard bugs (steps 4, 6) should be fixed and the run's step 4 scenario added as a test before SC-005 is claimed.

## Rerun (2026-11-30): 013 + 014

The first run's verdict left T067 open. The rerun runs two more fork-lane features as parallel sessions: 013 `guard-cwd-fixes` (fixes steps 4 and 6) and 014 `tdd-run-ticks-baseline` (fixes the step 7 friction). The coordinating session only used `git -C` and never changed directory into a feature worktree.

| # | Step | What happened | Manual repair? |
|---|------|---------------|----------------|
| R1 | Reserve | 013 reserved alone after the first run's push (`4aca9b0c`); 014 reserved later (`2cc2822f`). Each one commit, one path; main checkout clean. Not concurrent this time (concurrency was shown in step 1). | None |
| R2 | 013 session | 16 commits; `PASS_WITH_GAPS` (8 behaviors, 0 test-after, 0 high smells), gaps fixed as T013-T015. The session marked its dogfood-record pointer task T011 `(post-merge)` up front, since spec 010's folder is not writable from its checkout (#39). | None |
| R3 | Land 013 (owner) | Merge `58c0f5e5` `[fork] Merge fork/spec-013-guard-cwd-fixes (land spec 013)` onto 014's reservation commit, Status `10b2760a` `Landed 2026-11-30 via 58c0f5e5`; worktree and branch gone; 014's worktree and branch untouched; main checkout clean, still held by 009. Combined `main` suite 523/523, `check-status` exit 0. | None |
| R4 | Suite from the main checkout after the land | `SPECIFY_FEATURE_DIRECTORY=specs/013-… tdd.mjs suite` stops with `worktree not found` because the adapter reads the `**Worktree**:` line in 013's `plan.md`, and land removed that worktree. Run through 012 instead: its plan says `**Worktree**: none (…)`, so the adapter uses the main checkout. The two plans phrase the same fact differently. Friction, not a repair. | None |
| R5 | 014 session reports "ready to land" | Not ready: `tdd/verification.md` says `verdict: FAIL` (round 1 at `3dc21f88`, 2 HIGH: surviving mutants in A1). Remediation T010-T013 is done and ticked (`b56d29fc`; the pinning test passes 3/3), but no re-audit has replaced the FAIL verdict, so the land gate would refuse. Not run; sent back for a fresh-session re-audit. The gate did its job; the session misread "remediation done" as "ready". | None |
| R6 | 014 re-audit | Round 2 found more mutants (fixed as T014-T015, M8-M12 killed); a "quick" round 3 gave `PASS_WITH_GAPS` in the same commit as that remediation (`fb75aba0`, `verified_at: b56d29fc` plus the uncommitted tree); owner waived LOW T016-T017 (`e368feb7`). No open task, tree clean, pinning test 3/3. | None |
| R7 | Land 014 (owner) | Merge `6c533abd` `[fork] Merge fork/spec-014-tdd-run-ticks-baseline (land spec 014)` onto 013's Status commit `10b2760a`, with no conflict and no rebase; Status `3e82a091` `Landed 2026-11-30 via 6c533abd`; no open task; worktree and branch gone; main checkout clean, still held by 009. Combined `main` suite 526/526, `check-status` exit 0. The installed `.claude/skills/speckit-tdd-run/SKILL.md` now ticks a `BASELINE` task with a recorded killed mutant. main 34 ahead of origin, not pushed. | None |

### Rerun verdict

**SC-005: MET.** Two real sessions (013, 014) ran in parallel, each in its own worktree, and both landed in turn: the second onto a `main` that already held the first landing. No manual repair of the active feature, numbering, staging area or tracker pin was needed. The two first-run guard bugs are fixed by spec 013, and the step 7 friction by spec 014. Remaining friction, none of it a repair: post-land bookkeeping still needs an owner commit with `--no-verify` (fork issue #39), and the TDD adapter cannot run a landed spec whose plan names its removed worktree (R4).
