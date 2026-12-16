---
feature: 016-landed-spec-refusal
loop: outside-in
profile: .specify/memory/tdd-profile.md
spec_criteria: 8
planned_at: 96e49ec8
updated_at: a6f2a96a # audit remediation, cycle 7
suite_baseline: green
---

# Test List: a refusal for a landed spec names routes that work

Trace ids: `US<n>-AS<m>` = User Story n, Acceptance Scenario m in `spec.md`; `FR-0nn` = Functional Requirement; `EC-n` = the n-th Edge Case bullet.

X is the feature holding the checkout, Y another spec. "The landed reason" and "today's message" are the two exact texts in `contracts/guard-landed.md`. New test titles use the `S016-A<n>` / `S016-U<n>` scheme.

## Outer loop: acceptance behaviors

A1 to A7 run the real guard, `node .fork/ci/bin/feature-guard.mjs --staged|--hook`, or a real `git commit` with the pre-commit hook, against the git fixtures. The profile has no separate acceptance runner; these are ordinary `node:test` tests. A8 reads the README, which is that story's real surface.

| id  | behavior | traces | kind | state | test |
| --- | -------- | ------ | ---- | ----- | ---- |
| A1  | With Y `Landed <date> via <sha>` on `main`, committing a change under `specs/Y/` in a checkout held by X exits 1 with the landed reason, and nothing in the output says "from its own worktree" (issue #39 replay; first red) | US1-AS1, FR-001, FR-002, FR-003, FR-004, FR-007, SC-001 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S016-A1 a commit to a spec landed via a sha is refused with the two routes, not its own worktree` |
| A2  | The same commit with Y `Landed <date> via fork PR #<N>` gets the landed reason | US1-AS2, FR-007 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S016-A2 a commit to a spec landed via a fork PR is refused with the two routes` |
| A3  | Route 1: after a refused commit, release X, set Y, commit, release Y, set X. The commit succeeds with the pre-commit hook active, and the checkout is held by X again | US1-AS3, SC-002 | characterization | BASELINE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S016-A3 route 1: release, set the landed spec, commit, switch back commits without a bypass` |
| A4  | Route 2: while the main checkout is held by X, a commit under `specs/Y/` succeeds with the pre-commit hook active in a new worktree on a `fork/` branch that holds no feature | US1-AS4, SC-002 | characterization | BASELINE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S016-A4 route 2: a worktree that holds no feature, on a fork/ branch, commits without a bypass` |
| A5  | A commit whose refused paths are all in landed specs (two different ones) is refused without `--no-verify` in the output | US1-AS5, FR-011 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S016-A5 a commit whose refused paths are all in landed specs does not suggest --no-verify` |
| A6  | An agent Write under landed Y's folder in a checkout held by X is denied with the landed reason, identical to the text `--staged` prints for that path | US2-AS1, FR-006, SC-001 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S016-A6 an agent write to a landed spec is denied with the same text the commit guard prints` |
| A7  | That denial gives route 1 to "the owner, in their own terminal", and never names the release subcommand as a command to run | US2-AS2, FR-005 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S016-A7 the denial of an agent write to a landed spec gives the release to the owner, not the agent` |
| A8  | `.fork/README.md`, inside "Parallel sessions", has a section "Change a landed spec's folder" that gives both routes with who may run each, the steps in order, and when each fits | US3-AS1, FR-010 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::S016-A8 the runbook gives both routes for a landed spec: who runs each, the steps in order, and when each fits` |

## Inner loop: unit behaviors

### `.fork/ci/lib/feature-model.mjs`

| id  | behavior | traces | kind | state | test |
| --- | -------- | ------ | ---- | ----- | ---- |
| U5  | `statusOf` reads the Status line's value from a spec text, undefined when the text has none | FR-007, FR-009 | example | DONE | `.fork/ci/test/feature-model.test.mjs::S016-U5 statusOf reads the Status line of a spec text, undefined when it has none` |

### `.fork/ci/lib/feature-guard.mjs`

| id  | behavior | traces | kind | state | test |
| --- | -------- | ------ | ---- | ----- | ---- |
| U1  | With Y in the set of landed specs, a write under `specs/Y/` held by X is refused as a landed refusal: exactly the landed reason, plus the landed mark the commit guard reads | FR-002, FR-003, FR-004, FR-011 | example | DONE | `.fork/ci/test/feature-guard.test.mjs::S016-U1 a write to a spec in the landed set is refused with the two routes, marked as landed` |
| U2  | With Y not in the set, or no set given, the refusal is exactly today's message with no landed mark | FR-008 | characterization | BASELINE | `.fork/ci/test/feature-guard.test.mjs::S016-U2 a spec outside the landed set, or with no set given, keeps its message and is not marked landed` |
| U3  | A holder that is itself in the landed set may still write under its own folder | EC-6, FR-001 | characterization | BASELINE | `.fork/ci/test/feature-guard.test.mjs::S016-U3 a holder that has itself landed may still write under its own folder` |
| U4  | An unheld checkout may write under a landed spec's folder | FR-001, FR-004 | characterization | BASELINE | `.fork/ci/test/feature-guard.test.mjs::S016-U4 unheld: a write under a landed spec folder is allowed` |

### `.fork/ci/bin/feature-guard.mjs`

Observed through the CLI: the lookup and its wiring have no unit seam (spec 013, research R5).

| id  | behavior | traces | kind | state | test |
| --- | -------- | ------ | ---- | ----- | ---- |
| U6  | Y is landed on `main` while the held worktree, on an older branch, still says `Draft`: the landed reason | EC-2, FR-007 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S016-U6 a spec landed on main counts as landed though the held worktree still has it as Draft` |
| U7  | The held checkout's copy of Y says `Landed …` while `main` says `Draft`: today's message | EC-3, FR-007 | characterization | BASELINE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S016-U7 a spec that only the held checkout calls landed keeps the message for a spec that has not landed` |
| U8  | Y is `Draft`, `Spec landed — awaiting fork PR` or `Abandoned <date>` on `main`: `--staged` gives exactly today's message and the `--no-verify` line | EC-1, FR-008, FR-011, SC-004 | characterization | BASELINE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S016-U8 a commit to a Draft, spec-landed or Abandoned spec keeps its message and the --no-verify line` |
| U9  | Y's Status on `main` is unrecognized or missing, or `main` has no `specs/Y/spec.md`: still refused, with today's message, not `feature-guard failed:` | EC-1, EC-4, FR-009 | characterization | BASELINE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S016-U9 a commit to a spec whose Status cannot be read from main is still refused, with the message for a spec that has not landed` |
| U10 | A commit touching one landed and one not-landed spec gives each path its own message and keeps the `--no-verify` line | EC-5, FR-002, FR-008, FR-011 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S016-U10 a commit to a landed and a not-landed spec gives each its own message and keeps the --no-verify line` |
| U11 | A path outside a commit grant keeps the `--no-verify` line even when it is in a landed spec | FR-011 | characterization | BASELINE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S016-U11 a path outside a commit grant keeps the --no-verify line even in a landed spec` |
| U12 | `--hook` on a spec that is `Spec landed — awaiting fork PR` on `main` denies with exactly today's message | EC-1, FR-006, FR-008 | characterization | BASELINE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S016-U12 an agent write to a spec that awaits its fork PR keeps the message for a spec that has not landed` |
| U15 | A session in the held checkout may edit a landed spec in a worktree that holds no feature (route 2 for an agent; audit finding 4) | US2-AS1, FR-001, FR-004 | characterization | BASELINE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S016-U15 route 2 for an agent: a session in the held checkout may edit a landed spec in a worktree that holds no feature` |

### `.fork/README.md`

| id  | behavior | traces | kind | state | test |
| --- | -------- | ------ | ---- | ----- | ---- |
| U13 | The section title quoted in the landed reason is a real heading in the README | FR-010 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::S016-U13 the runbook section the landed refusal names is a real heading` |
| U14 | The section says a session held through `SPECIFY_FEATURE_DIRECTORY` can use neither route | EC-7, FR-010 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::S016-U14 the runbook says a session held through SPECIFY_FEATURE_DIRECTORY can use neither route for a landed spec` |
| U16 | The commands of both routes start in the fork-`main` checkout (audit finding 7) | FR-010, SC-002 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::S016-U16 both routes for a landed spec start in the fork-main checkout` |
| U17 | Route 1 says that `set` takes the id without `specs/`, unlike what `where` prints, and when to skip the last `set` (audit finding 6) | FR-010, SC-002 | example | DONE | `.fork/ci/test/feature-docs.test.mjs::S016-U17 route 1 says which id set takes, and when to skip the last set` |

## How to see each red and prove each baseline

- **Open every red before its code exists.** Each `example` row fails against today's code. An outer test that stays red while its units are built is added with `{ todo: true }`, its red recorded, and flipped to a plain test when it passes (spec 010 precedent). Write A1, A2, A5, U6 and U10 before the lookup or the closing-line change; one correct lookup would otherwise turn several of them green unseen.
- **Run every characterization row on untouched code first**, then set it to `BASELINE` only with a killed mutant in the cycle log (spec 014). Rows marked "after" need the new code for a mutant that means something: run them green now, and record the mutant once that code exists.

| id  | mutant that must be killed |
| --- | -------------------------- |
| A3  | `set` leaves the old feature active |
| A4  | the guard takes the holder from the main checkout instead of the worktree |
| U2  | after: return the landed reason whatever the set holds |
| U3  | after: check the landed set before checking the holder |
| U4  | after: refuse a landed folder even with no holder |
| U7  | after: read the Status from the checkout's copy |
| U8  | after: treat any recognized Status as landed |
| U9  | after: let a failed `git show` throw |
| U11 | after: drop the closing line for every refusal |
| U12 | after: match Status text containing "landed", ignoring case |
| U15 | `hook()` takes the holder from the session's directory |

## Invariants and edge cases still to place

None.

## Out of scope

- Allowing the write, a new subcommand, and fork issue #40 (spec, Out of scope).
- The shell-command guard, including its match on command text that only mentions an owner-only command.
- SC-003 (the set of refused writes does not change) as a test of its own: U2 to U4 and the unchanged spec 010 tests (U69 to U81, U95 to U111, A10 to A17, A20) pin it.
- The rows in `.fork/ci/README.md`: prose, covered by the documentation gates.

## Verification commands

Copied from `.specify/memory/tdd-profile.md`:

- Single test: `node .fork/ci/bin/tdd.mjs single {file} "{name}"`
- File: `node .fork/ci/bin/tdd.mjs file {file}`
- Full suite: `node .fork/ci/bin/tdd.mjs suite`
- Coverage: none in profile
- Mutation: none in profile (deliberate mutants by hand)
