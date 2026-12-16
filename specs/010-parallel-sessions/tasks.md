---

description: "Tasks for spec 010: safe parallel sessions"
---

# Tasks: Safe parallel sessions (one feature per worktree)

**Input**: Design documents from `specs/010-parallel-sessions/`: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: MANDATORY (constitution Principle IV). Fork lane: red-green-refactor, with each red recorded in `tdd/cycle-log.md`. Docs and wiring changes are covered by docs tests (`feature-docs.test.mjs`) that read the files.

**TDD loop**:

- **Markers**: after `/speckit-tasks`, the `after_tasks` hook (`tdd.plan`) adds the `[U#]`/`[A#]` markers, reorders test tasks first, and writes `tdd/test-list.md`.
- **Implement**: `/speckit-implement` drives every marked behavior through the loop and ticks the marked tasks itself. **Never tick a marked task by hand.**

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1–US4 from spec.md

## Path Conventions

- `<ROOT>` = `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions`, the plan's Worktree (fork feature done in place in its spec worktree). Every path below is written with that absolute root.
- The contribution folder is `<ROOT>/.fork/ci`. Wiring and docs files outside it are listed in plan.md Project Structure.
- **Never edit the fork-`main` checkout** (`/Users/mfelker/Projects/ob1`) during implementation. Its only changes are the owner's Phase 8 commands.

---

## Phase 1: Setup

**Purpose**: a green baseline and shared test scaffolding

- [X] T001 Record the baseline in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/specs/010-parallel-sessions/tdd/cycle-log.md` (header only):
  - `node --test /Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/` is green, with the test count;
  - `git -C /Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions config core.hooksPath` prints `.fork/githooks`;
  - `node /Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/bin/tdd.mjs where` shows lane `fork` and folder `.fork/ci`.
- [X] T002 [P] Extend the git fixture helpers in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/helpers/git-fixture.mjs` with:
  - a bare `origin` remote plus `push`/`fetch` helpers;
  - `worktreeAdd(repo, path, branch, base)`;
  - local stand-ins for `refs/remotes/upstream/main` and `refs/pull/<N>/head` (fetchable from a second bare repository playing upstream).

  Add helper tests to `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/git-fixture.test.mjs`.
- [X] T003 [P] Refactor: export the verification-verdict reader from `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/lib/tdd-status.mjs`, with no behavior change. `tdd-status.test.mjs` stays green, and it becomes reusable by landing (research R10).
- [X] T004 [P] Add 010's reservation record `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/specs/010-parallel-sessions/reservation.json` with lane `fork` (data-model.md Reservation record: `number`, `name`, `lane`, `specBranch`, `codeBranch`, `reserved`).

---

## Phase 2: Foundational (pure model and I/O helpers)

**Purpose**: the modules every story uses. **No story work starts before this checkpoint.**

### Tests (write first, confirm they fail)

- [X] T005 [P] [U1] [U2] [U3] [U4] [U5] [U6] [U7] [U8] [U9] [U10] [U11] [U12] [U13] [U14] [U15] [U16] [U17] [U18] [U19] [U20] [U21] [U22] [U23] [U24] [U25] [U26] [U27] [U28] [U29] [U30] [U31] [U32] [U33] [U34] [U35] Unit tests in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-model.test.mjs`, covering every Feature field in data-model.md:
  - name validation (Feature.name);
  - `id` derivation, including the staged form (Feature.id);
  - lane enum and the `pr` rule (Feature.lane, Feature.pr; Reservation record validation);
  - branch and worktree derivation for all three lanes (Feature.specBranch, Feature.codeBranch, Feature.specWorktree, Feature.codeWorktree);
  - the next number from a list of spec folder names (Feature.number: 3 digits, never reused);
  - Status parse and format for the four values and rejected variants such as `Implemented` and `Draft (note)` (Feature.status; contracts/status.md Valid values).
- [X] T006 [P] [U36] [U37] [U38] [U39] [U40] [U41] [U42] [U43] [U44] [U45] [U46] [U47] [U48] [U49] [U50] [U51] Git-fixture tests in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-git.test.mjs`:
  - **Fork-`main` checkout**: found from any worktree, with an error when none has `main`.
  - **Operation in progress**: detected for a merge, a rebase or a cherry-pick.
  - **Lock** (data-model.md Lock.owner.json): acquire, release, a second acquire waits and times out, and a stale lock is reported but never removed.
  - **Path-limited commit**: commits exactly the given paths and leaves unrelated staged and unstaged changes unchanged (research R5; VP-007).
  - **History reads**: merge subjects reachable from `HEAD`, and the ahead/behind counts against `origin/main`.
- [X] T007 [P] [U52] [U53] [U54] [U55] [U56] [U57] [U58] [U59] [U60] [U61] [U62] [U63] [U64] [U65] [U66] [U67] [U68] Unit and fixture tests in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-state.test.mjs`:
  - **Holder resolution**: env, then `feature.json`, then none (data-model.md Active feature; research R7).
  - **Active feature**: read, write and remove `feature.json`.
  - **Reservation record**: read and write (Reservation record.*).
  - **Commit grant** (Commit grant.checkout, .paths, .expires): create, validate (expired, wrong checkout) and delete.
  - **Shell snapshot**: write, read by `session_id` and `tool_use_id`, newest-for-session fallback, and pruning past 24 h (Shell snapshot.*; research R3).

### Implementation

- [X] T008 [P] [U1] [U2] [U3] [U4] [U5] [U6] [U7] [U8] [U9] [U10] [U11] [U12] [U13] [U14] [U15] [U16] [U17] [U18] [U19] [U20] [U21] [U22] [U23] [U24] [U25] [U26] [U27] [U28] [U29] [U30] [U31] [U32] [U33] [U34] [U35] Implement `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/lib/feature-model.mjs` (pure) until T005 passes.
- [X] T009 [P] [U36] [U37] [U38] [U39] [U40] [U41] [U42] [U43] [U44] [U45] [U46] [U47] [U48] [U49] [U50] [U51] Implement `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/lib/feature-git.mjs` until T006 passes.
- [X] T010 [P] [U52] [U53] [U54] [U55] [U56] [U57] [U58] [U59] [U60] [U61] [U62] [U63] [U64] [U65] [U66] [U67] [U68] Implement `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/lib/feature-state.mjs` until T007 passes.

**Checkpoint**: the foundation is green.

---

## Phase 3: User Story 1: start a new feature with one command (Priority: P1) 🎯 MVP

**Goal**: `feature.mjs new` reserves a number, creates the worktrees for the lane, sets the active feature and prints the start line (FR-001 to FR-010).

**Independent Test**: quickstart §2–§4 in a scratch clone. The number is unique, the worktrees and bases are right, the active feature is set, other sessions are unchanged, and specify fills the reserved folder.

### Tests for User Story 1 (write first, confirm they fail)

- [X] T011 [P] [US1] [U153] [U154] [U155] [U156] CLI usage tests in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-cli.acceptance.test.mjs`. An unknown subcommand, a missing `--lane`, `--pr` without `staged` and `staged` without `--pr` all exit `2` with usage (contracts/feature-cli.md Common rules).
- [X] T012 [P] [US1] [A1] [A6] [A7] [U162] [U163] Acceptance tests for `new --lane fork` in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-cli.acceptance.test.mjs`:
  - US1 scenario 1: reserves 011, one commit with only `reservation.json`, the worktree on `fork/spec-011-foo-bar` from `main`, its `feature.json`, and no code worktree;
  - scenario 6: other worktrees' active feature and files are unchanged;
  - scenario 7: unrelated staged and unstaged changes in the fork-`main` checkout are untouched;
  - FR-008: the printed id, the absolute paths and the `cd … && claude` line.
- [X] T013 [P] [US1] [A2] [A3] [A9] Acceptance tests for `new --lane upstream` and `--lane staged --pr <N>` in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-cli.acceptance.test.mjs`:
  - scenario 2: the code worktree on `contrib/mfelker/<name>` from `upstream/main` with no upstream tracking;
  - scenario 3: the `specs/NNN-stage-pr-<N>-<name>` folder, and `stage/pr-<N>-<name>` at the PR head with the author's commits unchanged;
  - scenario 9: refused when `upstream/main` is ahead of `main`, reporting the count and the sync procedure, with nothing reserved.
- [X] T014 [P] [US1] [A8] [U157] [U158] [U159] [U160] [U161] Acceptance tests for the refusals and the retry in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-cli.acceptance.test.mjs`:
  - scenario 8: the fork-`main` checkout mid-merge;
  - FR-010: an invalid name, and a name used by a folder, a branch or a worktree;
  - staged PR head not fetchable;
  - FR-010 partial failure: the code worktree fails, exit `3`, and a rerun finishes with the same number;
  - in every refusal, nothing is reserved.
- [X] T015 [P] [US1] [A4] [A40] Concurrency acceptance test in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-cli.acceptance.test.mjs`. 20 `new` processes started together on one fixture clone all get distinct numbers, and no folder or branch uses another's number (US1 scenario 4; SC-002).
- [X] T016 [P] [US1] [A5] [U182] Docs test in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-docs.test.mjs`. `.claude/skills/speckit-specify/SKILL.md` step 3 contains the reserved-folder rule: an active feature naming a folder that holds only `reservation.json` is used as-is, with no new number (FR-009; research R14).

### Implementation for User Story 1

- [X] T017 [US1] [U153] [U154] [U155] [U156] Add the `feature` argument spec (subcommands, options, usage, exit `2`) to `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/lib/args.mjs`, and create `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/bin/feature.mjs` with the dispatcher, until T011 passes.
- [X] T018 [US1] [A1] [A2] [A3] [A4] [A6] [A7] [A8] [A9] [A40] [U157] [U158] [U159] [U160] [U161] [U162] [U163] Implement `new` in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/bin/feature.mjs`:
  - validation and refusals;
  - the reservation under the lock with a path-limited commit;
  - the spec worktree and its `feature.json`;
  - lane code worktrees;
  - printed output;
  - retry after a partial failure.

  Done when T012–T015 pass. It uses `Feature.*` and `Reservation record.*` from data-model.md through `feature-model.mjs`.
- [X] T019 [US1] [A5] [U182] Add the reserved-folder rule to step 3 of `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.claude/skills/speckit-specify/SKILL.md`, as one paragraph before the numbering rules, until T016 passes.
- [X] T020 [P] [US1] [U180] [U181] Tests, then implementation, of `where` and `list` in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-cli.acceptance.test.mjs` and `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/bin/feature.mjs`:
  - `where` prints the holder and its source (`env`, `feature.json` or `none`);
  - `list` prints the features on `main` with Status, lane and the checkouts holding them (contracts/feature-cli.md `where`/`list`).

- [X] T069 [US1] [A1] [A2] [A3] [A4] [A5] [A6] [A7] [A8] [A9] [A40] Outer loop green: every acceptance test for US1 passes through its real entry point (`node --test /Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/`). The story isn't complete before this.

**Checkpoint**: US1 works on its own. Quickstart §2–§4 pass in a scratch clone.

---

## Phase 4: User Story 2: a session cannot work on another session's feature (Priority: P2)

**Goal**: the guard refuses changes of active feature and cross-feature spec writes in held checkouts, through file tools, shell commands and commits. Release and set are owner/agent commands. Everything fails closed (FR-011 to FR-016, FR-025).

**Independent Test**: quickstart §5 in a hand-made held worktree. Every row of the table behaves as stated.

### Tests for User Story 2 (write first, confirm they fail)

- [X] T021 [P] [US2] [U69] [U70] [U71] [U72] [U73] [U74] [U75] [U76] [U77] [U78] [U79] [U80] [U81] Decision-table unit tests in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-guard.test.mjs`:
  - every row of contracts/guard.md File mode, for not held and held (US2 scenarios 1–5, 7, 8);
  - reasons name the holder and give the bootstrap command, or the release-then-set steps;
  - no reason suggests the agent release (FR-025);
  - an env holder overrides `feature.json` (scenario 11; data-model.md Active feature).
- [X] T022 [P] [US2] [U82] [U83] [U84] [U85] [U86] [U87] [U88] [U89] [U90] [U91] [U92] [U93] [U94] Shell-classifier unit tests in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-shell.test.mjs`:
  - owner-only commands (`release`, `land`, `abandon`, non-dry-run `backfill-status`) are detected however `feature.mjs` is invoked (relative or absolute path, `node` flags);
  - each write form against `.specify/feature.json` is detected (research R4);
  - read-only uses (`cat`, `jq`, `grep`, `tdd.mjs where`) and `feature.mjs new`/`where`/`list`/`check-status`/`backfill-status --dry-run` are not.
- [X] T023 [P] [US2] [A10] [A11] [A12] [A13] [A15] [A16] [A17] [A18] [A19] [A20] [U95] [U96] [U97] [U98] [U99] [U100] [U101] [U102] [U103] [U104] Hook acceptance tests in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-guard.acceptance.test.mjs`. Hook-shaped JSON on stdin of the real `bin/feature-guard.mjs`:
  - **`--hook`**: allow prints nothing; deny prints PreToolUse deny JSON.
  - **`--bash-pre`**: owner-only commands denied in every checkout (scenario 9); a direct write to `feature.json` denied while held (scenario 10).
  - **`--bash-post`**: an indirect change while held is restored and a message returned (scenario 10); with no snapshot, it reports that it couldn't check (research R3).
  - **Fail closed**: malformed JSON, or an unreadable checkout, gives a deny with `feature-guard failed:` (scenario 6; FR-015).
