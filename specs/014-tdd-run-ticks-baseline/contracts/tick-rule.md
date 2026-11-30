# Contract: `/speckit-tdd-run` tick rule (fork amendment, spec 014)

Applies to both physical copies of the command (research R2). Each amended passage sits inside its own
`<!-- fork: baseline tick (spec 014) -->` … `<!-- /fork -->` block; the text between the markers is identical in
both copies.

## Phase 1, characterization bullet

A `characterization` behavior's test passes immediately. The agent verifies it with a deliberate mutant of the
code it pins and records, in the behavior's cycle-log entry, the mutant, the test's failure output under it and
the exact restore; then sets the state to `BASELINE`.

## Phase 6, tick rule

| Behavior state(s) of the task | Tick? |
| ----------------------------- | ----- |
| all `DONE` | yes (unchanged) |
| each `DONE`, or `BASELINE` with a recorded killed mutant | yes (new) |
| any `BASELINE` without a recorded killed mutant | no |
| any `RED`, `GREEN`, `BLOCKED` | no (unchanged) |
| no behavior marker | no (unchanged) |

Never renumber or reword a task (unchanged).

## Pin

`.fork/ci/test/tdd-run-baseline.test.mjs` fails when: either copy lacks the fork block in Phase 1 or Phase 6;
the blocks differ between copies; the Phase 6 block does not tick `BASELINE` with a recorded killed mutant or
still forbids ticking `BASELINE` outright; or `.claude/skills/speckit-tdd-run/SKILL.md` stops resolving to the
rendered copy.
