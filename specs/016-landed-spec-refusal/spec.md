# Feature Specification: A refusal for a landed spec names routes that work

**Feature Branch**: `fork/spec-016-landed-spec-refusal`

**Created**: 2026-12-15

**Status**: Landed 2026-12-15 via 0b6e6e5f

**Input**: User description: "Fork issue #39. When a checkout held by one feature edits or commits into the folder of a spec that has already landed, the feature guard refuses and says "work on <id> from its own worktree", but landing removed that worktree. Keep the refusal. For a spec whose Status is Landed, the message must instead name the two routes that work: (1) the owner, in their own terminal, releases the checkout, sets the landed spec, commits, then switches back; (2) a worktree that holds no feature, on a fork/ branch, landed by a fork PR. Apply it to both the agent edit guard and the commit guard, and document both routes in .fork/README.md. Specs that have not landed, including "Spec landed — awaiting fork PR", keep today's message. Out of scope: allowing the write, a new subcommand, and fork issue #40."

## Lane & Contribution Target *(mandatory)*

| Field | Value |
|-------|-------|
| **Lane** | fork feature |
| **Branch** | `fork/spec-016-landed-spec-refusal` |
| **Base** | fork `main` |
| **Category** | fork tooling (`.fork/`), not an upstream category |
| **Contribution folder** | `.fork/ci/` (the feature guard and its tests), plus `.fork/README.md` |
| **Upstream PR** | N/A (fork-only) |
| **Requires** | none (amends spec 010's refusal message for another feature's spec folder) |

## User Scenarios & Testing *(mandatory)*

Terms: a checkout is *held* by the feature that is active in it. *Bookkeeping* is a change to a spec's own folder after it landed, such as ticking the land task or recording CI run IDs.

### User Story 1 - A refused commit says how to record the bookkeeping (Priority: P1)

A spec has landed, and the owner commits a change to its folder from a checkout held by another feature. The commit guard refuses, as it should. Today it sends the owner to the landed spec's own worktree, which landing removed, so the only visible way forward is to bypass the guard. The refusal must name the two routes that work.

**Why this priority**: This is the case reported in fork issue #39. Every landed spec has bookkeeping, and each dead-end message teaches the owner to bypass the guard.

**Independent Test**: In a checkout held by feature X, stage a change to the folder of a spec that landed on fork `main`, commit, and read the refusal.

**Acceptance Scenarios**:

1. **Given** a checkout held by X and a spec Y whose Status on fork `main` is `Landed <date> via <sha>`, **When** a change under Y's folder is committed, **Then** the commit is refused and the message says Y has landed, names both routes, and does not mention Y's own worktree.
2. **Given** the same, but Y's Status is `Landed <date> via fork PR #<N>`, **When** the change is committed, **Then** the result is the same as in scenario 1.
3. **Given** the refusal in scenario 1, **When** the owner follows route 1 in their own terminal, **Then** the commit succeeds without a bypass and the checkout ends up held by X again.
4. **Given** the refusal in scenario 1, **When** the same change is committed in a worktree that holds no feature, on a `fork/` branch, **Then** the commit succeeds without a bypass.
5. **Given** a commit whose refused paths all belong to landed specs, **When** it is refused, **Then** the message does not suggest `--no-verify`.

---

### User Story 2 - A refused agent edit says the same (Priority: P2)

An agent working in a checkout held by X tries to edit a file in landed spec Y's folder. The edit is refused, and the agent reads the same two routes. It can use the unheld worktree, or ask the owner to take the owner-only route.

**Why this priority**: Agents reach the dead end earlier than the owner, at the edit. The message must not lead an agent to try the owner-only step itself.

**Independent Test**: Submit an agent edit of a landed spec's file from a held checkout and read the reason for the denial.

**Acceptance Scenarios**:

1. **Given** a checkout held by X and a landed spec Y, **When** an agent edits a file under Y's folder, **Then** the edit is denied with the same explanation and routes as the commit guard gives.
2. **Given** that denial, **When** the agent reads route 1, **Then** the message makes clear that the owner performs it in their own terminal, not the agent.

---

### User Story 3 - The README documents both routes (Priority: P3)

Someone who needs to change a landed spec's folder finds both routes in the fork README, with the steps in order and advice on which to choose, before or after meeting the refusal.

**Why this priority**: The message has room only for a summary; the README holds the full steps.

**Independent Test**: Follow each route using only the README and check that the bookkeeping is committed without a bypass.

**Acceptance Scenarios**:

