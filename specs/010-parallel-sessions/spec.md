# Feature Specification: Safe parallel sessions (one feature per worktree)

**Feature Branch**: `fork/spec-010-parallel-sessions`

**Created**: 2026-11-27

**Status**: Landed 2026-11-29 via c4cf4fcf

**Input**: User description: "write specs for fork issue 38" — fork issue mfelker/OB1#38, *Fork tooling: safe parallel sessions (one feature per worktree, spec-number reservation, guard)*. Scope from the issue: a feature bootstrap command that reserves the spec number on fork `main` and creates the spec worktree plus the lane's code worktree; a guard hook against cross-feature collisions; a landing and cleanup helper; docs and a constitution rule; the documented interim fallback. Dogfooded: this spec is written from its own spec worktree.

## Lane & Contribution Target *(mandatory)*

| Field | Value |
|-------|-------|
| **Lane** | fork feature |
| **Branch** | `fork/spec-010-parallel-sessions` |
| **Base** | fork `main` |
| **Category** | fork tooling (`.fork/`), not an upstream category |
| **Contribution folder** | `.fork/ci/` (command, guard rule and tests), plus `.claude/settings.json`, `.fork/README.md`, `.specify/memory/constitution.md` and the fork-owned `.claude/skills/speckit-specify` skill |
| **Upstream PR** | N/A (fork-only, never sent upstream) |
| **Requires** | none (extends the Principle V guard from spec 005 and the TDD adapter's feature resolution from spec 003) |

## Problem Summary

Two AI sessions working on different features in the same checkout collide in four ways:

1. **Active feature.** "The current feature" is one value per checkout. When session B starts a new feature, session A's next plan, tasks, implement or TDD step silently works on B's feature.
2. **Staging area.** Both sessions share one set of staged changes, so a commit from either one can pick up the other's files.
3. **Spec numbering.** Both sessions scan the same `specs/` folder for the next free number, so two features started close together can take the same number.
4. **Tracker panel.** The panel's saved pin is keyed by the checkout's folder, so after a restart the last pin saved in that checkout wins.

A separate worktree per session gives each one its own active feature, staging area and tracker key. Setting that up by hand is slow and easy to get wrong today, and nothing stops a session from breaking the rule.

## Clarifications

### Session 2026-11-27

- Q: How is a spec number reserved "on fork `main`" without disturbing a session in the fork-`main` checkout? → A: The bootstrap takes a clone-wide lock and commits only the placeholder `specs/NNN-<name>/` in the fork-`main` checkout (path-limited), leaving every other staged and unstaged change there untouched. It refuses while that checkout is mid-merge or mid-rebase.
- Q: When does a checkout's active feature stop blocking a new one? → A: Only when it is explicitly released, either by a release command or automatically by landing. It does not depend on Status lines or branch state. Also in scope: making sure spec Status lines stop going stale (details settled in later questions).
- Q: What does the new guard do when it fails? → A: Fail closed, like the Principle V guard. An agent write is refused, with a reason saying how to run the guard by hand. A commit is refused, with `--no-verify` as the only bypass.
- Q: For upstream-bound and staged features, when does the spec branch merge into `main` relative to the fork PR? → A: Spec branch first. Landing runs in two phases. Phase 1 merges the spec branch into `main`, and the owner pushes `main` before merging the fork PR. Phase 2, after the PR merges, pulls `main` (fast-forward only), adds the ledger row last and cleans up.
- Q: Does landing check that the feature is finished before merging? → A: Yes. It refuses unless `tdd/verification.md` reads PASS or PASS_WITH_GAPS and no pre-merge task in `tasks.md` is open, and it names exactly what is missing. Post-merge recording tasks may stay open.
- Q: What happens to features already in flight when this ships (006, 007, 009 with specs on `main`; 010 in a hand-made spec worktree)? → A: In-flight features finish under today's runbook with their specs on `main`, and new features use the bootstrap. 010 lands by merging its existing spec branch through the new landing command, as the first dogfood run.
- Q: Which Status values exist, and what writes each one? → A: A small fixed set written only by the tools: `Draft` (bootstrap), `Spec landed — awaiting fork PR` (landing phase 1, PR lanes only), `Landed <date> via <merge commit or fork PR>` (final landing), `Abandoned <date>` (abandoning a reservation).
- Q: In a held checkout, may a session switch the active feature to a different existing feature? → A: No. It is refused like starting a new feature. Release first, then set the other feature. The runbook's switch procedure becomes those two steps.
- Q: Who may release a hold? → A: The owner only, enforced. A new agent guard on shell commands refuses any agent run of the release command. The owner releases by typing the command themselves (for example with the `!` prefix).
- Q: For an upstream-bound bootstrap, what if fork `main` hasn't been synced with `upstream/main`? → A: Refuse until synced. If `upstream/main` has commits fork `main` lacks, the upstream-lane bootstrap refuses before reserving anything, reports how far behind `main` is, and gives the sync procedure.
- Q: Which feature commands may agents run? → A: Agents may run the bootstrap. Landing and abandoning are owner-only, like release, and the same shell-command guard enforces it.
- Q: What does abandoning a feature do? → A: The abandon command commits `Abandoned <date>` on `main`, as a path-limited commit to the feature's spec folder, and releases the feature. It removes the feature's worktrees and branches only when they are clean and hold nothing that isn't on `main`, and otherwise keeps and lists them. Unmerged spec work is not brought to `main`.
- Q: What catches a Status line that has drifted? → A: A fork-ci test checking format and facts. Every Status must be one of the four values. `Draft` with the feature's `fork/spec-NNN-<name>` branch already merged into `main` fails, and so does `Landed` with no such merge.
- Q: How do the existing specs 001–010 get correct Status lines? → A: As one backfill commit on `main`, made by the owner in the fork-`main` checkout while it isn't held, as a task of this feature. Each landed spec gets `Landed <date> via <merge SHA or fork PR>` from git history, and unlanded ones get `Draft`. It lands before the Status check is switched on.

### Session 2026-11-28

- Q: Status check: what about `Spec landed — awaiting fork PR` when the spec branch is merged? → A: That value requires the spec branch to be merged. The check fails it only when the branch is not merged, so `Draft` goes with unmerged and the two landed values with merged.
- Q: Does the guard also cover agents changing the active feature through shell commands? → A: Yes, before and after. The shell guard refuses commands that name `.specify/feature.json` as a write target. After every agent shell command, a check compares the active feature with its earlier value. If it changed while held, the check restores it and tells the agent. Fails closed.
- Q: How does the guard treat a session started with the interim fallback (`SPECIFY_FEATURE_DIRECTORY` set, nothing persisted)? → A: The session's environment counts as its active feature. The guard holds that session to that feature and ignores the checkout's `.specify/feature.json` for it.
- Q: How do the feature tools' own commits get past the commit guard? → A: The guard recognizes them narrowly. While a feature tool is making its commit, the commit guard allows exactly the paths that commit needs (reservation placeholder, the landed feature's merge and Status line, ledger row, abandoned feature's Status line) and nothing else. Every other commit stays guarded, including Principle V.
- Q: What does landing do when the fork-`main` checkout has another session's uncommitted work? → A: It refuses and names what's in the way. If anything is staged, or a file the merge or fast-forward would touch is modified, landing stops, lists those files and changes nothing. A tool never moves another session's work.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Start a new feature in its own session with one command (Priority: P1)

The fork owner wants to start a new feature while another session is already working on a different one. They run one bootstrap command with a short name and a lane. The command:

- reserves the next spec number so no other session can take it;
- creates a spec worktree on its own spec branch, with its active feature already set to the reserved spec folder;
- for upstream-bound and staged lanes, also creates the lane's code worktree from the right base;
- prints the exact line that starts the new session in the spec worktree.

**Why this priority**: This removes all four collisions at the source (separate active feature, staging area, tracker key and a reserved number) and turns a manual, error-prone setup into one step. On its own it is a viable MVP.

**Independent Test**: In a scratch clone, with fork `main` and one other session's worktree open, run the command for each lane and check: the number is reserved and unique, the worktrees exist on the expected branches and bases, the new spec worktree's active feature is the reserved folder, the other session's active feature is unchanged, and the printed start line works.

**Acceptance Scenarios**:

1. **Given** fork `main` whose highest spec number is 010, **When** the owner bootstraps `foo-bar` in the fork lane, **Then** spec number 011 is reserved, a spec worktree `.worktrees/spec-011-foo-bar` exists on branch `fork/spec-011-foo-bar` cut from fork `main`, its active feature is `specs/011-foo-bar`, no separate code worktree is created, and the command prints the line that starts a session there.
2. **Given** the same state, **When** the owner bootstraps `foo-bar` in the upstream lane, **Then** the spec worktree is created as in scenario 1, and a code worktree on `contrib/mfelker/foo-bar` is also created from the latest `upstream/main` with no upstream tracking set, so a plain push cannot target upstream.
3. **Given** the same state, **When** the owner bootstraps `foo-bar` in the staged lane for upstream PR 600, **Then** the reserved spec folder follows the staged naming rule (`specs/011-stage-pr-600-foo-bar`), and a code worktree on `stage/pr-600-foo-bar` is created from the head of upstream PR 600.
4. **Given** two bootstrap commands started at nearly the same moment from different checkouts of the same clone, **When** both finish, **Then** they hold two different spec numbers, and neither has created a folder or branch that uses the other's number.
5. **Given** a bootstrapped spec worktree, **When** the owner starts the session and runs the specify step, **Then** the spec is written into the reserved folder (011), not into a newly numbered one (012).
6. **Given** another session already working in the fork-`main` checkout or in another worktree, **When** the bootstrap runs, **Then** that session's active feature, staged changes and working files are unchanged.
7. **Given** the fork-`main` checkout has unrelated staged and unstaged changes, **When** the bootstrap reserves 011, **Then** `main` gains one commit containing only `specs/011-foo-bar/`'s placeholder, and the unrelated changes are still staged and unstaged exactly as before (Clarifications Round 1 Q1).
8. **Given** the fork-`main` checkout is in the middle of a merge or rebase, **When** the bootstrap runs, **Then** it refuses before reserving anything and says why (Clarifications Round 1 Q1).
9. **Given** `upstream/main` has 3 commits that fork `main` lacks, **When** the owner bootstraps an upstream-bound feature, **Then** nothing is reserved or created, and the refusal says `main` is 3 commits behind and gives the sync procedure. The fork and staged lanes are not affected (Clarifications Round 2 Q4; the count is an example).

---

### User Story 2 - A session cannot work on another session's feature (Priority: P2)

When a session, directly or through a slash command or sub-agent, tries to start or switch to a second feature in a checkout held by another feature, or tries to write into another feature's spec folder, the action is refused. The refusal says why and gives the bootstrap command to run instead, so the agent redirects without the owner stepping in.

**Why this priority**: The bootstrap only helps if it is used. The guard catches the cases where a session forgets and would silently retarget another session's work. It depends on the rule from US1 (one feature per checkout) but can be tested on its own with a hand-made worktree.

**Independent Test**: In a checkout held by `specs/011-foo-bar`, ask an agent to start a new feature, and to edit `specs/012-other/spec.md`. Both are refused with the bootstrap redirect. Re-running specify for `011-foo-bar` and editing `specs/011-foo-bar/plan.md` both succeed.

**Acceptance Scenarios**:

1. **Given** a checkout held by feature X, **When** a session tries to start a new feature Y there, **Then** the action is refused before any folder or active-feature change, and the reason names X and gives the bootstrap command for Y.
2. **Given** the same checkout, **When** a session re-runs the specify step for X itself (to refine X's spec), **Then** it is allowed.
3. **Given** a checkout whose active feature is X, **When** a session tries to create or change a file in another feature's spec folder, **Then** the write is refused, and the reason names the owning feature and says to work on it from its own worktree.
4. **Given** a checkout with no active feature (for example the fork-`main` checkout between features), **When** a session writes into a feature's spec folder for bookkeeping (for example closing a finished feature's tasks or ledger notes), **Then** the write is allowed.
5. **Given** a checkout whose active feature has been released, by the release command or by landing, **When** a session starts a new feature there, **Then** it is allowed (Clarifications Round 1 Q2).
6. **Given** the guard itself fails (it crashes or cannot read the checkout's active feature or git state), **When** an agent writes a file, **Then** the write is refused, with a reason that names the failure and says how to run the guard by hand. A commit in the same state is refused too, and `git commit --no-verify` is the only way past it (Clarifications Round 1 Q3; VP-001, VP-002).
7. **Given** the fork-`main` checkout whose active feature is 009, never released, and whose spec Status line says `Draft`, **When** a session starts a new feature there, **Then** it is refused until 009 is released. A Status line, landed or not, never ends the hold (Clarifications Round 1 Q2).
8. **Given** the fork-`main` checkout held by 009, **When** a session switches its active feature to the existing feature 007, **Then** the switch is refused, and the reason says to release 009 first and then set 007. After a release, the same switch is allowed (Clarifications Round 2 Q2).
9. **Given** any checkout, **When** an agent runs the release, landing or abandon command through a shell command, **Then** the command is refused before it runs, and the reason says only the owner may run it. **When** the owner types the same command themselves, **Then** it runs and prints which feature it released. An agent's run of the bootstrap is allowed (Clarifications Round 2 Q3, Round 3 Q1).
10. **Given** a checkout held by 011, **When** an agent runs a shell command that writes `.specify/feature.json` (for example `echo … > .specify/feature.json`), **Then** it is refused before it runs. **When** an agent's shell command changes the active feature indirectly (for example through a script), **Then** after the command the active feature is back to 011, and the agent is told the change was undone and why (Clarifications Round 4 Q2).
11. **Given** sessions A (`SPECIFY_FEATURE_DIRECTORY=specs/011-foo`) and B (`SPECIFY_FEATURE_DIRECTORY=specs/012-bar`) in the same checkout, **When** A's agent writes `specs/012-bar/plan.md`, **Then** it is refused and the reason names 012. **When** B's agent writes the same file, **Then** it is allowed (Clarifications Round 4 Q3).
12. **Given** the fork-`main` checkout held by 009, with an unrelated file staged in `specs/007-…`, **When** an agent bootstraps 011, **Then** the reservation commit contains only `specs/011-foo/`'s placeholder and passes the commit guard, and the staged 007 file is neither committed nor unstaged. **When** an agent then commits that 007 file itself, **Then** the commit guard refuses it (Clarifications Round 5 Q1).

---

### User Story 3 - Land a finished feature and clean up its worktrees (Priority: P3)

When a feature is done, the owner runs one landing command for it. The command checks that it is safe to land, merges the spec branch into fork `main` with a merge commit, and puts the ledger row last where the lane needs one. Once everything is merged and clean, it removes the feature's worktrees and reports what it did and what is left for the owner, such as pushing.

**Why this priority**: Landing is less frequent than starting, and the owner can do it by hand today with the fork feature pipeline. Automating it captures two known pitfalls (divergence between local and remote `main`, and the ledger row order) but is not needed to make parallel sessions safe.

**Independent Test**: In a scratch clone with a finished fork-lane feature, run the landing command. The spec branch is merged into `main` with a merge commit, the worktree is removed, and the report says how far local `main` is ahead of the remote. Repeat with local `main` ahead of the remote before a staged lane's fork PR merge: the command stops and says to push `main` first.

**Acceptance Scenarios**:

1. **Given** a finished fork-lane feature whose spec worktree is clean, **When** the owner lands it, **Then** its spec branch is merged into fork `main` with a merge commit (never a fast-forward, rebase or squash), and its worktree and spec branch are removed.
2. **Given** a staged or upstream-bound feature whose fork PR is not yet merged, **When** the owner runs landing, **Then** phase 1 merges the spec branch into `main` with a merge commit and stops. It says to push `main`, then merge the fork PR, then run landing again. It does not touch the code worktree or the ledger (Clarifications Round 1 Q4).
3. **Given** a staged or upstream-bound feature, **When** it lands, **Then** the ledger row in `.fork/staged-prs.md` is added or updated as the last step, after the code is on `main`.
4. **Given** a worktree with uncommitted or unmerged work, **When** the owner lands the feature, **Then** that worktree is kept, and the report lists what is left and where.
5. **Given** any landing, **When** it finishes, **Then** nothing has been pushed, and the report says how many commits local `main` is ahead of the remote.
6. **Given** a staged or upstream-bound feature whose spec branch is merged but local `main` is still ahead of the remote, **When** the owner runs landing again before pushing, **Then** it stops, reports how many commits are unpushed, and says to push `main` before merging the fork PR (Clarifications Round 1 Q4).
7. **Given** phase 1 is done, `main` is pushed and the fork PR has been merged on GitHub, **When** the owner runs landing again, **Then** phase 2 updates local `main` from the remote by fast-forward only, adds the ledger row as the last commit, releases the feature and removes clean, merged worktrees (Clarifications Round 1 Q4).
8. **Given** a feature whose `tdd/verification.md` is missing, or reads FAIL or BLOCKED, or whose `tasks.md` has an open pre-merge task, **When** the owner runs landing, **Then** nothing is merged, and the report names the missing verdict or each open task. Open post-merge tasks (ledger row, upstream comment, worktree removal) do not block (Clarifications Round 1 Q5).
9. **Given** a fork-lane feature landed on 2027-01-05 by merge commit `abc1234`, **When** landing finishes, **Then** its spec's Status line reads `Landed 2027-01-05 via abc1234`. For a staged feature, the line reads `Spec landed — awaiting fork PR` after phase 1 and `Landed <date> via fork PR #N` after phase 2 (Clarifications Round 2 Q1; the dates and SHA are examples).
10. **Given** feature 012 with a dirty spec worktree and a code branch holding 2 unmerged commits, **When** the owner abandons it, **Then** `main` gains one commit setting 012's Status to `Abandoned <date>`, the feature is released, both worktrees and branches are kept and listed, and no 012 work is merged. With clean, fully merged worktrees, they are removed instead (Clarifications Round 3 Q2; the counts are examples).
11. **Given** spec 012 whose branch `fork/spec-012-foo` is merged into `main` but whose Status reads `Draft`, **When** fork-ci runs, **Then** the Status check fails and names 012. A spec 004 Status reading `Draft` fails no fact check, because 004 has no spec branch, but `Implemented` fails the format check (Clarifications Round 3 Q3).
12. **Given** the backfill commit is on `main`, **When** fork-ci's Status check runs, **Then** every spec 001–010 passes. 004, 006, 007 and 008 read `Landed <date> via <merge or fork PR>`, and 009 reads `Draft` while unlanded (Clarifications Round 3 Q4).
13. **Given** a staged feature after landing phase 1 (spec branch merged, Status `Spec landed — awaiting fork PR`), **When** fork-ci runs, **Then** the Status check passes. With the same Status but the spec branch not merged, it fails and names the feature (Clarifications Round 4 Q1).
14. **Given** the fork-`main` checkout with another session's file staged, **When** the owner runs landing (any phase that merges or fast-forwards), **Then** landing refuses, lists the staged file, and `main`, the index and the working files are unchanged. With only unrelated unstaged edits to files the merge does not touch, landing proceeds and leaves those edits as they were (Clarifications Round 6 Q1).

---

### User Story 4 - The rule and the recipe are written down (Priority: P3)

The constitution states the parallel-sessions rule (one holding feature per checkout; each additional session gets its own spec worktree). The fork runbook gives the session start-up recipe, the landing recipe, tracker guidance (pin per worktree, or follow the active feature automatically), and the interim fallback for when a second worktree is not wanted. The fallback starts the session with the feature folder named in its environment and with saving the active feature turned off. The runbook says plainly that this fixes the active feature only, not the shared staging area or numbering.

**Why this priority**: Agents and the owner need the rule written down to follow it, and the constitution currently says spec-kit commands must run from the fork-`main` checkout. A bootstrapped spec worktree contradicts that, so the rule has to change. This is docs-only, which makes it cheap, but it is still required for the feature to be complete.

**Independent Test**: Read the amended constitution and runbook. The rule, the start-up recipe, the landing recipe, the tracker guidance and the fallback, with its limits, are all present. The old "must run from the fork-`main` checkout" rule is replaced, not contradicted. A docs check confirms the bootstrap and landing commands named in the docs exist.

**Acceptance Scenarios**:

1. **Given** the amended constitution, **When** an agent reads the Lanes & Branching section, **Then** it says spec-kit commands run in the feature's spec worktree, or in the fork-`main` checkout for at most one feature at a time. Upstream-bound and staged code still lives in a separate code worktree whose absolute path the plan records.
2. **Given** the runbook, **When** the owner follows the start-up recipe, **Then** they reach a running session in a new spec worktree with no other steps.
3. **Given** the runbook's fallback section, **When** it is read, **Then** it states which collisions the fallback fixes (the active feature) and which it does not (the shared staging area, numbering and the tracker's saved pin).
4. **Given** the runbook after this feature ships, **When** it is read while 006, 007 or 009 is still open, **Then** the old fork-`main` procedure is still there, marked as applying only to those features (Clarifications Round 1 Q6).

---

### Edge Cases

- **Name already used**: a spec folder, branch or worktree with the same short name already exists. The bootstrap refuses before reserving a number and names the existing item.
- **Staged PR not found**: the staged lane is given a PR number whose head cannot be fetched. The bootstrap refuses before reserving the number, so no number is lost to a failed start (FR-010).
- **Partial failure**: the spec worktree was created but the code worktree failed, for example because of network loss. The command reports exactly what exists and how to retry or roll back. A retry finishes the job without taking a second number.
- **Reservation versus the fork-`main` checkout**: a session working in the fork-`main` checkout sees one new commit appear on `main` (the placeholder), and nothing else changes. While that checkout is mid-merge or mid-rebase, the bootstrap refuses, and the owner retries after the merge or rebase finishes (FR-003).
- **Reserved but abandoned**: a number reserved for a feature that is later dropped stays taken (numbers are never reused). The abandon command records it on `main` and keeps any branch holding unmerged work (FR-030). This includes a PR-lane feature whose fork PR closes unmerged after landing phase 1.
- **Hand-made worktrees**: worktrees made by hand before this feature, such as this one, keep working. The guard treats any checkout's active feature the same way, however it was created (FR-028, FR-029).
- **In-flight features at cutover**: 006, 007 and 009 continue under the old procedure (FR-028). Running a new bootstrap while the fork-`main` checkout's active feature is one of them never touches that checkout's hold (FR-003, FR-014).
- **Re-specifying in place**: running specify again for the checkout's own feature is never refused.
- **Bookkeeping on main**: the fork-`main` checkout legitimately edits finished features' folders (closing tasks, ledger rows). The guard allows this while the checkout is not held (FR-013).
- **Offline**: the fork lane must work without network access. Upstream and staged lanes need the network and say so when it is missing.
- **Tracker pin**: a tracker pinned in one worktree must not follow another worktree's active feature. Per-worktree pinning, or automatic follow, is documented. The tracker itself is not changed by this feature.

## Requirements *(mandatory)*

### Functional Requirements

**Bootstrap (US1)**

- **FR-001**: The fork MUST provide one bootstrap command that takes a short name and a lane (fork, upstream-bound, or staged with an upstream PR number) and sets up everything a new session needs for that feature.
- **FR-002**: The bootstrap MUST reserve the next free spec number in a way that every checkout of the same clone sees at once, before any other step that uses the number. Two bootstraps started concurrently MUST end with different numbers.
- **FR-003**: The reservation MUST be a commit on fork `main`, made in the fork-`main` checkout under a lock shared by the whole clone. The commit MUST contain only the reserved spec folder's placeholder. Every other staged and unstaged change in that checkout, and its active feature, MUST stay as they were. Other worktrees MUST NOT be touched. `main` MUST NOT be moved from outside the checkout that has it checked out, because that checkout would then show the reservation as a staged deletion (VP-007).
- **FR-004**: The bootstrap MUST create a spec worktree at `.worktrees/spec-NNN-<name>` on branch `fork/spec-NNN-<name>`, cut from fork `main` at or after the reservation, with its active feature set to the reserved spec folder.
- **FR-005**: For the upstream-bound lane, the bootstrap MUST also create a code worktree on `contrib/mfelker/<name>` from the latest `upstream/main`, with no upstream tracking set. Before reserving anything, it MUST refuse if `upstream/main` has commits that fork `main` lacks. The refusal reports the count and gives the sync procedure (constitution VII; Clarifications Round 2 Q4).
- **FR-006**: For the staged lane, the bootstrap MUST name the spec folder `specs/NNN-stage-pr-<N>-<name>` and create a code worktree on `stage/pr-<N>-<name>` from the head of upstream PR N, keeping the author's commits unrewritten.
- **FR-007**: For the fork lane, the spec worktree MUST also be the code worktree. No second worktree is created.
- **FR-008**: The bootstrap MUST print the exact command line that starts a session in the new spec worktree, and the absolute path of every worktree it created, so the plan can record code-worktree paths.
- **FR-009**: When the specify step runs in a checkout whose active feature is a reserved, still-empty spec folder, it MUST write the spec into that folder and MUST NOT take a new number.
- **FR-010**: The bootstrap MUST refuse, before reserving anything, when the name is invalid (not kebab-case) or already used by a spec folder, branch or worktree, or when the staged PR head cannot be fetched. On a later partial failure, it MUST report what was created and support a retry that keeps the same number.

**Guard (US2)**

- **FR-011**: The fork MUST guard agent actions in every checkout, not only on fork `main`. In a held checkout (FR-014), any change of the active feature MUST be refused, whether it starts a new feature or switches to a different existing one. The reason MUST name the holding feature, and give the bootstrap command for a new feature or the release-then-set steps for an existing one (Clarifications Round 2 Q2). This applies to file tools and to agent shell commands alike. A shell command that names `.specify/feature.json` as a write target MUST be refused before it runs. After every agent shell command in a held checkout, the active feature MUST be compared with its value before the command. If it changed, it MUST be restored, and the agent told why (Clarifications Round 4 Q2).
- **FR-012**: In a held checkout, the guard MUST refuse agent writes to any spec folder other than the holding feature's, with a reason that names the owning feature.
- **FR-013**: The guard MUST allow re-specifying the holding feature, writes in its own spec folder, and spec-folder writes in a checkout that is not held.
- **FR-014**: A checkout's active feature holds that checkout from the moment it is set until it is explicitly released. A hold ends only through the release command (FR-025) or through landing (FR-020). The guard MUST NOT infer that a hold has ended from Status lines, branch state or the ledger (VP-003). A released checkout MUST NOT block a new feature. A session started with `SPECIFY_FEATURE_DIRECTORY` set is held to that feature for its whole life, whatever the checkout's `.specify/feature.json` says. The guard applies FR-011 to FR-013 to it the same way (Clarifications Round 4 Q3).
- **FR-015**: The guard MUST fail closed when it cannot decide, like the Principle V guard (VP-001). An agent write is refused with a reason naming the failure and the command to run the guard by hand, and a commit is refused. It MUST NOT weaken or replace the Principle V guard.
- **FR-016**: The guard's rule MUST also apply at commit time in fork checkouts. In a held checkout, a commit that changes another feature's spec folder is refused, with the same deliberate bypass as the Principle V commit guard (`git commit --no-verify`) (VP-002). The bootstrap, landing and abandon commands' own commits MUST pass. While one of them is committing, the guard MUST allow exactly the paths that commit needs and nothing else, and every other check, including Principle V, still applies (Clarifications Round 5 Q1).

**Landing and cleanup (US3)**

- **FR-017**: The fork MUST provide an owner-only (FR-025) landing command that merges a finished feature's spec branch into fork `main` with a merge commit only (no fast-forward, rebase, squash or force-push). Before any merge, it MUST refuse unless the feature's `tdd/verification.md` verdict is PASS or PASS_WITH_GAPS and no pre-merge task in its `tasks.md` is open, and it MUST name each missing item. Open post-merge recording tasks MUST NOT block (Clarifications Round 1 Q5; constitution Quality Gate 1 and Principle VII).
- **FR-018**: For staged and upstream-bound lanes, landing MUST run in two phases. Phase 1, before the fork PR merges, merges the spec branch into fork `main`. Then, whenever local `main` has commits the remote lacks, it stops and tells the owner to push `main` before merging the fork PR. Phase 2, once the fork PR is merged, updates local `main` from the remote by fast-forward only, then performs FR-019 and FR-020. If the fast-forward is impossible, it stops and tells the owner to merge the remote in with a merge commit, never a rebase (Clarifications Round 1 Q4; VP-004).
- **FR-019**: For staged and upstream-bound lanes, the landing command MUST add or update the feature's `.fork/staged-prs.md` ledger row as its last change, after the code has landed.
- **FR-020**: The landing command MUST remove a feature's worktrees and merged branches only when they are clean and fully merged. Otherwise it keeps them and lists what remains.
- **FR-021**: The landing command MUST NOT push anything. Its report MUST state how many commits local `main` is ahead of the remote. Before any merge or fast-forward in the fork-`main` checkout, it MUST refuse, listing the files and changing nothing, if anything there is staged or if a file the merge or fast-forward would touch is modified. It MUST NOT stash, reset or otherwise move that work (Clarifications Round 6 Q1).

**Docs and constitution (US4)**

- **FR-022**: The constitution MUST state the parallel-sessions rule: at most one active feature holding each checkout (FR-014), and a spec worktree for each additional session. It MUST replace the rule that spec-kit commands must run from the fork-`main` checkout, and keep the requirement that upstream-bound and staged code lives in a separate code worktree whose absolute path the plan records. The amendment MUST follow the constitution's governance process (version bump and amendment record).
- **FR-023**: The fork runbook MUST document the session start-up recipe, the release-then-set steps that replace today's switch-and-switch-back procedure for the active feature (Clarifications Round 2 Q2), the landing recipe, how to abandon a feature (FR-030), tracker guidance (pin per worktree, or follow the active feature automatically), and the interim fallback with its limits stated plainly.
- **FR-024**: Fork docs MUST be checked automatically so that every command and option they name actually exists, matching the existing docs-drift tests.

**Release and status (US2, US3)**

- **FR-025**: The fork MUST provide a release command that ends the hold of a checkout's active feature (FR-014). Every command that ends a hold (release, landing and abandoning) MUST be owner-only. An agent guard on shell commands MUST refuse any agent run of them, with a reason telling the agent to ask the owner. Agents MAY run the bootstrap (Clarifications Round 3 Q1). The guard's other refusals MUST NOT suggest releasing. This guard fails closed like the rest (FR-015). Because the shell guard matches command text, the owner-only commands MUST also refuse by themselves when run in an agent shell (Claude Code sets `CLAUDECODE` there), so a wrapped or aliased run is refused too (owner decision 2026-11-28, U206). Landing MUST release the landed feature in every checkout where it is the active feature (Clarifications Round 2 Q3).
- **FR-026**: Each spec's Status line MUST hold exactly one of four values, each written only by the tool that causes it: `Draft`, written by the bootstrap; `Spec landed — awaiting fork PR`, written by landing phase 1 (staged and upstream-bound lanes only); `Landed <YYYY-MM-DD> via <merge commit SHA or fork PR #N>`, written by the final landing step (single-phase for the fork lane, phase 2 for PR lanes); and `Abandoned <YYYY-MM-DD>`, written when a reservation is abandoned. Status lines are never a source for holds (FR-014) (Clarifications Round 2 Q1).
- **FR-027**: For staged and upstream-bound lanes, the spec's `**Feature Branch**` line MUST name the code branch (`stage/pr-<N>-<name>` or `contrib/mfelker/<name>`), not the spec branch. Otherwise fork-ci's advisory TDD status cannot link the fork PR to its feature (derived from Clarifications Round 1 Q4 and VP-008).

**Transition**

- **FR-028**: Features started before this feature ships (006, 007, 009) MUST be able to finish under the current runbook, with their specs on fork `main` and no spec branch. Neither the bootstrap nor the landing command is required for them. The guard applies to them only through the active feature of the checkout they are worked from. The runbook MUST keep the old procedure, marked as applying only to those features, until they have all landed (Clarifications Round 1 Q6).
- **FR-029**: Feature 010 MUST land by merging its existing branch `fork/spec-010-parallel-sessions` through the new landing command. That run is the first dogfood run for SC-005 (Clarifications Round 1 Q6).

**Abandon**

- **FR-030**: The fork MUST provide an owner-only (FR-025) abandon command for a feature that does not read `Landed`. It MUST commit the Status `Abandoned <YYYY-MM-DD>` on fork `main` with a path-limited commit to that feature's spec folder, made the same way as a reservation (FR-003). It MUST release the feature in every checkout where it is active. It MUST remove the feature's worktrees and branches only when they are clean and hold nothing missing from `main`, and otherwise keep and list them. It MUST NOT merge unmerged spec work into `main`, and the number stays taken (Clarifications Round 3 Q2).

**Status check**

- **FR-031**: A fork-ci test MUST fail the run when any spec's Status line is not one of the four values in FR-026. For features with a `fork/spec-NNN-<name>` spec branch, it MUST also fail when the Status reads `Draft` and that branch is merged into fork `main`, or when it reads `Spec landed — awaiting fork PR` or `Landed …` and no such merge exists (Clarifications Round 4 Q1). Features without a spec branch (001–009) get the format check only (Clarifications Round 3 Q3).
- **FR-032**: Before the Status check (FR-031) is switched on, the Status lines of specs 001–010 MUST be corrected in one `[fork]` commit on fork `main`. The owner makes it in the fork-`main` checkout while that checkout is not held. Each spec that has landed on fork `main` gets `Landed <YYYY-MM-DD> via <merge SHA or fork PR #N>`, taken from git history, and every other spec gets `Draft`. No fork-ci run between this feature landing and the backfill may fail on the Status check (Clarifications Round 3 Q4).

### Key Entities

- **Feature**: one spec-kit feature with a spec number, a short name, a lane, a spec folder, and a Status (`Draft`, `Spec landed — awaiting fork PR`, `Landed …` or `Abandoned …`, FR-026).
- **Spec number reservation**: the placeholder commit on fork `main` that claims a number for a feature before the number is used. It is visible to every checkout and never reused (FR-003).
- **Spec worktree**: a checkout of the feature's spec branch, cut from fork `main`. It holds the feature's spec-kit artifacts and its own active feature. For the fork lane it is also where the code lives.
- **Code worktree**: for upstream-bound and staged lanes only, a checkout of the lane branch from the lane's base. It has no spec-kit tooling, and the feature's plan records its absolute path.
- **Active feature**: the per-checkout pointer that spec-kit steps and the TDD adapter use to find "the current feature". While set, it holds the checkout until released (FR-014).
- **Ledger row**: the feature's entry in `.fork/staged-prs.md`, used for staged and upstream-bound lanes.

### Testing Requirements *(mandatory)*

- **Runner**: `node --test .fork/ci/test/`, like the rest of fork CI. Tests use throwaway git fixture repositories (`git-fixture.test.mjs` pattern), with a local stand-in for `upstream` and for a PR head, so no network or live GitHub is needed.
- **Behaviors that MUST have tests** (red-green-refactor, recorded in `tdd/cycle-log.md`):
  - Reservation: next number, uniqueness under concurrent bootstraps, visibility from other checkouts, no change to the fork-`main` checkout's working files or staged changes (FR-002, FR-003; US1 scenarios 1, 4 and 6).
  - Worktree and branch creation per lane, with base, branch name, folder name, active feature and no upstream tracking (FR-004 to FR-007; US1 scenarios 1 to 3).
  - Printed start line and worktree paths (FR-008).
  - Specify honors a reserved empty folder (FR-009; US1 scenario 5).
  - Refusals and partial-failure retry keeping the number (FR-010; edge cases).
  - Guard decisions: refuse a new feature, refuse a cross-feature write, allow re-specify and own-folder writes, allow when there is no active feature, released features do not block, fail closed (FR-011 to FR-015; US2 scenarios 1 to 6), plus an acceptance test driving the real hook entry point, like `principle-v-guard.acceptance.test.mjs`.
  - Commit-time guard and bypass, and the narrow pass for the tools' own commits (FR-016).
  - Shell guard: refuse direct writes to the active feature, restore after indirect changes while held (FR-011).
  - Release: owner-only, refused for agent shell commands, prints the released feature; switching refused while held (FR-011, FR-025).
  - Landing: merge commit only, divergence stop, ledger last, cleanup only when clean and merged, never pushes, ahead-count report, refusal when the fork-`main` checkout has staged or conflicting work (FR-017 to FR-021; US3 scenarios 1 to 8 and 14).
  - Abandon: Status commit only, release, keep-or-remove by cleanliness, no merge (FR-030).
  - Status check: format, Draft-but-merged, Spec-landed-or-Landed-without-merge, and a passing phase-1 state (FR-031).
  - Docs drift: commands named in the runbook and constitution exist (FR-024).
- **Existing test coverage**: N/A (new fork feature). The existing `tdd-target` and `principle-v-guard` suites must stay green.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Starting a new feature in its own session takes one command plus the printed start line, down from the current manual sequence of about 5 or more commands.
- **SC-002**: In 20 back-to-back concurrent bootstrap trials in a scratch clone, 0 duplicate spec numbers occur.
- **SC-003**: In every guard test scenario, a second feature never silently becomes another session's active feature. Each attempt is refused or redirected, 100% of the time.
- **SC-004**: Across the feature's test scenarios, no commit made by a landing or bootstrap step contains files from another feature's spec folder, beyond the paths that step needs (FR-016).
- **SC-005**: Running two real sessions on two different features in parallel, from bootstrap through landing, needs no manual repair of the active feature, numbering, staged changes or tracker pin. This is shown by one dogfood run recorded in the feature's verification notes.
- **SC-006**: A new agent session reading only the constitution and runbook can state the parallel-sessions rule and the start-up command correctly on the first try.

## Assumptions

- **One machine, one clone.** "Every checkout sees the reservation at once" means every worktree of the owner's single local clone. Coordinating reservations across machines or other clones is out of scope, though reserving on fork `main` means the number shows up remotely once `main` is pushed.
- **Never pushes.** Agents hand pushes to the owner, so neither the bootstrap nor the landing command pushes or opens pull requests.
- **Tracker unchanged.** The speckit-companion tracker is not modified. Only its use is documented (pin per worktree, or follow automatically).
- **Fork-owned specify skill.** `.claude/skills/speckit-specify` is fork-owned. Changing it to honor a reserved folder (FR-009) is allowed, and should be kept small so upgrading spec-kit stays easy.
- **Existing worktrees.** Hand-made worktrees from before this feature are not migrated. The guard treats them like any other checkout, and 010's own worktree lands through the new landing command (FR-029).
- **Number reuse.** Numbers are never reused. A reserved-then-abandoned feature keeps its number.
- **Holds.** Whether a checkout is held is decided only by its active feature and explicit release (FR-014), not by Status lines, branches or the ledger. No new tracking database is added.
- **Session environment visible to the guard.** Round 4, Q3 assumes the guard's hooks run with the session's environment, so they can see `SPECIFY_FEATURE_DIRECTORY`. Planning must verify this. If it is false, FR-014's session hold cannot be built as stated and returns to the owner as a decision.
- **Shared staging area.** Collision 2 is solved by separate worktrees, not by changing how staging works. The documented fallback (one checkout, active feature from the environment) does not fix it, and the docs say so.
- **Existing pipeline.** The existing fork feature pipeline (spec → plan → tasks → TDD streams → audit → gates → live → land) is kept. This feature automates its first and last steps and does not change the steps in between.

## Out of Scope and Limitations

- **OS-003**: Coordinating reservations across machines or other clones is out of scope. It leaves FR-002's "every checkout sees it at once" limited to one local clone (Assumptions, One machine, one clone).
- **OS-004**: The speckit-companion tracker is not changed. Collision 4 (the saved pin keyed by folder) is handled only by separate worktrees and documented pinning guidance (FR-023).
- **OS-005**: Undecided (not asked): the folder names of code worktrees (for example `.worktrees/stage-pr-<N>-<name>` as in the runbook, or `.worktrees/contrib-<name>` as in existing worktrees). It changes only the printed path (FR-008), so it is held Outstanding and left to the plan to follow an existing convention.

## Verified Premises

- **VP-001**: The Principle V guard fails closed. On any internal error, the agent hook denies the write and the commit hook refuses the commit (`.fork/ci/bin/principle-v-guard.mjs`, `hook()` and `stagedGuarded()`).
- **VP-002**: The only commit-time bypass of the existing fork guard is `git commit --no-verify`. The agent guard has no bypass (`.fork/README.md`, Principle V guard). The "admin bypass" is a GitHub ruleset feature for fork PR merges, not a commit hook.
- **VP-003**: The Status lines in spec files are not kept current. Specs 004, 006 and 007 have landed on fork `main` but still read `Draft`, while 002, 003 and 005 read `Implemented` (`specs/*/spec.md`).
- **VP-004**: `fork/` branches land on fork `main` by a local `git merge --no-ff` and a push, or through a fork PR. `stage/` and `contrib/` branches land only through a fork PR merged with a merge commit after `fork-ci-verdict` passes (`.fork/README.md`, How changes land on fork `main`).
- **VP-005**: The commit guard is enabled once per clone with `git config core.hooksPath .fork/githooks`, and every worktree of that clone shares the setting (`.fork/README.md`).
- **VP-006**: The fork runbook currently tells every `/speckit-*` command to run from the fork-`main` checkout, including specifying a staged PR (`.fork/README.md`, Where spec-kit runs and Stage an upstream PR, step 1).
- **VP-007**: Moving `main` to a new commit from a different worktree, while `main` is checked out elsewhere, leaves that checkout with its old index. `git status` there then shows the new commit's files as staged deletions (scratch-repo demo, 2026-11-27).
- **VP-008**: fork-ci's advisory TDD status links a pull request to a feature by matching the PR's branch against each spec's `**Feature Branch**` line. It then reads `specs/<name>/tdd/` from the PR's merged tree, which is base `main` plus the PR head (`.fork/ci/lib/tdd-status.mjs`; `.github/workflows/fork-ci.yml`).
