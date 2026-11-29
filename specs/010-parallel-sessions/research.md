# Research: Safe parallel sessions

Phase 0 for [plan.md](plan.md). Every Technical Context unknown is resolved here. Sources are repo paths, Claude Code docs (`code.claude.com/docs/en/hooks`, `/interactive-mode`), or scratch-repo demos run on 2026-11-27/28.

## R1. Can the guard's hooks see the session's environment? (spec Assumption, Round 4 Q3)

- **Decision**: yes. The guard reads `SPECIFY_FEATURE_DIRECTORY` from its own process environment and treats it as the session's active feature (FR-014). Quickstart §6 confirms this on the owner's machine before landing.
- **Rationale**: the hooks docs say "a hook process inherits the parent environment" (Hook input and output). The only variables removed are OTEL exporter variables, plus scrubbed ones when `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1`. git hooks inherit the environment of the `git` process, which inherits it from the agent's shell. So the commit-time guard sees the same variable.
- **Alternatives considered**: reading the session's environment from the transcript (undocumented, fragile); per-session files written at session start (needs a SessionStart hook and still doesn't cover the commit hook).

## R2. Do owner-typed `!` commands go through the agent hooks? (Round 2 Q3)

- **Decision**: the design doesn't depend on it. The shell pre-hook refuses owner-only subcommands (`release`, `land`, `abandon`) for every Bash tool call. The runbook gives the owner's route as **a terminal outside Claude Code**, with `!` named as also working only if quickstart §6 shows that `!` commands skip the hooks.
- **Rationale**: the interactive-mode docs say `!` runs the command "directly without going through Claude". The hooks docs don't say whether PreToolUse fires for it. Subagent tool calls do fire the same hooks ("When a subagent calls a tool, tool events such as PreToolUse and PostToolUse fire the same configured hooks"), so agents and subagents are both covered.
- **Alternatives considered**: telling the owner from an agent by a hook input field such as `permission_mode` or `agent_id` (not designed for that); a confirmation token typed by the owner (an agent could copy it from the transcript).

## R3. Pairing the shell pre-hook and post-hook (Round 4 Q2)

- **Decision**: the pre-hook stores a snapshot of the checkout's active feature, keyed by `session_id` and `tool_use_id`, under `<git-common-dir>/fork-feature/snapshots/`. The post-hook reads it, compares, restores the old value if the feature changed while the checkout was held, then deletes the snapshot. If the post-hook can't find a snapshot, it compares against the newest snapshot for the same `session_id`. If there is none at all, it reports through `additionalContext` that it couldn't check, the post-hook's version of failing closed.
- **Rationale**: PreToolUse and PostToolUse input both carry `tool_use_id`. The docs don't state outright that it pairs the two, so a fallback exists. PostToolUse can't undo a command, so it restores the file and tells the model why, via `hookSpecificOutput.additionalContext` or `decision: "block"` with a `reason`. Both are documented under PostToolUse decision control.
- **Alternatives considered**: a filesystem watcher (`FileChanged` hooks). Those are driven by the watcher, not tied to the tool call, so they can't tell which agent caused the change.

## R4. Recognizing a shell command that writes the active feature (FR-011)

- **Decision**: the pre-hook refuses a held checkout's Bash call when the command text names `feature.json` inside a `.specify` path, together with a write form:
  - a redirection (`>`, `>>`);
  - `tee`, `cp`, `mv`, `rm`, `ln`, `truncate`;
  - `sed -i` or `perl -i`;
  - `python`/`node`/`deno` with `-c`/`-e`.

  Read-only mentions (`cat`, `jq`, `grep`) pass. Everything else is left to the post-hook (R3).
