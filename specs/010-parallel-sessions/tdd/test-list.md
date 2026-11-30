---
feature: 010-parallel-sessions # spec-kit feature directory name
loop: outside-in # outside-in | inside-out
profile: .specify/memory/tdd-profile.md # stack profile the commands must read
spec_criteria: 45 # 39 acceptance scenarios (US1 9, US2 12, US3 14, US4 4) + 6 success criteria
planned_at: 57a5471a # short SHA the list was derived from
updated_at: 57a5471a # short SHA of the last change to this file
suite_baseline: green # 202 node-plain tests pass; sql advisory (no tests/verify.sql), not a failure
---

# Test List: Safe parallel sessions (one feature per worktree)

## How to read this list

- **Traces**: `USn-ASm` is acceptance scenario m of user story n in `spec.md`. `FR-`, `SC-` and `VP-` are spec ids. A unit behavior that comes from a design decision traces to the FR it implements and names its research entry in the behavior text.
- **Entry points** for the outer loop, from `plan.md`:
  - `bin/feature.mjs` on throwaway git fixtures, in `test/feature-cli.acceptance.test.mjs`;
  - `bin/feature-guard.mjs` with hook-shaped JSON on stdin, in `test/feature-guard.acceptance.test.mjs`;
  - the docs and wiring files themselves, in `test/feature-docs.test.mjs`.
- **No end-to-end runner**: the profile has no acceptance runner (`acceptance: null`) and no property tool (`property: null`). Outer behaviors are `node:test` tests through the real CLIs on composed modules, which is the highest level the repository can test. Invariants are sampled at their boundaries as examples.

## Outer loop: acceptance behaviors

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| A1 | `new foo-bar --lane fork` on a fixture whose highest spec is 010 reserves 011, creates `.worktrees/spec-011-foo-bar` on `fork/spec-011-foo-bar` from `main` with active feature `specs/011-foo-bar`, creates no code worktree, and prints the start line | US1-AS1, FR-004, FR-007, FR-008 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A1 new --lane fork reserves 011, creates the spec worktree with its active feature, and prints the start line` |
| A2 | `new foo-bar --lane upstream` also creates a `contrib/mfelker/foo-bar` worktree from `upstream/main` with no upstream tracking | US1-AS2, FR-005 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A2 new --lane upstream also creates contrib/mfelker/<name> from upstream/main with no upstream tracking` |
| A3 | `new foo-bar --lane staged --pr 600` reserves `specs/011-stage-pr-600-foo-bar` and creates `stage/pr-600-foo-bar` at the PR head | US1-AS3, FR-006 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A3 new --lane staged --pr 600 reserves specs/011-stage-pr-600-foo-bar and creates stage/pr-600-foo-bar at the PR head` |
| A4 | Two `new` runs started together from different checkouts of one clone end with two different numbers, and neither uses the other's number | US1-AS4, FR-002 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A4 two new runs started together from different checkouts end with two different numbers` |
| A5 | The specify skill's step 3 tells the agent to write into a reserved, still-empty active feature folder instead of taking a new number (docs level; the real entry point is a live session, see quickstart §4) | US1-AS5, FR-009 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::A5 the specify skill writes into a reserved, still-empty active feature folder instead of taking a new number` |
| A6 | Running `new` leaves another worktree's active feature, staged changes and working files unchanged | US1-AS6, FR-003 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A6 new leaves another worktree's active feature, staged changes and files unchanged` |
| A7 | With unrelated staged and unstaged changes in the fork-`main` checkout, `new` adds one commit containing only the reservation file, and those changes stay staged and unstaged exactly as before | US1-AS7, FR-003 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A7 with unrelated staged and unstaged changes in the fork-main checkout, new adds one commit with only the reservation` |
| A8 | With the fork-`main` checkout mid-merge, `new` exits 1, says why, and reserves nothing | US1-AS8, FR-003 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A8 with the fork-main checkout mid-merge, new exits 1, says why, and reserves nothing` |
| A9 | With `upstream/main` 3 commits ahead of `main`, `new --lane upstream` exits 1, reports 3 commits behind and the sync procedure, and creates nothing | US1-AS9, FR-005 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A9 with upstream/main 3 commits ahead of main, new --lane upstream exits 1, reports 3 behind and the sync, and creates nothing` |
| A10 | In a checkout held by X, the file hook denies starting feature Y (writing a new `specs/` folder), with a reason naming X and the bootstrap command | US2-AS1, FR-011 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::A10 in a checkout held by X, the file hook denies starting feature Y, naming X and the bootstrap command` |
| A11 | In a checkout held by X, the file hook allows rewriting the active feature to X (re-specify) | US2-AS2, FR-013 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::A11 in a checkout held by X, the file hook allows rewriting the active feature to X` |
| A12 | In a checkout held by X, the file hook denies a write to another feature's `specs/` folder, with a reason naming the owning feature | US2-AS3, FR-012 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::A12 in a checkout held by X, the file hook denies a write to another feature folder, naming it` |
| A13 | In a checkout with no active feature, the file hook allows writes into any feature's spec folder | US2-AS4, FR-013 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::A13 in a checkout with no active feature, the file hook allows writes into any spec folder` |
| A14 | After `release`, starting a new feature in that checkout is allowed | US2-AS5, FR-014, FR-025 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A14 after release, starting a new feature in that checkout is allowed` |
| A15 | When the guard can't read its input, the file hook denies with `feature-guard failed:` | US2-AS6, FR-015, VP-001 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::A15 when the guard cannot read its input, the file hook denies with feature-guard failed:` |
| A16 | In the fork-`main` checkout held by 009, whose Status reads `Draft`, starting a new feature is denied until 009 is released | US2-AS7, FR-014 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::A16 in the fork-main checkout held by 009 with Status Draft, starting a new feature is denied until 009 is released` |
| A17 | In a checkout held by 009, switching the active feature to 007 is denied with the release-then-set steps, and allowed after a release | US2-AS8, FR-011 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::A17 held by 009, switching the active feature to 007 is denied with release-then-set, and allowed after a release` |
| A18 | The shell pre-hook denies `feature.mjs release`, `land` and `abandon` from an agent in every checkout, and an owner run of `release` outside the hooks prints the released feature | US2-AS9, FR-025 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::A18 the shell pre-hook denies release, land and abandon from an agent in every checkout` |
| A19 | In a checkout held by 011, the shell pre-hook denies `echo … > .specify/feature.json` | US2-AS10, FR-011 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::A19 held by 011, the shell pre-hook denies a direct write of feature.json` |
| A20 | For sessions with `SPECIFY_FEATURE_DIRECTORY` 011 and 012 in one checkout, a write to `specs/012-bar/plan.md` is denied for the 011 session and allowed for the 012 session | US2-AS11, FR-014 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::A20 for sessions held through SPECIFY_FEATURE_DIRECTORY 011 and 012 in one checkout, a write to specs/012 is denied for 011 and allowed for 012` |
| A21 | In the fork-`main` checkout held by 009 with a 007 file staged, `new` commits only its reservation file through the commit guard and leaves the 007 file staged. A plain commit of that file is then refused | US2-AS12, FR-016 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A21 in the fork-main checkout held by 009 with a 007 file staged, new commits only its reservation and a plain commit of the 007 file is refused` |
| A22 | `land` of a finished fork-lane feature merges its spec branch with a merge commit and removes its clean worktree and branch; another feature's clean worktree and branch are kept | US3-AS1, FR-017, FR-020 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A22 land of a finished fork-lane feature merges its spec branch with a merge commit and removes its clean worktree and branch` |
| A23 | `land` phase 1 of a PR-lane feature merges the spec branch, stops with "push `main`, merge the fork PR, run land again", and leaves the code worktree and ledger untouched | US3-AS2, FR-018 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A23 land phase 1 of a PR-lane feature merges the spec branch, stops with instructions, and leaves the code worktree and ledger alone` |
| A24 | When a PR-lane feature lands, the ledger row is added or updated as the last commit, after the code is on `main` | US3-AS3, FR-019 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A24 when a PR-lane feature lands, the ledger row is the last commit, after the code is on main` |
| A25 | `land` keeps a worktree with uncommitted work and lists it (unmerged work: A31) | US3-AS4, FR-020 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A25 land keeps a worktree with uncommitted work and lists it` |
| A26 | After any `land`, the bare `origin` is unchanged and the report gives how many commits `main` is ahead | US3-AS5, FR-021 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A26 after land the bare origin is unchanged and the report gives how many commits main is ahead` |
| A27 | A `land` rerun after phase 1, with `main` still ahead of `origin`, stops, reports the unpushed count, and says to push before merging the fork PR | US3-AS6, FR-018 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A27 a land rerun after phase 1 with main still ahead of origin stops, reports the unpushed count, and says to push` |
| A28 | After a simulated fork PR merge on `origin`, `land` phase 2 fast-forwards `main`, adds the ledger row last, releases the feature and removes clean worktrees | US3-AS7, FR-018, FR-019 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A28 after a simulated fork PR merge, land phase 2 fast-forwards main, adds the ledger row last, releases and cleans up` |
| A29 | `land` with a missing, FAIL or BLOCKED verdict, or an open pre-merge task, merges nothing and names each missing item. Open post-merge tasks don't block | US3-AS8, FR-017 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A29 land with a missing, FAIL or BLOCKED verdict, or an open pre-merge task, merges nothing and names each missing item` |
| A30 | A fork-lane `land` writes `Landed <date> via <sha>`. A staged feature reads `Spec landed — awaiting fork PR` after phase 1 and `Landed <date> via fork PR #N` after phase 2 | US3-AS9, FR-026 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A30 Status reads Landed via sha after a fork-lane land; Spec landed after phase 1 and Landed via fork PR after phase 2 for a staged feature` |
| A31 | `abandon` of a feature with a dirty worktree and an unmerged branch adds one Status commit `Abandoned <date>`, releases the feature, keeps and lists both, and merges nothing | US3-AS10, FR-030 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A31 abandon of a feature with a dirty worktree and an unmerged branch commits Abandoned, releases it, keeps and lists both, and merges nothing` |
| A32 | `check-status` exits 1 and names a spec whose `fork/spec-*` branch is merged but whose Status reads `Draft`. A 004-style spec reading `Implemented` fails the format check | US3-AS11, FR-031 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A32 check-status exits 1 naming a Draft spec whose fork/spec branch is merged, and a legacy Implemented value` |
| A33 | After `backfill-status`, `check-status` exits 0 on a fixture shaped like specs 001–009 | US3-AS12, FR-032 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A33 after backfill-status, check-status exits 0 on a fixture shaped like specs 001-009` |
| A34 | After phase 1, `check-status` passes `Spec landed — awaiting fork PR` with the spec branch merged, and fails it with the branch unmerged | US3-AS13, FR-031 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A34 after phase 1, check-status passes Spec landed with the branch merged and fails it unmerged` |
| A35 | `land` refuses while the fork-`main` checkout has a staged file, listing it and changing nothing | US3-AS14, FR-021 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A35 land refuses while the fork-main checkout has a staged file, listing it and changing nothing` |
| A36 | The constitution's Lanes & Branching says spec-kit runs in the spec worktree, or in the fork-`main` checkout for at most one feature, and keeps the code-worktree path rule | US4-AS1, FR-022 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::A36 the constitution Lanes & Branching runs spec-kit in the spec worktree, or fork-main for at most one feature, and keeps the code-worktree path rule` |
| A37 | The runbook's start-up recipe goes from `feature.mjs new` to a running session in the new spec worktree | US4-AS2, FR-023 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::A37 the runbook start-up recipe goes from feature.mjs new to a running session in the new spec worktree` |
| A38 | The runbook's fallback section says the fallback fixes the active feature, and does not fix the shared staging area, numbering or the tracker's saved pin | US4-AS3, FR-023 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::A38 the runbook fallback says it fixes the active feature, not the shared staging area, numbering or the tracker pin` |
| A39 | The runbook keeps the old fork-`main` procedure, marked as applying only to 006, 007 and 009 | US4-AS4, FR-028 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::A39 the runbook keeps the old fork-main procedure, marked as applying only to 006, 007 and 009` |
| A40 | 20 `new` runs started together on one fixture clone produce 20 distinct numbers | SC-002, FR-002 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A40 20 new runs started together on one clone produce 20 distinct numbers` |
| A41 | Across the bootstrap, land, abandon and backfill acceptance fixtures, no tool commit contains a file from another feature's spec folder beyond the paths it needs | SC-004, FR-016 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A41 with another feature's file staged throughout, no tool commit carries a path beyond what that tool needs` |
| A42 | When the guard can't read the checkout's state, the commit hook refuses the commit with `feature-guard failed:` | US2-AS6, FR-015, VP-001 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::A42 when the guard cannot read the checkout's state, the commit hook refuses the commit with feature-guard failed:` |
| A43 | In a checkout held by 011, after a command that changes the active feature indirectly, the post-hook restores 011 and returns a message | US2-AS10, FR-011 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::A43 held by 011, the shell post-hook restores an indirect change of feature.json and says so` |
| A44 | Unrelated unstaged edits in the fork-`main` checkout don't block `land`, and are left in place | US3-AS14, FR-021 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A44 land is not blocked by an unrelated unstaged edit in the fork-main checkout, and leaves it in place` |

