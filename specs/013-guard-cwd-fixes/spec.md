# Feature Specification: shell guard follows the snapshotted checkout and survives a removed cwd

**Feature Branch**: `fork/spec-013-guard-cwd-fixes`

**Created**: 2026-11-30

**Status**: Landed 2026-11-30 via 58c0f5e5

**Input**: User description: "Fix two feature-guard bugs found in the spec 010 T067 dogfood run (specs/010-parallel-sessions/evidence/dogfood.md, steps 4 and 6). (1) The Bash post-hook works out the checkout from the cwd after the command, not from the checkout it snapshotted, so a command that `cd`s from one held checkout into another copied the first checkout's feature.json over the second's. (2) When the session's cwd no longer exists (land removed that worktree), the Bash pre-hook fails closed on every command, so the session has no shell. Keep it fail-closed for real errors. Keep small."

## Lane & Contribution Target *(mandatory)*

| Field | Value |
|-------|-------|
| **Lane** | fork feature |
| **Branch** | `fork/spec-013-guard-cwd-fixes` |
| **Base** | fork `main` |
| **Category** | fork tooling (`.fork/`), not an upstream category |
| **Contribution folder** | `.fork/ci/` (the shell guard and its tests) |
| **Upstream PR** | N/A (fork-only) |
| **Requires** | none (amends spec 010's shell guard, contracts/guard.md) |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A command that changes directory never rewrites another checkout's active feature (Priority: P1)

A session sits in a checkout held by feature X and runs one shell command that `cd`s into a worktree held by feature Y (for example `cd …/spec-011-…; git status`). Nothing in the command writes any file. Today the guard compares X's snapshot against Y's active-feature file, sees a "change", and "restores" it, overwriting Y's active feature with X's. The owner then has to repair Y by hand (dogfood step 4). The guard must check, and if needed restore, only the checkout it snapshotted before the command ran.

**Why this priority**: It silently corrupts another session's state; it is the one manual repair that kept spec 010's SC-005 from being met.

**Independent Test**: Snapshot a checkout held by X, then run the post-check with the cwd set to a worktree of the same clone held by Y; Y's active-feature file must be byte-for-byte unchanged and no "restored" message appears.

**Acceptance Scenarios**:

1. **Given** a pre-check in a checkout held by X and a post-check whose cwd is another worktree of the same clone held by Y, with neither active-feature file changed, **When** the post-check runs, **Then** Y's active-feature file is unchanged, X's is unchanged, and the guard prints nothing.
2. **Given** the same move, but the command did change X's active-feature file, **When** the post-check runs, **Then** X's file is restored, Y's is untouched, and the "restored" message names X.
3. **Given** a command that stays in one held checkout and changes its active feature, **When** the post-check runs, **Then** it is restored as before (unchanged behavior).

### User Story 2 - A session whose working directory was removed still has a shell (Priority: P2)

The owner lands a feature; `land` removes its worktree. A live session whose cwd was inside that worktree now has every shell command refused by the pre-check ("cannot change to <missing dir>"), so it has no shell at all and must be restarted (dogfood step 6). A removed checkout has no active feature left to protect, so the guard must let the command through with a warning saying why it did not check. Any other failure still refuses the command.

**Why this priority**: It strands a session but corrupts nothing; a restart is the workaround.

**Independent Test**: Run the pre-check with a cwd that does not exist and a harmless command; it is allowed, with a warning that names the missing directory. Run it with an owner-only command; it is still refused.

**Acceptance Scenarios**:

1. **Given** a pre-check whose cwd does not exist, **When** an ordinary command is checked, **Then** it is allowed, the guard returns a warning that names the missing directory and says it did not check the active feature, and no snapshot is written.
2. **Given** a pre-check whose cwd does not exist, **When** an owner-only `feature.mjs` subcommand is checked, **Then** it is still refused with the owner-only reason.
3. **Given** a post-check whose cwd does not exist, **When** it runs, **Then** it returns the same kind of warning, not a "feature-guard failed" block.
4. **Given** a pre-check whose cwd exists but where the guard cannot work (input it cannot read, a cwd that is not in a git checkout, an unreadable active-feature file, no cwd given at all), **When** it runs, **Then** it still refuses the command with "feature-guard failed" (unchanged).

### Edge Cases

- The snapshotted checkout itself was removed by the command (for example `git worktree remove` of the cwd): the post-check has nothing to restore and must not recreate the removed directory just to write an active-feature file into it.
- The post-check's cwd is in a different clone from the snapshot: the snapshot is not found, and the existing "could not check" note is returned (unchanged).
- A checkout that was unheld before the command: changes are left alone (unchanged).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The shell post-check MUST compare and restore the active feature of the checkout recorded in the snapshot, not of the checkout containing its own cwd.
- **FR-002**: A shell command that only changes directory between held checkouts MUST leave every checkout's active-feature file unchanged and produce no "restored" message.
- **FR-003**: When the snapshotted checkout no longer exists, the post-check MUST NOT create any file or directory, and MUST NOT report a restore.
- **FR-004**: When the shell pre-check's cwd is an absolute path that no longer exists, the guard MUST allow the command (after the owner-only check, which still applies), write no snapshot, and return a warning naming the missing directory.
- **FR-005**: When the shell post-check's cwd is an absolute path that no longer exists, the guard MUST return a warning, not a "feature-guard failed" block.
- **FR-006**: Every other failure of the pre-check (unreadable input, missing or non-absolute cwd, cwd not in a git checkout, unreadable active-feature file) MUST still refuse the command with "feature-guard failed" (FR-015 of spec 010, unchanged).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Replaying dogfood step 4 (cd from a checkout held by X into a worktree held by Y) leaves Y's active feature unchanged in 100% of runs.
- **SC-002**: Replaying dogfood step 6 (session cwd removed by land) leaves the session able to run ordinary shell commands, each with a warning, and still unable to run owner-only commands.
- **SC-003**: Every existing guard test keeps passing unchanged.

## Assumptions

- The hook input's `cwd` is an absolute path; a relative or missing `cwd` is treated as unreadable input (fail closed), not as a removed directory.
- Only a directory that does not exist counts as "removed"; a directory that exists but is not a git checkout is a real error.
- The pre-check and post-check of one command run in the same clone, so the snapshot store found from the post-check's cwd is the one the pre-check wrote to; a cross-clone move keeps today's "could not check" note.
- A command that removes the session's cwd *and* changes another held checkout's active feature in the same command is not covered: with its cwd gone the post-check cannot locate the snapshot. This is out of scope and noted as a known limit.