- **Rationale**: Round 4, Q2 accepted "refuse what's recognizable before, restore everything after". The post-hook is the real safety net, so the pre-hook can stay a simple, testable classifier.
- **Alternatives considered**: refusing every command that mentions `feature.json` (blocks `cat`, and the adapter's `where`); running the command in a sandbox (not available to hooks).
- **Known limit (owner decision 2026-11-28)**: any text match, including the owner-only check (FR-025), is beaten by indirection: a shell function, an alias, `eval`, or a built-up string. Stream V got past the owner-only check with a function in a scratch clone. For owner-only commands the gap is closed by a second layer: `feature.mjs` refuses them whenever `CLAUDECODE` is set (U206), however they were spelled. For writes to `.specify/feature.json` the post-hook (R3) remains the safety net. The env check also has a limit, raised by an automated security review: an agent can clear the variable (`env -u CLAUDECODE …`). It stops honest mistakes and wrappers, not an agent that sets out to get around it. A stronger check (for example a TTY on stdin) is open for the owner to decide.

## R5. Reservation: lock, numbering, path-limited commit (FR-002, FR-003; ADR 0003)

- **Decision**:
  - **Lock**: `mkdir <git-common-dir>/fork-feature/lock`, which is atomic. The lock directory holds `owner.json` (pid, host, time). A lock older than 10 minutes whose pid is gone is stale; the bootstrap says so and the owner removes it, never automatically. Retries run for 30 s.
  - **Number**: 1 + the highest `NNN` among `git ls-tree --name-only main specs/` entries, read inside the lock.
  - **Commit**: in the fork-`main` checkout (found with `git worktree list --porcelain` as the worktree whose branch is `refs/heads/main`), write `specs/NNN-<name>/reservation.json`, then `git -C <main> commit --only -m … -- specs/NNN-<name>/reservation.json`. The checkout's other staged and unstaged changes stay exactly as they were.
  - **Refusals**: if that checkout has `MERGE_HEAD`, `rebase-merge/`, `rebase-apply/` or `CHERRY_PICK_HEAD`, the bootstrap refuses. It also refuses if no worktree has `main` checked out.
- **Rationale**: VP-007 (moving `main` from outside the checkout leaves it showing a staged deletion). `git commit --only <paths>` commits from a temporary index that holds `HEAD` plus those paths, and leaves the real index alone. A scratch demo (quickstart §2) confirms the unrelated staged and unstaged files survive. `mkdir` is atomic on every local filesystem the clone can use.
- **Alternatives considered**: `flock` (not on macOS by default); a lock file opened with O_EXCL (also atomic, but a directory gives a place for `owner.json` without a race).

## R6. The commit guard's narrow pass for tool commits (FR-016; Round 5 Q1)

- **Decision**: before each of its commits, a feature tool writes a **grant** to `<git-common-dir>/fork-feature/grants/<nonce>.json` with the exact allowed paths, the checkout path and an expiry 60 s ahead. It then runs `git commit` with `FORK_FEATURE_GRANT=<nonce>` in the environment. In `--staged` mode, the guard accepts the commit only if the grant exists, hasn't expired, matches the checkout, and the staged paths (from `GIT_INDEX_FILE`, which git sets for hooks during `commit --only`) are a subset of the allowed paths. The tool deletes the grant afterwards. The Principle V guard runs first in `pre-commit` and is unaffected, because tool commits touch only fork-only paths.
- **Rationale**: a pass scoped to exact paths can't carry stray staged files. An agent can't reuse a grant for its own commit, because grants are single-use, short-lived and tied to the paths. The guard protects against accidents, not against an agent deliberately forging a grant file, and the constitution already offers `--no-verify` as the deliberate bypass.
- **Alternatives considered**: `--no-verify` for tool commits (skips Principle V too; rejected in Round 5 Q1); a marker in the commit message (the pre-commit hook can't see the message, and commit-msg runs too late for a path check).

## R7. Holds: the source of truth (FR-014; ADR 0002)

- **Decision**: a session's **holder** is `SPECIFY_FEATURE_DIRECTORY` if set, otherwise the checkout's `.specify/feature.json` `feature_directory`, otherwise none. "Held" means a holder exists. Release deletes the checkout's `.specify/feature.json`. Setting writes it. The feature name is the last path segment (`010-parallel-sessions`).
- **Rationale**: no new state, and the existing readers (spec-kit's `common.py`, `tdd-target.mjs`) already use exactly this order. Release is "no active feature", which today's tools already treat as unset.
- **Alternatives considered**: a separate hold file (a second source of truth that could disagree with `feature.json`).

## R8. Guard targets and what each refusal says (FR-011–FR-013)

- **Decision**: the guard decides on repo-relative paths in the checkout being written. The full table is in [contracts/guard.md](contracts/guard.md).
  - **`.specify/feature.json`** (file tools): allowed when the checkout isn't held, or when the new value names the holder. Refused otherwise, naming the holder and giving release-then-set.
  - **`specs/<other>/**`** while held: refused, naming the owner of that folder. "Other" means any `specs/` folder other than the holder's.
  - **New feature folder** while held: refused, with the bootstrap command. A new folder is one that doesn't exist on `main` or in the checkout.
  - **Everything else**: not this guard's concern; Principle V still applies.
- **Rationale**: the specify step starts a feature by writing `feature.json` and creating `specs/NNN-<name>/`, so these two targets cover "start" and "switch" without parsing slash commands. For a bootstrapped worktree, `feature.json` already names the reserved folder, so re-specifying writes the same value and is allowed (US2 scenario 2).
- **Alternatives considered**: intercepting the `/speckit-specify` invocation (skills don't fire a hook; only their tool calls do).

## R9. Is the fork PR merged? (FR-018 phase 2)

- **Decision**: after `git fetch origin`, the fork PR counts as merged when the tip of the code branch is an ancestor of `origin/main` and `origin/main` has a merge commit whose second parent reaches that tip. The phase is chosen from state:
  - spec branch not merged → phase 1;
  - spec merged and PR not merged → stop: "push `main`, merge the fork PR";
  - both merged and ledger row absent → phase 2.
- **Rationale**: VP-004 (PR lanes land only through a fork PR with a merge commit). Using git alone avoids depending on `gh` and its authentication, and tests can simulate it with a bare `origin`.
- **Alternatives considered**: `gh pr view --json state` (needs network and auth; harder to test).

## R10. Landing gates: verdict and pre-merge tasks (FR-017; Round 1 Q5)

- **Decision**:
  - **Verdict**: read from `tdd/verification.md` front matter (`verdict:`), the same parsing as `lib/tdd-status.mjs` `reportVerdict`, refactored into a shared export rather than copied.
  - **Open tasks**: unchecked `- [ ]` lines in `tasks.md`. A task is post-merge when it sits under a heading containing "Post-merge" (case-insensitive), or its line contains `(post-merge)`.
  - The tasks template gains a "Phase N: Post-merge recording" section so new features follow the convention.
- **Rationale**: spec 008's `tasks.md` already uses a "Phase 7: Post-merge recording" heading. The runbook's "only post-merge recording … may follow the merge" matches it.
- **Alternatives considered**: a list of task IDs in the plan (one more thing to keep in sync).

## R11. Is a spec branch merged? (FR-031 facts)

- **Decision**:
  - Landing makes every spec-branch merge with the subject `[fork] Merge fork/spec-NNN-<name> (land spec NNN)`.
  - `check-status` reads merge subjects with `git log --merges --format=%s HEAD`. "Branch merged" means a subject names `fork/spec-NNN-<name>`.
  - Git's default subject (`Merge branch 'fork/spec-NNN-<name>'`) is accepted too, so a manual `git merge --no-ff` is recognized.
  - Specs with no `reservation.json` and no matching merge subject are "without a spec branch" and get the format check only (001–009).
- **Rationale**: landing deletes spec branches (FR-020), so after landing only the merge commit remains. fork-ci's `self-test` job checks out with `fetch-depth: 0`, so the full history is there (`.github/workflows/fork-ci.yml`).
- **Alternatives considered**: keeping spec branches forever (clutter, and it breaks the cleanup rule).

## R12. Where the Status check runs (FR-031)

- **Decision**: a new step "Spec Status check" in fork-ci's `self-test` job, **not** gated by `needed`, running `node .fork/ci/bin/feature.mjs check-status`. Failing it fails `self-test`, which `fork-ci-verdict` already counts.
- **Rationale**: Status lines change in `specs/`, which doesn't trigger the self-test suite (`lib/self-test-needed.mjs`). An always-on step catches drift on every push and PR without changing `verdict.mjs` or adding a job.
- **Alternatives considered**: a new job plus a `--status-check-result` flag for verdict (more moving parts for the same signal); a repo-state test inside `node --test` (runs only when `.fork/ci` changes).

## R13. Status backfill for 001–009 (FR-032; Round 3 Q4)

- **Decision**: `feature.mjs backfill-status --dry-run` prints the proposed Status for each spec without one of the four valid values (FR-026):
  - **Landed**: the *earliest* merge commit on `main`'s first-parent line whose subject names the spec's `**Feature Branch**` value (for example `Merge pull request #9 from mfelker/fork/fork-ci`) gives `Landed <commit date> via fork PR #N`. A local merge with no PR number gives `Landed <date> via <short SHA>`. When no first-parent merge names the branch, the earliest merge anywhere in `main`'s history that names it is used (owner decision 2026-11-28, U207, U208). First-parent comes first because a stream merge *into* the feature branch also names it: 003 and 005 would otherwise get `26a9b509` and `a038388a` instead of #16 and #19.
  - **No such merge**: the spec gets `Draft` and is listed for the owner.

  Without `--dry-run`, it writes the lines and makes one path-limited `[fork]` commit in the fork-`main` checkout, through a grant (R6). It runs from this worktree against the fork-`main` checkout just before 010 lands. 010 gets its Status from its own landing.
- **Rationale**: checked on 2026-11-28 against `main`. 001 → #9 (`845d15e6`, 2026-11-24), 002 → #15 (`f029a5fa`), 003 → #16 (`6a4e195a`), 004 → #20 (`b8b49998`), 005 → #19 (`bb41dd45`), 006 → #21 (`73c80c71`; #23 is a later follow-up, hence "earliest"), 007 → #34 (`cbc6d7b5`), 008 → #33, found only without `--first-parent` because the divergence was joined by merge `5860df41`. 009 has no merge, so it stays `Draft`. The dry run lets the owner check the evidence before the commit.
- **Alternatives considered**: reading dates from the ledger (it covers only PR lanes, not 001, 003 or 005); a hand edit (more error-prone, and not testable).

## R14. The specify step and a reserved folder (FR-009)

- **Decision**: `.claude/skills/speckit-specify/SKILL.md` step 3 gains a first rule. If the active feature names an existing folder holding only `reservation.json`, use that folder as `SPECIFY_FEATURE_DIRECTORY`: no new number, and keep `feature.json`. A docs test checks the rule is in the skill text.
- **Rationale**: the skill is fork-owned (constitution Code Boundaries). Its numbering scan runs in the skill's own instructions, so the rule belongs there. The change is one paragraph, which keeps spec-kit upgrades easy (spec Assumption).
- **Alternatives considered**: a `before_specify` hook (the hook only offers to run a command; it can't change how the skill numbers).

## R15. Ledger row written by landing (FR-019)

- **Decision**: landing phase 2 adds a row to `.fork/staged-prs.md`, or replaces the cells of an existing row with the same Spec link. It fills PR (or `to be opened`), Kind (`staged` or `own`), Title (the fork PR title: the first line of its merge commit's body, where GitHub writes it; failing that, the spec's `# ` heading without `Feature Specification: `), Spec, Head SHA, and Merged into fork (date via the fork PR's own merge commit SHA, not `origin/main`'s tip). Status is `staged`. "Fork test commit(s)" and Notes are left `—` for the owner. The row goes in as its own path-limited commit, the last thing landing commits.
- **Rationale**: matches the existing columns. The tool fills only what it can know mechanically.
- **Alternatives considered**: no automatic row (the issue explicitly asks for "ledger row last").
