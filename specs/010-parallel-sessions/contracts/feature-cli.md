# Contract: `node .fork/ci/bin/feature.mjs`

Observable behavior only: arguments, effects, output and exit codes. The entities are in [data-model.md](../data-model.md).

## Common rules

- **Exit codes**: `0` success; `1` refused (a precondition failed, nothing changed unless stated); `2` usage error; `3` partial failure (something was created; the report says what and how to retry).
- **Output**: human-readable lines on stdout, errors on stderr. Every refusal starts with `feature: refused:` and names the reason and the next step.
- **Never**: push, stash, reset, rebase, force, or move `main` from outside the fork-`main` checkout.
- **Commits in the fork-`main` checkout**: path-limited, made under the clone-wide lock and a commit grant ([guard.md](guard.md#commit-mode---staged)), each with a `[fork]` subject.
- **Run from**: any checkout of the clone. The fork-`main` checkout is found automatically.
- **Owner only**: `release`, `land`, `abandon`, and `backfill-status` without `--dry-run` refuse (exit `1`, nothing changed) when `CLAUDECODE` is set, with `feature: refused: only the owner may run feature.mjs <command>; this is an agent shell (CLAUDECODE is set). Ask the owner to run it in their own terminal`. This backs the Bash guard's text match ([guard.md](guard.md)), which a shell function or alias can get past (research R4).

## `new <name> --lane fork|upstream|staged [--pr <N>]` (agents allowed)

1. Validates the name and lane. `--pr` is required for, and allowed only with, `staged`.
2. Refuses before reserving when:
   - the name is invalid or already used by any spec folder, branch or worktree;
   - the fork-`main` checkout is mid-merge, rebase or cherry-pick;
   - upstream lane: `upstream/main` has commits that `main` lacks (the refusal reports the count and the sync procedure);
   - staged lane: `pull/<N>/head` can't be fetched;
   - upstream or staged lane: the network is unreachable.
3. Under the lock, reserves `NNN` = 1 + the highest number on `main`, with one commit containing only `specs/<id>/reservation.json`.
4. Creates the spec worktree on the spec branch from `main` and writes its `.specify/feature.json`. For PR lanes it creates the code worktree: upstream from `upstream/main` with no upstream tracking; staged from the PR head.
5. Prints the reserved `id`, the absolute path of every worktree created, and the start line `cd '<specWorktree>' && claude`.

A re-run with the same arguments after exit `3` completes the missing steps with the same number.

## `release [--checkout <path>]` (owner only)

Ends the hold of the given checkout (default: the current one) by removing its `.specify/feature.json`, and prints `released <id> in <path>`. It refuses for a session whose holder comes from `SPECIFY_FEATURE_DIRECTORY` (that hold lasts the session's whole life). It does nothing, and says so, when the checkout isn't held.

## `set <id> [--checkout <path>]` (agents allowed in unheld checkouts)

Sets the active feature of an **unheld** checkout. In a held checkout it is refused, like any change of active feature (the guard's rule, FR-011). In a session held through `SPECIFY_FEATURE_DIRECTORY` it gives `release`'s refusal, since neither command can end that hold (FR-014).

## `land <id>` (owner only) {#land}

Gates, checked first, every phase; any failure is exit `1` with each missing item listed, all of them in one refusal (U210):

- the `tdd/verification.md` verdict is PASS or PASS_WITH_GAPS;
- no open pre-merge task in `tasks.md`;
- the fork-`main` checkout has nothing staged and no modified file the merge or fast-forward would touch (it lists the files and changes nothing).

Phase selection by state:

| Lane | State | Action |
|------|-------|--------|
| fork | spec branch not merged | merge the spec branch with `--no-ff`, subject `[fork] Merge fork/spec-<id> (land spec NNN)`; set Status `Landed <date> via <merge short SHA>`; release; clean up; report |
| upstream, staged | spec branch not merged | **phase 1**: merge as above; set Status `Spec landed — awaiting fork PR`; stop: "push `main`, then merge the fork PR, then run land again" |
| upstream, staged | spec merged, `main` ahead of `origin/main` | stop: the count of unpushed commits; "push `main` before merging the fork PR" |
| upstream, staged | spec merged, fork PR not merged, `main` not ahead | stop: "merge the fork PR, then run land again" |
| upstream, staged | fork PR merged | **phase 2**: update `main` from `origin/main` by fast-forward only (if impossible, stop: "merge `origin/main` with a merge commit, never a rebase"); set Status `Landed <date> via fork PR #N`; add or update the ledger row as the **last** commit; release; clean up; report |
| any | Status already `Landed …` | nothing to do; report only |

- **Clean up**: remove the feature's worktrees and branches that are clean and fully merged, and keep and list the others.
- **Release**: remove `.specify/feature.json` in every checkout whose holder is `<id>`.
- **Report**, always: what was done, what is left for the owner, and `main is N commits ahead of origin/main`.

## `abandon <id>` (owner only)

Refused if the Status reads `Landed …`. Otherwise:

1. One path-limited commit on `main` setting Status `Abandoned <date>` in `specs/<id>/spec.md`. If the spec folder holds only the reservation record, it writes the Status into a minimal `spec.md` containing the title and the Status line.
2. Releases the feature in every checkout.
3. Removes worktrees and branches only when they are clean and hold no commit missing from `main`, and lists the rest.

Nothing is merged, and the number stays taken.

## `check-status [--repo <path>]` (anyone; the fork-ci step)

Applies [status.md](status.md) to every `specs/*/spec.md` at `HEAD`. Exit `0` when all pass; exit `1` listing each failing spec, its Status and the rule it breaks.

## `backfill-status [--dry-run] [--repo <path>]` (owner only, except `--dry-run`)

Prints, for each spec without a valid Status, the proposed value and its evidence (the merge commit, its date and PR number), per [status.md](status.md#backfill). Without `--dry-run`, it writes them in the fork-`main` checkout as one path-limited `[fork] Spec status backfill` commit. It refuses if any proposed spec folder is held in that checkout. `--repo` names any checkout of the clone to start from (default: the current directory), as for `check-status`.

## `where` / `list` (anyone)

- `where` prints this session's holder and its source (`env`, `feature.json` or `none`), plus the checkout and the lane, one per line: `holder: …`, `checkout: <path>`, `lane: <lane>` (from the holder's reservation record on `main`; `-` when unheld or there is none).
- `list` prints every feature on `main` with its Status, its lane and any worktrees and checkouts where it is the holder.