- [X] T024 [P] [US2] [U105] [U106] [U107] [U108] [U109] [U110] [U111] [U112] [U113] Commit-mode acceptance tests in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-guard.acceptance.test.mjs`. On git fixtures with `core.hooksPath` set to a copy of `.fork/githooks`:
  - a held checkout refuses a commit touching another feature's `specs/` folder and names `--no-verify` (FR-016; VP-002);
  - an unheld checkout passes;
  - a commit through a valid grant passes, and one with an extra staged path is refused (research R6);
  - an expired or other-checkout grant is refused;
  - `pre-commit` runs the Principle V guard before the feature guard, and fails if either fails.
- [X] T025 [P] [US2] [A14] [A18] [U165] [U166] [U167] [U168] [U169] Acceptance tests for `release` and `set` in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-cli.acceptance.test.mjs`:
  - `release` removes `feature.json` and prints `released <id> in <path>`;
  - it says so when the checkout isn't held;
  - it refuses an env-held session (FR-014);
  - `set` works in an unheld checkout and is refused in a held one (scenario 8; contracts/feature-cli.md `release`, `set`).
- [X] T026 [P] [US2] [A21] [A41] [U164] Acceptance test for the tool-commit pass in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-cli.acceptance.test.mjs`. With the guard enabled and the fork-`main` fixture checkout held by 009 with a 007 file staged, `new` commits only its `reservation.json` and leaves the 007 file staged. A plain commit of the 007 file is then refused (US2 scenario 12; FR-016).

### Implementation for User Story 2

- [X] T027 [P] [US2] [U69] [U70] [U71] [U72] [U73] [U74] [U75] [U76] [U77] [U78] [U79] [U80] [U81] Implement `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/lib/feature-guard.mjs` (pure decision table) until T021 passes.
- [X] T028 [P] [US2] [U82] [U83] [U84] [U85] [U86] [U87] [U88] [U89] [U90] [U91] [U92] [U93] [U94] Implement `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/lib/feature-shell.mjs` (pure classifier) until T022 passes.
- [X] T029 [US2] [A10] [A11] [A12] [A13] [A15] [A16] [A17] [A18] [A19] [A20] [U95] [U96] [U97] [U98] [U99] [U100] [U101] [U102] [U103] [U104] [U105] [U106] [U107] [U108] [U109] [U110] [U111] Implement `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/bin/feature-guard.mjs`. The modes are `--hook`, `--bash-pre` (snapshot plus refusals), `--bash-post` (compare, restore, message) and `--staged` (cross-feature refusal and grant check), all failing closed, until T023 and T024 pass. The snapshot and grant formats follow data-model.md `Shell snapshot.*` and `Commit grant.*`.
- [X] T030 [US2] [U112] [U113] Chain the feature guard after the Principle V guard in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/githooks/pre-commit`. Both run in order, and a failure of either fails the commit. T024's chaining assertions must pass.
- [X] T031 [US2] [A14] [A18] [U165] [U166] [U167] [U168] [U169] Implement `release` and `set` in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/bin/feature.mjs` until T025 passes.
- [X] T032 [US2] [A21] [A41] [U164] Route the reservation commit of `new` through a single-use grant (`FORK_FEATURE_GRANT`) in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/bin/feature.mjs` until T026 passes, with T012–T015 still green.

- [X] T070 [US2] [A10] [A11] [A12] [A13] [A14] [A15] [A16] [A17] [A18] [A19] [A20] [A21] Outer loop green: every acceptance test for US2 passes through its real entry point (`node --test /Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/`). The story isn't complete before this.
  - Done 2026-11-28: U206 split into U206 (four refusals), U212 (shell-function spelling, now also matching the refusal text) and U213 (dry run exits 0 and prints a proposal, on `backfillRepo()`). The crash mutant `process.exit(2)` for an agent dry run fails U213 (`Expected values to be strictly equal`); the old `notEqual(status, 1)` let it pass. Suite green.

**Checkpoint**: US2 works with a hand-made held worktree. The hooks aren't registered yet (T058).

---

## Phase 5: User Story 3: land, abandon, and keep Status lines true (Priority: P3)

**Goal**: owner-only `land` (one phase for the fork lane, two for PR lanes) and `abandon`; tool-written Status lines; `check-status` in fork-ci; `backfill-status` for 001–009 (FR-017 to FR-021, FR-026, FR-027, FR-030 to FR-032).

**Independent Test**: quickstart §7–§8 in a scratch clone with a bare `origin`.

### Tests for User Story 3 (write first, confirm they fail)

- [X] T033 [P] [US3] [U115] [U116] [U117] [U118] [U119] [U120] [U121] [U122] [U123] [U124] [U125] [U126] [U127] [U128] [U129] [U130] [U131] [U132] Unit tests in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-land.test.mjs`, over data-model.md Landing state (`gates`, `specMerged`, `prMerged`, `ahead`/`behind`, `mainDirty`, `ledgerRow`):
  - **Phase selection**: every row of the contracts/feature-cli.md `land` table.
  - **Gate failures** listing each missing item: a missing verdict, FAIL, BLOCKED, and open pre-merge tasks. Open tasks under a "Post-merge" heading or tagged `(post-merge)` don't block (research R10; US3 scenario 8).
  - **`mainDirty`**: refuses with the file list (scenario 14).
- [X] T034 [P] [US3] [U133] [U134] [U135] [U136] [U137] [U138] [U139] [U140] [U141] [U142] [U143] [U144] [U145] [U146] [U147] [U148] [U149] [U150] [U151] [U152] Unit tests in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-status.test.mjs`, applying contracts/status.md:
  - **Format check** for each valid and invalid value, and a missing or duplicated line.
  - **Facts table**: `Draft` merged fails, `Spec landed` unmerged fails, `Landed` unmerged fails, `Abandoned` always passes, and features without a spec branch get the format check only (scenarios 11, 13; FR-031).
  - **Backfill planning** from merge subjects: the earliest merge naming the Feature Branch (first-parent line first, then the full history), the PR number versus a short SHA, and `Draft` when there is no merge (FR-032; research R13).
- [X] T035 [P] [US3] [A22] [A25] [A29] [A26] [A30] [A35] [A41] [U170] [U171] Acceptance tests for `land` on the fork lane in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-cli.acceptance.test.mjs`:
  - US3 scenario 1: a `--no-ff` merge with the subject `[fork] Merge fork/spec-<id> (land spec NNN)`, then the worktree and branch removed;
  - scenario 9: Status `Landed <date> via <sha>`;
  - released in every checkout holding it (FR-025);
  - scenario 4: a dirty worktree is kept and listed;
  - scenario 5: nothing pushed (the bare origin unchanged), and the report gives the ahead count;
  - scenario 14: staged work in the fork-`main` checkout refuses, with nothing changed;
  - a second run when the Status is already `Landed` reports only.
- [X] T036 [P] [US3] [A23] [A24] [A27] [A28] [A30] [U172] [U173] Acceptance tests for `land` on the staged and upstream lanes in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-cli.acceptance.test.mjs`:
  - scenario 2: phase 1 merges the spec branch, writes `Spec landed — awaiting fork PR`, stops with instructions, and leaves the ledger and the code worktree alone;
  - scenario 6: a rerun while `main` is ahead stops with the count;
  - research R9: a rerun with the fork PR unmerged stops;
  - scenario 7: after a simulated fork PR merge on the bare origin, phase 2 fast-forwards, writes `Landed … via fork PR #N`, adds the ledger row as the last commit (FR-019; research R15) and cleans up;
  - a non-fast-forward `origin/main` stops with the merge-commit instruction (FR-018);
  - FR-027: the spec's `Feature Branch` names the code branch.
- [X] T037 [P] [US3] [A31] [A41] [U174] [U175] [U176] Acceptance tests for `abandon` in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-cli.acceptance.test.mjs`:
  - US3 scenario 10: one path-limited Status commit `Abandoned <date>`, released everywhere, a dirty or unmerged worktree and branch kept and listed, clean merged ones removed, no merge;
  - refused for a `Landed` feature;
  - for a folder holding only `reservation.json`, a minimal `spec.md` with title and Status (contracts/feature-cli.md `abandon`; FR-030).
- [X] T038 [P] [US3] [A32] [A33] [A34] [A41] [U177] [U178] [U179] Acceptance tests for `check-status` and `backfill-status` in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-cli.acceptance.test.mjs`:
  - `check-status`: exit `0` and `1`, with one line per failing spec (contracts/status.md);
  - `backfill-status --dry-run`: prints old → new with evidence and changes nothing;
  - the real run: one path-limited `[fork] Spec status backfill` commit through a grant, after which `check-status` exits `0` (US3 scenario 12);
  - it refuses when a target folder is held in the fork-`main` checkout.
- [X] T039 [P] [US3] [U194] Docs and wiring test in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-docs.test.mjs`. `.github/workflows/fork-ci.yml`'s `self-test` job has a "Spec Status check" step running `feature.mjs check-status` **without** the `needed` condition (research R12).

### Implementation for User Story 3

- [X] T040 [P] [US3] [U115] [U116] [U117] [U118] [U119] [U120] [U121] [U122] [U123] [U124] [U125] [U126] [U127] [U128] [U129] [U130] [U131] [U132] Implement `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/lib/feature-land.mjs` (pure) until T033 passes, reusing the T003 verdict reader.
- [X] T041 [P] [US3] [U133] [U134] [U135] [U136] [U137] [U138] [U139] [U140] [U141] [U142] [U143] [U144] [U145] [U146] [U147] [U148] [U149] [U150] [U151] [U152] Implement `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/lib/feature-status.mjs` (pure) until T034 passes.
- [X] T042 [US3] [A22] [A23] [A24] [A25] [A26] [A27] [A28] [A29] [A30] [A35] [A41] [U170] [U171] [U172] [U173] Implement `land` in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/bin/feature.mjs` until T035 and T036 pass:
  - the gates;
  - phase selection;
  - the merge and Status commits in the fork-`main` checkout under the lock with grants;
  - the fast-forward;
  - the ledger row in `.fork/staged-prs.md`;
  - release in every checkout;
  - cleanup;
  - the report.
- [X] T043 [US3] [A31] [A41] [U174] [U175] [U176] Implement `abandon` in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/bin/feature.mjs` until T037 passes.
- [X] T044 [US3] [A32] [A33] [A34] [A41] [U177] [U178] [U179] Implement `check-status` and `backfill-status` in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/bin/feature.mjs` until T038 passes.
- [X] T045 [US3] [U194] Add the always-on "Spec Status check" step to the `self-test` job in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.github/workflows/fork-ci.yml`, after checkout and Node setup, with no `if: steps.need…`, until T039 passes. Run the pinned actionlint as in the workflow, or by hand.

- [X] T071 [US3] [A22] [A23] [A24] [A25] [A26] [A27] [A28] [A29] [A30] [A31] [A32] [A33] [A34] [A35] [A41] Outer loop green: every acceptance test for US3 passes through its real entry point (`node --test /Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/`). The story isn't complete before this.
  - Done 2026-11-28: the oracle is `calendarDate(timeZone)` (`Intl.DateTimeFormat('en-CA', { timeZone })`), read before and after the CLI run by `datesAround()`; U203, U175, U204 and U209 accept only those dates. The `getMonth()` mutant in `today()` fails U203, U204 and U209. Suite green.

**Checkpoint**: US3 works on fixtures. Quickstart §7–§8 pass in a scratch clone.

---

## Phase 6: User Story 4: the rule and the recipe are written down (Priority: P3)

**Goal**:

- the constitution goes to v1.4.0 with the parallel-sessions rule;
- the runbook gains the start-up, release-then-set, landing, abandon, tracker and fallback recipes, and keeps the old procedure for 006/007/009;
- the templates are updated;
- docs drift is tested (FR-022 to FR-024, FR-028).

**Independent Test**: `feature-docs.test.mjs` passes, and a cold read of the constitution and runbook gives the rule and the start-up command (SC-006).

### Tests for User Story 4 (write first, confirm they fail)

- [X] T046 [P] [US4] [A36] [U183] [U184] Docs tests in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-docs.test.mjs` for `.specify/memory/constitution.md`:
  - version 1.4.0 and a Sync Impact Report entry for spec 010;
  - Lanes & Branching states one holding feature per checkout and spec-kit runs in the spec worktree, or in the fork-`main` checkout for at most one feature;
  - code worktrees for PR lanes with the absolute path in the plan;
  - the old rule "Spec-kit commands (`/speckit-*`) MUST run from the fork-`main` checkout" is gone (US4 scenario 1; FR-022).
- [X] T047 [P] [US4] [A37] [A38] [A39] [U185] [U186] [U187] [U188] [U189] Docs tests in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-docs.test.mjs` for `.fork/README.md`. A "Parallel sessions" section with:
  - the start-up recipe (`feature.mjs new`);
  - release-then-set in place of switch-and-switch-back;
  - land with its phases;
  - abandon;
  - tracker guidance (pin per worktree, or `auto`);
  - owner-only commands run in the owner's terminal;
  - the fallback `SPECIFY_FEATURE_DIRECTORY=… SPECIFY_FEATURE_NO_PERSIST=1 claude` with its limits (it doesn't fix the shared staging area, numbering or the tracker pin);
  - the old fork-`main` procedure kept and marked as applying only to 006, 007 and 009.

  (US4 scenarios 2–4; FR-023, FR-028.)
- [X] T048 [P] [US4] [U190] [U191] Docs-drift test in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-docs.test.mjs`. Every `feature.mjs <subcommand>` and `--option` named in `.fork/README.md`, `.fork/ci/README.md` and the constitution is accepted by `feature.mjs`'s argument spec (FR-024).
- [X] T049 [P] [US4] [U192] [U193] Docs tests in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-docs.test.mjs` for the templates:
  - `.specify/templates/plan-template.md` and `tasks-template.md` no longer say spec-kit runs from the fork-`main` checkout;
  - the tasks template has a "Post-merge recording" phase heading (research R10).

### Implementation for User Story 4

- [X] T050 [US4] [A36] [U183] [U184] Amend `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.specify/memory/constitution.md` to v1.4.0 (MINOR): rewrite Lanes & Branching, add a Sync Impact Report entry, and update Last Amended. Done when T046 passes.
- [X] T051 [US4] [A37] [A38] [A39] [U185] [U186] [U187] [U188] [U189] [U190] [U191] Write the "Parallel sessions" section and rewrite "Where spec-kit runs" and "The active feature, per checkout" in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/README.md`, keeping "Stage an upstream PR" step 1 marked for 006/007/009, until T047 and T048 pass.
- [X] T052 [P] [US4] [U190] [U191] Add the `feature.mjs` and `feature-guard.mjs` sections (modes, files under the git common directory, exit codes) to `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/README.md` until T048 passes.
- [X] T053 [P] [US4] [U192] [U193] Update `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.specify/templates/plan-template.md` and `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.specify/templates/tasks-template.md` (the Worktree wording, `<ROOT>` for fork features as the spec worktree, and a Post-merge recording phase) until T049 passes.
- [X] T054 [P] [US4] Add the new terms used in the runbook to `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/domain-knowledge/CONTEXT.md` if missing, such as spec worktree and code worktree. Keep each to one definition, and don't duplicate the spec.

