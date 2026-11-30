# Feature Specification: `new` names the worktree that failed

**Feature Branch**: `fork/spec-012-worktree-failure-message`

**Created**: 2026-11-29

**Status**: Landed 2026-11-30 via 2ad37188

**Input**: User description: "In bin/feature.mjs:44, `new` says 'code worktree failed' even when it was the spec worktree that failed (a fork-lane feature has no code worktree). Make the message name the worktree that actually failed." Dogfood run for spec 010 T067.

## Lane & Contribution Target *(mandatory)*

| Field | Value |
|-------|-------|
| **Lane** | fork feature |
| **Branch** | `fork/spec-012-worktree-failure-message` |
| **Base** | fork `main` |
| **Category** | fork tooling (`.fork/`), not an upstream category |
| **Contribution folder** | `.fork/ci/` (the `new` command and its tests) |
| **Upstream PR** | N/A (fork-only) |
| **Requires** | none (amends spec 010's `new` partial-failure message) |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Owner sees which worktree `new` could not create (Priority: P1)

The owner runs `new` and the number is reserved, but a worktree cannot be created afterwards. Today the partial-failure message always says "code worktree failed", even for a fork-lane feature, which has no code worktree at all, and even when the spec worktree was the one that failed for a PR lane. The owner is sent looking for a code worktree problem that does not exist. The message must name the worktree that actually failed: the spec worktree or the code worktree.

**Why this priority**: It is the whole feature; the wrong name points the owner at the wrong path to fix.

**Independent Test**: Make the spec worktree impossible to create for a fork-lane `new` and read the message; separately, block only the code worktree for an upstream-lane `new` and read the message.

**Acceptance Scenarios**:

1. **Given** a fork-lane `new` whose spec worktree cannot be created, **When** the owner runs it, **Then** it exits 3 with a partial message that says the spec worktree failed, includes git's error text, and does not mention a code worktree.
2. **Given** a PR-lane (upstream or staged) `new` whose spec worktree cannot be created, **When** the owner runs it, **Then** the partial message says the spec worktree failed and does not say the code worktree failed.
3. **Given** a PR-lane `new` whose spec worktree is created but whose code worktree cannot be, **When** the owner runs it, **Then** the partial message still says the code worktree failed (unchanged).
4. **Given** any of the above, **When** the cause is fixed and the same command is run again, **Then** it finishes with the same number (unchanged).

### Edge Cases

- A rerun where the spec worktree already exists and only the code worktree fails: the message names the code worktree.
- The rest of the partial message ("reserved <id> and created <path | no worktree>", "Fix the cause, then run the same command again (it keeps number N)") and exit code 3 stay as they are.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: When creating the spec worktree fails after the reservation, `new` MUST report "spec worktree failed" in its partial-failure message.
- **FR-002**: When creating the code worktree fails after the reservation, `new` MUST report "code worktree failed" in its partial-failure message.
- **FR-003**: The partial-failure message MUST NOT name a worktree that did not fail; in particular a fork-lane failure MUST NOT mention a code worktree.
- **FR-004**: Exit code, git's error text, the "reserved … and created …" prefix, and the rerun advice MUST stay unchanged.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 100% of partial `new` failures, the worktree named in the message is the one whose creation failed.
- **SC-002**: Existing `new` partial-failure and resume behaviors keep passing unchanged.

## Assumptions

- The failure point is one of exactly two steps (spec worktree, then code worktree); setting the active feature in a fresh spec worktree is part of the spec step.
- Only the wording of the failure label changes; no new flags, state or exit codes.
