# Research: shell guard follows the snapshotted checkout and survives a removed cwd

## R1: Which checkout the post-hook checks

- **Decision**: resolve the snapshot store from the post-hook's cwd (as today), then compare and restore
  `activePath(snap.checkout)`. The cwd is never used for the compare.
- **Rationale**: the store is `<git-common-dir>/fork-feature`, shared by every worktree of the clone, so a command that
  `cd`s between worktrees of one clone still finds its snapshot. `writeSnapshot` already records `checkout: root`
  (spec 010), so no format change is needed. This is exactly the dogfood step 4 failure: the snapshot was found,
  but compared against the wrong file.
- **Alternatives considered**: compare both the snapshotted and the current checkout (the current one has no
  snapshot to compare against, so any value would look like a change); refuse `cd` in held checkouts (breaks
  ordinary read-only use).

## R2: Snapshotted checkout removed by the command

- **Decision**: if `snap.checkout` no longer exists, delete the snapshot and return silently.
- **Rationale**: today's restore path calls `mkdirSync(dirname(file), { recursive: true })`, which would recreate the
  removed worktree directory just to hold an active-feature file. With R1 this path becomes reachable (cwd and
  snapshot can now differ), so it has to be closed. A removed checkout has no active feature to protect.
- **Alternatives considered**: a warning (the removal was the command's own effect, so there is nothing to tell the
  model).

## R3: Removed cwd in the pre-hook

- **Decision**: after the owner-only check, if `input.cwd` is a string, an absolute path, and `!existsSync(input.cwd)`,
  allow the command with `hookSpecificOutput.additionalContext` (PreToolUse, no `permissionDecision`). The text names
  the directory and says the active feature was not checked. No snapshot is written.
- **Rationale**: the guard protects a checkout's `.specify/feature.json`; a checkout that doesn't exist has none.
  The owner-only rule depends only on the command text, so it keeps working. Requiring a string absolute path means
  a missing or malformed `cwd` still throws in `toplevel()` and is denied (FR-006), and so is a cwd that exists but
  is not a checkout.
- **Alternatives considered**: detect git's "cannot change to" error text (brittle, locale-dependent); allow
  silently (the model would not know why later commands behave oddly); fall back to `$CLAUDE_PROJECT_DIR` and protect
  that checkout (protects a checkout the command is not running in; more surface).

## R4: Removed cwd in the post-hook

- **Decision**: same test as R3. When the cwd no longer exists, return the same kind of `additionalContext` warning
  instead of throwing into the "feature-guard failed" block.
- **Rationale**: after R3, every command from a stranded session reaches the post-hook with a missing cwd; a block
  message on each one would be noise and would claim the guard is broken when it is not. The snapshot store can't
  be located without a cwd in the clone, which is the known limit in plan Complexity Tracking.
- **Alternatives considered**: keep the block (honest but makes the shell unusable in practice).

## R5: Testing approach

- **Decision**: acceptance tests through the real entry point (`spawnSync node feature-guard.mjs`), as U100-U104 do.
  Step 4: one fixture repo plus `git worktree add` for a second checkout, each with its own `.specify/feature.json`.
  Step 6: a cwd built from a temp directory that is removed before the guard runs.
- **Rationale**: the bug is in how the CLI wires `cwd` to the state lib, so a unit test of the pure lib would not
  catch it.
