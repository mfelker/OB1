# Data Model: Safe parallel sessions

No database. Every entity below is a file or a git object. Field names are the observable contract; the code may organize them however it likes. Canonical terms are in [`.fork/domain-knowledge/CONTEXT.md`](../../.fork/domain-knowledge/CONTEXT.md).

## Feature

The unit everything else hangs off.

| Field | Source | Rule |
|-------|--------|------|
| `number` | `NNN` prefix of the spec folder | 3 digits; never reused (FR-002, Assumptions) |
| `name` | folder suffix after `NNN-` | kebab-case, `^[a-z0-9]+(-[a-z0-9]+)*$`, at most 40 characters (FR-010) |
| `id` | `NNN-<name>` (staged: `NNN-stage-pr-<N>-<name>`) | the spec folder name under `specs/` (FR-006) |
| `lane` | reservation record (or the plan's **Lane** line for features without one) | `fork` \| `upstream` \| `staged` |
| `pr` | reservation record | integer, staged lane only |
| `specBranch` | derived | `fork/spec-<id>` |
| `codeBranch` | derived | fork: same as `specBranch`; upstream: `contrib/mfelker/<name>`; staged: `stage/pr-<N>-<name>` (FR-005–FR-007) |
| `specWorktree` | derived | `<repo>/.worktrees/spec-<id>` (FR-004) |
| `codeWorktree` | derived | upstream: `<repo>/.worktrees/contrib-<name>`; staged: `<repo>/.worktrees/stage-pr-<N>-<name>`; fork: none. Follows existing conventions (spec OS-005) |
| `status` | the spec's `**Status**` line | one of the four Feature status values below (FR-026) |

## Reservation record: `specs/<id>/reservation.json` (committed on `main`)

Written by the bootstrap's reservation commit and kept for good. It is the placeholder that FR-003 commits, and the thing the specify skill recognizes as an empty reserved folder (FR-009).

```json
{ "number": "011", "name": "foo-bar", "lane": "staged", "pr": 600,
  "specBranch": "fork/spec-011-stage-pr-600-foo-bar",
  "codeBranch": "stage/pr-600-foo-bar",
  "reserved": "2026-12-01" }
```

- **Validation**: `lane` is from the enum. `pr` is present if and only if `lane` is `staged`. Branch names match the derivations above.
- **Legacy**: 010 has the hand-made `specs/010-parallel-sessions/.reserved` on `main` (`5c9906d3`). This branch adds 010's `reservation.json` (lane `fork`), so landing 010 reads it the normal way. `.reserved` stays as a harmless file, and the docs test ignores it.

## Active feature: `.specify/feature.json` (per checkout, gitignored) and `SPECIFY_FEATURE_DIRECTORY`

`{ "feature_directory": "specs/<id>" }`

- **Holder of a session** = `SPECIFY_FEATURE_DIRECTORY` if set, otherwise `feature.json`'s `feature_directory`, otherwise none (research R7).
- **Hold states**:

```text
 unheld ──(agent or tool sets feature.json)──► held(X)
 held(X) ──(set to X again: re-specify)─────► held(X)
 held(X) ──(set to Y, or new folder)────────► refused (FR-011)
 held(X) ──(owner: release | land X | abandon X)──► unheld   (FR-014, FR-025)
 env-held(X): fixed for the session's life; release does not apply (FR-014)
```

## Feature status: the spec's `**Status**` line

| Value | Written by | Valid branch state (check-status, FR-031) |
|-------|------------|------------------------------------------|
| `Draft` | bootstrap (via the spec template) | spec branch **not** merged into `main` |
| `Spec landed — awaiting fork PR` | `land` phase 1 (upstream, staged) | spec branch merged |
| `Landed <YYYY-MM-DD> via <SHA \| fork PR #N>` | `land`, final step | spec branch merged |
| `Abandoned <YYYY-MM-DD>` | `abandon` | any |

Features without a reservation record and without a spec-branch merge (001–009) get only the format check.

```text
Draft ──land (fork)────────────────► Landed …
Draft ──land phase 1 (PR lanes)────► Spec landed — awaiting fork PR ──land phase 2──► Landed …
Draft | Spec landed ──abandon──────► Abandoned …
```

## Lock: `<git-common-dir>/fork-feature/lock/`

A directory created atomically, holding `owner.json` `{pid, host, started}`. The bootstrap, landing, abandon and backfill commands hold it while they commit in the fork-`main` checkout. A stale lock (older than 10 minutes, its pid gone) is reported and never removed automatically: the command refuses at once, naming the lock stale and how to remove it by hand (research R5, U221).

## Commit grant: `<git-common-dir>/fork-feature/grants/<nonce>.json`

`{ "checkout": "/abs/path", "paths": ["specs/011-foo-bar/reservation.json"], "expires": "<ISO time, +60 s>", "tool": "new" }`

Single-use: deleted after the commit. The commit guard allows a commit only when `FORK_FEATURE_GRANT=<nonce>` is set, the grant is unexpired and matches the checkout, and the staged paths are a subset of `paths` (research R6).

## Shell snapshot: `<git-common-dir>/fork-feature/snapshots/<session_id>/<tool_use_id>.json`

`{ "checkout": "/abs/path", "holder": "specs/011-foo" | null, "featureJson": "<raw text>" | null, "at": "<ISO time>" }`

Written by `--bash-pre`; read and deleted by `--bash-post` (research R3). Snapshots older than 24 h are removed by the next pre-hook. Pruning tolerates parallel sessions: it skips a file that vanishes or can't be parsed, and never removes a session folder, since that session's pre-hook may be about to write into it (T114).

## Landing state (read, not stored)

| Field | How it is known |
|-------|-----------------|
| `gates` | `tdd/verification.md` verdict (PASS or PASS_WITH_GAPS) and open pre-merge tasks in `tasks.md` (research R10) |
| `specMerged` | a merge subject on `main` naming `specBranch` (research R11) |
| `prMerged` | after `git fetch origin`: the `codeBranch` tip is an ancestor of `origin/main` through a merge commit (research R9) |
| `ahead` / `behind` | `git rev-list --count origin/main..main` / `main..origin/main` |
| `mainDirty` | the fork-`main` checkout has staged changes, or modified files the merge or fast-forward would touch (FR-021) |
| `ledgerRow` | a row in `.fork/staged-prs.md` whose Spec cell links `specs/<id>/` |

Phase selection is in [contracts/feature-cli.md](contracts/feature-cli.md#land).