## Inner loop: unit behaviors

### `.fork/ci/lib/feature-model.mjs`

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U1 | Accepts the kebab-case name `foo-bar` | FR-010 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U1 accepts the kebab-case name foo-bar` |
| U2 | Rejects a name with an uppercase letter, an underscore, a leading, trailing or doubled hyphen, or empty text | FR-010 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U2 rejects a name that is not kebab-case (uppercase, underscore, edge or doubled hyphen, empty)` |
| U3 | Accepts a 40-character name | FR-010 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U3 accepts a 40-character name` |
| U4 | Rejects a 41-character name | FR-010 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U4 rejects a 41-character name` |
| U5 | Derives id `011-foo-bar` for the fork and upstream lanes | FR-004 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U5 derives id 011-foo-bar for the fork and upstream lanes` |
| U6 | Derives id `011-stage-pr-600-foo-bar` for the staged lane | FR-006 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U6 derives id 011-stage-pr-600-foo-bar for the staged lane` |
| U7 | Derives spec branch `fork/spec-<id>` | FR-004 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U7 derives spec branch fork/spec-<id>` |
| U8 | Derives code branch = spec branch for the fork lane | FR-007 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U8 derives code branch = spec branch for the fork lane` |
| U9 | Derives code branch `contrib/mfelker/<name>` for the upstream lane | FR-005 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U9 derives code branch contrib/mfelker/<name> for the upstream lane` |
| U10 | Derives code branch `stage/pr-<N>-<name>` for the staged lane | FR-006 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U10 derives code branch stage/pr-<N>-<name> for the staged lane` |
| U11 | Derives spec worktree `<repo>/.worktrees/spec-<id>` | FR-004 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U11 derives spec worktree <repo>/.worktrees/spec-<id>` |
| U12 | Derives code worktree `<repo>/.worktrees/contrib-<name>` for the upstream lane | FR-005 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U12 derives code worktree <repo>/.worktrees/contrib-<name> for the upstream lane` |
| U13 | Derives code worktree `<repo>/.worktrees/stage-pr-<N>-<name>` for the staged lane | FR-006 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U13 derives code worktree <repo>/.worktrees/stage-pr-<N>-<name> for the staged lane` |
| U14 | Derives no code worktree for the fork lane | FR-007 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U14 derives no code worktree for the fork lane` |
| U15 | Next number is the highest `NNN` + 1, zero-padded to 3 digits (`010` → `011`, `099` → `100`) | FR-002 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U15 next number is the highest NNN + 1, zero-padded to 3 digits` |
| U16 | Next number is `001` when there are no spec folders | FR-002 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U16 next number is 001 when there are no spec folders` |
| U17 | Next-number scan ignores entries without a 3-digit prefix (`README.md`, `notes`) | FR-002 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U17 next-number scan ignores entries without a 3-digit prefix` |
| U18 | Rejects an unknown lane | FR-001 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U18 rejects an unknown lane` |
| U19 | Rejects the staged lane without a PR number | FR-006 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U19 rejects the staged lane without a PR number` |
| U20 | Rejects a PR number for the fork or upstream lane | FR-001 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U20 rejects a PR number for the fork or upstream lane` |
| U21 | Rejects a PR number that is not a positive integer (`0`, `-1`, `abc`) | FR-006 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U21 rejects a PR number that is not a positive integer` |
| U22 | Parses Status `Draft` | FR-026 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U22 parses Status Draft` |
| U23 | Parses Status `Spec landed — awaiting fork PR` | FR-026 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U23 parses Status Spec landed — awaiting fork PR` |
| U24 | Parses Status `Landed 2026-11-24 via abc1234` | FR-026 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U24 parses Status Landed <date> via <sha>` |
| U25 | Parses Status `Landed 2026-11-24 via fork PR #9` | FR-026 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U25 parses Status Landed <date> via fork PR #N` |
| U26 | Parses Status `Abandoned 2027-01-10` | FR-026 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U26 parses Status Abandoned <date>` |
| U27 | Rejects legacy values `Implemented` and `Complete (landed …)` | FR-026, VP-003 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U27 rejects the legacy Status values Implemented and Complete (…)` |
| U28 | Rejects a valid value followed by trailing text (`Draft (note)`) | FR-026 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U28 rejects a valid Status value followed by trailing text` |
| U29 | Rejects `Spec landed - awaiting fork PR` written with a hyphen instead of the em dash | FR-026 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U29 rejects Spec landed written with a hyphen instead of the em dash` |
| U30 | Accepts a 7-hex-digit SHA in `Landed … via` | FR-026 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U30 accepts a 7-hex-digit SHA in Landed … via` |
| U31 | Rejects a 6-hex-digit SHA | FR-026 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U31 rejects a 6-hex-digit SHA` |
| U32 | Accepts a 40-hex-digit SHA | FR-026 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U32 accepts a 40-hex-digit SHA` |
| U33 | Rejects a 41-hex-digit SHA | FR-026 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U33 rejects a 41-hex-digit SHA` |
| U34 | Rejects an invalid date (`2026-13-01`, `26-11-24`) | FR-026 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U34 rejects an invalid date in a Status value` |
| U35 | Formatting then parsing returns the same value for each of the four kinds (sampled round trip) | FR-026 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U35 formatting then parsing returns the same value for each of the four kinds` |

