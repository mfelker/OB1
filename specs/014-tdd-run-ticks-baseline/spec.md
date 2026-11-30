# Feature Specification: the TDD loop ticks a verified characterization task

**Feature Branch**: `fork/spec-014-tdd-run-ticks-baseline`

**Created**: 2026-11-30

**Status**: Landed 2026-11-30 via 6c533abd

**Input**: User description: "In spec 012, land refused because T003 stayed open: /speckit-tdd-run never ticks a task whose behavior is BASELINE (characterization), even after it is verified with a deliberate mutant. Make the loop tick a characterization task once its behavior is BASELINE with a recorded killed mutant. Decide whether to edit the installed copies or add a fork override, keep the copies consistent, pin the rule with a test in .fork/ci/test." Dogfood rerun for spec 010 T067; evidence: `specs/012-worktree-failure-message/tdd/verification.md` Finding 6, `specs/010-parallel-sessions/evidence/dogfood.md` step 7.

## Lane & Contribution Target *(mandatory)*

| Field | Value |
|-------|-------|
| **Lane** | fork feature |
| **Branch** | `fork/spec-014-tdd-run-ticks-baseline` |
| **Base** | fork `main` |
| **Category** | fork tooling (vendored spec-kit-tdd 2.0.1 command + `.fork/ci/` test), not an upstream category |
| **Contribution folder** | `.fork/ci/` (the pinning test); the edited command lives in `.specify/extensions/tdd/` |
| **Upstream PR** | N/A (fork-only) |
| **Requires** | none |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A verified characterization task is ticked by the loop (Priority: P1)

The owner runs the TDD loop on a feature whose test list holds a characterization behavior. The loop writes the characterization test, confirms it passes against untouched code, kills a deliberate mutant to prove the test can fail, records that in the cycle log, and sets the behavior to `BASELINE`. Today the loop then refuses to tick the task that names the behavior, so `/speckit-implement` still sees the task as open and `land` refuses the feature until someone ticks it by hand (spec 012 T003). The loop must tick that task, as it does for a `DONE` behavior.

**Why this priority**: It is the whole feature; without it every feature with a characterization behavior needs a manual repair before it can land.

**Independent Test**: Read the loop's tick rule in every installed copy of the command and confirm it ticks a task whose behavior is `BASELINE` with a recorded killed mutant, and still refuses the other unfinished states.

**Acceptance Scenarios**:

1. **Given** a task whose only behavior is `BASELINE` and whose cycle-log entry records a deliberate mutant that the characterization test killed, **When** the loop finishes that behavior, **Then** it ticks the task `[X]`.
2. **Given** a task whose behavior is `BASELINE` but whose cycle log records no killed mutant for it, **When** the loop reaches the tick step, **Then** the task stays open.
3. **Given** a task whose behavior is `RED`, `GREEN` or `BLOCKED`, or a task with no behavior marker, **When** the loop reaches the tick step, **Then** the task stays open (unchanged).
4. **Given** a task naming several behaviors, **When** each is `DONE` or `BASELINE` with a recorded killed mutant, **Then** the task is ticked; if any is in another state, it stays open.
5. **Given** the installed copies of the command, **When** any copy states the tick rule differently from the others, or loses it (for example after a reinstall of the extension), **Then** the fork test suite fails.

### Edge Cases

- The loop's characterization step must record the mutant (what was changed, the test's failure output, the exact restore) in the cycle log, so "recorded killed mutant" has a place to be found. The step already requires the mutant; it now also requires recording it.
- A `BASELINE` behavior from a feature written before this change, with no mutant in its cycle log, is not ticked retroactively; the owner ticks it by hand as before.
- The rendered skill and the source command differ only in their front matter and in command-name placeholders; the tick rule text must be identical in both.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The loop's tick step MUST tick an open task whose referenced behaviors are each either `DONE`, or `BASELINE` with a cycle-log entry recording a deliberate mutant the test killed.
- **FR-002**: The loop's tick step MUST NOT tick a task whose behavior is `BASELINE` without a recorded killed mutant, nor one whose behavior is `RED`, `GREEN` or `BLOCKED`, nor one with no behavior marker.
- **FR-003**: The loop's characterization step MUST tell the agent to record the deliberate mutant, the test's failure output under it, and the exact restore in that behavior's cycle-log entry.
- **FR-004**: Every installed copy of the command (the extension's source command and its rendered Claude skill, which the project skill links to) MUST carry the same tick rule text.
- **FR-005**: A fork test MUST fail when any installed copy loses the rule, states it differently, or when the project skill stops resolving to the rendered copy.
- **FR-006**: The change MUST be marked in the vendored files as a fork amendment, so a reader (or a future upgrade) can find it.

### Testing Requirements *(mandatory)*

- The pinning test lives in `.fork/ci/test/` and runs in the fork suite through the TDD adapter.
- The rule is prose read by an agent, so the test checks the text of each copy; it is written and seen red against the current copies before they are edited.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A feature whose only open work is a characterization behavior verified with a recorded killed mutant reaches "all tasks ticked" with zero manual task edits.
- **SC-002**: 100% of installed copies of the command state the same tick rule, enforced by the fork suite.
- **SC-003**: The existing fork suite keeps passing unchanged.

## Assumptions

- Edit the installed copies rather than add an override: the fork's override folder (`.specify/templates/overrides/`) is read by template resolution only (the playbook and rubric), not for commands, and a playbook section could not override the command's explicit "never tick … `BASELINE`" sentence. The edit is marked as a fork amendment and pinned by a test, so an extension upgrade that drops it goes red. Decided in research.md.
- "Recorded killed mutant" matches the evidence standard of the rubric override's fork rule (spec 010 T069): the mutant, its failure output and the exact restore, in the cycle log.
- The change is to agent instructions only; no script, state file or exit code changes.
