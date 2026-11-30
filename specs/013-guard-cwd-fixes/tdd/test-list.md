---
feature: 013-guard-cwd-fixes
loop: outside-in
profile: .specify/memory/tdd-profile.md
spec_criteria: 7
planned_at: bc283be9
updated_at: bc283be9
suite_baseline: green
---

# Test List: shell guard follows the snapshotted checkout and survives a removed cwd

Trace ids: `US<n>-AS<m>` = User Story n, Acceptance Scenario m in `spec.md`; `FR-00n` = Functional Requirement; `EC-n` = the n-th Edge Case bullet.

## Outer loop: acceptance behaviors

All are observed through the real entry point, `node .fork/ci/bin/feature-guard.mjs --bash-pre|--bash-post` with hook JSON on stdin, against the git fixtures (`.fork/ci/test/helpers/git-fixture.mjs`). Test ids use the `S013-A<n>` scheme (spec 012 precedent).

| id  | behavior | traces | kind | state | test |
| --- | -------- | ------ | ---- | ----- | ---- |
| A1  | Pre-hook in a checkout held by X, post-hook cwd = a worktree of the same clone held by Y, no file changed: both `feature.json` files are byte-for-byte unchanged and stdout is empty (dogfood step 4 replay; first red) | US1-AS1, FR-001, FR-002, SC-001 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S013-A1 a command that cds from a checkout held by X into a worktree held by Y leaves both active features alone and says nothing` |
| A2  | Same move, but the command changed X's `feature.json`: X's is restored, Y's is untouched, and the reason names X | US1-AS2, FR-001 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S013-A2 a command that changes X then cds into a worktree held by Y restores X, leaves Y alone, and names X` |
| A3  | A command that stays in one held checkout and changes its active feature is restored | US1-AS3 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::U101 --bash-post restores a feature.json changed while held, and returns a message` |
| A4  | Pre-hook in a held worktree, the command removed that worktree, post-hook cwd = the main checkout: the removed directory is not recreated and stdout is empty | EC-1, FR-003 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S013-A4 a command that removes the held worktree it ran in does not have that worktree recreated, and says nothing` |
| A5  | `--bash-pre` with an absolute cwd that does not exist and `git status`: exit 0, no deny, a PreToolUse `additionalContext` naming the directory and saying the active feature was not checked, and no snapshot written (dogfood step 6 replay) | US2-AS1, FR-004, SC-002 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S013-A5 --bash-pre in a cwd that no longer exists allows the command with a warning naming it and writes no snapshot` |
| A6  | `--bash-pre` with a cwd that does not exist still denies the owner-only land subcommand with the owner-only reason | US2-AS2, FR-004, SC-002 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S013-A6 --bash-pre in a cwd that no longer exists still refuses an owner-only subcommand` |
| A7  | `--bash-post` with a cwd that does not exist returns a PostToolUse `additionalContext` naming the directory and no `decision: "block"` | US2-AS3, FR-005 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S013-A7 --bash-post in a cwd that no longer exists returns a warning naming it, not a feature-guard failed block` |
| A8  | `--bash-pre` still denies with `feature-guard failed:` when `cwd` is absent, when it is relative, and when it is an existing directory outside any git checkout | US2-AS4, FR-006 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S013-A8 --bash-pre still fails closed when cwd is absent, relative, or an existing directory outside any checkout` |
| A9  | `--bash-post` still returns `decision: "block"` with `feature-guard failed:` when `cwd` is absent or relative (added by audit T013, Finding 1, mutant M10) | US2-AS3, FR-005 | example | DONE | `.fork/ci/test/feature-guard.acceptance.test.mjs::S013-A9 --bash-post still blocks with feature-guard failed when cwd is absent or relative` |

US2-AS4's five fail-closed conditions (audit T014, Finding 2): absent cwd, relative cwd and a non-checkout cwd are A8; unreadable input is `U218 --bash-pre fails closed: on input it cannot read it denies the command with feature-guard failed: and how to run it by hand`; an unreadable active-feature file is `U227 --bash-pre fails closed on an unreadable feature.json: any command is denied with feature-guard failed:`. Both are existing spec 010 tests, unchanged.

A8 is green against today's code, but it is a real red against the minimal green for A5 (`!existsSync(input.cwd)` allows an absent `cwd`, since `existsSync(undefined)` is false). Write it after A5's green, so its red is observed, not a `BASELINE` (spec 012 audit Finding 6).

## Inner loop: unit behaviors

None. Both fixes are in how the CLI wires `input.cwd` and `snap.checkout` to the state lib (`bashPre`/`bashPost` in `.fork/ci/bin/feature-guard.mjs`), which has no unit seam; the bug lived in that wiring (research R5). The outer loop pins it.

## Invariants and edge cases still to place

None.

## Out of scope

- A command that removes the session's cwd *and* changes another held checkout's active feature (spec Assumptions; plan Complexity Tracking).
- Cross-clone moves (EC-2): unchanged "could not check" note, covered by U104's no-snapshot path.
- Unheld-before checkout (EC-3): U103, unchanged.
- SC-003 is the full suite staying green, not a test of its own.

## Verification commands

- Single test: `node .fork/ci/bin/tdd.mjs single {file} "{name}"` (the name is anchored; use the full title)
- File: `node .fork/ci/bin/tdd.mjs file {file}`
- Full suite: `node .fork/ci/bin/tdd.mjs suite`
- Coverage: none in profile
- Mutation: none in profile