### `.fork/ci/lib/feature-git.mjs`

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U36 | Finds the fork-`main` checkout from a linked worktree | FR-003 | example | DONE | `.fork/ci/test/feature-git.test.mjs::U36 finds the fork-main checkout from a linked worktree` |
| U37 | Reports an error when no worktree has `main` checked out | FR-003 | example | DONE | `.fork/ci/test/feature-git.test.mjs::U37 reports an error when no worktree has main checked out` |
| U38 | Reports a merge in progress | FR-003 | example | DONE | `.fork/ci/test/feature-git.test.mjs::U38 reports a merge in progress` |
| U39 | Reports a rebase in progress, merge-based or apply-based | FR-003 | example | DONE | `.fork/ci/test/feature-git.test.mjs::U39 reports a rebase in progress, merge-based or apply-based` |
| U40 | Reports a cherry-pick in progress | FR-003 | example | DONE | `.fork/ci/test/feature-git.test.mjs::U40 reports a cherry-pick in progress` |
| U41 | Acquires the clone-wide lock when it is free (research R5) | FR-002 | example | DONE | `.fork/ci/test/feature-git.test.mjs::U41 acquires the clone-wide lock when it is free` |
| U42 | A second acquire while the lock is held times out with the holder's pid and start time | FR-002 | example | DONE | `.fork/ci/test/feature-git.test.mjs::U42 a second acquire while the lock is held times out with the holder pid and start time` |
| U43 | After a release, the next acquire succeeds | FR-002 | example | DONE | `.fork/ci/test/feature-git.test.mjs::U43 after a release, the next acquire succeeds` |
| U44 | A lock older than 10 minutes whose pid is gone is reported stale and not removed | FR-002 | example | DONE | `.fork/ci/test/feature-git.test.mjs::U44 a lock older than 10 minutes whose pid is gone is reported stale and not removed` |
| U45 | A lock younger than 10 minutes whose pid is gone is not reported stale | FR-002 | example | DONE | `.fork/ci/test/feature-git.test.mjs::U45 a lock younger than 10 minutes whose pid is gone is not reported stale` |
| U46 | A path-limited commit contains exactly the named paths | FR-003 | example | DONE | `.fork/ci/test/feature-git.test.mjs::U46 a path-limited commit contains exactly the named paths` |
| U47 | A path-limited commit leaves an unrelated staged change staged | FR-003, VP-007 | example | DONE | `.fork/ci/test/feature-git.test.mjs::U47 a path-limited commit leaves an unrelated staged change staged` |
| U48 | A path-limited commit leaves an unrelated unstaged edit in place | FR-003 | example | DONE | `.fork/ci/test/feature-git.test.mjs::U48 a path-limited commit leaves an unrelated unstaged edit in place` |
| U49 | Lists merge subjects reachable from `HEAD`, including merges off the first-parent line (research R13, the 008 case) | FR-031, FR-032 | example | DONE | `.fork/ci/test/feature-git.test.mjs::U49 lists merge subjects reachable from HEAD, including merges off the first-parent line` |
| U50 | Counts commits `main` has that `origin/main` lacks | FR-021 | example | DONE | `.fork/ci/test/feature-git.test.mjs::U50 counts commits main has that origin/main lacks` |
| U51 | Counts commits `origin/main` has that `main` lacks | FR-018 | example | DONE | `.fork/ci/test/feature-git.test.mjs::U51 counts commits origin/main has that main lacks` |

### `.fork/ci/lib/feature-state.mjs`

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U52 | The holder is `SPECIFY_FEATURE_DIRECTORY` when set, even if `feature.json` names another feature | FR-014 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U52 the holder is SPECIFY_FEATURE_DIRECTORY when set, even if feature.json names another feature` |
| U53 | The holder is `feature.json`'s `feature_directory` when the variable is unset | FR-014 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U53 the holder is feature.json feature_directory when the variable is unset` |
| U54 | There is no holder when neither is present | FR-013 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U54 there is no holder when neither the variable nor feature.json is present` |
| U55 | An unreadable or invalid `feature.json` is an error, never "not held" | FR-015 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U55 an unreadable or invalid feature.json is an error, never "not held"` |
| U56 | Writing then removing `feature.json` leaves the checkout unheld | FR-025 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U56 writing then removing the active feature leaves the checkout unheld` |
| U57 | A reservation record written then read returns the same fields | FR-003 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U57 a reservation record written then read returns the same fields` |
| U58 | A reservation record whose `pr` doesn't match its lane is rejected on read | FR-006 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U58 a reservation record whose pr does not match its lane is rejected on read` |
| U59 | A grant for this checkout, before its expiry, is valid (research R6) | FR-016 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U59 a grant for this checkout, before its expiry, is valid` |
| U60 | A grant past its expiry is invalid | FR-016 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U60 a grant past its expiry is invalid` |
| U61 | A grant is valid up to and including its expiry instant, exactly 60 s after it was issued | FR-016 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U61 a grant is valid up to and including its expiry instant, exactly 60 s after it was issued` |
| U62 | A grant for another checkout is invalid | FR-016 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U62 a grant for another checkout is invalid` |
| U63 | A used grant is gone afterwards (single-use) | FR-016 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U63 a used grant is gone afterwards (single-use)` |
| U64 | A snapshot is found by `session_id` and `tool_use_id` (research R3) | FR-011 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U64 a snapshot is found by session_id and tool_use_id` |
| U65 | With no matching `tool_use_id`, the newest snapshot of the same session is used | FR-011 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U65 with no matching tool_use_id, the newest snapshot of the same session is used` |
| U66 | No snapshot is found for an unknown session | FR-011 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U66 no snapshot is found for an unknown session` |
| U67 | Pruning removes snapshots older than 24 hours | FR-011 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U67 pruning removes snapshots older than 24 hours` |
| U68 | Pruning keeps a snapshot exactly 24 hours old (the boundary is not stale) | FR-011 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U68 pruning keeps a snapshot exactly 24 hours old (the boundary is not stale)` |

