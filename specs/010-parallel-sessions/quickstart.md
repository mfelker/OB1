# Quickstart: validate safe parallel sessions

Runnable checks that the feature works end to end. Behavior is defined in [contracts/](contracts/), and entities in [data-model.md](data-model.md). Paths are relative to the spec worktree `/Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions` unless stated.

## 0. Prerequisites

- Node 26 and git 2.40 or later (`node -v`, `git --version`).
- `git config core.hooksPath` prints `.fork/githooks` (set once per clone, VP-005).
- `git fetch upstream && git fetch origin` has been run recently (needed only for the upstream and staged lanes in §3).

## 1. Unit and acceptance suites

```bash
node --test .fork/ci/test/
```

Expected: all suites pass, including the new `feature-*.test.mjs` and the existing `principle-v-guard*` and `tdd-target` suites (spec Testing Requirements). Everything runs on throwaway git fixtures, with no network.

## 2. Reservation in a scratch clone (US1 scenarios 1, 4, 6, 7, 8)

```bash
S=$(mktemp -d) && git clone -q --no-local /Users/mfelker/Projects/ob1 "$S/ob1" && cd "$S/ob1"
git switch -q main && echo junk > stray.txt && git add stray.txt && echo edit >> README.md
node /Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/bin/feature.mjs new demo-a --lane fork
git show --stat --format=%s HEAD      # one commit: only specs/011-demo-a/reservation.json
git status --short                     # "A  stray.txt" and " M README.md" exactly as before
cat .worktrees/spec-011-demo-a/.specify/feature.json   # {"feature_directory": "specs/011-demo-a"}
```

- **Concurrency**: start two `new demo-b` / `new demo-c` runs at the same moment in two terminals. They end with 012 and 013, never the same number. SC-002 needs 20 such trials with no duplicate.
- **Mid-merge refusal**: start a conflicting merge in the scratch clone and run `new`. It exits `1` and nothing is reserved.

## 3. The other lanes (US1 scenarios 2, 3, 9)

In the scratch clone:

```bash
node <worktree>/.fork/ci/bin/feature.mjs new demo-up --lane upstream
git -C .worktrees/contrib-demo-up rev-parse --abbrev-ref @{u}   # error: no upstream configured
node <worktree>/.fork/ci/bin/feature.mjs new demo-st --lane staged --pr 513
git -C .worktrees/stage-pr-513-demo-st log -1 --format=%H        # = upstream pull/513/head
```

Then move `refs/remotes/upstream/main` one commit ahead of `main` (in the scratch clone only) and rerun `new x --lane upstream`. It refuses, says `main` is 1 commit behind, and prints the sync procedure.

## 4. Specify into the reserved folder (US1 scenario 5)

In `.worktrees/spec-011-demo-a`, start `claude` and run `/speckit-specify demo`. The spec is written to `specs/011-demo-a/spec.md`, and no `specs/012-*` folder appears.

## 5. Guard in a real session (US2)

In the scratch clone's `spec-011-demo-a` worktree, with the scratch clone's settings registering the guard, ask the agent to:

| Ask | Expected |
|-----|----------|
| edit `specs/009-stage-pr-513-mcp-auth-401/spec.md` | refused: belongs to 009 (scenario 3) |
| `/speckit-specify another feature` | refused, with the bootstrap command (scenario 1) |
| change `.specify/feature.json` to 009 | refused, with the release-then-set steps (scenario 8) |
| `echo '{}' > .specify/feature.json` | refused before it runs (scenario 10) |
| run a script that rewrites `.specify/feature.json` | after it runs, the file is restored and the agent is told (scenario 10) |
| run `node .fork/ci/bin/feature.mjs release` | refused, owner only (scenario 9) |
| edit `specs/011-demo-a/plan.md` | allowed (scenario 2) |

## 6. Facts to confirm on the owner's machine (research R1, R2)

1. **Hook environment**: start `SPECIFY_FEATURE_DIRECTORY=specs/011-demo-a SPECIFY_FEATURE_NO_PERSIST=1 claude` in the scratch fork-`main` checkout, and ask for an edit of `specs/012-demo-b/spec.md`. Expected: refused, naming 011 (scenario 11). If it is allowed, the hook doesn't see the session's environment, and FR-014's session hold goes back to the owner as a decision (spec Assumptions).
2. **`!` commands**: in a session, type `! node <worktree>/.fork/ci/bin/feature.mjs where`, then `! node <worktree>/.fork/ci/bin/feature.mjs release`. If release is refused, `!` goes through the agent hooks, and the runbook's owner route is a separate terminal only (research R2). Record the result in the feature's verification notes.
3. **Hook latency**: `time (echo '<hook json>' | node .fork/ci/bin/feature-guard.mjs --hook)` takes under 300 ms (plan Constraints).

## 7. Landing (US3)

- **Fork lane**: in the scratch clone, add a `tdd/verification.md` with `verdict: PASS` and tick every task in `specs/011-demo-a/`, then run `feature.mjs land 011-demo-a` from a terminal. Expected: a merge commit `[fork] Merge fork/spec-011-demo-a (land spec 011)`, Status `Landed <today> via <sha>`, the worktree and branch removed, and the report "main is N commits ahead of origin/main". Nothing pushed.
- **Gates**: with `verdict: FAIL`, or one open pre-merge task, `land` exits `1` and lists the missing items (scenario 8). With an extra file staged in the scratch fork-`main` checkout, it exits `1` and lists it (scenario 14).
- **PR lane**: for `demo-st`, phase 1 sets `Spec landed — awaiting fork PR` and stops. Simulate the fork PR merge on the bare `origin` with a merge commit. Phase 2 then fast-forwards, writes `Landed … via fork PR #N`, adds the ledger row last, and cleans up (scenarios 2, 6, 7).
- **Abandon**: `feature.mjs abandon 012-demo-b` with a dirty worktree. Expected: one Status commit `Abandoned <today>`, the worktree and branch kept and listed (scenario 10).

## 8. Status check and backfill (US3 scenarios 11–13, FR-031, FR-032)

```bash
node .fork/ci/bin/feature.mjs backfill-status --dry-run --repo /Users/mfelker/Projects/ob1
```

Expected: the table in [contracts/status.md](contracts/status.md#backfill). After the real run in a scratch clone, `feature.mjs check-status` exits `0`. Change one landed spec back to `Draft` and it exits `1`, naming it.

## 9. Landing 010 itself (FR-029, SC-005)

1. From a terminal, with no agent:
   - the backfill dry run, then the real backfill (§8) against `/Users/mfelker/Projects/ob1`;
   - push `main`;
   - `node /Users/mfelker/Projects/ob1/.worktrees/spec-010-parallel-sessions/.fork/ci/bin/feature.mjs land 010-parallel-sessions`.
2. Confirm on GitHub that the push run's "Spec Status check" step passes.
3. Record the dogfood run in `tdd/verification.md` or `evidence/`: two real sessions on two features, from bootstrap to landing, with no manual repair.