1. **Given** the fork README, **When** a reader looks under "Parallel sessions", **Then** they find both routes, who may run each, the steps in order, and when each one fits.

### Edge Cases

- **Not landed**: a spec that is `Draft`, `Spec landed — awaiting fork PR` or `Abandoned <date>`, or that has no spec file yet, keeps today's message word for word.
- **Out-of-date copy**: the held checkout was cut before Y landed, so its own copy of Y's spec still says `Draft`. The message follows the Status on fork `main`, so Y counts as landed.
- **Uncommitted or unmerged Status**: a held checkout's copy says `Landed` but fork `main` does not. Y counts as not landed.
- **Unreadable Status**: the Status line is missing or is not one of the recognized forms. The write is still refused, with today's message.
- **Mixed commit**: one commit touches a landed spec and one that has not landed. Each refused path gets the message for its own spec, and the closing `--no-verify` line stays.
- **The holder has landed**: the checkout is held by a spec that itself landed. Changes to that spec's own folder stay allowed.
- **Session held through the environment**: `release` and `set` refuse in such a session. Route 1 is run in the owner's own terminal, without that setting.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The guard MUST keep refusing every edit and commit that it refuses today; this feature changes wording only.
- **FR-002**: When the refused path belongs to a landed spec, the message MUST name the spec, say that it has landed, name the feature holding the checkout, and MUST NOT send the reader to the spec's own worktree.
- **FR-003**: That message MUST name route 1: the owner, in their own terminal, releases the checkout, sets the landed spec, commits, then releases again and sets the previous feature.
- **FR-004**: That message MUST name route 2: a worktree that holds no feature, on a `fork/` branch, landed by a fork PR.
- **FR-005**: The message MUST present route 1 as the owner's action and MUST NOT instruct an agent to release a checkout.
- **FR-006**: The agent edit guard and the commit guard MUST give the same explanation and routes for the same path.
- **FR-007**: A spec counts as landed only when its Status on fork `main` is a recognized `Landed <date> via …` form. The held checkout's own copy MUST NOT decide it.
- **FR-008**: For every spec that does not count as landed, the message MUST stay exactly as it is today, including for `Spec landed — awaiting fork PR`.
- **FR-009**: If a spec's Status is missing or not recognized, the guard MUST still refuse, with today's message.
- **FR-010**: The fork README MUST document both routes under "Parallel sessions": who may run each, the steps in order, and when each fits.
- **FR-011**: The commit guard's closing line, "Bypass deliberately with git commit --no-verify.", MUST be left out when every refused path belongs to a landed spec, and MUST stay, unchanged, when any refused path does not (owner decision, 2026-12-15). The bypass itself keeps working.

### Testing Requirements *(mandatory)*

- **Runner**: the fork tooling's existing test suite in `.fork/ci/test/`, red-green-refactor with the failing test first
- **Behaviors that MUST have tests**:
  - the issue #39 case: a landed spec, a checkout held by another feature, a commit to the landed spec's folder (FR-001 to FR-004)
  - both `Landed` forms (FR-007)
  - the same wording from the agent edit guard, with route 1 given to the owner (FR-005, FR-006)
  - today's message, unchanged, for each Status that is not landed and for an unreadable one (FR-008, FR-009)
  - fork `main` deciding when the checkout's copy differs, in both directions (FR-007)
  - a commit that mixes landed and not-landed specs (FR-002, FR-008)
  - each route committing without a bypass (User Story 1, scenarios 3 and 4)
  - the README naming both routes (FR-010)
  - the closing `--no-verify` line: absent when every refused path is in a landed spec, present for a mixed commit and for one with no landed spec (FR-011)

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of refusals for a landed spec name both routes, and none points to a removed worktree.
- **SC-002**: Following either route as written records the bookkeeping with zero guard bypasses.
- **SC-003**: The set of refused edits and commits is identical before and after the change.
- **SC-004**: Refusals for specs that have not landed are word for word the same as before.

## Assumptions

- Landing removes the spec's worktree. A worktree that landing kept because it was not clean does not change the message; both routes still work.
- `Abandoned` specs keep today's message, because the request covers only landed specs.
- The existing `release` and `set` commands are enough for route 1, and `release` stays owner-only.

### Out of scope

- Allowing a write to a landed spec's folder from a checkout held by another feature.
- A new subcommand for bookkeeping.
- Fork issue #40 (the TDD adapter and a removed worktree).
- The shell-command guard's refusals, including the related one noted in issue #39.
