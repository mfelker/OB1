# Contract amendment: refusals for a landed spec

Amends [spec 010 contracts/guard.md](../../010-parallel-sessions/contracts/guard.md), file mode (`--hook`) and commit
mode (`--staged`). Everything not listed here is unchanged, including which writes are refused.

## When a spec counts as landed

A spec Y counts as landed when the Status line of `specs/Y/spec.md` on the local `main` branch is one of:

- `Landed <YYYY-MM-DD> via <sha>`
- `Landed <YYYY-MM-DD> via fork PR #<N>`

Anything else does not count: `Draft`, `Spec landed — awaiting fork PR`, `Abandoned <date>`, a missing or unrecognized
Status, or a `spec.md` that can't be read from `main`. The checkout's own copy is never used.

## File mode: `--hook`

A write to `specs/Y/**` in a checkout held by X, where Y exists and is not X:

| Y | Result |
|---|--------|
| Landed | **deny**, with the landed reason below |
| Not landed | **deny**, unchanged: "`specs/Y` belongs to feature Y; this session is held by X; work on Y from its own worktree" |

Landed reason, on one line:

```text
specs/Y belongs to feature Y, which has landed; this session is held by X. Two routes work: (1) the owner, in their own terminal, releases X, sets Y, commits, then releases Y and sets X again; (2) make the change in a worktree that holds no feature, on a fork/ branch, and land it with a fork PR. Steps: .fork/README.md, "Change a landed spec's folder"
```

It never mentions Y's own worktree or `--no-verify`, and never tells the reader to run `release` themselves.

## Commit mode: `--staged`

- Each refused path is listed with its own reason, from the same table.
- The closing line `Bypass deliberately with git commit --no-verify.` is left out when every refused path belongs to a
  landed spec. It is printed, unchanged, in every other refusal: no landed spec, a mix, or a path outside a commit
  grant.
- The header, exit code 1 and `git commit --no-verify` itself are unchanged.

## README: "Change a landed spec's folder"

In `.fork/README.md`, under "Parallel sessions". It states, for each route, who may run it, the steps in order as
commands, and when it fits:

| Route | Who | Fits |
|-------|-----|------|
| 1. Release, set, commit, switch back | the owner, in their own terminal | one small change to one spec, in the fork-`main` checkout |
| 2. Unheld worktree on a `fork/` branch, then a fork PR | the owner or an agent | several specs at once, or a change that should go through CI |

It also says that a session held through `SPECIFY_FEATURE_DIRECTORY` can use neither route.