### `.fork/ci/lib/feature-guard.mjs` (decision table, contracts/guard.md)

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U69 | Unheld: a write of `.specify/feature.json` with any value is allowed | FR-013 | example | DONE | `.fork/ci/test/feature-guard.test.mjs::U69 unheld: a write of .specify/feature.json with any value is allowed` |
| U70 | Held by X: a write of `feature.json` naming X is allowed | FR-013 | example | DONE | `.fork/ci/test/feature-guard.test.mjs::U70 held by X: a write of feature.json naming X is allowed` |
| U71 | Held by X: a write of `feature.json` naming Y is denied, with a reason naming X and the release-then-set steps | FR-011 | example | DONE | `.fork/ci/test/feature-guard.test.mjs::U71 held by X: a write of feature.json naming Y is denied, naming X and the release-then-set steps` |
| U72 | Held by X: removing the `feature_directory` value is denied | FR-011 | example | DONE | `.fork/ci/test/feature-guard.test.mjs::U72 held by X: removing the feature_directory value is denied` |
| U73 | Held by X: a write under `specs/X/` is allowed | FR-013 | example | DONE | `.fork/ci/test/feature-guard.test.mjs::U73 held by X: a write under specs/X/ is allowed` |
| U74 | Held by X: a write under an existing `specs/Y/` is denied, with a reason naming Y | FR-012 | example | DONE | `.fork/ci/test/feature-guard.test.mjs::U74 held by X: a write under an existing specs/Y/ is denied, naming Y` |
| U75 | Held by X: a write under a new `specs/Z/` is denied, with the bootstrap command | FR-011 | example | DONE | `.fork/ci/test/feature-guard.test.mjs::U75 held by X: a write under a new specs/Z/ is denied, with the bootstrap command` |
| U76 | Unheld: a write under any `specs/Y/` is allowed | FR-013 | example | DONE | `.fork/ci/test/feature-guard.test.mjs::U76 unheld: a write under any specs/Y/ is allowed` |
| U77 | A path outside `specs/` and `.specify/feature.json` is allowed by this guard | FR-015 | example | DONE | `.fork/ci/test/feature-guard.test.mjs::U77 a path outside specs/ and .specify/feature.json is allowed by this guard` |
| U78 | A path outside any git checkout is allowed | FR-015 | example | DONE | `.fork/ci/test/feature-guard.test.mjs::U78 a path outside any git checkout is allowed` |
| U79 | A holder from the environment decides, whatever `feature.json` says | FR-014 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U52 the holder is SPECIFY_FEATURE_DIRECTORY when set, even if feature.json names another feature` |
| U80 | No refusal reason suggests that the agent release | FR-025 | example | DONE | `.fork/ci/test/feature-guard.test.mjs::U80 no refusal reason tells the agent to run feature.mjs release` |
| U81 | The decision doesn't change with the holder's Status line (held by a `Draft` or a `Landed …` feature: same decision) | FR-014, VP-003 | example | DONE | `.fork/ci/test/feature-guard.test.mjs::U81 the decision does not change with the holder Status line (Draft or Landed: same decision)` |

### `.fork/ci/lib/feature-shell.mjs`

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U82 | Classifies `node .fork/ci/bin/feature.mjs release` as owner-only | FR-025 | example | DONE | `.fork/ci/test/feature-shell.test.mjs::U82 classifies node .fork/ci/bin/feature.mjs release as owner-only` |
| U83 | Classifies an absolute-path `feature.mjs release` with `node` flags as owner-only | FR-025 | example | DONE | `.fork/ci/test/feature-shell.test.mjs::U83 classifies an absolute-path feature.mjs release with node flags as owner-only` |
| U84 | Classifies `feature.mjs land <id>` as owner-only | FR-025 | example | DONE | `.fork/ci/test/feature-shell.test.mjs::U84 classifies feature.mjs land <id> as owner-only` |
| U85 | Classifies `feature.mjs abandon <id>` as owner-only | FR-025 | example | DONE | `.fork/ci/test/feature-shell.test.mjs::U85 classifies feature.mjs abandon <id> as owner-only` |
| U86 | Classifies each `feature.mjs backfill-status` call without its own `--dry-run` as owner-only, whatever the separator or a comment | FR-032 | example | DONE | `.fork/ci/test/feature-shell.test.mjs::U86 classifies each feature.mjs backfill-status call without its own --dry-run as owner-only, whatever the separator` |
| U87 | Doesn't classify `feature.mjs backfill-status --dry-run` as owner-only | FR-032 | example | DONE | `.fork/ci/test/feature-shell.test.mjs::U87 does not classify feature.mjs backfill-status --dry-run as owner-only` |
| U88 | Doesn't classify `feature.mjs new`, `where`, `list`, `set` or `check-status` as owner-only | FR-025 | example | DONE | `.fork/ci/test/feature-shell.test.mjs::U88 does not classify feature.mjs new, where, list, set or check-status as owner-only` |
| U89 | Detects a redirection (`>`, `>>`) into `.specify/feature.json` as a write (research R4) | FR-011 | example | DONE | `.fork/ci/test/feature-shell.test.mjs::U89 detects a redirection into .specify/feature.json as a write` |
| U90 | Detects `tee`, `cp`, `mv`, `rm`, `ln` or `truncate` on `.specify/feature.json` as a write | FR-011 | example | DONE | `.fork/ci/test/feature-shell.test.mjs::U90 detects tee, cp, mv, rm, ln or truncate on .specify/feature.json as a write` |
| U91 | Detects an in-place `sed -i` or `perl -i` on `.specify/feature.json` as a write | FR-011 | example | DONE | `.fork/ci/test/feature-shell.test.mjs::U91 detects an in-place sed -i or perl -i on .specify/feature.json as a write` |
| U92 | Detects inline `python -c`, `node -e` or `--eval`, or `deno eval` code naming `.specify/feature.json` as a write | FR-011 | example | DONE | `.fork/ci/test/feature-shell.test.mjs::U92 detects inline python -c, node -e or --eval, or deno eval code naming .specify/feature.json as a write` |
| U93 | Doesn't flag reading `.specify/feature.json` with `cat`, `jq`, `grep`, `sed -n` or `perl -ne` | FR-011 | example | DONE | `.fork/ci/test/feature-shell.test.mjs::U93 does not flag reading .specify/feature.json with cat, jq, grep, sed -n or perl -ne` |
| U94 | Doesn't flag a write to a `feature.json` outside `.specify/` | FR-011 | example | DONE | `.fork/ci/test/feature-shell.test.mjs::U94 does not flag a write to a feature.json outside .specify/` |

### `.fork/ci/bin/feature-guard.mjs`

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U95 | `--hook` prints nothing for an allowed write | FR-011 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U95 --hook prints nothing for an allowed write` |
| U96 | `--hook` prints PreToolUse deny JSON with the reason for a denied write | FR-011 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U96 --hook prints PreToolUse deny JSON with the reason for a denied write` |
| U97 | `--hook` judges an Edit of `feature.json` by the file content after the edit | FR-011 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U97 --hook judges an Edit of feature.json by the file content after the edit` |
| U98 | `--hook` with malformed stdin denies with `feature-guard failed:` | FR-015 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U98 --hook with malformed stdin denies with feature-guard failed:` |
| U99 | `--bash-pre` denies an owner-only command in an unheld checkout too | FR-025 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U99 --bash-pre denies an owner-only command in an unheld checkout too` |
| U100 | `--bash-pre` records a snapshot when it allows a command in a held checkout | FR-011 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U100 --bash-pre records a snapshot when it allows a command in a held checkout` |
| U101 | `--bash-post` restores a `feature.json` changed while held, and returns a message | FR-011 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U101 --bash-post restores a feature.json changed while held, and returns a message` |
| U102 | `--bash-post` restores a `feature.json` removed while held | FR-011 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U102 --bash-post restores a feature.json removed while held` |
| U103 | `--bash-post` leaves a change alone when the checkout was unheld before the command | FR-013 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U103 --bash-post leaves a change alone when the checkout was unheld before the command` |
| U104 | `--bash-post` with no snapshot returns a message saying it couldn't check | FR-015 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U104 --bash-post with no snapshot returns a message saying it could not check` |
| U105 | `--staged` in a held checkout refuses a commit touching another feature's spec folder, listing the paths and naming `git commit --no-verify` | FR-016, VP-002 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U105 --staged in a held checkout refuses a commit touching another feature spec folder, naming --no-verify` |
| U106 | `--staged` in an unheld checkout doesn't refuse | FR-016 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U106 --staged in an unheld checkout does not refuse` |
| U107 | `--staged` with a valid grant allows a commit whose staged paths are all in the grant | FR-016 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U107 --staged with a valid grant allows a commit whose staged paths are all in the grant` |
| U108 | `--staged` with a valid grant refuses a commit with one staged path outside the grant | FR-016 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U108 --staged with a valid grant refuses a commit with one staged path outside the grant` |
| U109 | `--staged` refuses a commit with an expired grant | FR-016 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U109 --staged refuses a commit with an expired grant` |
| U110 | `--staged` reads the staged paths of a `git commit --only` commit (the temporary index) | FR-016 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U110 --staged reads the staged paths of a git commit --only commit (the temporary index)` |
| U111 | `--staged` refuses the commit when it can't read git state | FR-015 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U111 --staged refuses the commit when it cannot read git state` |

