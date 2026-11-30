# Research: `new` names the worktree that failed

## R1 — Where the failure is decided

- **Decision**: label the failure from the step that was running inside `newFeature`'s `try` (spec worktree, which
  includes setting the active feature in it, then code worktree).
- **Rationale**: the two steps run in a fixed order in one `try`; the step that threw is the one that failed. This
  needs no parsing of git's stderr.
- **Alternatives considered**: infer from `existsSync(wt)` after the fact (wrong when the spec worktree directory
  exists but `setActive` failed, or when git left a partial directory); split into two `try` blocks (more code
  for the same result).

## R2 — How to test both labels

- **Decision**: spec-step failure by making `.worktrees/` read-only (the technique already used by U254), for the fork
  lane and one PR lane; code-step failure by the file-in-the-way technique of U161 (kept as is, plus an assertion
  that it does not say "spec worktree failed").
- **Rationale**: reuses proven fixtures; both run offline against the local fixture repos.

## R3 — Data model

- **Decision**: none. No new state, records or flags; the reservation and resume logic are untouched.
