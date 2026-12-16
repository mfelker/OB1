# Research: A refusal for a landed spec names routes that work

Findings from reading the guard, its callers and tests at `628e271b`.

## R1. Where the wording is decided

- **Decision**: `decide()` in `.fork/ci/lib/feature-guard.mjs` takes an optional set of landed spec names and uses it in
  the one branch that refuses another feature's existing folder. With no set given, it behaves as it does today.
- **Rationale**: both guards already get their text from this function, so one change keeps them the same (FR-006). The
  set arrives the way `folders` does, so the function stays free of I/O. The check sits after the refusal is made, so it
  cannot change what is refused (FR-001).
- **Alternatives considered**: rewriting the message in each caller (two copies that can drift); reading git inside
  `decide()` (its tests would need a repository).

## R2. Which Status counts, and how it is read

- **Decision**: read `specs/<id>/spec.md` from the local `main` branch, take its Status line, and count the spec as
  landed when `parseStatus` returns kind `landed`. Look up only the specs that the write touches. If the file can't be
  read from `main`, or the Status is missing or not recognized, the spec is not landed.
- **Rationale**: a worktree cut before a landing still holds the old Status, so its own copy gives the wrong answer
  (FR-007). `main` is already where the guard lists spec folders. `parseStatus` accepts both `Landed` forms and tells
  `Spec landed — awaiting fork PR` apart. A failed lookup falls back to today's message, and the write is still refused
  (FR-009).
- **Checked**: `git show` exits 128 for a spec whose `spec.md` is not on `main` (a fresh reservation), so this is an
  ordinary case, not an error.
- **Alternatives considered**: the checkout's own copy (out of date); `origin/main` (behind local `main`, because `land`
  never pushes); whether the worktree still exists (it says nothing about landing); failing closed with
  `feature-guard failed:` (hides a correct refusal behind an error).

## R3. The closing `--no-verify` line

- **Decision**: a refusal for a landed spec carries a `landed` mark next to its reason. The commit guard leaves the line
  out only when every refused path carries it. Refusals about a commit grant never do, so they keep the line.
- **Rationale**: owner decision, 2026-12-15 (FR-011). A mark avoids searching the message text, which would break when
  the wording changes.
- **Alternatives considered**: a per-path bypass hint (changes today's message for specs that have not landed).

## R4. Both routes work today

- **Decision**: document the routes with existing commands only.
- **Rationale**: the owner used both on 2026-12-15.
  - Route 1: `release` and `set` exist. `release` is owner-only and refuses in agent shells, so the message gives the
    whole route to the owner.
  - Route 2: `.specify/feature.json` is gitignored, so a plain `git worktree add` creates a checkout that holds no
    feature, and the guard allows every spec folder there.
- **Limit**: in a session held through `SPECIFY_FEATURE_DIRECTORY`, that hold applies in every checkout. `release` and
  `set` refuse, and route 2 is refused too. The README says to use a terminal or session without it.
- **Test note**: existing test U80 rejects the phrase "run release" in refusals. It covers only specs that have not
  landed, so the new message needs its own check.

## R5. Documentation

- **Decision**: add a section "Change a landed spec's folder" to `.fork/README.md` under "Parallel sessions", after
  "Abandon a feature", and have the message name it. Update the `--hook` and `--staged` rows in `.fork/ci/README.md`.
  Amend spec 010's guard contract from this feature's own `contracts/` folder.
- **Rationale**: the message has room only for a summary. Spec 010 has landed and this checkout is held by 016, so
  editing its contract here would be refused by this same guard; spec 013 set the pattern of amending it from its own
  folder.
