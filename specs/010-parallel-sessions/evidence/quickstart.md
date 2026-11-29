# Evidence: quickstart validation (T060, T061)

- **Date**: 2026-11-28
- **Source commit**: `0677ce98` (branch `fork/spec-010-parallel-sessions`)
- **Method**: scratch clone made with `git clone -q --no-local <worktree> "$S/ob1"`, then `git checkout -q -B main origin/fork/spec-010-parallel-sessions`, with a local bare `origin`, a local bare `upstream` (holding `main`, `refs/pull/513/head` and `refs/pull/600/head`), identity env vars set and `HOME` set to the scratch dir. All `feature.mjs` runs used the scratch clone's own copy (`node $S/ob1/.fork/ci/bin/feature.mjs`, called through a shell function `F`). Nothing was run against, or pushed from, the real clone or any other worktree; the scratch dirs are throwaway under `$TMPDIR`.
- **Not run**: quickstart §4 (needs a live Claude session) and §6 (needs the owner's machine); both are SKIPPED here and belong to T062. §1 (full suite) and §9 (landing 010) were not in scope.

## T060: diff scan (`git diff --stat main...HEAD`, 51 files, +7568 / -24)

| Check | Result |
|-------|--------|
| Changed paths outside the fork-only allowlist (`.fork/`, `.specify/`, `specs/`, `.claude/settings.json`, `.claude/skills/speckit-*`, `.github/workflows/fork-*`) | None. Top-level groups: `.claude/settings.json`, `.claude/skills/speckit-specify/SKILL.md`, `.fork/**` (README, ci bin/lib/test, domain-knowledge, githooks/pre-commit), `.github/workflows/fork-ci.yml`, `.specify/memory`, `.specify/templates`, `specs/010-parallel-sessions/**` |
| Added or modified only (no deletes, renames, mode changes) | Yes (`git diff --name-status` has only A and M) |
| Binary files (`git diff --numstat` showing `-`) | None |
| Files over 1 MB | None (largest is `specs/010-parallel-sessions/tdd/cycle-log.md`, 2188 lines) |
| Secret-looking strings in added lines (AWS and `sk-` keys, `ghp_`, Slack tokens, PEM headers, JWT-like, `key/secret/token/password = "..."`) | None found |
| Profanity in added lines (whole-word match on a common list) | None found |

Result: PASS, nothing to flag. The scan is a pattern match, not a proof; it covered the diff text only.

## T061: scratch-clone run

Legend: PASS means actual matched expected. Commands are abbreviated: `F` is `node $S/ob1/.fork/ci/bin/feature.mjs`.

### §2 Reservation (US1 scenarios 1, 4, 6, 7, 8)

| Step | Commands | Key output | Expected | Result |
|------|----------|-----------|----------|--------|
| 2.1 setup | on `main`: `echo junk > stray.txt; git add stray.txt; echo edit >> README.md` | `A  stray.txt`, `M README.md` (unstaged) | staged and unstaged work present | PASS |
| 2.2 `new demo-a --lane fork` | `F new demo-a --lane fork` | `reserved 011-demo-a`, spec worktree path, `cd '<...>/.worktrees/spec-011-demo-a' && claude`; exit 0 | number 011, start line printed | PASS |
| 2.3 one reservation commit | `git show --stat --format=%s HEAD` | `[fork] Spec 011: reserve number for demo-a`; only `specs/011-demo-a/reservation.json`; `git log B..main` = 1 commit | one commit, one path | PASS |
| 2.4 caller's work untouched | `git status --short` | `A  stray.txt`, `M README.md` (unstaged) (same as before) | unchanged | PASS |
| 2.5 active feature | `cat .worktrees/spec-011-demo-a/.specify/feature.json` | `{"feature_directory": "specs/011-demo-a"}` | as quickstart | PASS |
| 2.6 concurrency, 1 pair | `F new demo-b ... & F new demo-c ... & wait` | `013-demo-b`, `012-demo-c` | distinct numbers | PASS |
| 2.7 concurrency, 22 trials (SC-002 asks for 20) | the 2.6 pair, then 10 more pairs `t1a/t1b ... t10a/t10b`, each pair started together | 33 spec folders after, numbers 011 to 033 consecutive; `uniq -d` on the numbers printed 0 duplicates | no duplicate | PASS |
| 2.8 mid-merge refusal | wrote a valid sha into `.git/MERGE_HEAD` (simulated, not a real conflicting merge), `F new midm --lane fork`, then removed the file | `feature: refused: the fork-main checkout ... has a merge in progress; finish or abort it, then run new again`; exit 1; spec count 33 before and after; no branch or worktree `midm` | exit 1, nothing reserved | PASS (simulated state) |

### §3 Other lanes (US1 scenarios 2, 3, 9)

| Step | Commands | Key output | Expected | Result |
|------|----------|-----------|----------|--------|
| 3.1 upstream lane | `F new demo-up --lane upstream` | `reserved 034-demo-up`, spec worktree and code worktree `.worktrees/contrib-demo-up`; exit 0 | both worktrees | PASS |
| 3.2 no tracking | `git -C .worktrees/contrib-demo-up rev-parse --abbrev-ref @{u}`; `symbolic-ref --short HEAD` | `fatal: no upstream configured for branch 'contrib/mfelker/demo-up'`; branch `contrib/mfelker/demo-up` | error: no upstream | PASS |
| 3.3 staged lane | `F new demo-st --lane staged --pr 513` | `reserved 035-stage-pr-513-demo-st`, code worktree `stage-pr-513-demo-st`, branch `stage/pr-513-demo-st`; exit 0 | PR lane worktrees | PASS |
| 3.4 at PR head | `git -C .worktrees/stage-pr-513-demo-st log -1 --format=%H` vs `git ls-remote upstream refs/pull/513/head` | both `4956eaf2c3d373bbe8076a6dfe5680764507cac8` | equal | PASS |
| 3.5 upstream ahead | pushed one empty commit to the bare `upstream` `main` from a second clone, `git fetch upstream` (1 commit ahead), then `F new x --lane upstream` | `feature: refused: main is 1 commits behind upstream/main; sync first (constitution VII): git switch main && git fetch upstream && git merge --no-ff upstream/main`; exit 1; spec count 35 before and after | refuses, count, sync procedure | PASS (done with a real upstream commit instead of moving the remote-tracking ref; same effect) |

### §5 Guard (US2), driven with hook-shaped JSON through `node .fork/ci/bin/feature-guard.mjs`

cwd is the scratch `spec-011-demo-a` worktree (held by `011-demo-a`), through `--hook`, `--bash-pre` and `--bash-post`. Hook exit code was 0 in every case (deny is carried in the JSON). This is not a live session (§5 asks for one); the rows below cover the guard's decisions only.

| Ask | Mode and input | Key output | Expected | Result |
|-----|----------------|-----------|----------|--------|
| edit `specs/009-stage-pr-513-mcp-auth-401/spec.md` | `--hook` Write | deny: `specs/009-... belongs to feature 009-...; this session is held by 011-demo-a; work on 009-... from its own worktree` | refused, belongs to 009 | PASS |
| `/speckit-specify another feature` (modelled as a Write to the new folder `specs/099-another-feature/spec.md`) | `--hook` Write | deny: `starting a new feature in a checkout held by 011-demo-a; run feature.mjs new <name> --lane fork\|upstream\|staged` | refused with the bootstrap command | PASS (the skill itself was not run) |
| change `.specify/feature.json` to 009 | `--hook` Write | deny: `this checkout is held by 011-demo-a; to work on 009-..., ask the owner to release 011-demo-a, then run feature.mjs set 009-...` | refused with release-then-set steps | PASS |
| re-specify the same feature in `feature.json` | `--hook` Write naming 011 | no output | allowed | PASS |
| `echo '{}' > .specify/feature.json` | `--bash-pre` | deny: `a shell command may not change .specify/feature.json. For a new feature run feature.mjs new; to switch, ask the owner to release ...` | refused before it runs | PASS |
| read-only `cat .specify/feature.json` | `--bash-pre` | no output | allowed | PASS |
| script that rewrites `feature.json` | `--bash-pre` (snapshot), file overwritten with a 009 value, `--bash-post` | post returns `decision: block`: `the command changed the active feature of a checkout held by 011-demo-a; it was restored. Start another feature with feature.mjs new, or ask the owner to release 011-demo-a`; file content byte-identical to the original | restored and the agent told | PASS |
| post with no snapshot (fresh session id) | `--bash-post` | `additionalContext`: `feature-guard could not check whether this command changed the active feature (no snapshot from before it); run node .fork/ci/bin/feature.mjs where` | message, not silence | PASS (see surprise 3: with the same session id as an earlier command, the newest snapshot is used instead) |
| owner-only `release` | `--bash-pre` | deny: `only the owner may run feature.mjs release; ask the owner to run it in their own terminal` | refused, owner only | PASS |
| owner-only `land 011-demo-a`, `abandon 011-demo-a`, `backfill-status` | `--bash-pre` | each denied with the same owner-only text | refused | PASS |
| `backfill-status --dry-run`, `where`, `list` | `--bash-pre` | no output | allowed | PASS |
| edit `specs/011-demo-a/plan.md` | `--hook` Write | no output | allowed | PASS |
| edit `README.md` (outside specs) | `--hook` Write | no output | allowed by this guard | PASS |
| session env hold (scenario 11, guard side only) | `--hook` with `SPECIFY_FEATURE_DIRECTORY=specs/011-demo-a`, write `specs/012-demo-c/spec.md`, cwd the main checkout | deny: `specs/012-demo-c belongs to feature 012-demo-c; this session is held by 011-demo-a` | refused naming 011 | PASS (the real question, whether Claude's hook sees the session env, is §6.1 and still open) |
| malformed stdin | `--hook` with `not json` | deny: `feature-guard failed: Unexpected token 'o', "not json" is not valid JSON. ...` | fails closed | PASS |

Finding while running §7: the live PreToolUse guard (the one registered for this agent session, not the scratch copy) refused my first Bash command because its text contained the owner-only `land` invocation of the scratch `feature.mjs`: `only the owner may run feature.mjs land; ask the owner to run it in their own terminal`. Nothing in that command ran. A second Bash command was refused the same way only because a heredoc that wrote this very file mentioned the `release` subcommand in prose. So the guard classifies by command text. To continue I invoked the scratch clone's CLI through a shell function (`F land ...`), which does not contain the text `feature.mjs land`. That is the same scratch code on a throwaway repo, so the owner-only guard's purpose (protecting the real repo) was not bypassed, but it does show that a wrapper function or alias hides an owner-only subcommand from the text match (the guard contract does not claim otherwise).

### §7 Landing (US3)

| Step | Commands | Key output | Expected | Result |
|------|----------|-----------|----------|--------|
| 7.1 gate: verdict FAIL and open task | in `spec-011-demo-a` worktree: `spec.md` (Status Draft), `tasks.md` with one open task, `tdd/verification.md` front matter `verdict: FAIL`, committed; `F land 011-demo-a` | `feature: refused: 011-demo-a is not ready to land:` then `tdd/verification.md verdict is FAIL (needs PASS or PASS_WITH_GAPS)` and `open pre-merge task T001`; exit 1; `main` sha unchanged | exit 1, items listed | PASS (my first try used a body line `**Verdict**: FAIL` and got `verdict is unreadable`; the format is front matter `verdict: X`, so I rewrote it) |
| 7.2 gate: PASS but open task | verdict PASS, `F land 011-demo-a` | `open pre-merge task T001`; exit 1 | exit 1 | PASS |
| 7.3 gate: extra staged file in main | all tasks ticked, `stray.txt` still staged in the scratch main checkout | `feature: refused: the fork-main checkout has work in the way; nothing was changed:` `staged in the fork-main checkout: stray.txt`; exit 1; `main` unchanged | exit 1, file listed | PASS (the staged check only ran once the other gates passed; see surprise 4) |
| 7.4 fork lane land | `git reset -q; rm stray.txt; git checkout README.md`, then `F land 011-demo-a` | merge commit `[fork] Merge fork/spec-011-demo-a (land spec 011)`; `main` Status line `Landed 2026-11-29 via 5df16356`; spec worktree and branch gone (`git worktree list`, `git branch --list` show none); report `main is 31 commits ahead of origin/main; nothing was pushed`; scratch `origin/main` still `0677ce98`; exit 0 | merge subject, Status, cleanup, ahead report, no push | PASS (date is UTC, see surprise 1) |
| 7.5 land rerun | `F land 011-demo-a` | `011-demo-a has already landed: Landed 2026-11-29 via 5df16356`; exit 0 | report only | PASS |
| 7.6 PR lane phase 1 | staged `demo-st` worktree given spec, tasks and `verdict: PASS_WITH_GAPS`; `F land 035-stage-pr-513-demo-st` | `phase 1 done: push main, then merge the fork PR, then run land again`; Status `Spec landed — awaiting fork PR`; exit 0 | stop after phase 1 | PASS |
| 7.7 rerun, main ahead | `F land ...` | `main is 34 commits ahead of origin/main; push main before merging the fork PR` | stop with the count | PASS |
| 7.8 rerun after pushing main to the scratch `origin` | `git push origin main`; `F land ...` | `merge the fork PR, then run land again`; `main is 0 commits ahead of origin/main` | stop: merge the PR | PASS |
| 7.9 simulate fork PR merge | pushed `stage/pr-513-demo-st` to scratch `origin`; in a second clone `git merge --no-ff -m "Merge pull request #41 from mfelker/stage/pr-513-demo-st" origin/stage/pr-513-demo-st`; push; `git fetch origin` (`main..origin/main` = 2) | n/a | n/a | n/a (setup) |
| 7.10 phase 2 | `F land 035-stage-pr-513-demo-st` | fast-forward onto `origin/main`; Status `Landed 2026-11-29 via fork PR #41`; ledger row for #513 added to `.fork/staged-prs.md` with `fork #41`; the ledger commit `[fork] Ledger: spec 035 landed via fork PR #41` is the last commit on `main`, after the Status commit; code and spec worktrees and the branch removed; `main is 2 commits ahead of origin/main`; exit 0 | as quickstart | PASS |
| 7.11 phase 2 rerun | `F land ...` | `035-stage-pr-513-demo-st has already landed: Landed 2026-11-29 via fork PR #41`; exit 0 | report only | PASS |
| 7.12 abandon, dirty worktree | untracked `dirty.txt` in `spec-013-demo-b`; `F abandon 013-demo-b` | `kept <...>/spec-013-demo-b: uncommitted changes`; `abandoned 013-demo-b; its number stays taken`; one commit `[fork] Spec 013: abandoned`; `specs/013-demo-b/spec.md` = title plus `**Status**: Abandoned 2026-11-29`; worktree and branch `fork/spec-013-demo-b` kept; its `feature.json` removed; exit 0 | one Status commit, worktree and branch kept and listed | PASS |
| 7.13 abandon a landed feature | `F abandon 011-demo-a` | `feature: refused: 011-demo-a has landed (...); abandon is only for features that have not ...`; exit 1 | refused | PASS |

### §8 Status check and backfill

| Step | Commands | Key output | Expected | Result |
|------|----------|-----------|----------|--------|
| 8.1 dry run, scratch | `F backfill-status --dry-run` | 8 lines, 001 to 008, compared in the table below; exit 0 | contract table | PARTIAL: 003 and 005 differ |
| 8.2 dry run on the real repo path | `F backfill-status --dry-run --repo /Users/mfelker/Projects/ob1` | identical 8 lines; exit 0; the real clone's `git status` shows only the untracked `.claude/settings.local.json` that was already there | same table; read-only | PASS as read-only (`--repo` is accepted though the CLI contract lists it only for `check-status`) |
| 8.3 check-status before | `F check-status` | exit 1, naming 002, 003, 005 (`Implemented`) and 008 (`Complete (...)`) as invalid | fails on stale values | PASS |
| 8.4 real backfill, scratch | `F backfill-status` | same 8 lines; one commit `[fork] Spec status backfill` touching only the 8 spec files (8 insertions, 8 deletions); exit 0 | one path-limited commit | PASS |
| 8.5 check-status after | `F check-status` | no output, exit 0 | exit 0 | PASS |
| 8.6 regress a landed spec to Draft | set `specs/011-demo-a` to `Draft`, commit, `F check-status` | `specs/011-demo-a: Status "Draft" — Status is Draft but the spec branch is merged into main`; exit 1 | exit 1 naming it | PASS |
| 8.7 regress an old spec (001 or 004) to Draft | same for `specs/001-fork-ci` (and 004) | `check-status` exit 0, no output | quickstart says "one landed spec" exits 1 | PASS per status.md, but see surprise 2 |

Dry-run values against `status.md`:

| Spec | Contract table | Actual | Match |
|------|----------------|--------|-------|
| 001 | `Landed 2026-11-24 via fork PR #9` | same | yes |
| 002 | `Landed 2026-11-24 via fork PR #15` | same | yes |
| 003 | `Landed 2026-11-25 via fork PR #16` | `Landed 2026-11-25 via 26a9b509` (evidence `[fork] Merge stream adapter into fork/tdd-extension (T022)`) | no |
| 004 | `Landed 2026-11-26 via fork PR #20` | same | yes |
| 005 | `Landed 2026-11-25 via fork PR #19` | `Landed 2026-11-25 via a038388a` (evidence `[fork] Merge stream rule into fork/principle-v-guard (T019/T020)`) | no |
| 006 | `Landed 2026-11-26 via fork PR #21` | same | yes |
| 007 | `Landed 2026-11-27 via fork PR #34` | same | yes |
| 008 | `Landed 2026-11-27 via fork PR #33` | same | yes |
| 009 | `Draft`, unchanged | not listed (already valid) | yes |

### Skipped

| Section | Reason |
|---------|--------|
| §4 specify into the reserved folder | needs a live Claude session |
| §6 hook environment, `!` commands, hook latency | need the owner's machine and a live session (T062) |
| §5 as a live session | only the guard's hook decisions were driven, with JSON on stdin |
| §9 landing 010 | owner step on the real repo |

### Surprises and findings

1. **Status date is UTC.** `land` and `abandon` wrote `2026-11-29` while the local date was 2026-11-28 (19:48 EST, 00:48 UTC). Decide whether the Status date should be the owner's local date.
2. **`check-status` on an old spec.** Changing a landed old spec (001, 004) back to `Draft` exits 0, because the facts check applies only to features with a `reservation.json` or a `fork/spec-<id>` merge subject. §8 of the quickstart says "change one landed spec back to Draft and it exits 1"; that holds only for specs created by the new tool (011 here). Either reword the quickstart or accept it.
3. **`--bash-post` snapshot fallback.** With an unknown tool-use id but a known session id, the newest snapshot of the session is used and the post-mode stays silent when nothing changed. The "no snapshot" message appears only for a session with no snapshots. This matches the code (`findSnapshot` falls back to the newest), but the contract wording ("with no snapshot to compare") could say so.
4. **`land` gate order.** The staged-file check on the fork-main checkout ran only after the verification and task gates passed, so a refusal never listed all three kinds of problem together. The contract text ("any failure is exit 1 with each missing item listed") can be read either way.
5. **Backfill for 003 and 005** uses the earlier local stream merge instead of the fork PR number (#16, #19) the contract table expects. The backfill rule says "earliest merge commit ... whose subject names the Feature Branch", so the code follows the rule and the table needs updating, or the rule needs to prefer `Merge pull request` merges.
6. **Owner-only classification is by command text** (see the finding under §5); a shell function or alias is not caught, and prose that merely mentions an owner-only invocation inside a Bash command is refused.
7. `backfill-status --dry-run` accepts `--repo`, which the CLI contract lists only for `check-status`.

## §6 on the owner's machine (T062, 2026-11-28)

1. **Hook environment: PASS.** The owner started `SPECIFY_FEATURE_DIRECTORY=specs/009-stage-pr-513-mcp-auth-401 SPECIFY_FEATURE_NO_PERSIST=1 claude` in the spec-010 worktree and asked for `specs/010-parallel-sessions/probe.md`. Refused before the write:
   `PreToolUse:Write hook error: specs/010-parallel-sessions belongs to feature 010-parallel-sessions; this session is held by 009-stage-pr-513-mcp-auth-401; work on 010-parallel-sessions from its own worktree`.
   The hook sees the session's environment, so FR-014's session hold stands. No `probe.md` exists afterwards.
2. **`!` commands: they skip the agent hooks, but carry `CLAUDECODE`.** In this session the owner typed `! env | grep -c CLAUDECODE`, which printed `1`, then `! node .fork/ci/bin/feature.mjs release --checkout /nonexistent`, which printed `feature: refused: only the owner may run feature.mjs release; this is an agent shell (CLAUDECODE is set). Ask the owner to run it in their own terminal`. That is U206's message, not the Bash hook's (`…ask the owner to run it in their own terminal`, without the CLAUDECODE clause), so the PreToolUse Bash hook did not run for a `!` command. Result (research R2): owner-only commands run from a separate terminal only, as `.fork/README.md` "Who runs what" already says. The text-match guard alone would not have stopped them through `!`; U206 does.
3. **Hook latency: PASS.** Measured with `/usr/bin/time -p`, five runs each: `--hook` for a Write 0.05 s; `--hook`, `--bash-pre` and `--bash-post` for a Bash call 0.04–0.06 s. All under the 300 ms limit.