### `.fork/githooks/pre-commit`

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U112 | Runs the Principle V guard before the feature guard | FR-015 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U112 pre-commit runs the Principle V guard before the feature guard` |
| U113 | Fails the commit when the feature guard fails and the Principle V guard passes | FR-016 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U113 pre-commit fails when the feature guard fails and the Principle V guard passes` |
| U114 | Still refuses a commit on `main` that stages upstream paths (existing Principle V behavior) | FR-015 | characterization | BASELINE | `test/principle-v-guard.acceptance.test.mjs::A6 commit guard refuses a commit on main that stages upstream paths, listing each with its reason` |

### `.fork/ci/lib/feature-land.mjs` (phase selection and gates)

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U115 | Fork lane, spec branch not merged: selects merge, then Status `Landed`, release and cleanup | FR-017 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U115 fork lane, spec branch not merged: selects land (merge, Landed, release, cleanup)` |
| U116 | PR lane, spec branch not merged: selects phase 1 | FR-018 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U116 PR lane, spec branch not merged: selects phase 1` |
| U117 | PR lane, spec merged, `main` 1 commit ahead: stops with "push `main`" and the count | FR-018 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U117 PR lane, spec merged, main 1 commit ahead: stops with push main and the count` |
| U118 | PR lane, spec merged, `main` 0 ahead, fork PR not merged: stops with "merge the fork PR" | FR-018 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U118 PR lane, spec merged, main 0 ahead, fork PR not merged: stops with merge the fork PR` |
| U119 | PR lane, fork PR merged: selects phase 2 | FR-018 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U119 PR lane, fork PR merged: selects phase 2` |
| U120 | Status already `Landed …`: selects report only | FR-017 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U120 Status already Landed: selects report only` |
| U121 | A missing `tdd/verification.md` fails the gate | FR-017 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U121 a missing tdd/verification.md fails the gate` |
| U122 | Verdict FAIL fails the gate | FR-017 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U122 verdict FAIL fails the gate` |
| U123 | Verdict BLOCKED fails the gate | FR-017 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U123 verdict BLOCKED fails the gate` |
| U124 | Verdict PASS_WITH_GAPS passes the gate | FR-017 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U124 verdict PASS_WITH_GAPS passes the gate` |
| U125 | An open task outside any post-merge section fails the gate and is listed by its id | FR-017 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U125 an open task outside any post-merge section fails the gate and is listed by its id` |
| U126 | An open task under a heading containing "Post-merge" (any case) doesn't fail the gate (research R10) | FR-017 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U126 an open task under a heading containing Post-merge (any case) does not fail the gate` |
| U127 | An open task tagged `(post-merge)` doesn't fail the gate | FR-017 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U127 an open task tagged (post-merge) does not fail the gate` |
| U128 | Tasks ticked `[X]` and `[x]` both count as done | FR-017 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U128 tasks ticked [X] and [x] both count as done` |
| U129 | A staged file in the fork-`main` checkout refuses, with the file listed | FR-021 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U129 a staged file in the fork-main checkout refuses, with the file listed` |
| U130 | An unstaged edit to a file the merge would touch refuses | FR-021 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U130 an unstaged edit to a file the merge would touch refuses` |
| U131 | An unstaged edit to a file the merge doesn't touch doesn't refuse | FR-021 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U131 an unstaged edit to a file the merge does not touch does not refuse` |
| U132 | `origin/main` not a fast-forward of `main` in phase 2: stops with "merge with a merge commit, never a rebase" | FR-018 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U132 phase 2 when origin/main is not a fast-forward of main: stops with merge, never rebase` |

### `.fork/ci/lib/feature-status.mjs` (contracts/status.md)

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U133 | A spec whose single Status line holds a valid value passes the format check | FR-031 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U133 a spec whose single Status line holds a valid value passes the format check` |
| U134 | A spec with no Status line fails, naming the rule | FR-031 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U134 a spec with no Status line fails, naming the rule` |
| U135 | A spec with two Status lines fails | FR-031 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U135 a spec with two Status lines fails` |
| U136 | `Draft` with its spec branch merged fails | FR-031 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U136 Draft with its spec branch merged fails` |
| U137 | `Draft` with its spec branch unmerged passes | FR-031 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U137 Draft with its spec branch unmerged passes` |
| U138 | `Spec landed — awaiting fork PR` unmerged fails | FR-031 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U138 Spec landed — awaiting fork PR with the spec branch unmerged fails` |
| U139 | `Spec landed — awaiting fork PR` merged passes | FR-031 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U139 Spec landed — awaiting fork PR with the spec branch merged passes` |
| U140 | `Landed …` unmerged fails | FR-031 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U140 Landed with the spec branch unmerged fails` |
| U141 | `Landed …` merged passes | FR-031 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U141 Landed with the spec branch merged passes` |
| U142 | `Abandoned …` passes whether merged or not | FR-031 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U142 Abandoned passes whether the spec branch is merged or not` |
| U143 | A spec without a spec branch (no reservation record, no merge subject) gets the format check only: `Landed …` unmerged passes | FR-031 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U143 a spec without a spec branch gets the format check only: Landed unmerged passes` |
| U144 | A spec with a reservation record counts as having a spec branch | FR-031 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U144 a spec with a reservation record counts as having a spec branch` |
| U145 | Both the landing subject `[fork] Merge fork/spec-<id> (land spec NNN)` and git's default `Merge branch 'fork/spec-<id>'` count as merged (research R11) | FR-031 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U145 both the landing subject and git default merge subject count as merged` |
| U146 | A merge subject for `fork/spec-012-foo-bar` doesn't count as merging `fork/spec-012-foo` | FR-031 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U146 a merge subject for fork/spec-012-foo-bar does not count as merging fork/spec-012-foo` |
| U147 | Backfill picks the earliest merge whose subject names the spec's Feature Branch (research R13) | FR-032 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U147 backfill picks the earliest merge whose subject names the spec Feature Branch` |
| U148 | Backfill writes `via fork PR #N` from `Merge pull request #N from …` | FR-032 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U148 backfill writes via fork PR #N from Merge pull request #N from …` |
| U149 | Backfill writes `via <short SHA>` for a merge without a PR number | FR-032 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U149 backfill writes via <short SHA> for a merge without a PR number` |
| U150 | Backfill proposes `Draft` when no merge names the Feature Branch | FR-032 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U150 backfill proposes Draft when no merge names the Feature Branch` |
| U151 | Backfill leaves a spec whose Status is already valid and agrees with the merges unchanged | FR-032 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U151 backfill leaves a spec whose Status is already valid unchanged` |
| U152 | Backfill matches the Feature Branch exactly: `fork/fork-ci` doesn't match a merge of `fork/fork-ci-extra` | FR-032 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U152 backfill matches the Feature Branch exactly: fork/fork-ci does not match fork/fork-ci-extra` |
| U201 | A spec whose single Status line is not one of the four values fails the format check, quoting the value | FR-031 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U201 a spec whose single Status line is not one of the four values fails the format check, quoting the value` |
| U202 | Backfill proposes Landed for a spec reading Draft when a merge names its Feature Branch | FR-032 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U202 backfill proposes Landed for a spec reading Draft when a merge names its Feature Branch` |
| U203 | A fork-lane `land` writes Status `Landed <local calendar date> via <merge sha>`, not the UTC date (TZ `Pacific/Kiritimati` and `Pacific/Pago_Pago`) | FR-026 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U203 a fork-lane land writes Status Landed <local calendar date> via <merge sha>, not the UTC date` |
| U204 | Status dates written by `abandon` are the local calendar date, not UTC (land uses the same `today()`; U203) | FR-026 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U204 Status dates written by abandon are the local calendar date, not UTC` |
| U205 | pre-commit skips, with a one-line note, a checkout that has no `.fork/ci` (an upstream-cut code worktree), so an absolute `core.hooksPath` cannot block its commits | FR-016 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U205 pre-commit skips, with a one-line note, a checkout that has no .fork/ci (an upstream-cut code worktree)` |
| U206 | Owner-only subcommands (release, land, abandon, backfill-status without --dry-run) refuse in an agent shell (CLAUDECODE set) | FR-025 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U206 owner-only subcommands refuse in an agent shell (CLAUDECODE set)` |
| U207 | Backfill takes its evidence from merges on main's first-parent line, not a stream merge into the feature branch | FR-032 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U207 backfill-status takes its evidence from merges on main's first-parent line, not a stream merge into the feature branch` |
| U208 | Backfill falls back to any merge naming the branch when none is on main's first-parent line | FR-032 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U208 backfill-status falls back to any merge naming the branch when none is on main's first-parent line (a PR merged on GitHub while local main was ahead)` |
| U209 | The reservation record's reserved date is the local calendar date, not UTC | FR-003 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U209 the reservation record's reserved date is the local calendar date, not UTC` |
| U210 | One land refusal lists every problem: the gates and the fork-main checkout together | FR-017 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U210 one land refusal lists every problem: the gates and the fork-main checkout together` |
| U211 | The rubric override classes a first-run pass whose red is a recorded killed mutant as LIKELY, and one without as TEST_AFTER | T069 (owner rule) | example | DONE | `.fork/ci/test/tdd-overrides.test.mjs::U211 rubric override: a first-run pass whose red is a recorded killed mutant is LIKELY; without one it stays TEST_AFTER` |
| U212 | An owner-only subcommand run through a shell function in an agent shell is refused too | FR-025 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U212 an owner-only subcommand run through a shell function in an agent shell is refused too` |
| U213 | backfill-status --dry-run still runs in an agent shell and prints its proposals | FR-025, FR-032 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U213 backfill-status --dry-run still runs in an agent shell and prints its proposals` |
| U214 | A feature folder whose name is a prefix of the holder's, or the other way round, is another feature's folder | FR-012 | example | DONE | `.fork/ci/test/feature-guard.test.mjs::U214 a feature folder whose name is a prefix of the holder's (or the other way round) is another feature's folder` |
| U215 | hookSafeEnv drops SPECIFY_FEATURE_DIRECTORY, CLAUDECODE, FORK_FEATURE_GRANT and NODE_TEST_CONTEXT and keeps the rest | T089 (test infrastructure) | example | DONE | `.fork/ci/test/git-fixture.test.mjs::U215 hookSafeEnv drops the variables that steer the fork hooks and node:test, and keeps the rest` |
| U216 | identityEnv gives the fixture owner as author and committer, or the identities passed | T089 (test infrastructure) | example | DONE | `.fork/ci/test/git-fixture.test.mjs::U216 identityEnv gives the fixture owner as author and committer, or the identities passed` |
| U217 | A tool commit runs the commit hooks: both guards check the reservation commit with `--staged`, in order | FR-016 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U217 a tool commit runs the commit hooks: both guards check the reservation commit with --staged` |
| U218 | `--bash-pre` fails closed: on input it can't read, it denies the command with `feature-guard failed:` and how to run it by hand | FR-015, FR-025 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U218 --bash-pre fails closed: on input it cannot read it denies the command with feature-guard failed: and how to run it by hand` |
| U219 | `--bash-post` fails closed: on input it can't read, it returns a block reason saying it could not check | FR-015 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U219 --bash-post fails closed: on input it cannot read it returns a block reason saying it could not check` |
| U220 | A lock older than 10 minutes whose pid is still alive is not reported stale | FR-002 | example | DONE | `.fork/ci/test/feature-git.test.mjs::U220 a lock older than 10 minutes whose pid is still alive is not reported stale` |
| U221 | `new` on a stale clone-wide lock refuses at once as `feature: refused:` (no stack trace), names it stale and how to remove it by hand, and leaves it in place | FR-002 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U221 new on a stale clone-wide lock refuses at once, names it stale and how to remove it by hand, and leaves it in place` |
| U222 | `--bash-pre` removes snapshots older than 24 hours and keeps younger ones | FR-011 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U222 --bash-pre removes snapshots older than 24 hours and keeps younger ones (data-model Shell snapshot)` |
| U223 | `abandon` releases every checkout holding the feature and leaves fork-main, held by another feature, byte-identical | FR-030 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U223 abandon releases every checkout holding the feature and leaves fork-main, held by another feature, alone` |
| U224 | `abandon` of a feature whose `spec.md` is on main changes only its Status line | FR-030 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U224 abandon of a feature whose spec.md is on main changes only its Status line` |
| U225 | With the real liveness check (`pidAlive`, no stub), an hour-old lock is stale only when its pid has exited | FR-002 | example | DONE | `.fork/ci/test/feature-git.test.mjs::U225 with the real liveness check, an hour-old lock is stale only when its pid has exited` |
| U226 | `acquireLock` on an hour-old lock whose pid is alive waits out its timeout, refuses with a `LockBusy` (reported as `feature: refused:`), and never calls it stale | FR-002 | example | DONE | `.fork/ci/test/feature-git.test.mjs::U226 acquireLock on an hour-old lock whose pid is alive waits out its timeout and does not call it stale` |
| U227 | `--bash-pre` fails closed on an unreadable `feature.json`: any command is denied with `feature-guard failed:` | FR-015 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U227 --bash-pre fails closed on an unreadable feature.json: any command is denied with feature-guard failed:` |
| U228 | `--bash-post` restores and blocks when a command leaves the `feature.json` of a held checkout unreadable | FR-015 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U228 --bash-post restores and blocks when a command leaves the feature.json of a held checkout unreadable` |
| U229 | Pruning skips a snapshot it cannot parse and still removes the old ones | FR-015 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U229 pruning skips a snapshot it cannot parse and still removes the old ones` |
| U230 | Pruning never removes a session folder, so a writer in that session never finds it gone | FR-015 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U230 pruning never removes a session folder, so a writer in that session never finds it gone` |
| U231 | Several `--bash-pre` processes at once over old snapshots all allow (a concurrency probe: it meets the race only by timing; U246 pins it deterministically) | FR-015 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U231 several --bash-pre processes at once over old snapshots all allow` |
| U232 | `--bash-post` deletes the snapshot of its tool call once it has checked, after an unchanged command and after a restore | FR-011 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U232 --bash-post deletes the snapshot of its tool call once it has checked` |
| U233 | A staged phase-2 `land` writes the local calendar date, not UTC, in the Status and the ledger row (TZ `Pacific/Kiritimati` and `Pacific/Pago_Pago`) | FR-026 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U233 a staged phase-2 land writes the local calendar date, not UTC, in the Status and the ledger row` |
| U234 | `set <id> --checkout <path>` writes that checkout only | FR-011 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U234 set <id> --checkout <path> writes that checkout only` |
| U235 | `set <id>` in a session held through `SPECIFY_FEATURE_DIRECTORY` exits 1 and writes nothing | FR-014 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U235 set <id> in a session held through SPECIFY_FEATURE_DIRECTORY exits 1 and writes nothing` |
| U236 | `upsertLedger` appends a new row with no blank line before it, however many newlines the ledger ends with | FR-019 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U236 upsertLedger appends a new row with no blank line before it, however many newlines the ledger ends with` |
| U237 | `upsertLedger` replaces the table row with the same Spec link and keeps every other line | FR-019 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U237 upsertLedger replaces the table row with the same Spec link and keeps every other line` |
| U238 | `upsertLedger` leaves a non-table line that mentions the Spec link alone | FR-019 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U238 upsertLedger leaves a non-table line that mentions the Spec link alone` |
| U239 | A rerun with a different `--pr` after a partial failure is refused as a used name and does not resume the other PR's reservation | FR-010 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U239 a rerun with a different --pr after a partial failure is refused as a used name and does not resume the other reservation` |
| U240 | A pre-merge heading after a post-merge one ends the exemption | FR-017 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U240 a pre-merge heading after a post-merge one ends the exemption` |
| U241 | Only the exact `(post-merge)` marker exempts a task; one that mentions post-merge work does not | FR-017 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U241 only the exact (post-merge) marker exempts a task; one that mentions post-merge work does not` |
| U242 | A staged `land` ignores another fork PR merge on `origin/main`: it waits for the feature PR, changing nothing, then records only that PR's number | FR-018, FR-019 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U242 land ignores another fork PR merge on origin/main: it waits for the feature PR, then records #41, not the other number` |
| U243 | `parseStatus` rejects fork PR `#0` and a PR number with a leading zero | FR-026 | example | DONE | `.fork/ci/test/feature-model.test.mjs::U243 rejects fork PR #0 and a PR number with a leading zero` |
| U244 | `--bash-post` in a checkout that holds no feature deletes its snapshot too | FR-011, FR-015 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U244 --bash-post in an unheld checkout deletes its snapshot too` |
| U245 | A PR-lane `land` rerun with `origin` unreachable stops and changes nothing: no fast-forward, Status and ledger unchanged, worktrees kept | FR-018 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U245 a PR-lane land rerun with origin unreachable stops and changes nothing` |
| U246 | Pruning tolerates an old snapshot that another session removes between its read and its delete | FR-015 | example | DONE | `.fork/ci/test/feature-state.test.mjs::U246 pruning tolerates an old snapshot that another session removes between its read and its delete` |
| U247 | `new` accepts a name that is only part of a used one: a folder, branch and worktree containing `foo-bar` do not block `new foo` | FR-010 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U247 new accepts a name that is only part of a used name (folder, branch and worktree contain foo-bar; new foo is allowed)` |
| U248 | A merge subject naming `oldfork/spec-012-foo` does not count as merging `fork/spec-012-foo` | FR-031 | example | DONE | `.fork/ci/test/feature-status.test.mjs::U248 a merge subject for oldfork/spec-012-foo does not count as merging fork/spec-012-foo` |
| U249 | The ledger's Merged into fork cell names the feature PR's merge commit even when another fork PR merged on `origin/main` after it | FR-019 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U249 the ledger names the feature PR merge commit even when another fork PR merged after it` |
| U250 | `ledgerTitle` is the fork PR title, or else the spec heading without `Feature Specification: `, or else the id | FR-019 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U250 ledgerTitle is the fork PR title, or else the spec heading without 'Feature Specification: ', or else the id` |
| U251 | `--hook` judges a MultiEdit of `.specify/feature.json` by the file after all its edits: a switch is denied, an edit set that keeps the holder is allowed | FR-011 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U251 --hook judges a MultiEdit of feature.json by the file after all its edits` |
| U252 | `ledgerRow` for an upstream-bound feature reads `to be opened` and `own`, then the fork PR cells | FR-019 | example | DONE | `.fork/ci/test/feature-land.test.mjs::U252 ledgerRow for an upstream-bound feature reads to be opened and own, then the fork PR cells` |
| U253 | `land` phase 2 refuses while the fork-main checkout has a staged file, listing it and changing nothing | FR-021 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U253 land phase 2 refuses while the fork-main checkout has a staged file, listing it and changing nothing` |
| U254 | A rerun of `new` with a different `--lane` after a partial failure is refused as a used name and does not resume the other reservation | FR-010 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U254 a rerun with a different --lane after a partial failure is refused as a used name and does not resume the other reservation` |
| U255 | With `upstream/main` exactly 1 commit ahead of `main`, `new --lane upstream` is refused (`1 commit behind`) and creates nothing | FR-005 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U255 with upstream/main exactly 1 commit ahead of main, new --lane upstream is refused and creates nothing` |
| U256 | A `land` rerun on a fork-lane feature that has fully landed (spec branch removed) exits 0, reports `has already landed: Landed …` and changes nothing | FR-017 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U256 land rerun on a fork-lane feature that has fully landed reports it and changes nothing` |
| U257 | In a session held through `SPECIFY_FEATURE_DIRECTORY` with no `feature.json`, `--bash-post` removes one a command added, with the block message | FR-011, FR-014 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U257 --bash-post removes a feature.json a command created in a session held through SPECIFY_FEATURE_DIRECTORY` |
| U258 | In an unheld checkout, the shell pre-hook allows a direct write of `.specify/feature.json` (the negative control for A19) | FR-011, FR-013 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U258 in an unheld checkout, the shell pre-hook allows a direct write of feature.json` |
| U259 | `--bash-post` keeps the snapshot of a parallel Bash call in the same session | FR-011 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U259 --bash-post keeps the snapshot of a parallel Bash call in the same session` |
| U260 | A parallel Bash call's `--bash-post` checks against its own snapshot, not the newest in the session | FR-011 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U260 a parallel Bash call checks its --bash-post against its own snapshot, not the newest in the session` |
| U261 | A `land` report counts a single unpushed commit as `1 commit` | FR-021 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U261 a land report counts a single unpushed commit as 1 commit` |

### `.fork/ci/bin/feature.mjs` and `.fork/ci/lib/args.mjs`

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U153 | An unknown subcommand exits 2 with usage | FR-001 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U153 an unknown subcommand exits 2 with usage` |
| U154 | `new` without `--lane` exits 2 with usage | FR-001 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U154 new without --lane exits 2 with usage` |
| U155 | `new --lane fork --pr 5` exits 2 | FR-001 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U155 new --lane fork --pr 5 exits 2` |
| U156 | `new --lane staged` without `--pr` exits 2 | FR-006 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U156 new --lane staged without --pr exits 2` |
| U157 | `new` refuses a name already used by a spec folder, and reserves nothing | FR-010 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U157 new refuses a name already used by a spec folder, and reserves nothing` |
| U158 | `new` refuses a name already used by a branch | FR-010 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U158 new refuses a name already used by a branch` |
| U159 | `new` refuses a name already used by a worktree | FR-010 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U159 new refuses a name already used by a worktree` |
| U160 | `new --lane staged` refuses when the PR head can't be fetched, and reserves nothing | FR-010 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U160 new --lane staged refuses when the PR head cannot be fetched, and reserves nothing` |
| U161 | `new` exits 3 when the code worktree fails after the reservation, and a rerun finishes with the same number | FR-010 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U161 new exits 3 when the code worktree fails after the reservation, and a rerun finishes with the same number` |
| U162 | `new` writes the reserved folder into the new spec worktree's `.specify/feature.json` | FR-004 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::A1 new --lane fork reserves 011, creates the spec worktree with its active feature, and prints the start line` (U162's own test removed as a same-level duplicate, T077) |
| U163 | `new` prints the reserved id, the absolute path of every worktree created, and `cd '<specWorktree>' && claude` | FR-008 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U163 new prints the reserved id, every worktree path, and the start line` |
| U164 | `new`'s reservation commit passes the commit guard through a single-use grant | FR-016 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U164 new reservation commit passes the commit guard through a single-use grant` |
| U165 | `release` removes the checkout's `feature.json` and prints `released <id> in <path>`; another checkout holding the same feature keeps its hold | FR-025 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U165 release removes the checkout feature.json and prints released <id> in <path>` |
| U166 | `release` in an unheld checkout says it isn't held and changes nothing | FR-025 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U166 release in an unheld checkout says it is not held and changes nothing` |
| U167 | `release` refuses for a session held through `SPECIFY_FEATURE_DIRECTORY` | FR-014 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U167 release refuses for a session held through SPECIFY_FEATURE_DIRECTORY` |
| U168 | `set <id>` writes the active feature of an unheld checkout | FR-011 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U168 set <id> writes the active feature of an unheld checkout` |
| U169 | `set <id>` in a checkout held by another feature exits 1 | FR-011 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U169 set <id> in a checkout held by another feature exits 1` |
| U170 | `land` removes `feature.json` in every checkout whose holder is the landed feature, and leaves a checkout holding another feature byte-identical | FR-025 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U170 land removes feature.json in every checkout whose holder is the landed feature` |
| U171 | `land`'s merge commit subject is `[fork] Merge fork/spec-<id> (land spec NNN)` | FR-017, FR-031 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U171 land merge commit subject is [fork] Merge fork/spec-<id> (land spec NNN)` |
| U172 | `land` writes ledger cells PR, Kind, Title (the fork PR title), Spec, Head SHA and Merged into fork (the PR's merge commit), and leaves test commits and Notes as `—` (research R15) | FR-019 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U172 land writes ledger cells PR, Kind, Title, Spec, Head SHA and Merged into fork, and leaves test commits and Notes as —` |
| U173 | `land` replaces the cells of an existing ledger row with the same Spec link instead of adding a second row | FR-019 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U173 land replaces the cells of an existing ledger row with the same Spec link instead of adding a second row` |
| U174 | `abandon` refuses a feature whose Status reads `Landed …` | FR-030 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U174 abandon refuses a feature whose Status reads Landed` |
| U175 | `abandon` writes a minimal `spec.md` with the title and the Status when the folder holds only the reservation record | FR-030 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U175 abandon writes a minimal spec.md with the title and the Status when the folder holds only the reservation record` |
| U176 | `abandon` removes a clean worktree and branch whose commits are all on `main`; another feature's clean worktree and branch are kept | FR-030 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U176 abandon removes a clean worktree and branch whose commits are all on main` |
| U177 | `backfill-status --dry-run` prints old → new with the evidence and changes nothing | FR-032 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U177 backfill-status --dry-run prints old → new with the evidence and changes nothing` |
| U178 | `backfill-status` makes exactly one commit containing only the changed spec files | FR-032 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U178 backfill-status makes exactly one commit containing only the changed spec files` |
| U179 | `backfill-status` refuses when a target spec folder is held in the fork-`main` checkout | FR-032 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U179 backfill-status refuses when a target spec folder is held in the fork-main checkout` |
| U180 | `where` prints the holder and its source (`env`, `feature.json` or `none`), the checkout and the lane (from the reservation record on main, else `-`), line for line | FR-014 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U180 where prints the holder and its source (env, feature.json or none), the checkout and the lane` |
| U181 | `list` prints each feature on main with its Status, lane and every checkout holding it (two holders: fork-main, then the spec worktree) | FR-026 | example | DONE | `.fork/ci/test/feature-cli.acceptance.test.mjs::U181 list prints each feature on main with its Status, lane and the checkouts holding it` |

### `.claude/skills/speckit-specify/SKILL.md`

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U182 | For a PR-lane reservation, step 3 tells the agent to fill `**Feature Branch**` with the record's `codeBranch` | FR-027 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::U182 for a PR-lane reservation, the specify skill fills Feature Branch with the record codeBranch` |

### Docs and wiring (`feature-docs.test.mjs`, `self-test-needed.mjs`)

| id | behavior | traces | kind | state | test |
| --- | --- | --- | --- | --- | --- |
| U183 | The constitution reads version 1.4.0, with a Sync Impact Report entry naming spec 010 | FR-022 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::U183 the constitution reads version 1.4.0, with a Sync Impact Report entry naming spec 010` |
| U184 | The constitution no longer contains "Spec-kit commands (`/speckit-*`) MUST run from the fork-`main` checkout" | FR-022 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::U184 the constitution no longer says spec-kit commands must run from the fork-main checkout` |
| U185 | The runbook's Parallel sessions section names release-then-set in place of switch-and-switch-back | FR-023 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::U185 the runbook names release-then-set in place of switch-and-switch-back` |
| U186 | The runbook describes `land`'s two phases for PR lanes | FR-023 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::U186 the runbook describes land and its two phases for PR lanes` |
| U187 | The runbook describes `abandon` | FR-023 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::U187 the runbook describes abandon` |
| U188 | The runbook gives tracker guidance: pin per worktree, or `auto` | FR-023 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::U188 the runbook gives tracker guidance: pin per worktree, or auto` |
| U189 | The runbook says owner-only commands run in the owner's own terminal | FR-025 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::U189 the runbook says owner-only commands run in the owner own terminal` |
| U190 | Every `feature.mjs <subcommand>` named in the runbook, the CI README or the constitution is a subcommand the CLI accepts | FR-024 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::U190 every feature.mjs <subcommand> named in the runbook, the CI README or the constitution is one the CLI accepts` |
| U191 | Every `--option` named next to `feature.mjs` in those docs is an option the CLI accepts | FR-024 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::U191 every --option named next to feature.mjs in those docs is one the CLI accepts for that subcommand` |
| U192 | Neither template says spec-kit commands run from the fork-`main` checkout | FR-022 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::U192 neither template says spec-kit commands run from the fork-main checkout` |
| U193 | The tasks template has a "Post-merge recording" phase heading | FR-017 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::U193 the tasks template has a Post-merge recording phase heading` |
| U194 | fork-ci's `self-test` job has a "Spec Status check" step running `feature.mjs check-status` with no `needed` condition (research R12) | FR-031 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::U194 the fork-ci self-test job runs feature.mjs check-status in an always-on Spec Status check step` |
| U195 | `.claude/settings.json` registers the file hook with both guards, Bash PreToolUse `--bash-pre` and Bash PostToolUse `--bash-post`, each with a 30 s timeout | FR-011, FR-025 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::U195 .claude/settings.json registers the file hook with both guards, Bash PreToolUse --bash-pre and Bash PostToolUse --bash-post, each with a 30 s timeout` |
| U196 | `.claude/settings.json` still registers the Principle V PreToolUse guard (existing behavior) | FR-015 | characterization | BASELINE | `test/principle-v-docs.test.mjs::U28 .claude/settings.json registers the PreToolUse guard` |
| U197 | A change to the plan or tasks template triggers fork-ci's self-test | FR-024 | example | DONE | `.fork/ci/test/self-test-needed.test.mjs::U197 a change to the plan or tasks template triggers the self-test (spec 010 docs tests read them)` |
| U198 | A change to `.claude/skills/speckit-specify/` triggers the self-test | FR-024 | example | DONE | `.fork/ci/test/self-test-needed.test.mjs::U198 a change to .claude/skills/speckit-specify/ triggers the self-test` |
| U199 | A change to another skill, such as `.claude/skills/speckit-plan/`, doesn't trigger it | FR-024 | example | DONE | `.fork/ci/test/self-test-needed.test.mjs::U199 a change to another skill, such as .claude/skills/speckit-plan/, does not trigger it` |
| U200 | The verification-verdict reader keeps its results after being exported for reuse (existing behavior) | FR-017 | characterization | BASELINE | `test/tdd-status.test.mjs::U28 tddStatus reports per-feature cycle log, audit report and verdict` |

## Invariants and edge cases still to place

None. Every edge case in `spec.md` is placed above:

- **Name used**: U157–U159.
- **Staged PR not found**: U160.
- **Partial failure**: U161.
- **Reservation versus the fork-`main` checkout**: A7, A8.
- **Abandoned**: A31, U174–U176.
- **Hand-made worktrees**: U79 and U81 decide by holder only.
- **In flight at cutover**: A16.
- **Re-specifying**: A11.
- **Bookkeeping on main**: A13.

## Out of scope

Things a reader may expect here, and why they're absent:

- **SC-001** (one command instead of about five): a usage claim, checked by the quickstart (§2), not a test.
- **SC-003** (a second feature never silently becomes another session's active feature): the aggregate of A10–A21, with no separate behavior.
- **SC-005** (the dogfood run with two real sessions): manual, task T067, recorded in `evidence/dogfood.md`.
- **SC-006** (a cold read gives the rule): manual. A36–A39 and U183–U189 pin the text it depends on.
- **FR-029** (010 lands through `land`): an owner act (T066), not a test. A22 covers the command.
- **The offline fork lane** (edge case "Offline"): every fixture test runs without network, so the fork lane is offline by construction. The network refusals for the other lanes are U160 and A9.
- **The tracker pin** (OS-004): the tracker is unchanged. Only the guidance text is pinned (U188).
- **Code-worktree folder names** (OS-005): fixed by the plan (U12, U13), with no further behavior.
- **Hook environment visibility and `!` commands** (research R1, R2): facts about Claude Code, confirmed on the owner's machine in quickstart §6 (T062), not unit-testable here. A20 and U52 test the guard's side.
- **Hook latency under 300 ms**: a plan constraint, not a spec criterion. Measured in quickstart §6.
- **Test-helper extensions** (T002: bare `origin`, worktrees, upstream and PR refs): test infrastructure with no product behavior. They carry their own helper tests in `git-fixture.test.mjs`.

## Verification commands

Copied verbatim from `.specify/memory/tdd-profile.md`:

- Single test: `node .fork/ci/bin/tdd.mjs single {file} "{name}"`
- File: `node .fork/ci/bin/tdd.mjs file {file}`
- Full suite: `node .fork/ci/bin/tdd.mjs suite`
- Coverage: none configured (`coverage: null`)
- Mutation: none configured (`mutation: null`)
