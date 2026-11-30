# Feature Specification: Land reports a failed origin fetch

**Feature Branch**: `fork/spec-011-land-fetch-failure-message`

**Created**: 2026-11-29

**Status**: Landed 2026-11-30 via e017bbd1

**Input**: User description: "When `land` cannot fetch origin, it says 'merge the fork PR, then run land again'. The real cause is the failed fetch, so it should say that." Dogfood run for spec 010 T067.

## Lane & Contribution Target *(mandatory)*

| Field | Value |
|-------|-------|
| **Lane** | fork feature |
| **Branch** | `fork/spec-011-land-fetch-failure-message` |
| **Base** | fork `main` |
| **Category** | fork tooling (`.fork/`), not an upstream category |
| **Contribution folder** | `.fork/ci/` (the `land` command and its tests) |
| **Upstream PR** | N/A (fork-only) |
| **Requires** | none (amends spec 010's `land` phase selection) |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Owner sees the real reason land stopped (Priority: P1)

The owner runs `land` for a staged or upstream-bound feature whose spec branch is already merged into fork `main`. The fork remote cannot be reached (offline, expired credentials, wrong remote URL). Today `land` says "merge the fork PR, then run land again", which sends the owner to GitHub to merge a PR that may already be merged. Instead, `land` must say that origin could not be fetched, show git's own error, and tell the owner to fix access and run land again.

**Why this priority**: It is the whole feature; the misleading advice can lead the owner to act on a stale view of the fork.

**Independent Test**: Run `land` on a PR-lane feature with spec merged and an unreachable origin; read the message and confirm nothing changed in the fork-main checkout.

**Acceptance Scenarios**:

1. **Given** a PR-lane feature with its spec branch merged and an origin that cannot be fetched, **When** the owner runs `land`, **Then** it stops with a message saying origin could not be fetched, includes git's error text, says to fix access to origin and run land again, and does not mention merging the fork PR.
2. **Given** the same state, **When** `land` stops, **Then** no commit, merge, status change, ledger change or cleanup happened.
3. **Given** a PR-lane feature with spec merged, origin fetchable and the fork PR not merged, **When** the owner runs `land`, **Then** it still says "merge the fork PR, then run land again" (unchanged).

### Edge Cases

- Spec branch not yet merged (phase 1) and origin unreachable: phase 1 needs no origin data, so phase 1 proceeds as today.
- Fork-lane features never fetch origin; unchanged.
- git's error text spans several lines or is empty: the message still names the fetch failure; the error is trimmed and shown when present.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: When `land` needs origin state (PR lane, spec branch merged, Status not Landed) and fetching origin fails, it MUST stop with a message that says origin could not be fetched and tells the owner to fix access to origin and run land again.
- **FR-002**: That message MUST include git's error output (trimmed) when git provided any.
- **FR-003**: That message MUST NOT tell the owner to merge the fork PR or push main, since neither is known when origin is unreadable.
- **FR-004**: When the fetch fails, `land` MUST change nothing (no merge, Status write, ledger write, release or cleanup).
- **FR-005**: All other landing decisions (fork lane, phase 1, already Landed, PR merged, main ahead, not a fast-forward, PR not merged with a successful fetch) MUST behave as before.

### Key Entities

- **Landing state**: the inputs to phase selection (lane, Status, spec merged, PR merged, commits ahead, fast-forward); gains a "fetch failed, with git's error" fact.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 100% of runs where origin cannot be fetched after the spec branch is merged, the stop message names the fetch failure and never advises merging the fork PR.
- **SC-002**: Every existing `land` test still passes. The only existing test changed is U245, whose stop-line assertion pinned the misleading message and is corrected on purpose (research R3); every other existing `land` test passes unchanged.

## Assumptions

- The fix covers only the `land` command's origin fetch; the `upstream` fetches in `new` already report their own errors.
- The phase-1 path keeps working offline, because it only merges a local branch.
