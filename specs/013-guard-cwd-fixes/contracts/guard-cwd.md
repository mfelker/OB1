# Contract amendment: `feature-guard.mjs --bash-pre` / `--bash-post` and the cwd

Amends [spec 010 contracts/guard.md](../../010-parallel-sessions/contracts/guard.md), shell pre-mode and post-mode.
Everything not listed here is unchanged.

## Shell pre-mode: `--bash-pre`

Order of checks:

1. Owner-only commands: denied, as before, whatever the cwd.
2. **New**: if `cwd` is an absolute path that does not exist, allow, write no snapshot, and print:

   ```json
   {"hookSpecificOutput":{"hookEventName":"PreToolUse","additionalContext":"feature-guard: the working directory <cwd> no longer exists (was its worktree removed?); the active feature was not checked. cd to a checkout to restore the check."}}
   ```

3. Writes to the active feature in a held checkout: denied, as before.
4. Otherwise allow after recording the snapshot, as before.

A missing, non-string or relative `cwd`, a cwd that is not in a git checkout, and an unreadable active-feature file
still deny with `feature-guard failed: …`.

## Shell post-mode: `--bash-post`

- **New**: if `cwd` is an absolute path that does not exist, print the same message with `hookEventName:
  "PostToolUse"`, and do nothing else.
- The snapshot is looked up in the clone's store, found from the cwd (unchanged).
- **Changed**: the active feature compared and restored is that of the snapshot's `checkout`, never the cwd's.
- **New**: if the snapshot's `checkout` no longer exists, the snapshot is deleted and nothing is printed or written.