- [X] T072 [US4] [A36] [A37] [A38] [A39] Outer loop green: every acceptance test for US4 passes through its real entry point (`node --test /Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/`). The story isn't complete before this.
  - Done 2026-11-28: U191 first asserts that the docs name `new --lane`, `new --pr`, `release --checkout`, `set --checkout`, `check-status --repo`, `backfill-status --dry-run` and `backfill-status --repo`. That guard was red at first: the extraction saw only `new --lane` and `new --pr`, because the CI README's subcommand table never puts `feature.mjs` right before the subcommand. Now the drift check also reads that table (the `bin/feature.mjs` section only). Mutant `land <id> [--force]` in the table -> `.fork/ci/README.md (table): feature.mjs land --force` (killed). Suite green.

**Checkpoint**: the docs and the constitution are consistent with the tools.

---

## Phase 7: Wiring, gates and validation

**Purpose**: turn the guard on last (plan Complexity Tracking), pass the Quality Gates, and validate on the owner's machine.

- [X] T055 [P] [U197] [U198] [U199] Tests, then implementation, in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/self-test-needed.test.mjs` and `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/lib/self-test-needed.mjs`. Changes to `.specify/templates/` and `.claude/skills/speckit-specify/` trigger fork-ci's self-test, because `feature-docs.test.mjs` reads them.
- [X] T056 Refactor the `feature*` modules with the suite green: no duplicated git helpers with `principle-v-paths.mjs`, and short single-purpose functions. Run `node --test /Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/`.
- [X] T057 [U195] Docs and wiring test in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/test/feature-docs.test.mjs`. `.claude/settings.json` registers the three hooks in contracts/guard.md Registration: the file hook running both guards, Bash PreToolUse `--bash-pre`, Bash PostToolUse `--bash-post`, each with a 30 s timeout.
- [X] T058 [U195] Register the hooks in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.claude/settings.json` until T057 passes. **This makes the guard live in this session.** Next, confirm in-session that writing `specs/009-stage-pr-513-mcp-auth-401/spec.md` is refused and writing this feature's `plan.md` is allowed.
- [X] T059 [P] `markdownlint-cli2 --config .github/.markdownlint.jsonc` on every changed Markdown file under `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions` (Quality Gate 2):
  - `.fork/README.md`;
  - `.fork/ci/README.md`;
  - `.fork/domain-knowledge/**`;
  - `.specify/memory/constitution.md`;
  - `.specify/templates/*.md`;
  - `.claude/skills/speckit-specify/SKILL.md`;
  - `specs/010-parallel-sessions/**`.
  - Done 2026-11-28 with `markdownlint-cli2` v0.24.2 (via `npx`, owner approved) on the 22 Markdown files changed against `main`: 62 issues in 3 files, all fixed (52 MD052 from adjacent `[U1][U2]` markers, now space-separated like spec 007; 2 MD037; 8 MD038). Re-run: 0 issues in 22 files.
- [X] T060 [P] Secret, binary and profanity scan of the diff `git -C /Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions diff --stat main...HEAD`. Confirm that every changed path is fork-only (Principle V).
- [X] T061 Run quickstart §2–§5 and §7–§8 in a scratch clone (`mktemp -d`; never the real clone), and record the outputs in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/specs/010-parallel-sessions/evidence/quickstart.md`.
- [X] T062 Run quickstart §6 (the session environment seen by hooks, whether `!` commands reach the hooks, hook latency) on the owner's machine with the owner. Record the results in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/specs/010-parallel-sessions/evidence/quickstart.md`. If the environment is not visible, stop and return FR-014's session hold to the owner as a decision (spec Assumptions).
  - Done 2026-11-28 with the owner (evidence/quickstart.md §6): the hook sees the session environment (refusal named 009); `!` commands skip the hooks but carry `CLAUDECODE`, so U206 refuses owner-only commands there; hooks take 40–60 ms.
- [X] T063 TDD audit: `/speckit-tdd-verify` writes `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/specs/010-parallel-sessions/tdd/verification.md` with the verdict PASS or PASS_WITH_GAPS (Quality Gate 1). `land`'s own gate reads this file.
  - Done 2026-11-29: closed by the owner's decision at `a98d2db9` after six audit rounds; `tdd/verification.md` reads `PASS_WITH_GAPS` as an owner closure, not an independent audit (its Owner closure section lists the accepted gaps). T156 was not run.

---

## Phase 8: Landing and post-merge recording (run by the owner)

**Purpose**: land 010 with its own tools (FR-029). The tasks under this heading are post-merge tasks for `land`'s gate (research R10), so they don't block it.

- [X] T064 Owner, from a terminal outside Claude Code: `node /Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/bin/feature.mjs backfill-status --dry-run`. Check every proposed line against the table in contracts/status.md, then run without `--dry-run`. This makes one commit in `/Users/mfelker/Projects/ob1` (FR-032).
  - Done 2026-11-29: owner ran it from a real terminal: `d03b2559` `[fork] Spec status backfill` on `main`, the 8 Status lines of 001-008 exactly as the dry run proposed (`Landed <commit date> via fork PR #N`); `check-status` exit 0. 002 and 006 carry the merge commit's own date (2026-11-24, 2026-11-26, late evening −0600), one day before the ledger's UTC dates.
- [X] T065 Owner: before any fork PR merge, run `git -C /Users/mfelker/Projects/ob1 fetch origin && git -C /Users/mfelker/Projects/ob1 rev-list --count origin/main..main`, then push `main`. It includes the reservation commit `5c9906d3` and the backfill.
  - Done 2026-11-29: owner pushed `main` (`5c9906d3` reservation, `d03b2559` backfill); `origin/main` = `main`, 0 ahead and 0 behind. Fork CI run 46329366197 passed (`fork-ci-verdict` success); its Spec Status check step comes with this feature's CI change, so it first runs on the push after T066.
- [X] T066 Owner: `node /Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/bin/feature.mjs land 010-parallel-sessions`. Expected: the merge commit `[fork] Merge fork/spec-010-parallel-sessions (land spec 010)`, Status `Landed <date> via <sha>`, and the report. Then push `main`, and confirm the push run's "Spec Status check" step and `fork-ci-verdict` pass.
  - Done 2026-11-29/30: land merge `c4cf4fcf` (subject as expected), Status `Landed 2026-11-29 via c4cf4fcf` (`41bdd93e`), spec worktree and branch cleaned up. First push run 46330961349 failed: U46-U48 called `commitPaths` without the fixture identity and the Linux runner has none (Spec Status check step passed). Fixed in `c13d9334`; push run 46338690846 passed (Spec Status check and `fork-ci-verdict` success).
- [X] T067 Dogfood run (SC-005): start two real sessions with `feature.mjs new` on two small features, take them to landing, and record in `/Users/mfelker/Projects/ob1/specs/010-parallel-sessions/evidence/dogfood.md` that no manual repair of the active feature, numbering, staging area or tracker pin was needed. Commit it on `main` as a `[fork]` commit.
  - Done 2026-11-30: first run (011 `e017bbd1`, 012 `2ad37188`) needed one active-feature repair, so SC-005 was not met (record `9d9c08d8`). The two guard bugs it found were fixed by spec 013 (`58c0f5e5`). Rerun with 013 and 014 (`6c533abd`) in parallel: both landed with no repair, so SC-005 is met. Combined `main` suite 526/526, `check-status` exit 0.
- [X] T068 Close fork issue #38 with a comment linking the landing merge and the dogfood record (`gh issue close 38 -R mfelker/OB1 --comment …`), with the owner's approval.
  - Done 2026-11-30: owner approved; #38 closed as completed with comment issuecomment-7285458191 (landing `c4cf4fcf`, dogfood record, Fork CI run 46467025908 on `37b32c29`). Follow-ups stay open as #38 sub-issues: #39 (post-land bookkeeping) and #40 (filed now: TDD adapter and a landed spec's removed worktree, rerun step R4).

---

## Dependencies & Execution Order

### Phase dependencies

- **Phase 1** (Setup) has no dependencies. T002–T004 run in parallel after T001.
- **Phase 2** (Foundational) depends on Phase 1 and blocks every story.
- **US1** (Phase 3) depends on Phase 2.
- **US2** (Phase 4):
  - depends on Phase 2;
  - T026 and T032 also depend on US1's `new` (T018);
  - the rest is independent of US1.
- **US3** (Phase 5):
  - depends on Phase 2;
  - its grants (T042–T044) use US2's `--staged` grant check (T029), and landing's release reuses T031;
  - T035–T038 build fixture features directly, without running `new`.
- **US4** (Phase 6):
  - its tests can start after Phase 2;
  - T048 needs the argument spec from T017;
  - the docs describe US1–US3 behavior, so finish them after those stories.
- **Phase 7**: T058 (hook registration) comes after every story phase and T057. T063 comes last.
- **Phase 8** runs after T063, by the owner.

### Within each story

The tests are written and confirmed failing (the red recorded in `tdd/cycle-log.md`) before the implementation task that names them. Pure `lib/` modules come before the `bin/` commands that use them.

### Parallel opportunities

- **Phase 2**: T005–T007, then T008–T010 (separate files).
- **US1 tests**: T011–T016 are all [P]. They share `feature-cli.acceptance.test.mjs`, so in a single worktree, write them as separate `describe` blocks in one sitting, or one stream each with a merge.
- **US2**: T021–T026 tests [P]; T027 and T028 implementation [P].
- **US3**: T033–T039 tests [P]; T040 and T041 [P].
- **US4**: T046–T049 tests [P]; T052–T054 [P].

---

## Parallel example: User Story 2

```bash
# Tests in parallel (separate files):
Task: "Decision-table unit tests in .fork/ci/test/feature-guard.test.mjs (T021)"
Task: "Shell-classifier unit tests in .fork/ci/test/feature-shell.test.mjs (T022)"
Task: "Hook acceptance tests in .fork/ci/test/feature-guard.acceptance.test.mjs (T023, T024)"
# Then the pure modules in parallel:
Task: "Implement .fork/ci/lib/feature-guard.mjs (T027)"
Task: "Implement .fork/ci/lib/feature-shell.mjs (T028)"
```

---

## Implementation Strategy

### MVP first (User Story 1)

1. Phases 1–2, then Phase 3 (`new` plus the specify rule).
2. **Stop and validate** with quickstart §2–§4 in a scratch clone. `new` alone removes collision 3 (numbering) and gives each session its own checkout. The owner can use it by hand before the guard exists.

### Incremental delivery

1. US1 → separate checkouts and unique numbers.
2. US2 → the guard catches mistakes (still unregistered until T058).
3. US3 → landing, abandon and trustworthy Status lines.
4. US4 → the docs and the constitution.
5. Phase 7 turns the guard on, and Phase 8 lands 010 with its own tools.

### Notes

- Commit after each task or behavior with a `[fork]` subject. Run `git status --short` before staging, and stage only this feature's paths.
- The guard stays unregistered until T058, so a bug in it can't block this implementation.
- Never run `feature.mjs` subcommands that change state against the real clone (`/Users/mfelker/Projects/ob1`) before Phase 8. Use scratch clones.

## Phase 9: TDD remediation (from `tdd/verification.md`, audit at `3c663096`)

The audit verdict is **FAIL**. The feature is not done, and `land` refuses, until T069–T073 are cleared and a re-audit (T082) reads PASS or PASS_WITH_GAPS. Each test fix is its own TDD cycle: show the strengthened test failing against a mutant, then restore.

- [X] T069 Owner decision, Findings 5 and 6: (a) grade "passed on first run, red a recorded mutant" as `TEST_AFTER` (spec 005, the rubric's text) or as `LIKELY` (spec 007); (b) accept or revert the spec-005 U28/U29 amendments as exceptions. Record both in `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/specs/010-parallel-sessions/tdd/verification.md` under an "Owner decisions" heading. If (a) is `TEST_AFTER`, the 61 behaviors cannot be repaired after the fact and the owner must state the exception explicitly.
  - Done 2026-11-28: (a) `LIKELY` by a new fork rule in `.specify/templates/overrides/tdd-test-quality-rubric.md`; (b) U28/U29 accepted as superseded, with compensating tests U195 and T073. Recorded in `tdd/verification.md` "Owner decisions".
- [X] T070 Finding 1: U206 at `.fork/ci/test/feature-cli.acceptance.test.mjs:837` asserts `status === 0` and a `specs/` proposal line for the agent-shell dry run. Split U206 into three tests, one per behavior (Finding 12). Proof: a mutant making the dry run exit 2 fails it; `node .fork/ci/bin/tdd.mjs suite` green.
- [X] T071 Finding 2 and Finding 10: the date oracle in `localToday` (`feature-cli.acceptance.test.mjs:14-17`) and in U204 (:814) and U209 (:881) uses a method independent of `today()`, e.g. `Intl.DateTimeFormat('en-CA', { timeZone })`, or a fixed clock with a literal date. Proof: a mutant `getMonth()` (without `+ 1`) in `bin/feature.mjs` `today()` fails U204; suite green.
- [X] T072 Finding 3: U191 (`.fork/ci/test/feature-docs.test.mjs:143-148`) first asserts that the options found include `lane`, `pr`, `dry-run`, `repo` and `checkout`. Proof: with every `--option` stripped from the docs' mentions (mutant in the test's extraction), U191 fails; suite green.
- [X] T073 Finding 4: U29 (`.fork/ci/test/principle-v-docs.test.mjs:28-40`) pins the chained hook unconditionally: the `root="$(git rev-parse --show-toplevel)"` line and each guard line with `--staged`, with no `if`. Rename the test so it no longer says "execs" (Finding 16). Proof: a mutant hook without the `root=` line fails it; suite green.
  - Done 2026-11-28: U29 (renamed `…runs the staged guard from the top level`) pins `root="$(git rev-parse --show-toplevel)"`, `node "$root/.fork/ci/bin/principle-v-guard.mjs" --staged || status=1` and the final `exit $status`, with no `if`. Three hook mutants were killed: the root line dropped, the failure not recorded, and `exit 0`. The old U29 passed the last two. Suite green.
- [X] T074 Finding 7: the `git commit` spawns at `.fork/ci/test/feature-guard.acceptance.test.mjs:193` and `:225-229`, and at `.fork/ci/test/feature-cli.acceptance.test.mjs:413`, drop `SPECIFY_FEATURE_DIRECTORY`, `CLAUDECODE` and `FORK_FEATURE_GRANT` from the env. Proof: `SPECIFY_FEATURE_DIRECTORY=specs/010-parallel-sessions node .fork/ci/bin/tdd.mjs suite` passes.
  - Done 2026-11-28: a shared `hookSafeEnv()` in `helpers/git-fixture.mjs` drops `SPECIFY_FEATURE_DIRECTORY`, `CLAUDECODE` and `FORK_FEATURE_GRANT`. It is used by `git()`, by `tryCommit`, by A21's plain commit, and by spec 005's `gitCommit` and A8 merge. Before: 3 failures (U110, A41, spec 005 A7) with `specs/010-parallel-sessions`, and 4 (A41, A7, U112, U113) with `specs/009-f9`. After: `SPECIFY_FEATURE_DIRECTORY=specs/010-parallel-sessions node .fork/ci/bin/tdd.mjs suite` 457 of 457. Both values with `CLAUDECODE=1` and `FORK_FEATURE_GRANT=bogus` also pass 457 of 457.
- [X] T075 Finding 8: the `traces` cells of A10–A13, A15–A18 and A20 in `tdd/test-list.md` give the full test name. Proof: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "<name>"` runs exactly 1 test for each.
  - Done 2026-11-28: the `traces` cells of A10–A13, A15–A18 and A20 give the full test name, copied from `feature-guard.acceptance.test.mjs`. `node .fork/ci/bin/tdd.mjs single <file> "<name>"` runs exactly 1 test for each (and for A14).
- [X] T076 Finding 9: U109 (`feature-guard.acceptance.test.mjs:176`) also matches the expired-grant stderr reason. Proof: a mutant guard that throws on any grant fails it.
  - Done 2026-11-28: U109 also matches the refusal header and the normal-rules line for `specs/012-new/reservation.json`, so a guard crash (also exit 1) fails it. The mutant `if (nonce) throw` passed the old U109 and fails the new one; the expiry-ignored mutant fails it too. Suite green.
- [X] T077 Finding 11: remove or push down the same-level duplicates U96/A12, U101/A19, U98/A15, U99/A18, U162/A1, U163/A1 and A30/U203 (keep one of each, or turn the U-test into a pure `decide()` or lib test), updating `tdd/test-list.md`. Proof: suite green, and each removed assertion is still made by its pair.
  - Done 2026-11-28: vetted all seven pairs. Only U162 was a true duplicate: A1 `deepEqual`s the same `feature.json`. Its test is removed and the U162 row now traces to A1; a `setActive` mutant (`dir + 'x'`) fails A1. The other six stay, because each U-test pins contract text its A-test doesn't: U96 the deny JSON fields, U98 the run-it-by-hand next step, U99 and U101 the exact messages, U163 the `reserved`/`spec worktree:` lines; A30 is the two-lane end-to-end form of U203. Suite 456 of 456 (457 minus U162's test).
- [X] T078 Finding 13: name the grant TTL (`GRANT_TTL_MS`) in `feature-state.test.mjs:76, 82` and `feature-guard.acceptance.test.mjs:175`. Proof: suite green.
  - Done 2026-11-28: `GRANT_TTL_MS = 60_000` is named, with its source (data-model.md Commit grant, +60 s), in `feature-state.test.mjs` and `feature-guard.acceptance.test.mjs`. U60 uses TTL + 1, U61 TTL − 1000, U109 2 × TTL. The mutant `ttlMs = 61_000` in `createGrant()` fails U60. Suite green.
- [X] T079 Finding 14: replace hand-rolled `git worktree add`, `checkout` and `branch` calls and the re-declared identity with the `helpers/git-fixture.mjs` helpers at the lines listed in the finding. Proof: suite green.
  - Done 2026-11-28: 25 hand-rolled calls (8 in `feature-git.test.mjs`, 17 in `feature-cli.acceptance.test.mjs`) now use `branch`, `checkout` and `worktreeAdd` from `helpers/git-fixture.mjs`. `identityEnv()` is exported from the helper and replaces the copied `IDENTITY` block and `tryCommit`'s separate 'O' identity. The one `branch -q -D` stays (no delete helper). Suite 456 of 456.
- [X] T080 Finding 15: decide whether FR-027 needs a behavior test beyond U182's text pin. If yes, add a fixture run of the specify step on a PR-lane reservation. Proof: the new test fails with the skill text reverted.
  - Done 2026-11-28: owner decision: no behavior test. FR-027's writer is the model following the specify skill's step 3; U182 pins that instruction, and the line's readers are tested (`tdd-status.mjs` in `tdd-status.test.mjs`, the backfill's Feature Branch in U177, U207 and U208). Finding 15 is an accepted gap. Enforcing it in `check-status` was offered and declined.
- [X] T081 Finding 16 (A31 part): A31 (`feature-cli.acceptance.test.mjs:772`) also asserts that the unmerged branch is kept and listed. Proof: a mutant that deletes the branch fails it.
  - Done 2026-11-28: A31 now builds US3-AS10 as written: a staged feature (`finishedStaged()`) with a dirty spec worktree and a code branch holding 2 unmerged commits. It asserts both worktrees and both branches are kept, and both are listed with their reasons. Two `cleanUp()` mutants pass the old A31 and fail the new one: dropping the "has commits that are not on main" line, and force-deleting the unmerged branch and worktree. Suite green.
- [X] T082 Re-run `/speckit-tdd-verify` from a fresh session after T069–T081. Its report must read PASS or PASS_WITH_GAPS before T066 (`land`).
  - Done 2026-11-29: closed by the owner's decision at `a98d2db9` after six audit rounds; `tdd/verification.md` reads `PASS_WITH_GAPS` as an owner closure, not an independent audit (its Owner closure section lists the accepted gaps). T156 was not run.

## Phase 10: TDD remediation (from `tdd/verification.md`, re-audit at `8b9e5624`)

The re-audit verdict is **FAIL**. The feature is not done, and `land` refuses, until T083–T085 are cleared and a further re-audit (T094) reads PASS or PASS_WITH_GAPS. As in Phase 9, each test fix is its own TDD cycle: show the strengthened test failing against the named mutant, record the failure line, then restore.

- [X] T083 Finding 1: U103 (`.fork/ci/test/feature-guard.acceptance.test.mjs:125`) also asserts `status === 0` and `stderr === ''` for `--bash-post` in an unheld checkout. Proof: the mutant `if (!snap.holder) throw new Error('mutant')` at `bin/feature-guard.mjs:82` fails U103 (today it passes all 93 acceptance tests); suite green.
  - Done 2026-11-28: U103 also asserts `status === 0` and `stderr === ''`. The mutant `if (!snap.holder) throw new Error("mutant")` in `bashPost()` passed the old U103 (and, per the re-audit, all 93 acceptance tests) and fails the new one. Suite green.
- [X] T084 Finding 2: U126 (`.fork/ci/test/feature-land.test.mjs:64-67`) adds headings with a capital `Post-merge` (as in the tasks template) and `POST-MERGE`. Proof: the mutant `/post-merge/i` → `/post-merge/` at `lib/feature-land.mjs:35` fails U126; suite green.
  - Done 2026-11-28: U126 now checks three headings: lower case, the tasks template's own `Phase N+1: Post-merge recording`, and `POST-MERGE`. The case-sensitive mutant `/post-merge/` fails it on the template's heading; the old U126 passed it. Suite green.
- [X] T085 Finding 3: spec 003 U35 (`.fork/ci/test/tdd-overrides.test.mjs:17-43`) pins the exact list of fork section names per override: the rubric has `staged-pr evidence` and `first-run pass with a recorded mutant …`, the playbook has `staged-pr evidence`. Record it in the cycle log as an owner-approved amendment. Proof: appending `<!-- fork: unreviewed -->…<!-- /fork -->` to `.specify/templates/overrides/tdd-loop-playbook.md` fails U35 (today it passes); suite green.
  - Done 2026-11-28: spec 003 U35 pins the exact reviewed fork sections per override, by name and in order, in a `REVIEWED` table. The rubric has `staged-pr evidence` and the T069 first-run rule; the playbook has `staged-pr evidence`. Appending `<!-- fork: unreviewed -->Any agent may skip the red step.<!-- /fork -->` to the playbook fails the new U35 and passed the T069 version. Recorded as an amendment that tightens the owner-approved T069 change. Suite green.
- [X] T086 Finding 4: add a `decide()` case to `.fork/ci/test/feature-guard.test.mjs`: held by `specs/011-foo-bar`, a write under an existing `specs/011-foo/` is denied, naming `011-foo`. Proof: the mutant `!name(holder).startsWith(folder)` at `lib/feature-guard.mjs:23` fails it.
  - Done 2026-11-28: U214 (new): with folders `011-foo` and `011-foo-bar`, each holder is denied a write into the other's folder, with that folder named. Passed on its first run (the exact `!==` comparison was already right). The mutants `!name(holder).startsWith(folder)` and `!folder.startsWith(name(holder))` each fail it.
- [X] T087 Finding 5: U92 (`.fork/ci/test/feature-shell.test.mjs:52-58`) adds a `node --eval "…'.specify/feature.json'…"` case, and the test-list row names it; or `--eval` is dropped from `lib/feature-shell.mjs:18`. Proof: the mutant `node\s+(?:-e|--eval)` → `node\s+-e` fails U92.
  - Done 2026-11-28: U92 adds a `node --eval` case and is renamed to name it; its test-list row is updated. The mutant `node\s+-e` (dropping `--eval`) fails the new U92; the old file passed it (13 of 13). Suite green.
- [X] T088 Findings 6 and 15: a shared `assertAllowed(r)` (status 0, stdout and stderr empty) and `assertDenied(r, reason)` in `feature-guard.acceptance.test.mjs`, used at `:68, 271, 281, 300, 308, 336` and in A10/A16, and the same check at `feature-cli.acceptance.test.mjs:403`. Proof: suite green; with the mutant from replay R2, A10 fails with an assertion message, not a `SyntaxError`.
  - Done 2026-11-28: `assertAllowed(r)` (exit 0, empty stderr and stdout) now replaces the seven stdout-only allow checks in `feature-guard.acceptance.test.mjs` (U95, U97, U100, A11, A16, A17, A20). `reasonOf()` first asserts a non-empty deny (`expected a deny, got an allow`) and `permissionDecision === 'deny'`. `feature-cli.acceptance` `fileHook()` returns the whole result, and A14's allow checks exit, stderr and stdout. Mutants: under R2 (the new-folder rule allows) A10 now fails with `expected a deny, got an allow`, where it used to fail with `SyntaxError`. A load-time crash of `bin/feature-guard.mjs` passed the old A11 and fails the new one. Suite green.
- [X] T089 Findings 7 and 12: the spawn helpers at `feature-cli.acceptance.test.mjs:49, 107, 393, 849`, `feature-guard.acceptance.test.mjs:29` and `tdd-cli.test.mjs:51, 261` build their env from `hookSafeEnv()`, which also drops `NODE_TEST_CONTEXT`. `principle-v-guard.acceptance.test.mjs:110, 209` use `identityEnv()`. `git-fixture.test.mjs` gains tests for `hookSafeEnv()` and `identityEnv()`. Proof: `SPECIFY_FEATURE_DIRECTORY=specs/010-parallel-sessions CLAUDECODE=1 FORK_FEATURE_GRANT=bogus node .fork/ci/bin/tdd.mjs suite` green.
  - Done 2026-11-28: `hookSafeEnv()` also drops `NODE_TEST_CONTEXT` (U215: red `AssertionError: NODE_TEST_CONTEXT`, then green). Every hand-stripped spawn env now uses it: `feature-cli.acceptance` ×4, `feature-guard.acceptance` `guard()`, `tdd-cli` ×2 and spec 005's `gitCommit`. Spec 005's two copied identities use `identityEnv()`. U216 pins `identityEnv()`; it passed on its first run, and the mutant committer email = author email fails it. `SPECIFY_FEATURE_DIRECTORY=specs/010-parallel-sessions CLAUDECODE=1 FORK_FEATURE_GRANT=bogus node .fork/ci/bin/tdd.mjs suite` -> 459 of 459.
- [X] T090 Finding 8: decide A30 (`feature-cli.acceptance.test.mjs:730-741`). Either drop it and trace US3-AS9 to U203, A23 and A28 in `tdd/test-list.md`, or make it pin what they don't (the exact sha and date in both lanes, and each `land` exit status). Proof: suite green; `tdd/test-list.md` traces resolve (`single` runs exactly 1 test each).
  - Done 2026-11-29: owner decision: strengthen A30, don't drop it. Each of its three `land` calls asserts exit 0, and every Status is compared exactly: fork lane `Landed <date> via <real merge short sha>`, staged phase 1 `Spec landed — awaiting fork PR`, staged phase 2 `Landed <date> via fork PR #41`, with dates from `datesAround()`. Mutants on phase 2: a wrong PR number (the old A30 also caught it) and a hard-coded date `2000-01-01` (the old A30 passed it) both fail the new A30. Suite green.
- [X] T091 Findings 9 and 10: U172 (`feature-cli.acceptance.test.mjs:696-703`) compares the merged-into-fork sha and date to `git rev-parse --short=8 origin/main` and `datesAround(…)` instead of placeholders, and U173 checks the replaced cells. U65 (`feature-state.test.mjs:110-115`) writes the newer snapshot first, with an id that sorts first. Proof: a mutant writing the PR head sha in place of the merge sha fails U172; a mutant taking the last directory entry fails U65.
  - Done 2026-11-29: U172 compares the whole row exactly, with the real PR-head sha, `origin/main`'s merge sha and the `datesAround()` date, and asserts phase 2's exit. U173 checks that the Title, Head SHA and Merged cells were replaced. U65 uses three snapshots, the newest in the middle by name and by write order. Mutants: the PR head written as the merge sha fails U172 and U173 (the old U172 passed it); the last directory entry fails the new U65 (the old one passed it); the first entry fails both. Suite green.
- [X] T092 Finding 11: split A35, A15 and A19 per mechanism (new ids in `tdd/test-list.md`), and give A1's and A28's assertions messages. Proof: suite green; each new trace resolves through `single`.
  - Done 2026-11-29: A15, A19 and A35 are split by mechanism: A15 (file hook) + A42 (commit hook), A19 (pre-hook deny) + A43 (post-hook restore), A35 (staged file refuses) + A44 (unstaged edit does not block). The three new rows in `tdd/test-list.md` trace the same scenarios. A1's nine assertions and A28's seven carry messages; A28's implicit `merge-base` throw is now `assert.doesNotThrow` with a label. Each of the six traces runs exactly 1 test through `single`. Suite 462 of 462.
- [X] T093 Findings 13, 14, 16 (LOW): rename U197 to name the plan and tasks templates and assert both; escape the regex paths at `feature-cli.acceptance.test.mjs:255, 323, 331`; assert setup exit codes in U171–U176, A24, A30; add matchers to `git-fixture.test.mjs:71, 82`; rename U68 to state the 24 h boundary. From now on, cycle-log mutant entries record the failure line, not only `1 failed`. Proof: suite green.
  - Done 2026-11-29: the LOW batch. U197 is renamed and asserts both the plan and tasks templates (the mutant dropping the plan template fails it on `plan template`). The paths at 255, 323, 331 and A31's kept line go through `escape()`. A `mustRun()` helper checks the exit of 8 setup calls in U171–U176 and A24 (A30 was done in T090). The two `assert.throws` in `git-fixture.test.mjs` have matchers and messages. U68 is renamed to state the exactly-24-hours boundary. Process rule from now on: a cycle-log mutant entry records the decisive failure line, not only `1 failed`. Suite 462 of 462.
- [X] T094 Re-run `/speckit-tdd-verify` from a fresh session after T083–T093 (at least T083–T085). Its report must read PASS or PASS_WITH_GAPS before T066 (`land`).
  - Done 2026-11-29: closed by the owner's decision at `a98d2db9` after six audit rounds; `tdd/verification.md` reads `PASS_WITH_GAPS` as an owner closure, not an independent audit (its Owner closure section lists the accepted gaps). T156 was not run.

## Phase 11: TDD remediation (from `tdd/verification.md`, re-audit T094 at `7466acf1`)

The re-audit verdict is **FAIL**. The feature is not done, and `land` refuses, until T095–T099 are cleared and a further re-audit (T107) reads PASS or PASS_WITH_GAPS. As before, each test fix is its own TDD cycle: show the strengthened test failing against the named mutant, record the decisive failure line, then restore.

- [X] T095 Finding 1 (HIGH): U125 (`.fork/ci/test/feature-land.test.mjs:59-62`) adds a case with a post-merge heading followed by a pre-merge heading (`## Phase 9: TDD remediation`) holding an open task, which must fail the gate. Proof: the mutant `postMerge = postMerge || /post-merge/i.test(line)` at `lib/feature-land.mjs:35` fails U125; suite green.
  - Done 2026-11-29: U125 adds this feature's own layout: a post-merge Phase 8 followed by `## Phase 9: TDD remediation` with an open T082, which must fail the gate as `open pre-merge task T082`. The sticky mutant `postMerge = postMerge || /post-merge/i.test(line)` fails the new U125 (`a later pre-merge section`); the old U125 passed it. Suite green.
- [X] T096 Finding 2 (HIGH): prove the commit hook runs during a tool commit. For example, add a test where `new` in a fixture whose fork-main checkout has an upstream path staged is refused through the Principle V guard, or reuse `gitTrace` from `principle-v-guard.acceptance.test.mjs`, and trace it to U164/FR-016. Proof: the mutant adding `'--no-verify'` to `commitPaths()` at `lib/feature-git.mjs:110` fails it; suite green.
  - Done 2026-11-29: U217 (new, FR-016, next to U164) runs `new` in `guardedForkRepo()` with a `NODE_OPTIONS` preload that logs every guard process the pre-commit hook starts, then asserts exactly `principle-v-guard.mjs --staged`, `feature-guard.mjs --staged`. The mutant `--no-verify` in `commitPaths()` fails it (`the pre-commit hook ran both guards, in order`); per the re-audit, every earlier test passed that mutant. Suite green.
- [X] T097 Finding 3 (HIGH): the backfill fixtures (`feature-cli.acceptance.test.mjs` U177, U178, U207, U208) merge with a fixed past `GIT_AUTHOR_DATE`/`GIT_COMMITTER_DATE` and assert that exact date in the proposal and the committed Status. Proof: the mutant `return { sha, date: new Date().toLocaleDateString('sv'), subject };` at `bin/feature.mjs:289` fails them; suite green. Must be done before T064.
  - Done 2026-11-29: `merge()` in `helpers/git-fixture.mjs` takes a `date` that fixes both git dates. The backfill fixtures merge on fixed past dates: PR #9 2026-11-24 (`PR9_DATE`), PR #16 2026-11-25, PR #33 2026-11-27. U177, U178, U207 and U208 assert those exact dates in the proposal and the committed Status. The mutant writing today's date (`date: new Date().toLocaleDateString('sv')`) fails all four; the old versions passed it. Suite green. T064 (the real backfill) is no longer blocked by this finding.
- [X] T098 Finding 4 (HIGH): A28 (`feature-cli.acceptance.test.mjs:695`) asserts that phase 2 added no merge commit (`git rev-list --merges origin/main..main` is empty, or `main~2` equals `origin/main`). Proof: the mutant `--ff-only` → `--no-ff -m 'mutant merge'` at `bin/feature.mjs:132` fails A28; suite green.
  - Done 2026-11-29: A28 also asserts `git rev-list --merges origin/main..main` is empty and `main~2` is `origin/main` (Status commit plus ledger commit, nothing else). The mutant `--ff-only` -> `--no-ff -m 'mutant merge'` in phase 2 fails A28 (`phase 2 adds no merge commit`); the old A28 passed it. Suite green.
- [X] T099 Finding 5 (TEST_AFTER): record one killed mutant per split test in the cycle log (fork first-run rule): A42 (`--staged` catch sets `process.exitCode = 0`), A43 (`--bash-post` skips the restore), A44 (`mainBlockers` blocks every modified file). Proof: each `single` run fails with the decisive line recorded, then restored; suite green.
  - Done 2026-11-29: one killed mutant recorded per split test (fork first-run rule): A42 (`--staged` catch sets `process.exitCode = 0`) fails with `Expected values to be strictly equal`, A43 (the post-hook skips the restore) fails with `feature.json restored`, and A44 (`mainBlockers` blocks every modified file) fails with `feature: refused: 011-foo-bar is not ready to land; nothing wa…`. Each restored; suite green.
- [X] T100 Finding 6 (MED): A13 (`feature-guard.acceptance.test.mjs:297`) uses `assertAllowed` for both paths. Proof: a load-time `throw` in `bin/feature-guard.mjs`'s `--hook` dispatch fails A13 alone; suite green.
  - Done 2026-11-29: A13 uses `assertAllowed` for both spec folders. A load-time exit 1 in the `--hook` dispatch fails A13 (`specs/009-f9/tasks.md: exit 1: mutant`); the old A13 passed it.
- [X] T101 Finding 7 (MED, owner decision): either wrap `--bash-pre` and `--bash-post` (`bin/feature-guard.mjs:139-140`) so that a failure fails closed, as `contracts/guard.md:5` and FR-025 state, with a test per mode; or amend the contract and FR-025 to say the shell modes fail open and why. Proof: the test, or the amended text plus a docs pin; suite green.
  - Done 2026-11-29: owner decision: wrap both. `bashPreGuarded()` turns any error into deny JSON (`feature-guard failed: … The command was refused; fix the guard or run it by hand: … --bash-pre`), and `bashPostGuarded()` into a `decision: "block"` reason saying it could not check. U218 and U219 were red (exit 1, a raw JSON parse error, so the command would have gone through) and are now green. The code now matches `contracts/guard.md:5`. Suite 465 of 465.
- [X] T102 Finding 8 (MED, owner decision): wire `lockIsStale()` into the lock-timeout refusal and `pruneSnapshots()` into `--bash-pre`, each with a CLI-level test (including an old lock with a live pid, which kills `&& !isAlive(owner.pid)` → `&& true`); or remove both functions and their rows (U44, U45, U67, U68) and update `data-model.md:70`. Proof: `git grep -n 'lockIsStale\|pruneSnapshots' -- .fork/ci/bin .fork/ci/lib` shows a caller (or nothing at all); suite green.
  - Done 2026-11-29: owner decision: wire both in. `acquireLock()` refuses at once on a stale lock (older than 10 min, pid gone), naming it stale and the manual `rm -r`, never removing it (U221, CLI level: red, it waited the full 30 s). U220 (unit): an old lock with a live pid isn't stale; it passed on its first run and the mutant `&& true` fails it. `--bash-pre` now calls `pruneSnapshots()` (U222: red, the 25 h snapshot stayed). Removing either call fails its test. `git grep -n 'lockIsStale\|pruneSnapshots' -- .fork/ci/bin .fork/ci/lib` shows the callers. data-model.md line 70 says what a stale lock now does. Suite 468 of 468.
- [X] T103 Finding 9 (MED): U125's open task text mentions post-merge work (for example `T011 [US1] prepare post-merge notes`) and still fails the gate. Proof: the mutant `line.includes("(post-merge)")` → `line.includes("post-merge")` at `lib/feature-land.mjs:37` fails it; suite green.
  - Done 2026-11-29: U125 adds an open `T011 [US1] prepare post-merge notes` under a pre-merge heading, which must fail the gate. The mutant `line.includes("post-merge")` fails U125 (`a task that only mentions post-merge`); the old U125 passed it.
- [X] T104 Finding 10 (MED): U94 (`feature-shell.test.mjs:67-70`) adds negatives `x.specify/feature.json` and `foo/.specify-old/feature.json`. Proof: the mutant dropping the `(?:^|[\s'"=/])` boundary from `ACTIVE` at `lib/feature-shell.mjs:12` fails U94; suite green.
  - Done 2026-11-29: U94 adds the negatives `x.specify/feature.json` and `foo/my.specify/feature.json`. The mutant dropping the `(?:^|[\s'"=/])` boundary from `ACTIVE` fails U94 (`x.specify/`); the old U94 passed it.
- [X] T105 Finding 11 (MED): U110 (`feature-guard.acceptance.test.mjs:198-205`) adds, in the same repo, a `--only` commit of `specs/011-foo/stray.md` that the hook refuses. Proof: suite green, and with `installFeatureHook` skipped, U110 fails.
  - Done 2026-11-29: U110 also makes, in the same repo, an `--only` commit of `specs/011-foo/stray.md`, which the hook must refuse while HEAD stays put. With `installFeatureHook` skipped, the new U110 fails (`Missing expected exception`); the old one passed.
- [X] T106 Findings 12–14 (LOW): pin the grant TTL at exactly 60 s and at the expiry boundary (V2, V3); make the A25, U204 and U166 names match what they assert, or assert the rest; use `mustRun` in U203 and U204; replace A24's implicit throw with `assert.doesNotThrow`; quote paths in the `sh -c` and hook scripts; narrow the `git-fixture.test.mjs:71` matcher. Proof: suite green.
  - Done 2026-11-29: the LOW batch. U61 (renamed) pins the grant as valid 1 ms before and at the expiry instant: V2 (TTL 59.5 s) fails `1 ms before expiry`, V3 (`>=`) fails `at the expiry instant`, and the old file passed both. A25 and U204 are renamed to what they assert (A31 covers unmerged work; U203 covers land). U166 asserts no feature.json, no commit and a clean status (a mutant writing feature.json fails it; the old one passed). `mustRun` in U203 and U204. A24 uses `assert.doesNotThrow`. `shQuote()` quotes paths in U212's `sh -c` and in `installFeatureHook`. The `git-fixture.test.mjs` matcher is narrowed to `/Needed a single revision/`. Suite 468 of 468.
- [X] T107 Re-run `/speckit-tdd-verify` from a fresh session after T095–T106 (at least T095–T099). Its report must read PASS or PASS_WITH_GAPS before T064 (backfill) and T066 (`land`).
  - Done 2026-11-29: closed by the owner's decision at `a98d2db9` after six audit rounds; `tdd/verification.md` reads `PASS_WITH_GAPS` as an owner closure, not an independent audit (its Owner closure section lists the accepted gaps). T156 was not run.

## Phase 12: TDD remediation (from `tdd/verification.md`, re-audit T107 at `ffb5a469`)

The re-audit verdict is **FAIL**. The feature is not done, and `land` refuses, until T108–T111 are cleared and a further re-audit (T125) reads PASS or PASS_WITH_GAPS. Each test fix is its own TDD cycle: show the strengthened test failing against the named mutant, record the decisive failure line, then restore. Before T125, also run the negative-control sweep (T112), so the next audit does not find the next set of over-applying mutants.

- [X] T108 Finding 1 (HIGH): U170 (`.fork/ci/test/feature-cli.acceptance.test.mjs:609-617`) adds a third checkout holding another feature (for example `specs/009-f9`), whose `.specify/feature.json` must be byte-identical after `land`. Proof: the mutant ``if (held === `specs/${id}`) clearActive(path);`` → `if (held) clearActive(path);` at `bin/feature.mjs:264` fails U170; suite green.
  - Done 2026-11-29: U170 adds a third worktree `bystander` holding `specs/009-f9`; after `land` its `feature.json` must exist and be byte-identical. Mutant F7 (`if (held) clearActive(path);` in `releaseEverywhere`) fails the new U170 (`a checkout holding another feature keeps its feature.json`); the old U170 passed it. Suite 468 of 468.
- [X] T109 Finding 2 (HIGH): an abandon test (A31, or a new row tracing FR-030) has a second worktree holding the abandoned feature and the fork-main checkout held by another feature. After `abandon`, the worktree's `feature.json` is gone and fork-main's is unchanged. Proof: the mutant `releaseEverywhere(main, id);` → `clearActive(main);` at `bin/feature.mjs:196` fails it; suite green.
  - Done 2026-11-29: new U223: fork-main holds `specs/009-f9`, a side worktree holds `011-dropped`; after `abandon` the side worktree's `feature.json` is gone and fork-main's is byte-identical. Mutant AB (`releaseEverywhere(main, id)` -> `clearActive(main)`) fails U223 (`the worktree holding the abandoned feature is released`); the old file passes it (66 of 66). Suite 470 of 470.
- [X] T110 Finding 3 (HIGH): A31 (`feature-cli.acceptance.test.mjs:862`) asserts that the committed `spec.md` equals the previous one except for its Status line (one changed line in `git diff main~1 main -- specs/<id>/spec.md`). Proof: the mutant writing `# ${id}\n\n**Status**: ${abandoned}\n` in the `if (specText)` branch at `bin/feature.mjs:190` fails A31; suite green.
  - Done 2026-11-29: new U224 instead of A31: A31's `spec.md` exists only on the spec branch, so `abandon` takes the stub branch and F6's `if (specText)` line never runs there; no A31 assertion can catch F6. U224 commits a 9-line `spec.md` to main, then `abandon` must change only its Status line (`git diff --numstat` = `1\t1`). Mutant F6 fails U224 (`only the Status line of spec.md changed`); the old file passes it. Suite 470 of 470.
- [X] T111 Finding 4 (HIGH): pin the lock's liveness check with the real `pidAlive`, not a stub: `lockIsStale()` on a lock 60 min old owned by `process.pid` is false, and by an exited pid is true; `acquireLock(dir, { timeoutMs: 300 })` on a lock 60 min old owned by `process.pid` throws `lock is held by` and does not match `/stale/`. Proof: the mutants `if (lockIsStale(dir)) {` → `if (lockIsStale(dir, { isAlive: () => false })) {` (`lib/feature-git.mjs:78`) and `return true;` → `return false;` in `pidAlive` (`lib/feature-git.mjs:107`) each fail one of them; suite green.
  - Done 2026-11-29: new U225 and U226 in `feature-git.test.mjs` use the real `pidAlive`, with `process.pid` as the live owner and a checked-exited pid as the dead one. Mutant S3 (`lockIsStale(dir, { isAlive: () => false })` in `acquireLock`) fails U226 (`a live session's lock is never called stale`); S3b (`pidAlive` returns false) fails U225 (`a lock owned by a live pid is not stale`) and U226. The old `feature-git.test.mjs` (17 of 17) and U221 pass both. Suite 472 of 472.
- [X] T112 Negative-control sweep (from the verdict paragraph): for every test whose row says *every*, *only*, *releases*, *removes* or *keeps*, check that the fixture holds something the command must leave alone, and that the test asserts it was left alone. Record in the cycle log each test checked, and each one changed with its killed mutant. Proof: the cycle-log entry lists the rows checked; suite green.
  - Done 2026-11-29: 53 rows checked (the list is in the cycle log). Three lacked a negative control and now have one: A22 and U176 keep another feature's clean worktree and branch (mutant C1, `cleanUp` over every `fork/spec-*` branch, fails both); U165 leaves another checkout holding the same feature (mutant R1, `release` via `releaseEverywhere`, fails it). The old file passed both mutants. Suite 472 of 472.
- [X] T113 Finding 5 (MED): `--bash-pre` and `--bash-post` fail closed beyond unparseable stdin. Add a case with `.specify/feature.json` = `{broken` that expects a deny from `--bash-pre` and a `decision: "block"` from `--bash-post`. Proof: the mutants `const held = holder(root);` wrapped in `try {} catch {}` (`bin/feature-guard.mjs:60`) and an `if (e instanceof SyntaxError)` guard before the deny (`:144`) each fail it; suite green.
  - Done 2026-11-29: new U227 (`feature.json` = `{broken`, `ls` is denied with `feature-guard failed: .specify/feature.json is not valid JSON`) and U228 (a hidden-write command leaves `{broken`; `--bash-post` blocks and restores). `--bash-post` never parses `feature.json` (it compares raw text to the snapshot), so its case is a command corrupting the file, not a corrupt file before it. Mutants M1 (`holder` in try/catch) and M2 (`instanceof SyntaxError` before the deny) fail U227; P1 (`--bash-post` returns when `holder()` throws) fails U228. The old file (35 of 35) passed all three. Suite 474 of 474.
- [X] T114 Finding 6 (MED, owner decision): either make snapshot pruning safe under parallel sessions (skip `ENOENT` and unparsable files, `rmSync` with `force: true`, never remove another session's directory), with a test running several `--bash-pre` processes at once over old snapshots where every one must allow; or amend `data-model.md:82` and FR-015 to accept a spurious deny. Separately, either make `--bash-post` delete its snapshot as `data-model.md:82` says, or amend that line. Proof: the parallel test, or the amended text; suite green.
  - Done 2026-11-29: owner chose both code fixes (2026-11-29). `pruneSnapshots` skips files that vanish or can't be parsed, deletes with `force`, and never removes a session folder; `--bash-post` deletes its tool call's snapshot (`deleteSnapshot`); `findSnapshot` returns `null` for an emptied folder; `data-model.md` Shell snapshot says so. Red first: U229 (throws on a partial file), U230 (folder removed), U231 (6 parallel `--bash-pre` over 2,000 old snapshots: `feature-guard failed: ENOENT`), U232 (snapshot not deleted). Green, U231 three reruns green. Mutants K1, K2, K3 fail U229, U230, U232; dropping `?? null` fails U67. Suite 478 of 478.
- [X] T115 Finding 7 (MED): the lock refusals (stale and timeout) go out as `feature: refused: …` (exit 1) per `contracts/feature-cli.md:8`, not as a stack trace. U221 asserts `/^feature: refused: lock is held by/m` and that stderr has no stack-trace (`at …`) lines. Proof: the current code fails the strengthened U221; suite green after the fix.
  - Done 2026-11-29: `acquireLock` throws `LockBusy` (exported from `lib/feature-git.mjs`) for both the stale and the timeout refusal; `feature.mjs` reports it as `feature: refused: …`, exit 1. Red first: U221 (`reported as feature: refused:`) and U226 (no `LockBusy` export). Mutants: the timeout back to `Error` fails U226; the CLI not mapping `LockBusy` fails U221. The timeout path is pinned at unit level only (U226): reaching it through the CLI means waiting out the 30 s timeout. Suite 478 of 478.
- [X] T116 Finding 8 (MED): U181 has two checkouts holding the same feature, and `list` must name both. Proof: the mutant `held.join(', ')` → `held[0]` at `bin/feature.mjs:351` fails U181; suite green.
  - Done 2026-11-29: U181's fork-main checkout also holds `011-foo-bar`, and the line must read `held in <fork-main>, <spec worktree>`. Mutant L1 (`held.join(', ')` -> `held[0]`) fails the new U181 (`both holders, fork-main first`); the old U181 passed it. Suite 478 of 478.
- [X] T117 Finding 9 (MED): U203's land and A30's phase 2 run under `TZ=Pacific/Kiritimati` and `TZ=Pacific/Pago_Pago`, as U204 does, and a row claims the local date for `land`. Proof: the mutant `date: new Date().toISOString().slice(0, 10)` at `bin/feature.mjs:117` (and at `:134`) fails them at any hour; suite green.
  - Done 2026-11-29: U203 (renamed: the local calendar date, not UTC) runs its fork-lane `land` under `TZ=Pacific/Kiritimati` and `Pacific/Pago_Pago`, as U204 does. New U233 does the same for a staged phase 2 and checks the Status and the ledger row date. Mutants writing the UTC date: D1 (fork-lane Status) fails U203; D2 (phase-2 Status) and D3 (ledger row) fail U233. The old U203 passed D1 and A30 passed D2 and D3. Suite 479 of 479.
- [X] T118 Finding 10 (MED, owner decision): `where` prints the lane as `contracts/feature-cli.md:79` says, and U180 pins the checkout and lane lines; or the contract drops the lane. Proof: the mutant dropping ``console.log(`checkout: ${root}`)`` at `bin/feature.mjs:327` fails U180; suite green.
  - Done 2026-11-29: owner chose to print the lane (2026-11-29). `where` prints `holder: …`, `checkout: <path>`, `lane: <lane>` (from the holder's `reservation.json` on main, `-` when unheld or there is none); the contract states the three lines. U180 asserts the whole output in three states (unheld, held without a record, env-held with a fork-lane record). Red first; mutants W1 (no checkout line) and W2 (lane always `-`) each fail it; the old U180 passed W1. Suite 479 of 479.
- [X] T119 Finding 11 (MED): add `set <id> --checkout <other checkout>` (writes the other checkout only) and a `set` in a session held through `SPECIFY_FEATURE_DIRECTORY`, which must exit 1 (FR-014). Proof: the mutants `toplevel(checkout ?? process.cwd())` → `toplevel(process.cwd())` (`bin/feature.mjs:69`) and `holder(root)` → `holder(root, {})` (`:70`) each fail one; suite green.
  - Done 2026-11-29: new U234 (`set 009-f9 --checkout <side>` from fork-main writes the side worktree only) and U235 (`set` with `SPECIFY_FEATURE_DIRECTORY=specs/010-f10` exits 1, writes nothing). Mutant SC (`toplevel(process.cwd())`) fails U234; SE (`holder(root, {})`) fails U235; the old file (69 of 69) passed both. Suite 481 of 481.
- [X] T120 Finding 12 (MED): unit tests for `upsertLedger()` in `feature-land.test.mjs`: appending to a ledger that ends in `\n` gives no blank line before the row; a row with the same Spec link is replaced; a non-table line mentioning the spec link is left alone. Proof: the mutants `text.replace(/\n*$/, '').split('\n')` → `text.split('\n')` and dropping the `l.startsWith('|') &&` test (`lib/feature-land.mjs:65-66`) each fail one; suite green.
  - Done 2026-11-29: new U236–U238 in `feature-land.test.mjs`, each an exact-text `assert.equal`: an appended row follows the table with no blank line for ledger endings `\n`, `\n\n\n` and none; a row with the same Spec link is replaced in place; a prose line mentioning the link is kept and the row appended. UP1 (`text.split('\n')`, no trim) fails U236–U238; UP2 (no `l.startsWith('|') &&`) fails U238. The audit recorded both surviving the suite at `ffb5a469`. Suite 484 of 484.
- [X] T121 Finding 13 (MED): a rerun of `new … --lane staged --pr 601` after a partial failure with `--pr 600` does not resume 600's reservation. Proof: the mutant dropping `&& samePr` at `bin/feature.mjs:374` fails it; suite green.
  - Done 2026-11-29: new U239: `new foo-bar --lane staged --pr 600` fails partway (exit 3); `new foo-bar --lane staged --pr 601` must exit 1 with `name "foo-bar" is already used by specs/011-stage-pr-600-foo-bar`, reserve nothing and make no 601 worktree. The task said the rerun must not resume 600's reservation; the real code refuses it as a used name (FR-010), so the test pins that. The mutant dropping `&& samePr` fails U239; the old file (71 of 71) passed it. Suite 485 of 485.
- [X] T122 Finding 14 (MED): A24 (`feature-cli.acceptance.test.mjs:784-792`) asserts the committed ledger row for its spec link, or is merged into A28 with its row updated. Proof: the mutant `upsertLedger(readFileSync(ledger, 'utf8'), row)` → `readFileSync(ledger, 'utf8') + '\n'` at `bin/feature.mjs:140` fails A24 on its own; suite green.
  - Done 2026-11-29: A24 also reads the committed `.fork/staged-prs.md`: exactly one line names `[specs/<id>/]`, it matches the landed row (`#600`, `staged`, `via [fork #41](…) (`<sha8>`)`, `staged`, `—`), and it is the last line. The mutant writing the ledger back unchanged plus a newline (no `upsertLedger`) fails A24 on its own (`one ledger row for the spec`); the old A24 passed it. Suite 485 of 485.
- [X] T123 Finding 15 (MED): split U125 (`feature-land.test.mjs:59-69`) into one test per case, with test-list rows to match. Proof: the V7 and V8 mutants each fail exactly one of the split tests; suite green.
  - Done 2026-11-29: U125 is split: U125 keeps the base case, new U240 the later pre-merge heading (T095's case), new U241 the exact `(post-merge)` marker (T103's case), each with its own row. Replayed: V7 (sticky post-merge heading) fails U240 only; V8 (marker loosened to `post-merge`) fails U241 only. Suite 487 of 487.
- [X] T124 Finding 16 (LOW): name U207's and U208's merge dates; make U221's dead pid robust (for example, assert the pid is not alive before use); re-read `owner.json` once in `acquireLock`'s stale path; fix `upsertLedger`'s comment, or append at the end of the table. Proof: suite green.
  - Done 2026-11-29: the LOW batch. U207 and U208's merge dates are named (`STREAM_DATE`, `PR16_DATE`, `PR33_DATE`, beside `PR9_DATE`) and their expected Status lines derive from them. U221 asserts its pid is gone (`ESRCH`) before using it. `acquireLock`'s stale path retries when the lock vanishes between `lockIsStale()` and its own read, instead of a raw `ENOENT`. `upsertLedger`'s comment says it appends as the last line. Suite 487 of 487.
- [X] T125 Re-run `/speckit-tdd-verify` from a fresh session after T108–T124 (at least T108–T112). Its report must read PASS or PASS_WITH_GAPS before T064 (backfill) and T066 (`land`). When it does, the owner also ticks T063, T082, T094 and T107, which share that condition and otherwise keep `land`'s gate shut.
  - Done 2026-11-29: closed by the owner's decision at `a98d2db9` after six audit rounds; `tdd/verification.md` reads `PASS_WITH_GAPS` as an owner closure, not an independent audit (its Owner closure section lists the accepted gaps). T156 was not run.

## Phase 13: TDD remediation (from `tdd/verification.md`, re-audit T125 at `0a1d3ba8`)

The re-audit verdict is **FAIL**. The feature is not done, and `land` refuses, until T126–T127 are cleared and a further re-audit (T139) reads PASS or PASS_WITH_GAPS. Each test fix is its own TDD cycle: show the strengthened test failing against the named mutant, record the decisive failure line, then restore. Before T139, also run T138, a bystander sweep by *data* rather than by row wording, so the next audit does not find the next missing control.

- [X] T126 Finding 1 (HIGH): a staged-lane `land` fixture whose `origin/main` also holds another feature's fork PR merge (for example `mergeRemotePr(origin, 'stage/pr-700-other', 52)`). Before this feature's PR merges, `land` stops with "merge the fork PR" and changes nothing. After it merges, the Status reads `via fork PR #41` and the ledger row names `[fork #41]`, not #52. Proof: the mutant ``/^Merge pull request #\d+ /.test(sub) && sub.endsWith(`/${codeBranch}`)`` → `/^Merge pull request #\d+ /.test(sub)` at `bin/feature.mjs:148` fails it; suite green.
  - Done 2026-11-29: new U242: `origin/main` also holds fork PR #52 for `stage/pr-700-other`. Before #41 merges, `land` prints `merge the fork PR, then run land again` and leaves main, the ledger and both worktrees unchanged; after #41 merges, the Status reads `via fork PR #41` and the ledger row names `[fork #41]`, not #52. Mutant N14 (any PR merge counts) fails U242 (`another PR merge does not count as the feature PR`); the old A28 passes it.
- [X] T127 Finding 2 (HIGH): U232 (`.fork/ci/test/feature-guard.acceptance.test.mjs:460-472`), or a new row tracing FR-011, writes a second snapshot `tu-other` in the same session and asserts it still exists after `tu-same`'s `--bash-post`. Proof: the mutant ``rmSync(join(snapshotDir(stateDir, sessionId), `${toolUseId}.json`), { force: true })`` → `rmSync(snapshotDir(stateDir, sessionId), { recursive: true, force: true })` at `lib/feature-state.mjs:130` fails it; suite green.
  - Done 2026-11-29: U232 now has a parallel call: `tu-other` takes its snapshot before `tu-same` and is still running when `tu-same`'s `--bash-post` deletes its own. `tu-other`'s snapshot is kept, then its own post checks and deletes it. Mutant SN5 (delete the whole session folder) fails U232 (`the snapshot of a parallel call in the same session is kept`); the old U232 passes it.
- [X] T128 Finding 3 (MED): A33's fixture (or a new `check-status` row, FR-031) includes a spec folder holding only `reservation.json`, as spec 010 does on main, and `check-status` exits 0. Proof: removing ``if (!files.includes(`specs/${id}/spec.md`)) continue;`` at `bin/feature.mjs:83` fails it; suite green.
  - Done 2026-11-29: A33's fixture also holds `specs/010-reserved/` with only `reservation.json` (spec 010's own shape on main); `check-status` still exits 0 after the backfill. The mutant removing check-status's `spec.md` skip fails A33 (`git show HEAD:specs/010-reserved/spec.md` fails); the old A33 passes it.
- [X] T129 Finding 4 (MED): U181's `009-f9` assertion is end-anchored (`/^009-f9\s+Draft\s+-$/m`, `.fork/ci/test/feature-cli.acceptance.test.mjs:351`). Proof: the mutant ``holders.filter(h => h.held === `specs/${folder}`)`` → `holders.filter(h => h.held)` at `bin/feature.mjs:357` fails U181; suite green.
  - Done 2026-11-29: U181's `009-f9` line is end-anchored (`/^009-f9\s+Draft\s+-$/m`, `an unheld feature lists no holders`). The mutant `holders.filter(h => h.held)` (every holder listed on every feature) fails U181; the old U181 passes it.
- [X] T130 Finding 5 (MED): U158 also refuses a name used by a `fork/spec-012-<name>` branch that has no spec folder on main. Proof: the mutant ``b.endsWith(`/${name}`) || b.endsWith(`-${name}`)`` → ``b.endsWith(`/${name}`)`` at `bin/feature.mjs:395` fails it; suite green.
  - Done 2026-11-29: U158 also refuses `baz` when only the branch `fork/spec-012-baz` uses it (no spec folder on main), with `already used by branch fork/spec-012-baz`, and reserves nothing. The mutant matching only `/<name>` branch endings fails U158; the old U158 passes it.
- [X] T131 Finding 6 (MED): U77 allows a held checkout's write to a nested path such as `docs/specs/009-x/a.md`, and U93 allows `sed -n 1p .specify/feature.json` and `perl -ne print .specify/feature.json`. Proof: the mutants `/^specs\/([^/]+)\//` → `/specs\/([^/]+)\//` at `lib/feature-guard.mjs:22` and `(?:sed|perl)\s+(?:-\w*\s+)*-\w*i` → `(?:sed|perl)\s` at `lib/feature-shell.mjs:17` each fail one; suite green.
  - Done 2026-11-29: U77 also allows `docs/specs/009-x/a.md` in a checkout held by 011; U93 also does not flag `sed -n 1p .specify/feature.json` or `perl -ne print .specify/feature.json`. The unanchored `specs/` mutant fails U77 only (`docs/specs/009-x/a.md`); the `(?:sed|perl)\s` mutant fails U93 only (`sed -n 1p …`). The old U77 and U93 each pass their mutant.
- [X] T132 Finding 7 (MED): `parseStatus` rejects `Landed 2026-13-01 via abc1234` (`feature-model.test.mjs`, FR-026), and LOW FM8: rejects `Landed 2026-11-24 via fork PR #0`. Proof: the mutants `if (sha && isDate(sha[1]))` → `if (sha)` at `lib/feature-model.mjs:73` and `#([1-9]\d*)` → `#(\d+)` at `:74` each fail one; suite green.
  - Done 2026-11-29: U34 also rejects `Landed 2026-13-01 via abc1234` (the SHA form's date); new U243 rejects `via fork PR #0` and `#09`. Mutant `if (sha)` (no date check) fails U34 only; mutant `#(\d+)` fails U243 only; the old feature-model file passes both (35 of 35).
- [X] T133 Finding 8 (MED): a `--bash-pre`/`--bash-post` pair in an **unheld** checkout leaves no snapshot behind. Proof: the mutant `deleteSnapshot(…)` → `if (snap.holder) deleteSnapshot(…)` at `bin/feature-guard.mjs:83` fails it; suite green.
  - Done 2026-11-29: new U244: in an unheld checkout, `--bash-pre` writes the snapshot and `--bash-post` prints nothing and deletes it. The mutant that deletes only for held snapshots fails U244 (`the snapshot is deleted`); U232 and the whole old guard acceptance file (39 of 39) pass it.
- [X] T134 Finding 9 (MED): a PR-lane `land` with an unreachable `origin` stops and changes nothing (no merge, no Status commit, `main` unchanged). Proof: the mutant `return { prMerged: false, ahead: 0, fastForward: true };` → `prMerged: true` at `bin/feature.mjs:158` fails it; suite green.
  - Done 2026-11-29: new U245: after phase 1 and a push, `origin` points at a path that does not exist; `land` leaves main, the Status (`Spec landed — awaiting fork PR`), the ledger and both worktrees unchanged. The mutant returning `prMerged: true` on a failed fetch fails U245 (`main unchanged`); the old acceptance file passes it (73 of 73).
- [X] T135 Finding 10 (MED): the Bash guard matches `--dry-run` only among `backfill-status`'s own arguments. `feature.mjs backfill-status && git push --dry-run origin x` and `feature.mjs backfill-status; echo --dry-run` are owner-only in `feature-shell.test.mjs`, and `backfill-status --dry-run` still is not (U213). Proof: both new cases fail against `lib/feature-shell.mjs:7` at `0a1d3ba8`; suite green.
  - Done 2026-11-29: `ownerOnlyCommand` now looks for `--dry-run` only in `backfill-status`'s own arguments, up to the first `;`, `&`, `|`, newline or `)`. U86 adds `… backfill-status && git push --dry-run origin x` and `… backfill-status; echo --dry-run` as owner-only; both were exempted by the old code (red: `AssertionError … && git push --dry-run origin x`). U87 (`backfill-status --dry-run --repo …` exempt) and U213 still pass.
- [X] T136 Finding 11 (MED): pin pruning's `force: true` deterministically (a listed file removed before `rmSync` reaches it), and mark U231 in its row as a concurrency probe. Proof: the mutant dropping `{ force: true }` at `lib/feature-state.mjs:123` fails the deterministic test on every run; suite green.
  - Done 2026-11-29: new U246 removes the old snapshot from inside `fs.readFileSync` (patched on `node:fs`, then `syncBuiltinESMExports()`), right after pruning reads it, so the race happens on every run; `pruneSnapshots` must not throw. The mutant dropping `{ force: true }` fails U246 on 3 of 3 runs (`ENOENT … lstat …/old.json`); the old feature-state file passes it (19 of 19). U231's row now says it is a concurrency probe.
- [X] T137 Findings 12–13 (LOW): fix `finishedFeature`'s misplaced JSDoc (`feature-cli.acceptance.test.mjs:623-631`); one `heldCheckout(repo, name, id)` factory for the four hand-built `side` holders; U235 asserts the full refusal text; U226 uses `assert.throws(fn, { … })`; consider trimming A24's cell regex (overlaps U172/U173). Correct the T113–T124 "Done 2026-11-28" notes to 2026-11-29. Proof: suite green; `git diff` touches no assertion's strength.
  - Done 2026-11-29: the LOW batch. `finishedFeature`'s JSDoc is back above it; one `heldCheckout(repo, name, id)` factory replaces the hand-built holders in U165, U170 (two), U223 and U234; U226 uses `assert.throws(fn, { constructor: LockBusy, message })` (S3 and a plain-Error timeout each still fail it). U235's full refusal text was a real red: `set` under `SPECIFY_FEATURE_DIRECTORY` gave the generic hold refusal, which says to release first, and release refuses there. `set` now gives release's refusal (shared `refuseEnvHold()`), and the `set` contract says so. 33 `Done` notes (T090–T106, T108–T124) now carry their commit's date, 2026-11-29. A24's cell regex is kept. Suite 492 of 492.
- [X] T138 Bystander sweep by data: for every function that selects among several items (PR merges, snapshots, holders, branches, worktrees, spec folders, ledger rows), check that at least one test's fixture holds an item of the same kind that must **not** be selected, and that the test asserts it was not. List each function with its control (or the control added) in the cycle log. This replaces T112's keyword sweep, which missed T126 and T127 because their rows don't use the keywords.
  - Done 2026-11-29: bystander sweep by data: 18 over-selection mutants, one per selecting function (PR merges, merge subjects, snapshots, holders, branches, worktrees, spec folders, ledger rows, paths), each run alone against the full suite. 14 were killed by an existing control. 4 survived: B3-B5 (`refuseUsedName` by substring, for folders, branches and worktrees) and B8 (`namesBranch` without its start anchor). New U247 and U248 kill them. The table is in the cycle log. Suite 494 of 494.
- [X] T139 Re-run `/speckit-tdd-verify` from a fresh session after T126–T138 (at least T126, T127, T138). Its report must read PASS or PASS_WITH_GAPS before T064 (backfill) and T066 (`land`). When it does, the owner also ticks T063, T082, T094, T107 and T125, which share that condition and otherwise keep `land`'s gate shut.
  - Done 2026-11-29: closed by the owner's decision at `a98d2db9` after six audit rounds; `tdd/verification.md` reads `PASS_WITH_GAPS` as an owner closure, not an independent audit (its Owner closure section lists the accepted gaps). T156 was not run.

## Phase 14: TDD remediation (from `tdd/verification.md`, re-audit T139 at `b0afb276`)

The re-audit verdict is **FAIL**. The feature is not done, and `land` refuses, until T140–T144 are cleared and a further re-audit (T156) reads PASS or PASS_WITH_GAPS. Each test fix is its own TDD cycle: show the strengthened test failing against the named mutant (or, for T140 and T152, against the real code), record the decisive failure line, then restore. T140 changes code: its red is the new fixture against today's `bin/feature.mjs`.

- [X] T140 Finding 1 (HIGH, real defect): phase 2's ledger "Merged into fork" SHA is the feature's fork PR merge commit (research R15), not `origin/main`'s tip (`bin/feature.mjs:144`). `mergeRemotePr` returns the merge commit it makes; U172 (`.fork/ci/test/feature-cli.acceptance.test.mjs:911`) and U173 (`:936`) take their expected SHA from it instead of `rev-parse origin/main`; a new row (FR-019) merges #52 **after** #41 and before phase 2, and the row names #41's merge commit. Proof: the new test fails against `b0afb276`'s `bin/feature.mjs`, then passes; suite green.
  - Done 2026-11-29: phase 2 takes the ledger's merge SHA from the feature PR's own merge commit (`forkPrMerge` returns its number and short SHA in one lookup), not `origin/main`'s tip. `mergeRemotePr` returns the merge commit it makes; U172 and U173 take their expected SHA from it. New U249 merges #52 after #41: red against `b0afb276` (`a96d63a4`, #52's merge, where #41's `78f363d5` belongs), green now. Suite green.
- [X] T141 Finding 3 (HIGH): a `--hook` MultiEdit of `.specify/feature.json` in a held checkout that switches `feature_directory` is denied, and one that keeps it is allowed (next to U97, FR-011, `contracts/guard.md:23`). Proof: the mutant `toolInput.edits ?? [toolInput]` → `[toolInput]` at `bin/feature-guard.mjs:25` fails it; suite green.
  - Done 2026-11-29: new U251 sends `--hook` a MultiEdit of a held checkout's feature.json: one that switches the holder is denied naming the feature after all edits (009-f9), one whose last edit puts the holder back is allowed. First run passed (fork first-run rule); the mutant `toolInput.edits ?? [toolInput]` → `[toolInput]` fails it, and so does applying only the first edit; HEAD's file passed the first mutant 40 of 40. Suite green.
- [X] T142 Finding 4 (HIGH): U55 (`.fork/ci/test/feature-state.test.mjs`) also treats `{"feature_directory": ""}` as an error, never "not held" (FR-015). Proof: the mutant `typeof dir !== 'string' || dir === ''` → `typeof dir !== 'string'` at `lib/feature-state.mjs:25` fails it; suite green.
  - Done 2026-11-29: U55 also requires `{"feature_directory": ""}` to throw. First run passed (fork first-run rule); mutant X30 (`|| dir === ''` dropped at `lib/feature-state.mjs:25`) fails it with `Missing expected exception`; HEAD's file passed X30 20 of 20. Suite green.
- [X] T143 Finding 5 (HIGH): an upstream-bound feature's ledger row reads `to be opened` and `own` (an upstream-lane phase-2 landing, or a `ledgerRow` unit test with `lane: 'upstream'`, FR-019). Proof: the mutants `${record.lane === 'staged' ? 'staged' : 'own'}` → `staged` and `${record.lane === 'staged' ? UPSTREAM_PR(record.pr) : 'to be opened'}` → `${UPSTREAM_PR(record.pr)}` at `lib/feature-land.mjs:58` each fail it; suite green.
  - Done 2026-11-29: new U252 pins an upstream-lane `ledgerRow` whole: `to be opened | own | …`. First run passed (fork first-run rule); X29 (Kind always `staged`) and X45 (PR always `UPSTREAM_PR`, giving `[#undefined]`) each fail it; HEAD's file passed each 24 of 24. Suite green.
- [X] T144 Finding 2 (HIGH smell): U246 (`.fork/ci/test/feature-state.test.mjs:156-174`) drops the tautological `assert.ok(!existsSync(old))`, asserts the wrapper fired exactly once, and adds a second old snapshot that must still be removed; the patch assignment moves inside the `try`. Proof: K4 (`rmSync` without `force` at `lib/feature-state.mjs:123`) still fails U246, and the mutant that returns from `pruneSnapshots` after its first delete fails it too; suite green.
  - Done 2026-11-29: U246 drops the tautological `!existsSync(old)` (the wrapper itself removes it), counts the wrapper's firings (exactly 1), adds a second old snapshot `older` that must still be removed, and patches inside the `try`. K4 (`rmSync` without `force`) still fails it; the mutant returning after the first delete fails it (`the prune continued past the raced snapshot`); HEAD's file passed that mutant 20 of 20. Suite green.
- [X] T145 Finding 6 (MED): a phase-2 `land` with a staged file in the fork-main checkout refuses, lists the file and changes nothing (FR-021). Proof: removing `refuseBusyMain(main, 'origin/main');` at `bin/feature.mjs:137` fails it; suite green.
  - Done 2026-11-29: new U253: after phase 1, a push and #41's merge, a staged `notes.md` in the fork-main checkout makes phase 2 refuse (exit 1, the refusal line and the listed file), with main, Status, ledger, the staged file and both worktrees unchanged. First run passed (fork first-run rule); removing phase 2's `refuseBusyMain(main, 'origin/main')` fails it (exit 0: phase 2 ran); HEAD's file passed that mutant 76 of 76. Suite green.
- [X] T146 Finding 7 (MED): U245 (`.fork/ci/test/feature-cli.acceptance.test.mjs:886-898`) merges and fetches #41 on origin before breaking the URL, and asserts `land`'s exit status, its stop line and no stack trace (`^\s+at `). Proof: dropping `remoteState`'s fetch `catch` (`bin/feature.mjs:161-165`) and RS11 (`prMerged: true`) each fail it; suite green. <!-- markdownlint-disable-line MD038 -->
  - Done 2026-11-29: U245 now merges #41 on origin and fetches it before breaking the URL, so only the failed fetch can stop phase 2, and asserts exit 0, the stop line `merge the fork PR, then run land again` and no stack trace. Dropping `remoteState`'s fetch `catch` fails it (exit 1, `Command failed: git … fetch -q origin`); RS11 (`prMerged: true` in the catch) fails it (phase 2 ran: `main is 2 commits ahead`); HEAD's file passed each 77 of 77. Suite green.
- [X] T147 Finding 8 (MED): a rerun of `new foo --lane upstream` after a partial `new foo --lane fork` is refused as a used name and resumes nothing (next to U239, FR-010). Proof: the mutant dropping `record.lane === lane &&` at `bin/feature.mjs:387` fails it; suite green.
  - Done 2026-11-29: new U254: a fork-lane `new foo` reserves 011-foo and fails at the spec worktree (`.worktrees` read-only, exit 3); the rerun `new foo --lane upstream` is refused as a used name (exit 1), reserves nothing and creates no code worktree or branch. First run passed (fork first-run rule); dropping `record.lane === lane &&` in `resumableReservation` fails it (exit 3: it resumed the fork reservation); HEAD's file passed that mutant 77 of 77. Suite green.
- [X] T148 Finding 9 (MED): `new --lane upstream` with `upstream/main` exactly 1 commit ahead of `main` is refused (next to A9, FR-005). Proof: `behind > 0` → `behind > 1` at `bin/feature.mjs:421` fails it; suite green.
  - Done 2026-11-29: new U255: `upstream/main` exactly 1 commit ahead makes `new --lane upstream` refuse (exit 1) and reserve nothing. Its exact refusal text was red against the real code: `main is 1 commits behind`; the count now takes `commit` for 1. Mutant X9 (`behind > 0` → `behind > 1`) fails it (exit 0, reserved); HEAD's file passed X9 78 of 78. A9 still passes. Suite green.
- [X] T149 Finding 10 (MED): `land` rerun on a fork-lane feature that has fully landed exits 0, prints `has already landed: Landed …`, and changes nothing (end to end, next to U120, FR-017). Proof: `${specMerged ? 'main' : branch}` → `${branch}` at `bin/feature.mjs:105` fails it; suite green.
  - Done 2026-11-29: new U256: after a fork-lane `land` (spec branch removed), a rerun exits 0, prints `<id> has already landed: Landed <date> via <sha>` and leaves `main` and the working tree unchanged. First run passed (fork first-run rule); X13 (`${specMerged ? 'main' : branch}` → `${branch}`) fails it (exit 1, `git show fork/spec-011-foo-bar:…` fails); HEAD's file passed X13 79 of 79. Suite green.
- [X] T150 Finding 11 (MED): in a session held through `SPECIFY_FEATURE_DIRECTORY` with no `feature.json`, a command that creates one is undone by `--bash-post` (the file is removed) with the block message (`contracts/guard.md:34`, "added"; next to U101/U102). Proof: `if (snap.featureJson === null) rmSync(file, { force: true });` → `if (snap.featureJson === null) {}` at `bin/feature-guard.mjs:88` fails it; suite green.
  - Done 2026-11-29: new U257: in a session held through `SPECIFY_FEATURE_DIRECTORY` with no feature.json, a command that adds one is undone by `--bash-post` (the file is removed) with the block message. First run passed (fork first-run rule); X15 (the `rmSync` for a null snapshot made a no-op) fails it; HEAD's file passed X15 41 of 41. Suite green.
- [X] T151 Finding 12 (MED): in an unheld checkout, `--bash-pre` allows a shell write to `.specify/feature.json` (`contracts/guard.md:29`, held checkouts only). Proof: `held && writesActiveFeature(` → `writesActiveFeature(` at `bin/feature-guard.mjs:61` fails it; suite green.
  - Done 2026-11-29: new U258, the negative control for A19: in an unheld checkout `--bash-pre` allows `echo '{}' > .specify/feature.json` (silent, exit 0). First run passed (fork first-run rule); X16 (`held && writesActiveFeature(` → `writesActiveFeature(`) fails it (a deny); HEAD's file passed X16 42 of 42. Suite green.
- [X] T152 Finding 13 (MED, code change): `ownerOnlyCommand` (`lib/feature-shell.mjs:6-9`) checks every `feature.mjs` subcommand in the command, and its argument scan also stops at `#`. `feature-shell.test.mjs` U86 adds `F backfill-status --dry-run && F backfill-status`, `F backfill-status --dry-run; F land 010-x` and `F backfill-status # --dry-run` (F = `node .fork/ci/bin/feature.mjs`) as owner-only. Proof: all three return `null` against `b0afb276` (red), then pass; U87 and U213 still pass; suite green.
  - Done 2026-11-29: `ownerOnlyCommand` checks every `feature.mjs` call in the command and stops a call's arguments at `#`. U86 adds `F backfill-status --dry-run && F backfill-status`, `F backfill-status --dry-run; F land 010-x` and `F backfill-status # --dry-run` as owner-only: all three returned `null` against `b0afb276` (red), and now return `backfill-status`, `land`, `backfill-status`. U87 and U213 still pass. Suite green.
- [X] T153 Finding 14 (MED): U232 (`.fork/ci/test/feature-guard.acceptance.test.mjs:470-487`) is split into one test per behavior, and `tu-other`'s snapshot carries a different `featureJson` from `tu-same`'s, so "checks against its own snapshot" is observable. Proof: removing `findSnapshot`'s exact-match lookup (`lib/feature-state.mjs:95`) fails the parallel-call test; SN5 still fails it; suite green.
  - Done 2026-11-29: U232 is split by behavior: U232 keeps its own-snapshot deletion (after an unchanged command and after a restore); new U259 keeps a parallel call's snapshot; new U260 gives tu-other a snapshot with different bytes from tu-same's and shows its post-hook restores to tu-other's own bytes, while tu-same keeps its snapshot. Removing `findSnapshot`'s exact-match lookup fails U260; SN5 fails U259 and U260; HEAD's file passed the lookup mutant 43 of 43. Suite green.
- [X] T154 Finding 15 (MED): the suite removes its fixture repos. Proof: `T=$(mktemp -d) && TMPDIR=$T node --test --test-isolation=none .fork/ci/test/ && du -sk $T` reports under 1 MiB (today 110–124 MiB per run); suite green.
  - Done 2026-11-29: new `test/helpers/temp-root.mjs`, imported first by all 36 test files: it points `TMPDIR` at one `fork-ci-run-` folder per test process and removes it at exit, so fixture repos, remotes, `run-folder`'s Python venv and Node's compile cache all go with it. Measured with a fresh `TMPDIR` and `node --test test/`: 120868 KB left at `4d800313` (red), 0 KB now. No product code changed. Suite green.
- [X] T155 Finding 16 (LOW batch): `reportAhead` writes `1 commit` (pin it: mutant X10 at `bin/feature.mjs:232`); U39 also reports `rebase-apply` (X44, `lib/feature-git.mjs:40`); U226 asserts the elapsed time is at least its timeout and reuses a shared regex escaper; U86's and U93's names describe their cases; settle research R15's ledger Title ("the fork PR subject") against the code (the spec's `#` heading): change one, owner's call. Proof: each named mutant fails its test; suite green.
  - Done 2026-11-29: the LOW batch. New U261 pins `reportAhead`'s singular end to end (X10 prints `1 commits`: fails). U39 runs both rebase backends and checks each left its state folder (X44, dropping `rebase-apply`: fails on `--apply`). U226 measures the wait (Y2, an immediate `LockBusy`: `refused after 8 ms`) and uses the shared `escapeRegExp` (new `test/helpers/text.mjs`, also behind the CLI tests' `escape`). U86 and U93 are renamed to say what they hold; U86 adds the pipe, newline and `$( … )` separators (dropping `|` or `)` from the argument scan fails it). R15's Title: the owner chose the fork PR title, done in `138946c2` (U250). X2 left as near-equivalent. Suite green.
- [X] T156 Re-run `/speckit-tdd-verify` from a fresh session after T140–T155 (at least T140–T144). Its report must read PASS or PASS_WITH_GAPS before T064 (backfill) and T066 (`land`). When it does, the owner also ticks T063, T082, T094, T107, T125 and T139, which share that condition and otherwise keep `land`'s gate shut.
  - Done 2026-11-29: closed by the owner's decision at `a98d2db9` after six audit rounds; `tdd/verification.md` reads `PASS_WITH_GAPS` as an owner closure, not an independent audit (its Owner closure section lists the accepted gaps). T156 was not run.
