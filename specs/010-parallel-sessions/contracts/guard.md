# Contract: `node .fork/ci/bin/feature-guard.mjs`

The parallel-sessions guard (spec US2). It sits next to the Principle V guard and never replaces or weakens it (FR-015).

**Every mode fails closed**: if the guard can't read its input, the checkout's state or git, it refuses. For hook modes the reason starts with `feature-guard failed:`, names the error, and says how to run the guard by hand. For `--staged` the commit is refused.

**Holder** is `SPECIFY_FEATURE_DIRECTORY` if set, otherwise the checkout's `.specify/feature.json`, otherwise none. **Held** means a holder exists ([data-model.md](../data-model.md#active-feature-specifyfeaturejson-per-checkout-gitignored-and-specify_feature_directory)).

## File mode: `--hook` (PreToolUse, matcher `Write|Edit|MultiEdit|NotebookEdit`)

Input: the hook JSON (`tool_input.file_path` or `notebook_path`, plus `cwd`). Output: nothing to allow; a PreToolUse `permissionDecision: "deny"` JSON with a reason to refuse.

| Target (repo-relative, in the checkout being written) | Not held | Held by X |
|-------------------------------------------------------|----------|-----------|
| `.specify/feature.json`, new value names X | allow | allow (re-specify) |
| `.specify/feature.json`, new value names Y ≠ X, or the value is removed | allow | **deny**: "held by X; for a new feature run `feature.mjs new …`; to switch to Y, ask the owner to release X, then `feature.mjs set Y`" |
| `specs/X/**` | allow | allow |
| `specs/Y/**`, Y exists on `main` or in the checkout | allow | **deny**: "`specs/Y` belongs to feature Y; this session is held by X; work on Y from its own worktree" |
| `specs/Z/**`, Z is a new folder | allow | **deny**: "starting a new feature in a checkout held by X; run `feature.mjs new <name> --lane …`" |
| anything else | allow (this guard) | allow (this guard) |

- Writes outside any git checkout are allowed.
- "The new value" is the content being written: `tool_input.content` for Write, or the file after the edit is applied for Edit/MultiEdit.
- No refusal ever suggests that the agent release (FR-025).

## Shell pre-mode: `--bash-pre` (PreToolUse, matcher `Bash`)

1. **Owner-only commands**: a command that runs `feature.mjs` with `release`, `land`, `abandon` or `backfill-status` (non-dry-run) is denied in every checkout: "only the owner may run `<subcommand>`; ask the owner to run it in their own terminal".
2. **Writes to the active feature** (held checkouts only): a command naming a `.specify/feature.json` path together with a write form (redirection, `tee`, `cp`, `mv`, `rm`, `ln`, `truncate`, in-place `sed`/`perl`, inline `python`/`node`/`deno` code) is denied, with the same reason as the file mode's switch refusal. Read-only uses pass.
3. Otherwise allow, after recording the snapshot for the post-mode.

## Shell post-mode: `--bash-post` (PostToolUse, matcher `Bash`)

If the checkout was held before the command, and its active feature afterwards differs from the snapshot (changed, removed or added), the post-mode restores the snapshot's `feature.json` exactly. It then returns a message to the model (`additionalContext`, or `decision: "block"` with a `reason`): "the command changed the active feature of a checkout held by X; it was restored; …". It compares against the snapshot the pre-mode took for the same tool-use id; when that id is unknown, it uses the newest snapshot of the same session. Only with no snapshot for the session at all does it return a message saying it couldn't check, rather than staying silent.

## Commit mode: `--staged` (git `pre-commit`, after `principle-v-guard.mjs --staged`)

- In a held checkout, a staged change under `specs/Y/` for any Y other than the holder is refused, with the paths listed and the bypass `git commit --no-verify` named.
- **Tool commit pass**: when `FORK_FEATURE_GRANT` names a valid grant for this checkout, the commit is allowed if and only if every staged path is in the grant's `paths`. Any other staged path refuses the whole commit.
- Not held: no feature-guard refusal (Principle V still runs first).

`pre-commit` runs both guards in order and fails if either fails. `git commit --no-verify` skips both, as it does today (VP-002).

## Registration (`.claude/settings.json`)

| Event | Matcher | Command |
|-------|---------|---------|
| PreToolUse | `Write\|Edit\|MultiEdit\|NotebookEdit` | `principle-v-guard.mjs --hook` (existing), then `feature-guard.mjs --hook` |
| PreToolUse | `Bash` | `feature-guard.mjs --bash-pre` |
| PostToolUse | `Bash` | `feature-guard.mjs --bash-post` |

Each hook has a timeout of 30 s, like the existing one. These hooks also run for subagents' tool calls (Claude Code hooks docs).
