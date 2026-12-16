# Cycle Log: Safe parallel sessions (one feature per worktree)

Append only. Newest last. Every entry's `red` block is the evidence that the test existed and failed before the implementation.

## Baseline

- suite: `node .fork/ci/bin/tdd.mjs suite` -> tests=202 pass=202 fail=0 (node-plain `.fork/ci`: pass; sql: sql-unverified, advisory, no `tests/verify.sql`)
- commit: `57a5471a`
- recorded: cycle 0, before any change

## Outer loop opened: A1 (US1)

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A1 new --lane fork reserves 011, creates the spec worktree with its active feature, and prints the start line` (new, `{ todo: true }` so the recorded red does not fail the suite; flipped to a plain test in the commit that makes it pass)
- red: `node --test .fork/ci/test/feature-cli.acceptance.test.mjs`
  -> `AssertionError [ERR_ASSERTION]: … Error: Cannot find module '…/.fork/ci/bin/feature.mjs'` / `actual: 1, expected: 0` (`# TODO`)
- green: not yet; closes after the US1 units (U1–U68, U153–U164) are done
- commit: (this commit)

## Cycle: U1 accepts the kebab-case name foo-bar

- test: `.fork/ci/test/feature-model.test.mjs::U1 accepts the kebab-case name foo-bar` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U1 accepts the kebab-case name foo-bar"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:` `actual: undefined, expected: null` (stub `checkName` with an empty body)
- green: `.fork/ci/lib/feature-model.mjs` `checkName` returns `null` (fake it; U2 forces the rule). Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=204 pass=203 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U2 rejects a name that is not kebab-case

- test: `.fork/ci/test/feature-model.test.mjs::U2 rejects a name that is not kebab-case (uppercase, underscore, edge or doubled hyphen, empty)` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U2 rejects a name that is not kebab-case (uppercase, underscore, edge or doubled hyphen, empty)"`
  -> `AssertionError [ERR_ASSERTION]: "Foo-bar" must be rejected`
- green: `checkName` tests `/^[a-z0-9]+(-[a-z0-9]+)*$/` and returns a reason naming kebab-case. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=205 pass=204 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U3 accepts a 40-character name

- test: `.fork/ci/test/feature-model.test.mjs::U3 accepts a 40-character name` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U3 accepts a 40-character name"`
  -> passed on first run (no limit exists yet). Deliberate mutant `if (name.length >= 40) return "too long"` -> `actual: 'too long'` (1 failed); mutant removed, file restored exactly (`git diff` empty), test passes again
- green: no implementation change (the accept side of the boundary already holds; U4 adds the limit). Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=206 pass=205 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U4 rejects a 41-character name

- test: `.fork/ci/test/feature-model.test.mjs::U4 rejects a 41-character name` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U4 rejects a 41-character name"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /40 characters/. Input: ''`
- green: `checkName` rejects names longer than `MAX_NAME = 40`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=207 pass=206 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U5 derives id NNN-name for the fork and upstream lanes

- test: `.fork/ci/test/feature-model.test.mjs::U5 derives id 011-foo-bar for the fork and upstream lanes` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U5 derives id 011-foo-bar for the fork and upstream lanes"`
  -> `actual: undefined, expected: '011-foo-bar'` (stub `featureId`)
- green: `featureId` returns `${number}-${name}`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=208 pass=207 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U6 derives the staged id NNN-stage-pr-N-name

- test: `.fork/ci/test/feature-model.test.mjs::U6 derives id 011-stage-pr-600-foo-bar for the staged lane` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U6 derives id 011-stage-pr-600-foo-bar for the staged lane"`
  -> `actual: '011-foo-bar'` vs `expected '011-stage-pr-600-foo-bar'`
- green: `featureId` adds `stage-pr-${pr}-` for the staged lane. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=209 pass=208 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U7 derives spec branch fork/spec-<id>

- test: `.fork/ci/test/feature-model.test.mjs::U7 derives spec branch fork/spec-<id>` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U7 derives spec branch fork/spec-<id>"`
  -> `actual: undefined, expected: 'fork/spec-011-foo-bar'` (stub `specBranch`)
- green: `specBranch` returns `fork/spec-${featureId(feature)}`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=210 pass=209 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U8 derives code branch = spec branch for the fork lane

- test: `.fork/ci/test/feature-model.test.mjs::U8 derives code branch = spec branch for the fork lane` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U8 derives code branch = spec branch for the fork lane"`
  -> `actual: undefined, expected: 'fork/spec-011-foo-bar'` (stub `codeBranch`)
- green: `codeBranch` returns `specBranch(feature)` (fake it for the other lanes; U9, U10 force them). Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=211 pass=210 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U9 derives code branch contrib/mfelker/<name> for the upstream lane

- test: `.fork/ci/test/feature-model.test.mjs::U9 derives code branch contrib/mfelker/<name> for the upstream lane` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U9 derives code branch contrib/mfelker/<name> for the upstream lane"`
  -> `actual: 'fork/spec-011-foo-bar', expected: 'contrib/mfelker/foo-bar'`
- green: `codeBranch` returns `contrib/mfelker/${name}` for the upstream lane. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=212 pass=211 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U10 derives code branch stage/pr-<N>-<name> for the staged lane

- test: `.fork/ci/test/feature-model.test.mjs::U10 derives code branch stage/pr-<N>-<name> for the staged lane` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U10 derives code branch stage/pr-<N>-<name> for the staged lane"`
  -> `actual: 'fork/spec-011-stage-pr-600-foo-bar', expected: 'stage/pr-600-foo-bar'`
- green: `codeBranch` returns `stage/pr-${pr}-${name}` for the staged lane. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=213 pass=212 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U11 derives spec worktree <repo>/.worktrees/spec-<id>

- test: `.fork/ci/test/feature-model.test.mjs::U11 derives spec worktree <repo>/.worktrees/spec-<id>` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U11 derives spec worktree <repo>/.worktrees/spec-<id>"`
  -> `actual: undefined, expected: '/home/owner/ob1/.worktrees/spec-011-foo-bar'` (stub `specWorktree`)
- green: `specWorktree` returns `${repo}/.worktrees/spec-${featureId(feature)}`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=214 pass=213 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U12 derives code worktree contrib-<name> for the upstream lane

- test: `.fork/ci/test/feature-model.test.mjs::U12 derives code worktree <repo>/.worktrees/contrib-<name> for the upstream lane` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U12 derives code worktree <repo>/.worktrees/contrib-<name> for the upstream lane"`
  -> `actual: undefined, expected: '/home/owner/ob1/.worktrees/contrib-foo-bar'` (stub `codeWorktree`)
- green: `codeWorktree` returns `${repo}/.worktrees/contrib-${name}` (fake it; U13, U14 force the other lanes). Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=215 pass=214 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U13 derives code worktree stage-pr-<N>-<name> for the staged lane

- test: `.fork/ci/test/feature-model.test.mjs::U13 derives code worktree <repo>/.worktrees/stage-pr-<N>-<name> for the staged lane` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U13 derives code worktree <repo>/.worktrees/stage-pr-<N>-<name> for the staged lane"`
  -> `actual: '/home/owner/ob1/.worktrees/contrib-foo-bar', expected: '/home/owner/ob1/.worktrees/stage-pr-600-foo-bar'`
- green: `codeWorktree` returns `stage-pr-${pr}-${name}` for the staged lane. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=216 pass=215 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U14 derives no code worktree for the fork lane

- test: `.fork/ci/test/feature-model.test.mjs::U14 derives no code worktree for the fork lane` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U14 derives no code worktree for the fork lane"`
  -> `actual: '/home/owner/ob1/.worktrees/contrib-foo-bar', expected: null`
- green: `codeWorktree` returns `null` for the fork lane. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=217 pass=216 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U15 next number is the highest NNN + 1, zero-padded

- test: `.fork/ci/test/feature-model.test.mjs::U15 next number is the highest NNN + 1, zero-padded to 3 digits` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U15 next number is the highest NNN + 1, zero-padded to 3 digits"`
  -> `actual: undefined, expected: '011'` (stub `nextNumber`)
- green: `nextNumber` takes the max of each name's first 3 characters as a number, + 1, padded to 3. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=218 pass=217 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U16 next number is 001 when there are no spec folders

- test: `.fork/ci/test/feature-model.test.mjs::U16 next number is 001 when there are no spec folders` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U16 next number is 001 when there are no spec folders"`
  -> `actual: '-Infinity', expected: '001'`
- green: `nextNumber` seeds the max with 0. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=219 pass=218 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U17 next-number scan ignores entries without a 3-digit prefix

- test: `.fork/ci/test/feature-model.test.mjs::U17 next-number scan ignores entries without a 3-digit prefix` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U17 next-number scan ignores entries without a 3-digit prefix"`
  -> `actual: 'NaN', expected: '005'`
- green: `nextNumber` keeps only names matching `/^\d{3}-/`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=220 pass=219 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U18 rejects an unknown lane

- test: `.fork/ci/test/feature-model.test.mjs::U18 rejects an unknown lane` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U18 rejects an unknown lane"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /lane "feature" is not one of fork, upstream, staged/. Input: ''` (stub `checkLane`)
- green: `checkLane` rejects a lane outside `LANES`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=221 pass=220 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U19 rejects the staged lane without a PR number

- test: `.fork/ci/test/feature-model.test.mjs::U19 rejects the staged lane without a PR number` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U19 rejects the staged lane without a PR number"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /staged lane needs --pr/. Input: ''`
- green: `checkLane` returns "the staged lane needs --pr <N>" when `pr` is undefined. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=222 pass=221 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U20 rejects a PR number for the fork or upstream lane

- test: `.fork/ci/test/feature-model.test.mjs::U20 rejects a PR number for the fork or upstream lane` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U20 rejects a PR number for the fork or upstream lane"`
  -> `AssertionError [ERR_ASSERTION]: fork` (no reason returned for `checkLane('fork', 5)`)
- green: `checkLane` returns "--pr is only for the staged lane" for a pr on another lane. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=223 pass=222 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U21 rejects a PR number that is not a positive integer

- test: `.fork/ci/test/feature-model.test.mjs::U21 rejects a PR number that is not a positive integer` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U21 rejects a PR number that is not a positive integer"`
  -> `AssertionError [ERR_ASSERTION]: 0` (no reason returned for `checkLane('staged', '0')`)
- green: `checkLane` requires the staged PR to match `/^[1-9]\d*$/`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=224 pass=223 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U22 parses Status Draft

- test: `.fork/ci/test/feature-model.test.mjs::U22 parses Status Draft` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U22 parses Status Draft"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:` `actual: undefined` (stub `parseStatus`)
- green: `parseStatus('Draft')` returns `{ kind: 'draft' }`, else `null`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=225 pass=224 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U23 parses Status Spec landed — awaiting fork PR

- test: `.fork/ci/test/feature-model.test.mjs::U23 parses Status Spec landed — awaiting fork PR` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U23 parses Status Spec landed — awaiting fork PR"`
  -> `actual: null` (expected `{ kind: 'spec-landed' }`)
- green: `parseStatus` recognizes the exact em-dash text. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=226 pass=225 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U24 parses Status Landed <date> via <sha>

- test: `.fork/ci/test/feature-model.test.mjs::U24 parses Status Landed <date> via <sha>` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U24 parses Status Landed <date> via <sha>"`
  -> `actual: null` (expected `{ kind: 'landed', date: '2026-11-24', sha: 'abc1234' }`)
- green: `parseStatus` matches `/^Landed (\d{4}-\d{2}-\d{2}) via ([0-9a-f]+)$/` (SHA length and date validity left to U30-U34). Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=227 pass=226 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U25 parses Status Landed <date> via fork PR #N

- test: `.fork/ci/test/feature-model.test.mjs::U25 parses Status Landed <date> via fork PR #N` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U25 parses Status Landed <date> via fork PR #N"`
  -> `actual: null` (expected `{ kind: 'landed', date: '2026-11-24', pr: 9 }`)
- green: `parseStatus` matches `Landed <date> via fork PR #<N>`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=228 pass=227 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U26 parses Status Abandoned <date>

- test: `.fork/ci/test/feature-model.test.mjs::U26 parses Status Abandoned <date>` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U26 parses Status Abandoned <date>"`
  -> `actual: null` (expected `{ kind: 'abandoned', date: '2027-01-10' }`)
- green: `parseStatus` matches `Abandoned <date>`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=229 pass=228 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U27 rejects the legacy Status values Implemented and Complete

- test: `.fork/ci/test/feature-model.test.mjs::U27 rejects the legacy Status values Implemented and Complete (…)` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U27 rejects the legacy Status values Implemented and Complete (…)"`
  -> passed on first run (the exact-match parser already rejects them). Deliberate mutant: unmatched text returns `{ kind: 'other', text }` instead of `null` -> `actual: [Object]` (1 failed); restored exactly, passes again
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=230 pass=229 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U28 rejects a valid Status value followed by trailing text

- test: `.fork/ci/test/feature-model.test.mjs::U28 rejects a valid Status value followed by trailing text` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U28 rejects a valid Status value followed by trailing text"`
  -> passed on first run (anchored patterns). Deliberate mutant `text.startsWith('Draft')` for Draft -> `actual: [Object]` (1 failed); restored exactly, passes again
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=231 pass=230 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U29 rejects Spec landed written with a hyphen instead of the em dash

- test: `.fork/ci/test/feature-model.test.mjs::U29 rejects Spec landed written with a hyphen instead of the em dash` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U29 rejects Spec landed written with a hyphen instead of the em dash"`
  -> passed on first run (exact em-dash match). Deliberate mutant normalizing `" - "` to `" — "` before the comparison -> `actual: [Object]` (1 failed); restored exactly, passes again
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=232 pass=231 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U30 accepts a 7-hex-digit SHA in Landed … via

- test: `.fork/ci/test/feature-model.test.mjs::U30 accepts a 7-hex-digit SHA in Landed … via` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U30 accepts a 7-hex-digit SHA in Landed … via"`
  -> passed on first run (no length bound yet). Deliberate mutant `via ([0-9a-f]{8,})$` -> `actual: undefined` (1 failed); restored exactly, passes again
- green: no implementation change (U31 adds the lower bound). Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=233 pass=232 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U31 rejects a 6-hex-digit SHA

- test: `.fork/ci/test/feature-model.test.mjs::U31 rejects a 6-hex-digit SHA` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U31 rejects a 6-hex-digit SHA"`
  -> `actual: [Object]` (expected `null`)
- green: the Landed-via-SHA pattern requires `[0-9a-f]{7,}`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=234 pass=233 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U32 accepts a 40-hex-digit SHA

- test: `.fork/ci/test/feature-model.test.mjs::U32 accepts a 40-hex-digit SHA` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U32 accepts a 40-hex-digit SHA"`
  -> passed on first run (no upper bound yet). Deliberate mutant `{7,39}` -> `actual: undefined` (1 failed); restored exactly, passes again
- green: no implementation change (U33 adds the upper bound). Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=235 pass=234 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U33 rejects a 41-hex-digit SHA

- test: `.fork/ci/test/feature-model.test.mjs::U33 rejects a 41-hex-digit SHA` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U33 rejects a 41-hex-digit SHA"`
  -> `actual: [Object]` (expected `null`)
- green: the Landed-via-SHA pattern requires `[0-9a-f]{7,40}`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=236 pass=235 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U34 rejects an invalid date in a Status value

- test: `.fork/ci/test/feature-model.test.mjs::U34 rejects an invalid date in a Status value` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U34 rejects an invalid date in a Status value"`
  -> `actual: [Object]` for `Landed 2026-13-01 via fork PR #9` (expected `null`)
- green: `parseStatus` checks each date is a real calendar date (`isDate`, UTC round trip). Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=237 pass=236 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U35 format then parse round-trips each Status kind

- test: `.fork/ci/test/feature-model.test.mjs::U35 formatting then parsing returns the same value for each of the four kinds` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-model.test.mjs "U35 formatting then parsing returns the same value for each of the four kinds"`
  -> `actual: null` (stub `formatStatus` returns undefined; first sample `{ kind: 'draft' }`)
- green: `formatStatus` writes each kind's text. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=238 pass=237 fail=0
- refactor: none needed
- note: sampled round trip at five values; the profile has no property-based tool (`property: null`)
- tasks ticked: T005, T008
- commit: (this commit)

## Cycle: U36 finds the fork-main checkout from a linked worktree

- test: `.fork/ci/test/feature-git.test.mjs::U36 finds the fork-main checkout from a linked worktree` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-git.test.mjs "U36 finds the fork-main checkout from a linked worktree"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:` `actual: undefined` (stub `mainCheckout`)
- green: `mainCheckout` reads `git worktree list --porcelain` and returns the worktree whose branch is `refs/heads/main`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=239 pass=238 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U37 reports an error when no worktree has main checked out

- test: `.fork/ci/test/feature-git.test.mjs::U37 reports an error when no worktree has main checked out` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-git.test.mjs "U37 reports an error when no worktree has main checked out"`
  -> `AssertionError [ERR_ASSERTION]: Missing expected exception.`
- green: `mainCheckout` throws "no worktree has main checked out" after the scan. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=240 pass=239 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U38 reports a merge in progress

- test: `.fork/ci/test/feature-git.test.mjs::U38 reports a merge in progress` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-git.test.mjs "U38 reports a merge in progress"`
  -> `actual: undefined, expected: 'merge'` (stub `operationInProgress`)
- green: `operationInProgress` returns `merge` when `MERGE_HEAD` exists in the checkout's git dir. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=241 pass=240 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U39 reports a rebase in progress

- test: `.fork/ci/test/feature-git.test.mjs::U39 reports a rebase in progress` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-git.test.mjs "U39 reports a rebase in progress"`
  -> `actual: null, expected: 'rebase'`
- green: `operationInProgress` returns `rebase` for `rebase-merge/` or `rebase-apply/`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=242 pass=241 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U40 reports a cherry-pick in progress

- test: `.fork/ci/test/feature-git.test.mjs::U40 reports a cherry-pick in progress` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-git.test.mjs "U40 reports a cherry-pick in progress"`
  -> `actual: null, expected: 'cherry-pick'`
- green: `operationInProgress` returns `cherry-pick` for `CHERRY_PICK_HEAD`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=243 pass=242 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U41 acquires the clone-wide lock when it is free

- test: `.fork/ci/test/feature-git.test.mjs::U41 acquires the clone-wide lock when it is free` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-git.test.mjs "U41 acquires the clone-wide lock when it is free"`
  -> `actual: 'undefined', expected: 'function'` (stub `acquireLock`)
- green: `acquireLock` creates `<git-common-dir>/fork-feature/lock/` with `mkdirSync` (atomic) and writes `owner.json` {pid, host, started}; returns a release function. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=244 pass=243 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U42 a second acquire times out naming the lock holder

- test: `.fork/ci/test/feature-git.test.mjs::U42 a second acquire while the lock is held times out with the holder pid and start time` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-git.test.mjs "U42 a second acquire while the lock is held times out with the holder pid and start time"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /lock is held by pid 53410 since …/. Input: "Error: EEXIST: file already exists, mkdir '…/.git/fork-feature/lock'"`
- green: `acquireLock` retries every 100 ms until `timeoutMs`, then throws "lock is held by pid <pid> since <started>". Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=245 pass=244 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U43 after a release, the next acquire succeeds

- test: `.fork/ci/test/feature-git.test.mjs::U43 after a release, the next acquire succeeds` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-git.test.mjs "U43 after a release, the next acquire succeeds"`
  -> passed on first run (U41's release already removes the lock). Deliberate mutant `return () => {};` -> `Error: lock is held by pid … since …` (1 failed); restored exactly, passes again
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=246 pass=245 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U44 a lock older than 10 minutes with a dead pid is reported stale, not removed

- test: `.fork/ci/test/feature-git.test.mjs::U44 a lock older than 10 minutes whose pid is gone is reported stale and not removed` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-git.test.mjs "U44 a lock older than 10 minutes whose pid is gone is reported stale and not removed"`
  -> `actual: undefined, expected: true` (stub `lockIsStale`)
- green: `lockIsStale` reads `owner.json` and returns age > 10 min and pid not alive (clock and pid check injectable); nothing is removed. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=247 pass=246 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U45 a lock exactly 10 minutes old is not reported stale

- test: `.fork/ci/test/feature-git.test.mjs::U45 a lock younger than 10 minutes whose pid is gone is not reported stale` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-git.test.mjs "U45 a lock younger than 10 minutes whose pid is gone is not reported stale"`
  -> passed on first run (U44 already uses a strict `>`). Deliberate boundary mutant `>=` -> `actual: true` (1 failed); restored exactly, passes again
- green: no implementation change; U44 and U45 together pin the 10-minute boundary. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=248 pass=247 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U46 a path-limited commit contains exactly the named paths

- test: `.fork/ci/test/feature-git.test.mjs::U46 a path-limited commit contains exactly the named paths` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-git.test.mjs "U46 a path-limited commit contains exactly the named paths"`
  -> `actual: '', expected: 'specs/011-x/reservation.json'` (stub `commitPaths` made no commit)
- green: `commitPaths` runs `git add -- <paths>` then `git commit --only -m <msg> -- <paths>` and returns the new HEAD. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=249 pass=248 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U47 a path-limited commit leaves an unrelated staged change staged

- test: `.fork/ci/test/feature-git.test.mjs::U47 a path-limited commit leaves an unrelated staged change staged` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-git.test.mjs "U47 a path-limited commit leaves an unrelated staged change staged"`
  -> passed on first run (`--only` from U46). Deliberate mutant `git commit -q -m <msg>` without `--only` and pathspecs -> `actual: ''` (other.txt committed; 1 failed); restored exactly, passes again
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=250 pass=249 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U48 a path-limited commit leaves an unrelated unstaged edit in place

- test: `.fork/ci/test/feature-git.test.mjs::U48 a path-limited commit leaves an unrelated unstaged edit in place` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-git.test.mjs "U48 a path-limited commit leaves an unrelated unstaged edit in place"`
  -> passed on first run (only the named paths are added). Deliberate mutant `git add -A` -> `actual: 'M  README.md'` (edit staged; 1 failed); restored exactly, passes again
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=251 pass=250 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U49 lists merge subjects reachable from HEAD, including off the first-parent line

- test: `.fork/ci/test/feature-git.test.mjs::U49 lists merge subjects reachable from HEAD, including merges off the first-parent line` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-git.test.mjs "U49 lists merge subjects reachable from HEAD, including merges off the first-parent line"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:` `+ []` (stub returning `[]`)
- green: `mergeSubjects` runs `git log --merges --format=%s <ref>` (no `--first-parent`). Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=252 pass=251 fail=0
- refactor: none needed
- note: the first run with an empty stub body gave `TypeError: Cannot read properties of undefined (reading 'sort')`, not a valid red; the stub was changed to return `[]` and rerun for the assertion red above
- commit: (this commit)

## Cycle: U50 counts commits main has that origin/main lacks

- test: `.fork/ci/test/feature-git.test.mjs::U50 counts commits main has that origin/main lacks` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-git.test.mjs "U50 counts commits main has that origin/main lacks"`
  -> `actual: undefined, expected: 2` (stub `countAhead`)
- green: `countAhead(dir, a, b)` returns `git rev-list --count b..a`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=253 pass=252 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U51 counts commits origin/main has that main lacks

- test: `.fork/ci/test/feature-git.test.mjs::U51 counts commits origin/main has that main lacks` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-git.test.mjs "U51 counts commits origin/main has that main lacks"`
  -> passed on first run (same `countAhead` as U50, reversed arguments). Deliberate mutant swapping the range to `a..b` -> `actual: 0` (1 failed); restored exactly, passes again
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=254 pass=253 fail=0
- refactor: none needed
- tasks ticked: T006, T009
- commit: (this commit)

## Cycle: U52 the holder is SPECIFY_FEATURE_DIRECTORY when set

- test: `.fork/ci/test/feature-state.test.mjs::U52 the holder is SPECIFY_FEATURE_DIRECTORY when set, even if feature.json names another feature` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-state.test.mjs "U52 the holder is SPECIFY_FEATURE_DIRECTORY when set, even if feature.json names another feature"`
  -> `actual: undefined, expected: 'specs/011-b'` (stub `holder`)
- green: `holder` returns `env.SPECIFY_FEATURE_DIRECTORY` when set. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=255 pass=254 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U53 the holder is feature.json feature_directory when the variable is unset

- test: `.fork/ci/test/feature-state.test.mjs::U53 the holder is feature.json feature_directory when the variable is unset` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-state.test.mjs "U53 the holder is feature.json feature_directory when the variable is unset"`
  -> `actual: undefined, expected: 'specs/009-a'`
- green: `holder` reads `.specify/feature.json` `feature_directory`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=256 pass=255 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U54 there is no holder when neither source is present

- test: `.fork/ci/test/feature-state.test.mjs::U54 there is no holder when neither the variable nor feature.json is present` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-state.test.mjs "U54 there is no holder when neither the variable nor feature.json is present"`
  -> `Error: ENOENT: no such file or directory, open '…/.specify/feature.json'` thrown by `holder` (the missing behavior, not test setup)
- green: `holder` returns `null` when `.specify/feature.json` does not exist. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=257 pass=256 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U55 an invalid feature.json is an error, never not held

- test: `.fork/ci/test/feature-state.test.mjs::U55 an unreadable or invalid feature.json is an error, never "not held"` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-state.test.mjs 'U55 an unreadable or invalid feature.json is an error, never "not held"'`
  -> `AssertionError [ERR_ASSERTION]: {not json` (the SyntaxError message did not match `/\.specify\/feature\.json is not valid/`)
- green: `holder` wraps a parse failure, and rejects a missing or non-string `feature_directory`, as "…feature.json is not valid…". Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=258 pass=257 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U56 writing then removing the active feature leaves the checkout unheld

- test: `.fork/ci/test/feature-state.test.mjs::U56 writing then removing the active feature leaves the checkout unheld` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-state.test.mjs "U56 writing then removing the active feature leaves the checkout unheld"`
  -> `actual: null, expected: 'specs/011-b'` (stub `setActive` wrote nothing)
- green: `setActive` writes `{ "feature_directory": … }` (creating `.specify/`), `clearActive` removes the file. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=259 pass=258 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U57 a reservation record round-trips

- test: `.fork/ci/test/feature-state.test.mjs::U57 a reservation record written then read returns the same fields` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-state.test.mjs "U57 a reservation record written then read returns the same fields"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:` (stub `readReservation` returned undefined)
- green: `writeReservation` writes `reservation.json` (pretty JSON), `readReservation` parses it. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=260 pass=259 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U58 a reservation record with a pr that does not match its lane is rejected

- test: `.fork/ci/test/feature-state.test.mjs::U58 a reservation record whose pr does not match its lane is rejected on read` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-state.test.mjs "U58 a reservation record whose pr does not match its lane is rejected on read"`
  -> `AssertionError [ERR_ASSERTION]: Missing expected exception.`
- green: `readReservation` validates lane and pr with `checkLane` (feature-model) and throws "reservation.json is not valid: …". Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=261 pass=260 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U59 a grant for this checkout, before its expiry, is valid

- test: `.fork/ci/test/feature-state.test.mjs::U59 a grant for this checkout, before its expiry, is valid` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-state.test.mjs "U59 a grant for this checkout, before its expiry, is valid"`
  -> `actual: undefined, expected: [Array]` (stub `validGrant`)
- green: `createGrant` writes `grants/<uuid>.json` {checkout, paths, tool, expires}; `validGrant` reads it (expiry and checkout checks left to U60-U62). Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=262 pass=261 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U60 a grant past its expiry is invalid

- test: `.fork/ci/test/feature-state.test.mjs::U60 a grant past its expiry is invalid` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-state.test.mjs "U60 a grant past its expiry is invalid"`
  -> `actual: [Object]` (expected `null` at expiry + 1 ms)
- green: `validGrant` returns `null` when `now` is past `expires`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=263 pass=262 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U61 a grant one second before its expiry is valid

- test: `.fork/ci/test/feature-state.test.mjs::U61 a grant one second before its expiry is valid` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-state.test.mjs "U61 a grant one second before its expiry is valid"`
  -> passed on first run (U60's strict comparison). Deliberate mutant expiring the grant 2 s early (`now > expires - 2000`) -> 1 failed; restored exactly, passes again
- green: no implementation change; U60 and U61 bracket the expiry. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=264 pass=263 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U62 a grant for another checkout is invalid

- test: `.fork/ci/test/feature-state.test.mjs::U62 a grant for another checkout is invalid` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-state.test.mjs "U62 a grant for another checkout is invalid"`
  -> `actual: [Object]` (expected `null` for checkout `/other`)
- green: `validGrant` also requires `grant.checkout === checkout`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=265 pass=264 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U63 a used grant is gone afterwards

- test: `.fork/ci/test/feature-state.test.mjs::U63 a used grant is gone afterwards (single-use)` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-state.test.mjs "U63 a used grant is gone afterwards (single-use)"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:` (grant still valid after the stub `consumeGrant`)
- green: `consumeGrant` deletes the grant file; `validGrant` returns `null` for a missing grant. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=266 pass=265 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U64 a snapshot is found by session_id and tool_use_id

- test: `.fork/ci/test/feature-state.test.mjs::U64 a snapshot is found by session_id and tool_use_id` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-state.test.mjs "U64 a snapshot is found by session_id and tool_use_id"`
  -> `actual: undefined, expected: 'specs/011-b'` (stub `findSnapshot`)
- green: `writeSnapshot` writes `snapshots/<session>/<tool_use_id>.json`; `findSnapshot` reads that file. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=267 pass=266 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U65 without a matching tool_use_id, the newest snapshot of the session is used

- test: `.fork/ci/test/feature-state.test.mjs::U65 with no matching tool_use_id, the newest snapshot of the same session is used` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-state.test.mjs "U65 with no matching tool_use_id, the newest snapshot of the same session is used"`
  -> `Error: ENOENT: no such file or directory, open '…/snapshots/s1/tu-unknown.json'` thrown by `findSnapshot` (the missing fallback)
- green: `findSnapshot` falls back to the newest `at` among the session's snapshots. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=268 pass=267 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U66 no snapshot is found for an unknown session

- test: `.fork/ci/test/feature-state.test.mjs::U66 no snapshot is found for an unknown session` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-state.test.mjs "U66 no snapshot is found for an unknown session"`
  -> `Error: ENOENT: no such file or directory, scandir '…/snapshots/other'` thrown by `findSnapshot`
- green: `findSnapshot` returns `null` when the session has no snapshot directory. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=269 pass=268 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U67 pruning removes snapshots older than 24 hours

- test: `.fork/ci/test/feature-state.test.mjs::U67 pruning removes snapshots older than 24 hours` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-state.test.mjs "U67 pruning removes snapshots older than 24 hours"`
  -> `actual: [Object]` (snapshot still found after the stub `pruneSnapshots`)
- green: `pruneSnapshots` deletes snapshots whose `at` is more than 24 h before `now`, and empty session directories. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=270 pass=269 fail=0
- refactor: none needed
- commit: (this commit)

## Cycle: U68 pruning keeps a snapshot exactly 24 hours old

- test: `.fork/ci/test/feature-state.test.mjs::U68 pruning keeps snapshots younger than 24 hours` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-state.test.mjs "U68 pruning keeps snapshots younger than 24 hours"`
  -> passed on first run (U67 uses a strict `>`). Deliberate boundary mutant `>=` -> `actual: undefined` (snapshot pruned; 1 failed); restored exactly, passes again
- green: no implementation change; U67 and U68 pin the 24-hour boundary. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=271 pass=270 fail=0
- refactor: none needed
- tasks ticked: T007, T010
- commit: (this commit)

## Outer loop opened: A2, A3, A4, A6, A7, A8, A9, A40 (US1)

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A2`, `A3`, `A4`, `A6`, `A7`, `A8`, `A9`, `A40` (new, each `{ todo: true }`). Fixtures: `forkRepo()` and `forkWithUpstream()` (a local bare `upstream` with `refs/pull/600/head` by another author), both committing the fork's `.worktrees/.gitignore` so `git status` comparisons match the real fork.
- red: `node --test .fork/ci/test/feature-cli.acceptance.test.mjs`
  -> all eight `# TODO`, each `AssertionError [ERR_ASSERTION]: … Error: Cannot find module '…/.fork/ci/bin/feature.mjs'` (`actual: 1, expected: 0`; for A8 and A9 the refusal-message match fails on the module-not-found stderr)
- green: not yet; each flips to a plain test in the commit that makes it pass
- commit: (this commit)

## Notes and deviations

- From the commit that opened A2–A40 on, `node .fork/ci/bin/tdd.mjs suite` prints `tests=? pass=? fail=?`. The adapter parses counts from the last 60 output lines (`lib/exec.mjs` `TAIL_LINES`), and node's diagnostics for the failing `todo` tests come after the summary, pushing it out of that window. The adapter still reports `node-plain .fork/ci: pass`, and `node --test .fork/ci/test/` shows `fail 0` (279 tests, 270 pass, 9 todo). This is a pre-existing limitation of spec 003's adapter, reported rather than fixed here (out of scope). From now on, cycle entries record both the adapter status and the `node --test` counts.

## Cycle: U153 an unknown subcommand exits 2 with usage

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U153 an unknown subcommand exits 2 with usage` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U153 an unknown subcommand exits 2 with usage"`
  -> `actual: 0, expected: 2` (stub `bin/feature.mjs` with no body)
- green: `lib/args.mjs` `parseFeatureArgs` rejects a subcommand outside `FEATURE_COMMANDS` with a `UsageError` carrying `FEATURE_USAGE`; `bin/feature.mjs` prints it and exits 2. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=280 pass=271 fail=0 todo=9
- refactor: none needed
- commit: (this commit)

## Cycle: U154 new without --lane exits 2 with usage

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U154 new without --lane exits 2 with usage` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U154 new without --lane exits 2 with usage"`
  -> `actual: 0, expected: 2`
- green: `FEATURE_COMMANDS.new` declares positional `name` and options `lane` (required) and `pr`; `parseFeatureArgs` parses them with `parseArgs` and throws "missing --lane". Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=281 pass=272 fail=0 todo=9
- refactor: none needed
- commit: (this commit)

## Cycle: U155 new --lane fork --pr 5 exits 2

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U155 new --lane fork --pr 5 exits 2` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U155 new --lane fork --pr 5 exits 2"`
  -> `actual: 0, expected: 2`
- green: `parseFeatureArgs` runs `checkLane(lane, pr)` for `new` and throws its reason as a `UsageError`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=282 pass=273 fail=0 todo=9
- refactor: none needed
- commit: (this commit)

## Cycle: U156 new --lane staged without --pr exits 2

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U156 new --lane staged without --pr exits 2` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U156 new --lane staged without --pr exits 2"`
  -> passed on first run (U155 already runs `checkLane` for every lane). Deliberate mutant skipping `checkLane` for `--lane staged` -> `actual: 0` (1 failed); restored exactly, passes again
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=283 pass=274 fail=0 todo=9
- refactor: none needed
- tasks ticked: T011, T017
- commit: (this commit)

## Cycle: U162 new writes the reserved folder into the new spec worktree feature.json

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U162 new writes the reserved folder into the new spec worktree's .specify/feature.json` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U162 new writes the reserved folder into the new spec worktree's .specify/feature.json"`
  -> `Error: ENOENT: no such file or directory, open '…/.worktrees/spec-011-foo-bar/.specify/feature.json'` (the stub CLI created nothing)
- green: `bin/feature.mjs` `newFeature`: under the clone-wide lock, the next number from `git ls-tree main specs/`, `reservation.json` written and committed path-limited in the fork-main checkout, then `git worktree add -b fork/spec-<id> .worktrees/spec-<id> main` and `setActive`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=284 pass=275 fail=0 todo=9
- refactor: none needed
- note: one step covers reservation, worktree and active feature, because the active feature cannot be written before both exist
- commit: (this commit)

## Cycle: A4 A6 A7 A40 close outer loop: concurrent numbering and untouched sessions

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A4 two new runs started together from different checkouts end with two different numbers`, `.fork/ci/test/feature-cli.acceptance.test.mjs::A6 new leaves another worktree's active feature, staged changes and files unchanged`, `.fork/ci/test/feature-cli.acceptance.test.mjs::A7 with unrelated staged and unstaged changes in the fork-main checkout, new adds one commit with only the reservation`, `.fork/ci/test/feature-cli.acceptance.test.mjs::A40 20 new runs started together on one clone produce 20 distinct numbers` (new)
- red: `node --test .fork/ci/test/feature-cli.acceptance.test.mjs`
  -> recorded when the outer loop opened (commit `9626fb44`): each `# TODO` with `Cannot find module '…/bin/feature.mjs'`
- green: made to pass by U162's `newFeature` (lock, path-limited reservation commit, worktree); flipped from `todo` to plain tests. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=284 pass=279 fail=0 todo=5
- refactor: none needed
- tasks ticked: T015
- commit: (this commit)

## Cycle: U163 new prints the reserved id, worktree paths and the start line

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U163 new prints the reserved id, every worktree path, and the start line` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U163 new prints the reserved id, every worktree path, and the start line"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /^reserved 011-foo-bar$/m. Input: ''`
- green: `newFeature` prints `reserved <id>`, `spec worktree: <path>`, then the start line `cd '<path>' && claude` on its own line. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=285 pass=280 fail=0 todo=5
- refactor: none needed
- note: the first green attempt put the start line after a label on the same line and still failed (`AssertionError: reserved 011-foo-bar`); moved the label to the line above
- commit: (this commit)

## Cycle: A1 close outer loop: new --lane fork end to end

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A1 new --lane fork reserves 011, creates the spec worktree with its active feature, and prints the start line` (new)
- red: `node --test .fork/ci/test/feature-cli.acceptance.test.mjs`
  -> recorded when the outer loop opened (commit `54985c27`): `# TODO` with `Cannot find module '…/bin/feature.mjs'`
- green: passes after U162 (reservation, worktree, active feature) and U163 (output); flipped from `todo` to a plain test. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=285 pass=281 fail=0 todo=4
- refactor: none needed
- tasks ticked: T012
- commit: (this commit)

## Cycle: U157 new refuses a name already used by a spec folder

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U157 new refuses a name already used by a spec folder, and reserves nothing` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U157 new refuses a name already used by a spec folder, and reserves nothing"`
  -> `actual: 0, expected: 1`
- green: `newFeature` refuses (new `Refusal`, printed `feature: refused: …`, exit 1) when a folder on main ends in `-<name>`, before taking the lock. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=286 pass=282 fail=0 todo=4
- refactor: none needed
- commit: (this commit)

## Cycle: U158 new refuses a name already used by a branch

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U158 new refuses a name already used by a branch` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U158 new refuses a name already used by a branch"`
  -> `actual: 0, expected: 1`
- green: `newFeature` refuses when a local branch ends in `/<name>` or `-<name>`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=287 pass=283 fail=0 todo=4
- refactor: none needed
- commit: (this commit)

## Cycle: U159 new refuses a name already used by a worktree

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U159 new refuses a name already used by a worktree` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U159 new refuses a name already used by a worktree"`
  -> `actual: 0, expected: 1`
- green: `newFeature` refuses when a worktree path ends in `-<name>`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=288 pass=284 fail=0 todo=4
- refactor: none needed
- commit: (this commit)

## Cycle: A8 new refuses while the fork-main checkout is mid-merge

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A8 with the fork-main checkout mid-merge, new exits 1, says why, and reserves nothing` (new)
- red: `node --test --test-name-pattern="^A8 " .fork/ci/test/feature-cli.acceptance.test.mjs`
  -> rerun before the change (todo): `The input did not match the regular expression /feature: refused: .*merge in progress/`; stderr was `fatal: cannot do a partial commit during a merge.` thrown from `commitPaths`, with `reservation.json` already written into the fork-main checkout
- green: `newFeature` checks `operationInProgress(main)` before anything else and refuses "… has a merge in progress …"; A8 flipped from `todo`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=288 pass=285 fail=0 todo=3
- refactor: none needed
- commit: (this commit)

## Cycle: A2 A9 new --lane upstream: sync check and code worktree

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A2 new --lane upstream also creates contrib/mfelker/<name> from upstream/main with no upstream tracking`, `.fork/ci/test/feature-cli.acceptance.test.mjs::A9 with upstream/main 3 commits ahead of main, new --lane upstream exits 1, reports 3 behind and the sync, and creates nothing` (new)
- red: `node --test --test-name-pattern="^A(2|9) " .fork/ci/test/feature-cli.acceptance.test.mjs`
  -> A2: `Error: spawnSync git ENOENT` (the code worktree did not exist); A9: `actual: 0, expected: 1` (no refusal), both captured before the change
- green: `newFeature` fetches `upstream`, refuses with the count and the sync procedure when `upstream/main` is ahead of `main`, and after the spec worktree adds `.worktrees/contrib-<name>` on `contrib/mfelker/<name>` from `upstream/main` with `--no-track`; prints the code worktree path; A2 and A9 flipped from `todo`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=288 pass=287 fail=0 todo=1
- refactor: none needed
- note: deviation: A2 and A9 were made green in one step (one cycle for two behaviors) because both live in the same upstream-lane branch of `newFeature`; each red was captured separately before the change
- commit: (this commit)

## Cycle: A3 new --lane staged creates stage/pr-N-name at the PR head

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A3 new --lane staged --pr 600 reserves specs/011-stage-pr-600-foo-bar and creates stage/pr-600-foo-bar at the PR head` (new)
- red: `node --test --test-name-pattern="^A3 " .fork/ci/test/feature-cli.acceptance.test.mjs`
  -> `Error: spawnSync git ENOENT` (the staged code worktree did not exist)
- green: `newFeature` fetches `upstream pull/<N>/head` into `stage/pr-<N>-<name>` (author commits unchanged) and adds `.worktrees/stage-pr-<N>-<name>` on it; A3 flipped from `todo`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=288 pass=288 fail=0 todo=0
- refactor: none needed
- tasks ticked: T013
- commit: (this commit)

## Cycle: U160 new --lane staged refuses when the PR head cannot be fetched

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U160 new --lane staged refuses when the PR head cannot be fetched, and reserves nothing` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U160 new --lane staged refuses when the PR head cannot be fetched, and reserves nothing"`
  -> `actual: "…Error: Command failed: git … fetch -q upstream pull/999/head:stage/pr-999-foo-bar\nfatal: couldn't find remote ref pull/999/head…"` (the fetch ran after the reservation and crashed)
- green: `newFeature` fetches `upstream pull/<N>/head` into `FETCH_HEAD` before reserving, refuses "cannot fetch upstream pull/<N>/head: …" on failure, and later creates `stage/pr-<N>-<name>` from that SHA. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=289 pass=289 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U161 new exits 3 on a partial failure, and a rerun finishes with the same number

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U161 new exits 3 when the code worktree fails after the reservation, and a rerun finishes with the same number` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U161 new exits 3 when the code worktree fails after the reservation, and a rerun finishes with the same number"`
  -> `actual: 1, expected: 3` (the worktree error was not reported as partial)
- green: `newFeature` reuses a matching reservation on main (`resumableReservation`) instead of refusing the name, creates only missing worktrees (`addWorktree` reuses a branch an earlier run created), and reports a post-reservation failure as `feature: partial: …` with exit 3; the refusal checks moved into `refuseUsedName`, `fetchPrHead`, `refuseBehindUpstream`, `reserve`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=290 pass=290 fail=0 todo=0
- refactor: none needed
- note: first green attempt failed on the rerun with `fatal: a branch named 'contrib/mfelker/foo-bar' already exists` (git had created the branch before the worktree add failed); `addWorktree` now reuses an existing branch
- tasks ticked: T014, T018
- commit: (this commit)

## Cycle: A5 the specify skill fills a reserved folder instead of taking a new number

- test: `.fork/ci/test/feature-docs.test.mjs::A5 the specify skill writes into a reserved, still-empty active feature folder instead of taking a new number` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-docs.test.mjs "A5 the specify skill writes into a reserved, still-empty active feature folder instead of taking a new number"`
  -> ``AssertionError [ERR_ASSERTION]: The input did not match the regular expression /holds only `reservation\.json`/. Input: …``
- green: `.claude/skills/speckit-specify/SKILL.md` step 3 opens with the fork rule: an active feature naming a folder that holds only `reservation.json` is used as `SPECIFY_FEATURE_DIRECTORY`, with no new number. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=291 pass=291 fail=0 todo=0
- refactor: none needed
- note: docs-level test; the live run is quickstart §4. An unused import of `section` from `tdd-docs.test.mjs` (which would have re-run that file's tests) was removed before green
- tasks ticked: T069
- commit: (this commit)

## Cycle: U182 the specify skill names the code branch as Feature Branch for PR lanes

- test: `.fork/ci/test/feature-docs.test.mjs::U182 for a PR-lane reservation, the specify skill fills Feature Branch with the record codeBranch` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-docs.test.mjs "U182 for a PR-lane reservation, the specify skill fills Feature Branch with the record codeBranch"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /`\*\*Feature Branch\*\*`[^.]*`codeBranch`/. Input: …`
- green: step 3 gains the FR-027 sentence: for staged and upstream reservations, `**Feature Branch**` is the record's `codeBranch`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=292 pass=292 fail=0 todo=0
- refactor: none needed
- tasks ticked: T016, T019
- commit: (this commit)

## Cycle: U180 where prints the holder and its source

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U180 where prints the holder and its source (env, feature.json or none)` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U180 where prints the holder and its source (env, feature.json or none)"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /^holder: none$/m. Input: ''`
- green: `where` prints `holder: <dir> (env|feature.json)` or `holder: none`, then the checkout. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=293 pass=293 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U181 list prints each feature with Status, lane and holding checkouts

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U181 list prints each feature on main with its Status, lane and the checkouts holding it` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U181 list prints each feature on main with its Status, lane and the checkouts holding it"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /^009-f9\s+Draft\s+-/m. Input: ''`
- green: `list` prints `<id>  <Status or (reserved)>  <lane or ->  held in <paths>` for every folder on main, reading Status and the record from `main:` and holders from each worktree's active feature. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=294 pass=294 fail=0 todo=0
- refactor: none needed
- tasks ticked: T020
- commit: (this commit)

## Cycle: U69 unheld: any write of feature.json is allowed

- test: `.fork/ci/test/feature-guard.test.mjs::U69 unheld: a write of .specify/feature.json with any value is allowed` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.test.mjs "U69 unheld: a write of .specify/feature.json with any value is allowed"`
  -> `actual: undefined` (stub `decide`)
- green: `decide` returns `{ allowed: true }` (fake it; the held rows force the rules). Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=295 pass=295 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U70 held by X: rewriting feature.json to X is allowed

- test: `.fork/ci/test/feature-guard.test.mjs::U70 held by X: a write of feature.json naming X is allowed` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.test.mjs "U70 held by X: a write of feature.json naming X is allowed"`
  -> passed on first run (the fake allows everything). Deliberate mutant denying every feature.json write while held -> 1 failed; restored exactly, passes again
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=296 pass=296 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U71 held by X: switching feature.json to Y is denied with release-then-set

- test: `.fork/ci/test/feature-guard.test.mjs::U71 held by X: a write of feature.json naming Y is denied, naming X and the release-then-set steps` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.test.mjs "U71 held by X: a write of feature.json naming Y is denied, naming X and the release-then-set steps"`
  -> `actual: true` (expected `allowed: false`)
- green: `decide` denies a feature.json write whose new value differs from the holder, naming the holder and "ask the owner to release X, then run feature.mjs set Y". Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=297 pass=297 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U72 held by X: removing the active feature is denied

- test: `.fork/ci/test/feature-guard.test.mjs::U72 held by X: removing the feature_directory value is denied` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.test.mjs "U72 held by X: removing the feature_directory value is denied"`
  -> `TypeError: Cannot read properties of null (reading 'replace')` thrown by `decide` (no case for a removed value)
- green: `decide` denies a removal while held: "held by X; only the owner can release it". Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=298 pass=298 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U74 held by X: a write under another existing feature folder is denied

- test: `.fork/ci/test/feature-guard.test.mjs::U74 held by X: a write under an existing specs/Y/ is denied, naming Y` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.test.mjs "U74 held by X: a write under an existing specs/Y/ is denied, naming Y"`
  -> `actual: true` (expected `allowed: false`)
- green: `decide` denies a write under `specs/<Y>/` when held by X ≠ Y and Y exists, naming Y and "work on Y from its own worktree". Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=300 pass=300 fail=0 todo=0
- refactor: none needed
- note: deviation: the U73 and U74 tests were written in one step; U74's red and green were observed alone, and U73 is closed separately with its own mutant check
- commit: (this commit)

## Cycle: U73 held by X: a write under its own spec folder is allowed

- test: `.fork/ci/test/feature-guard.test.mjs::U73 held by X: a write under specs/X/ is allowed` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.test.mjs "U73 held by X: a write under specs/X/ is allowed"`
  -> passed on first run (written together with U74; the allow side already held). Deliberate mutant denying every `specs/` write while held (`if (holder && folder)`) -> 1 failed; restored to the U74 green exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=300 pass=300 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U75 held by X: starting a new spec folder is denied with the bootstrap command

- test: `.fork/ci/test/feature-guard.test.mjs::U75 held by X: a write under a new specs/Z/ is denied, with the bootstrap command` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.test.mjs "U75 held by X: a write under a new specs/Z/ is denied, with the bootstrap command"`
  -> `actual: true` (expected `allowed: false`)
- green: `decide` denies a write under a `specs/` folder that does not exist yet while held, with "run feature.mjs new <name> --lane fork|upstream|staged". Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=301 pass=301 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U76 unheld: a write under any spec folder is allowed

- test: `.fork/ci/test/feature-guard.test.mjs::U76 unheld: a write under any specs/Y/ is allowed` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.test.mjs "U76 unheld: a write under any specs/Y/ is allowed"`
  -> passed on first run (the folder rules need a holder). Deliberate mutant dropping the `holder &&` condition -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=302 pass=302 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U77 a path outside specs/ and the active feature is not this guard's concern

- test: `.fork/ci/test/feature-guard.test.mjs::U77 a path outside specs/ and .specify/feature.json is allowed by this guard` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.test.mjs "U77 a path outside specs/ and .specify/feature.json is allowed by this guard"`
  -> passed on first run. Deliberate mutant denying every write while held -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=303 pass=303 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U78 a path outside any checkout is allowed

- test: `.fork/ci/test/feature-guard.test.mjs::U78 a path outside any git checkout is allowed` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.test.mjs "U78 a path outside any git checkout is allowed"`
  -> passed on first run. Deliberate mutant denying `relPath === null` -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=304 pass=304 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U79 an environment holder decides, whatever feature.json says (covered)

- test: `.fork/ci/test/feature-state.test.mjs::U52 the holder is SPECIFY_FEATURE_DIRECTORY when set, even if feature.json names another feature` (new)
- red: `n/a (covered by an existing test)`
  -> not re-run: covered by U52, which asserts the env holder wins over feature.json; `decide` takes only that holder (U73-U75 assert decisions by holder)
- green: credited to the existing U52 test; the end-to-end check is A20. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=304 pass=304 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U80 no refusal reason tells the agent to run release

- test: `.fork/ci/test/feature-guard.test.mjs::U80 no refusal reason tells the agent to run feature.mjs release` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.test.mjs "U80 no refusal reason tells the agent to run feature.mjs release"`
  -> passed on first run. Deliberate mutant changing the removal reason to "run feature.mjs release to free it" -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=305 pass=305 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U81 the decision ignores the holder Status line

- test: `.fork/ci/test/feature-guard.test.mjs::U81 the decision does not change with the holder Status line (Draft or Landed: same decision)` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.test.mjs "U81 the decision does not change with the holder Status line (Draft or Landed: same decision)"`
  -> passed on first run (`decide` takes no Status). Deliberate mutant allowing everything when the holder Status starts with "Landed" -> 1 failed; restored exactly
- green: no implementation change; pins FR-014 (holds never end through a Status line). Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=306 pass=306 fail=0 todo=0
- refactor: none needed
- tasks ticked: T021, T027
- commit: (this commit)

## Cycle: U82 classifies feature.mjs release as owner-only

- test: `.fork/ci/test/feature-shell.test.mjs::U82 classifies node .fork/ci/bin/feature.mjs release as owner-only` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-shell.test.mjs "U82 classifies node .fork/ci/bin/feature.mjs release as owner-only"`
  -> `actual: undefined` (stub `ownerOnlyCommand`)
- green: `ownerOnlyCommand` matches `feature.mjs <ws> release`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=307 pass=307 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U83 classifies a quoted absolute-path feature.mjs release as owner-only

- test: `.fork/ci/test/feature-shell.test.mjs::U83 classifies an absolute-path feature.mjs release with node flags as owner-only` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-shell.test.mjs "U83 classifies an absolute-path feature.mjs release with node flags as owner-only"`
  -> `actual: null` (the closing quote after the path broke the match)
- green: the pattern allows an optional quote after `feature.mjs`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=308 pass=308 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U84 classifies feature.mjs land as owner-only

- test: `.fork/ci/test/feature-shell.test.mjs::U84 classifies feature.mjs land <id> as owner-only` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-shell.test.mjs "U84 classifies feature.mjs land <id> as owner-only"`
  -> `actual: null`
- green: the subcommand group is `(release|land)`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=309 pass=309 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U85 classifies feature.mjs abandon as owner-only

- test: `.fork/ci/test/feature-shell.test.mjs::U85 classifies feature.mjs abandon <id> as owner-only` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-shell.test.mjs "U85 classifies feature.mjs abandon <id> as owner-only"`
  -> `actual: null`
- green: the subcommand group is `(release|land|abandon)`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=310 pass=310 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U86 classifies a real backfill-status run as owner-only

- test: `.fork/ci/test/feature-shell.test.mjs::U86 classifies feature.mjs backfill-status without --dry-run as owner-only` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-shell.test.mjs "U86 classifies feature.mjs backfill-status without --dry-run as owner-only"`
  -> `actual: null`
- green: the subcommand group adds `backfill-status` (the dry-run exception is U87). Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=311 pass=311 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U87 a backfill-status dry run is not owner-only

- test: `.fork/ci/test/feature-shell.test.mjs::U87 does not classify feature.mjs backfill-status --dry-run as owner-only` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-shell.test.mjs "U87 does not classify feature.mjs backfill-status --dry-run as owner-only"`
  -> `actual: 'backfill-status'` (expected `null`)
- green: `ownerOnlyCommand` returns `null` for `backfill-status` with `--dry-run`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=312 pass=312 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U88 new, where, list, set and check-status are not owner-only

- test: `.fork/ci/test/feature-shell.test.mjs::U88 does not classify feature.mjs new, where, list, set or check-status as owner-only` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-shell.test.mjs "U88 does not classify feature.mjs new, where, list, set or check-status as owner-only"`
  -> passed on first run. Deliberate mutant adding `set` to the owner-only group -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=313 pass=313 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U89 detects a redirection into .specify/feature.json

- test: `.fork/ci/test/feature-shell.test.mjs::U89 detects a redirection into .specify/feature.json as a write` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-shell.test.mjs "U89 detects a redirection into .specify/feature.json as a write"`
  -> `actual: undefined` (stub `writesActiveFeature`)
- green: `writesActiveFeature` matches `>`/`>>` followed by a path ending in `.specify/feature.json`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=314 pass=314 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U90 detects tee, cp, mv, rm, ln or truncate on .specify/feature.json

- test: `.fork/ci/test/feature-shell.test.mjs::U90 detects tee, cp, mv, rm, ln or truncate on .specify/feature.json as a write` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-shell.test.mjs "U90 detects tee, cp, mv, rm, ln or truncate on .specify/feature.json as a write"`
  -> `AssertionError [ERR_ASSERTION]: echo x | tee .specify/feature.json`
- green: `writesActiveFeature` also returns true when the command names the file and runs `tee|cp|mv|rm|ln|truncate`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=315 pass=315 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U91 detects in-place sed -i or perl -i on .specify/feature.json

- test: `.fork/ci/test/feature-shell.test.mjs::U91 detects an in-place sed -i or perl -i on .specify/feature.json as a write` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-shell.test.mjs "U91 detects an in-place sed -i or perl -i on .specify/feature.json as a write"`
  -> `actual: false`
- green: `writesActiveFeature` also matches `sed`/`perl` with an option cluster containing `i` (`-i`, `-pi`). Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=316 pass=316 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U92 detects inline python, node or deno code naming .specify/feature.json

- test: `.fork/ci/test/feature-shell.test.mjs::U92 detects inline python -c, node -e or deno eval code naming .specify/feature.json as a write` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-shell.test.mjs "U92 detects inline python -c, node -e or deno eval code naming .specify/feature.json as a write"`
  -> `AssertionError [ERR_ASSERTION]: python3 -c "open('.specify/feature.json','w').write('{}')"`
- green: `writesActiveFeature` also matches `python[3] -c`, `node -e|--eval` and `deno eval`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=317 pass=317 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U93 reading .specify/feature.json is not flagged

- test: `.fork/ci/test/feature-shell.test.mjs::U93 does not flag reading .specify/feature.json with cat, jq or grep` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-shell.test.mjs "U93 does not flag reading .specify/feature.json with cat, jq or grep"`
  -> passed on first run. Deliberate mutant flagging any mention of the file -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=318 pass=318 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U94 a write to a feature.json outside .specify/ is not flagged

- test: `.fork/ci/test/feature-shell.test.mjs::U94 does not flag a write to a feature.json outside .specify/` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-shell.test.mjs "U94 does not flag a write to a feature.json outside .specify/"`
  -> passed on first run. Deliberate mutant matching any `feature.json` -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=319 pass=319 fail=0 todo=0
- refactor: none needed
- tasks ticked: T022, T028
- commit: (this commit)

## Cycle: U95 --hook prints nothing for an allowed write

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U95 --hook prints nothing for an allowed write` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U95 --hook prints nothing for an allowed write"`
  -> passed on first run against the empty CLI stub. Deliberate mutant printing a deny JSON for every call -> 1 failed; restored exactly
- green: no implementation change (the allow path prints nothing). Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=320 pass=320 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U96 --hook prints PreToolUse deny JSON with the reason

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U96 --hook prints PreToolUse deny JSON with the reason for a denied write` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U96 --hook prints PreToolUse deny JSON with the reason for a denied write"`
  -> `SyntaxError: Unexpected end of JSON input` (the stub printed nothing to parse)
- green: `--hook` reads the hook JSON, resolves the target with `repoRelative` (Principle V helper), the holder with `holder(root)`, the existing folders from `main` and the checkout, and prints the PreToolUse deny JSON when `decide` refuses. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=321 pass=321 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U97 --hook judges an Edit of feature.json by the content after the edit

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U97 --hook judges an Edit of feature.json by the file content after the edit` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U97 --hook judges an Edit of feature.json by the file content after the edit"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /to work on 009-f9/` (no new value was computed, so the removal reason came back)
- green: `--hook` computes the text a Write, Edit or MultiEdit would leave (`contentAfter`) and passes its `feature_directory` as `newActive`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=322 pass=322 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U98 --hook fails closed on malformed input

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U98 --hook with malformed stdin denies with feature-guard failed:` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U98 --hook with malformed stdin denies with feature-guard failed:"`
  -> `actual: 1` (the CLI crashed with exit 1 instead of denying)
- green: `hookGuarded` wraps `hook`: any error prints a deny "feature-guard failed: <error>. The write was refused; fix the guard or run it by hand: node .fork/ci/bin/feature-guard.mjs --hook" and exits 0. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=323 pass=323 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U99 --bash-pre denies owner-only commands in every checkout

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U99 --bash-pre denies an owner-only command in an unheld checkout too` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U99 --bash-pre denies an owner-only command in an unheld checkout too"`
  -> `SyntaxError: Unexpected end of JSON input` (no decision printed)
- green: `--bash-pre` denies a command `ownerOnlyCommand` recognizes, held or not: "only the owner may run feature.mjs <sub>; ask the owner to run it in their own terminal". Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=324 pass=324 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U100 --bash-pre records a snapshot of the active feature when held

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U100 --bash-pre records a snapshot when it allows a command in a held checkout` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U100 --bash-pre records a snapshot when it allows a command in a held checkout"`
  -> `Error: ENOENT: no such file or directory, open '…/.git/fork-feature/snapshots/s1/tu-snap.json'`
- green: `--bash-pre` writes a snapshot (holder and raw feature.json) under `<git-common-dir>/fork-feature/snapshots/<session>/<tool_use_id>.json` when the checkout is held. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=325 pass=325 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U101 --bash-post restores a changed active feature and says why

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U101 --bash-post restores a feature.json changed while held, and returns a message` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U101 --bash-post restores a feature.json changed while held, and returns a message"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:` `actual: '{"feature_directory":"specs/009-f9"}'`
- green: `--bash-post` finds the snapshot, and when the checkout was held and feature.json differs, writes the snapshot text back and prints `{ decision: "block", reason: "the command changed the active feature of a checkout held by X; it was restored. …" }`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=326 pass=326 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U102 --bash-post restores an active feature removed while held

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U102 --bash-post restores a feature.json removed while held` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U102 --bash-post restores a feature.json removed while held"`
  -> `Error: ENOENT: no such file or directory, open '…/.specify/feature.json'` (the restore failed once `.specify/` itself was removed)
- green: `--bash-post` recreates `.specify/` before writing the snapshot text back. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=327 pass=327 fail=0 todo=0
- refactor: none needed
- note: the first version of the test removed only the file and passed at once; it was strengthened before any implementation change to remove `.specify/` (as `rm -rf .specify` does), which gave the red above
- commit: (this commit)

## Cycle: U104 --bash-post without a snapshot says it could not check

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U104 --bash-post with no snapshot returns a message saying it could not check` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U104 --bash-post with no snapshot returns a message saying it could not check"`
  -> `SyntaxError: Unexpected end of JSON input` (silent)
- green: `--bash-pre` now records a snapshot for every command (holder `null` when unheld); `--bash-post` prints a PostToolUse `additionalContext` "feature-guard could not check …" when none is found, and does nothing for an unheld snapshot. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=329 pass=329 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U103 --bash-post leaves a change alone when the checkout was unheld

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U103 --bash-post leaves a change alone when the checkout was unheld before the command` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U103 --bash-post leaves a change alone when the checkout was unheld before the command"`
  -> passed on first run, at first for the wrong reason (no snapshot was written for unheld checkouts). After U104 made `--bash-pre` snapshot every command, the deliberate mutant ignoring `snap.holder` -> 1 failed; restored exactly
- green: no implementation change beyond U104. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=329 pass=329 fail=0 todo=0
- refactor: none needed
- note: U103 was written before U104 and was mutant-checked only after U104, so the check exercises the snapshot path
- commit: (this commit)

## Cycle: U105 --staged refuses a commit touching another feature folder in a held checkout

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U105 --staged in a held checkout refuses a commit touching another feature spec folder, naming --no-verify` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U105 --staged in a held checkout refuses a commit touching another feature spec folder, naming --no-verify"`
  -> `actual: 0, expected: 1`
- green: `--staged` reads `git diff --cached --name-only -z --no-renames`, runs `decide` per path with the checkout's holder, and on any refusal prints "feature-guard: commit refused …", each path with its reason, and the `--no-verify` bypass, exit 1. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=330 pass=330 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U106 --staged does not refuse in an unheld checkout

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U106 --staged in an unheld checkout does not refuse` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U106 --staged in an unheld checkout does not refuse"`
  -> passed on first run. Deliberate mutant treating an unheld checkout as held by `specs/000-any` -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=331 pass=331 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U107 --staged allows a tool commit inside its grant

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U107 --staged with a valid grant allows a commit whose staged paths are all in the grant` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U107 --staged with a valid grant allows a commit whose staged paths are all in the grant"`
  -> `actual: 1, expected: 0` (the new folder was refused as starting a new feature)
- green: `--staged` reads `FORK_FEATURE_GRANT`, and when `validGrant` returns a grant for this checkout whose `paths` cover every staged path, allows the commit. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=332 pass=332 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U108 --staged refuses a tool commit carrying a path outside its grant

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U108 --staged with a valid grant refuses a commit with one staged path outside the grant` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U108 --staged with a valid grant refuses a commit with one staged path outside the grant"`
  -> `expected: /specs\/009-f9\/notes\.md: not in the grant for this tool commit/` but the stderr only refused `specs/012-new/reservation.json` (a stray path inside the holder's own folder slipped through)
- green: with a grant, `--staged` judges only by the grant: every staged path outside `grant.paths` is refused ("not in the grant for this tool commit"), the normal rules are skipped. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=333 pass=333 fail=0 todo=0
- refactor: none needed
- note: the first version of the test (stray file in another feature's folder) passed at once, because the normal rules refused it; the test was strengthened before any implementation change so the stray path is one the normal rules allow
- commit: (this commit)

## Cycle: U109 --staged refuses a commit with an expired grant

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U109 --staged refuses a commit with an expired grant` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U109 --staged refuses a commit with an expired grant"`
  -> passed on first run (`validGrant` already checks expiry, U60). Deliberate mutant passing `now: 0` to `validGrant` (expiry ignored) -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=334 pass=334 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U110 --staged reads the temporary index of a git commit --only

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U110 --staged reads the staged paths of a git commit --only commit (the temporary index)` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U110 --staged reads the staged paths of a git commit --only commit (the temporary index)"`
  -> passed on first run (`git diff --cached` honours the `GIT_INDEX_FILE` git sets for hooks). Deliberate mutant running the diff without `GIT_INDEX_FILE` (the real index, with the stray 011 file) -> the commit was refused, 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=335 pass=335 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U111 --staged fails closed when it cannot read git state

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U111 --staged refuses the commit when it cannot read git state` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U111 --staged refuses the commit when it cannot read git state"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /^feature-guard failed: .*; the commit was refused/m` (an uncaught crash, exit 1 with a stack trace)
- green: `--staged` catches any error and prints "feature-guard failed: <first line>; the commit was refused …", exit 1. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=336 pass=336 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Blocked: U112 pre-commit runs the Principle V guard before the feature guard

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U112 …` (written, not committed)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U112 pre-commit runs the Principle V guard before the feature guard"`
  -> `AssertionError [ERR_ASSERTION]: principle-v-guard: commit refused (constitution Principle V)` (only the Principle V guard ran)
- green attempt: `.fork/githooks/pre-commit` rewritten to run both guards and exit 1 if either failed. U112 passed, but the full suite went red: `principle-v-docs.test.mjs::U29 .fork/githooks/pre-commit is an executable sh script that execs the staged guard` -> `AssertionError [ERR_ASSERTION]: must exec the guard with --staged from the top-level` (U29 requires the exact line `exec node "$(git rev-parse --show-toplevel)/.fork/ci/bin/principle-v-guard.mjs" --staged`, and an `exec` line ends the script, so nothing can run after it).
- escape hatch (playbook): going green needs a change to a test this cycle did not write (spec 005's U29). Both files were restored with `git checkout`, U112 is marked BLOCKED, and U113 was not started. Owner decision needed.
- commit: (this commit)

## U29 amended (spec 005 test, owner decision)

- why: U112 needs `pre-commit` to run the Principle V guard and then the feature guard. Spec 005's U29 required the exact line `exec node "$(git rev-parse --show-toplevel)/.fork/ci/bin/principle-v-guard.mjs" --staged`, and an `exec` ends the script. The owner chose to amend U29 (2026-11-28) rather than reorder the guards.
- change: `.fork/ci/test/principle-v-docs.test.mjs::U29` now requires a line running `node "<top-level>/.fork/ci/bin/principle-v-guard.mjs" --staged`, with or without `exec`, the top level given either as `$(git rev-parse --show-toplevel)` or as a `$root` set to it. Executable bit and `#!/bin/sh` checks are unchanged.
- check: the amended test passes on the unchanged hook (`node --test .fork/ci/test/principle-v-docs.test.mjs` -> 4 pass), and a mutant hook without `--staged` fails it (1 failed); restored exactly.
- U112 back to PENDING; its cycle resumes next.
- commit: (this commit)

## Cycle: U112 pre-commit runs the Principle V guard, then the feature guard

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U112 pre-commit runs the Principle V guard before the feature guard` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U112 pre-commit runs the Principle V guard before the feature guard"`
  -> `AssertionError [ERR_ASSERTION]: principle-v-guard: commit refused (constitution Principle V)` (re-run after U29 was amended: only the Principle V guard ran)
- green: `.fork/githooks/pre-commit` sets `root` to the top level, runs `principle-v-guard.mjs --staged`, then `feature-guard.mjs --staged`, and exits 1 if either failed; the amended U29 and the spec 005 commit-guard acceptance tests (A6-A9) stay green. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=337 pass=337 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U113 pre-commit fails when only the feature guard refuses

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U113 pre-commit fails when the feature guard fails and the Principle V guard passes` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U113 pre-commit fails when the feature guard fails and the Principle V guard passes"`
  -> passed on first run (U112's hook already ORs both results). Deliberate mutant dropping `|| status=1` after the feature guard -> the commit went through, 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=338 pass=338 fail=0 todo=0
- refactor: none needed
- tasks ticked: T024, T030
- commit: (this commit)

## Cycle: U165 release removes the active feature and says which

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U165 release removes the checkout feature.json and prints released <id> in <path>` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U165 release removes the checkout feature.json and prints released <id> in <path>"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /^released 009-f9 in …$/m. Input: ''`
- green: `release [--checkout <path>]` clears the checkout's `.specify/feature.json` and prints `released <id> in <top-level>`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=339 pass=339 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U166 release in an unheld checkout says so

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U166 release in an unheld checkout says it is not held and changes nothing` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U166 release in an unheld checkout says it is not held and changes nothing"`
  -> `AssertionError [ERR_ASSERTION]: file:///…/.fork/ci/bin/feature.mjs:57` (crash on `null.replace`: exit 1 with a stack trace)
- green: `release` prints `not held: <root> has no active feature` and changes nothing when there is no holder. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=340 pass=340 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U167 release refuses for an environment-held session

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U167 release refuses for a session held through SPECIFY_FEATURE_DIRECTORY` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U167 release refuses for a session held through SPECIFY_FEATURE_DIRECTORY"`
  -> `actual: 0` (expected 1)
- green: `release` refuses when `SPECIFY_FEATURE_DIRECTORY` is set: the hold lasts the session's whole life (FR-014). Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=341 pass=341 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U168 set writes the active feature of an unheld checkout

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U168 set <id> writes the active feature of an unheld checkout` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U168 set <id> writes the active feature of an unheld checkout"`
  -> `Error: ENOENT: … open '…/.specify/feature.json'` (nothing was written)
- green: `set <id> [--checkout <path>]` writes `specs/<id>` as the checkout's active feature. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=342 pass=342 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U169 set refuses in a checkout held by another feature

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U169 set <id> in a checkout held by another feature exits 1` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U169 set <id> in a checkout held by another feature exits 1"`
  -> `actual: 0` (expected 1; the active feature was overwritten)
- green: `set` asks the guard's `decide` about the feature.json change and refuses with its reason (same wording as the hook). Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=343 pass=343 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U164 the reservation commit passes the commit guard through a single-use grant

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U164 new reservation commit passes the commit guard through a single-use grant` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U164 new reservation commit passes the commit guard through a single-use grant"`
  -> `feature-guard: commit refused (spec 010, parallel sessions)` (the new 011 folder refused as a new feature in a checkout held by 009)
- green: `reserve` commits through `grantedCommit`: a grant for exactly the reservation path, `FORK_FEATURE_GRANT` in the commit environment, the grant consumed afterwards; `featureStateDir` added to `feature-git.mjs` and reused by `lockPath`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=344 pass=344 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: A19 the shell pre-hook denies a direct write of the active feature while held

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::A19 held by 011, the shell pre-hook denies a direct write of feature.json, and the post-hook restores an indirect change` (new)
- red: `node --test --test-name-pattern="^A19 " .fork/ci/test/feature-guard.acceptance.test.mjs`
  -> `SyntaxError [Error]: Unexpected end of JSON input` (`--bash-pre` printed no decision for `echo '{}' > .specify/feature.json`)
- green: `--bash-pre` denies, in a held checkout, a command `writesActiveFeature` recognizes, naming the holder and the bootstrap or release-then-set route. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=354 pass=354 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: A10 A11 A12 A13 A15 A16 A17 A18 A20 close the US2 outer loop through the real guard CLI

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::A10`, `.fork/ci/test/feature-guard.acceptance.test.mjs::A11`, `.fork/ci/test/feature-guard.acceptance.test.mjs::A12`, `.fork/ci/test/feature-guard.acceptance.test.mjs::A13`, `.fork/ci/test/feature-guard.acceptance.test.mjs::A15`, `.fork/ci/test/feature-guard.acceptance.test.mjs::A16`, `.fork/ci/test/feature-guard.acceptance.test.mjs::A17`, `.fork/ci/test/feature-guard.acceptance.test.mjs::A18`, `.fork/ci/test/feature-guard.acceptance.test.mjs::A20` (new)
- red: `node --test --test-name-pattern="^A<n> " .fork/ci/test/feature-guard.acceptance.test.mjs (one run per mutant, scratchpad mutants.py)`
  -> each passed on first run: the outer loop was written after its units (U69-U111), so no natural red existed. One deliberate mutant per test, each restored exactly, each made its test fail (1 failed): A10 new-folder rule off; A11 deny every feature.json write while held; A12 existing-folder rule off; A13 folder rules without a holder; A15 hook failure handler returns silently; A16 folder rules off; A17 feature.json rule off; A18 owner-only denial off; A20 env holder ignored
- green: no implementation change; acceptance tests confirm the composed CLI. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=354 pass=354 fail=0 todo=0
- refactor: none needed
- note: test-after at the acceptance level for these nine (written after their units); the deliberate mutants are the evidence that each can fail
- tasks ticked: T023, T029
- commit: (this commit)

## Cycle: A14 A21 close the US2 outer loop: release frees the checkout; bootstrap in a held fork-main checkout

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A14 after release, starting a new feature in that checkout is allowed`, `.fork/ci/test/feature-cli.acceptance.test.mjs::A21 in the fork-main checkout held by 009 with a 007 file staged, new commits only its reservation and a plain commit of the 007 file is refused` (new)
- red: `node --test --test-name-pattern="^A(14|21) " .fork/ci/test/feature-cli.acceptance.test.mjs`
  -> both passed on first run (written after their units). Deliberate mutants, each restored exactly: A14 `release` no longer clears the active feature -> 1 failed; A21 the reservation commit made without `FORK_FEATURE_GRANT` -> 1 failed
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=356 pass=356 fail=0 todo=0
- refactor: none needed
- note: test-after at the acceptance level; the mutants are the evidence
- tasks ticked: T025, T031, T070
- commit: (this commit)

## Cycle: U115 fork lane, unmerged spec branch: land

- test: `.fork/ci/test/feature-land.test.mjs::U115 fork lane, spec branch not merged: selects land (merge, Landed, release, cleanup)` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U115 fork lane, spec branch not merged: selects land (merge, Landed, release, cleanup)"`
  -> `actual: undefined` (stub returning `{}`; the first run with an empty stub gave a `TypeError` reading `action`, not a valid red)
- green: `selectPhase` returns `{ action: 'land' }` (fake it; U116-U120 force the table). Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=357 pass=357 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U116 PR lane, unmerged spec branch: phase 1

- test: `.fork/ci/test/feature-land.test.mjs::U116 PR lane, spec branch not merged: selects phase 1` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U116 PR lane, spec branch not merged: selects phase 1"`
  -> `actual: 'land'`
- green: non-fork lanes select `phase1`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=358 pass=358 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U117 PR lane, spec merged, main ahead: stop and push

- test: `.fork/ci/test/feature-land.test.mjs::U117 PR lane, spec merged, main 1 commit ahead: stops with push main and the count` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U117 PR lane, spec merged, main 1 commit ahead: stops with push main and the count"`
  -> `actual: 'phase1'`
- green: a merged spec branch on a PR lane stops with "main is N commit(s) ahead of origin/main; push main before merging the fork PR". Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=359 pass=359 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U118 PR lane, pushed, PR not merged: stop and merge the PR

- test: `.fork/ci/test/feature-land.test.mjs::U118 PR lane, spec merged, main 0 ahead, fork PR not merged: stops with merge the fork PR` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U118 PR lane, spec merged, main 0 ahead, fork PR not merged: stops with merge the fork PR"`
  -> `The input did not match the regular expression /merge the fork PR, then run land again/` (it asked to push)
- green: with nothing unpushed and the PR unmerged: stop, "merge the fork PR, then run land again". Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=360 pass=360 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U119 PR lane, fork PR merged: phase 2

- test: `.fork/ci/test/feature-land.test.mjs::U119 PR lane, fork PR merged: selects phase 2` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U119 PR lane, fork PR merged: selects phase 2"`
  -> `actual: 'stop'`
- green: a merged fork PR selects `phase2`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=361 pass=361 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U120 an already Landed feature: report only

- test: `.fork/ci/test/feature-land.test.mjs::U120 Status already Landed: selects report only` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U120 Status already Landed: selects report only"`
  -> `actual: 'land'`
- green: a `landed` Status selects `report` before any other rule. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=362 pass=362 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U121 a missing verification report fails the gate

- test: `.fork/ci/test/feature-land.test.mjs::U121 a missing tdd/verification.md fails the gate` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U121 a missing tdd/verification.md fails the gate"`
  -> `actual: undefined` (stub `gateProblems`)
- green: `gateProblems` lists "tdd/verification.md is missing (run /speckit-tdd-verify)" when there is no report. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=363 pass=363 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U122 verdict FAIL fails the gate

- test: `.fork/ci/test/feature-land.test.mjs::U122 verdict FAIL fails the gate` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U122 verdict FAIL fails the gate"`
  -> `+ actual - expected` (`[]` vs the FAIL problem)
- green: `gateProblems` reads the verdict with `reportVerdict` (tdd-status, exported in T003) and lists anything but PASS or PASS_WITH_GAPS. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=364 pass=364 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U123 verdict BLOCKED fails the gate

- test: `.fork/ci/test/feature-land.test.mjs::U123 verdict BLOCKED fails the gate` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U123 verdict BLOCKED fails the gate"`
  -> passed on first run (U122's allow-list). Deliberate mutant adding BLOCKED to the allow-list -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=365 pass=365 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U124 verdict PASS_WITH_GAPS passes the gate

- test: `.fork/ci/test/feature-land.test.mjs::U124 verdict PASS_WITH_GAPS passes the gate` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U124 verdict PASS_WITH_GAPS passes the gate"`
  -> passed on first run. Deliberate mutant allowing only PASS -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=366 pass=366 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U125 an open pre-merge task fails the gate

- test: `.fork/ci/test/feature-land.test.mjs::U125 an open task outside any post-merge section fails the gate and is listed by its id` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U125 an open task outside any post-merge section fails the gate and is listed by its id"`
  -> `+ []` (no task problem listed)
- green: `gateProblems` lists every `- [ ] T<n>` line as "open pre-merge task T<n>" (post-merge exceptions are U126, U127). Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=367 pass=367 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U126 open tasks under a post-merge heading do not block

- test: `.fork/ci/test/feature-land.test.mjs::U126 an open task under a heading containing Post-merge (any case) does not fail the gate` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U126 an open task under a heading containing Post-merge (any case) does not fail the gate"`
  -> `+ actual - expected` (`["open pre-merge task T064"]` vs `[]`)
- green: `gateProblems` tracks the current heading; tasks under a heading matching `/post-merge/i` are skipped. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=368 pass=368 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U127 an open task tagged (post-merge) does not block

- test: `.fork/ci/test/feature-land.test.mjs::U127 an open task tagged (post-merge) does not fail the gate` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U127 an open task tagged (post-merge) does not fail the gate"`
  -> `+ actual - expected` (`["open pre-merge task T067"]` vs `[]`)
- green: open tasks whose line contains `(post-merge)` are skipped. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=369 pass=369 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U128 tasks ticked [X] or [x] both count as done

- test: `.fork/ci/test/feature-land.test.mjs::U128 tasks ticked [X] and [x] both count as done` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U128 tasks ticked [X] and [x] both count as done"`
  -> passed on first run (only `- [ ]` is open). Deliberate mutant treating `[x]` as open -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=370 pass=370 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U129 a staged file in the fork-main checkout blocks landing

- test: `.fork/ci/test/feature-land.test.mjs::U129 a staged file in the fork-main checkout refuses, with the file listed` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U129 a staged file in the fork-main checkout refuses, with the file listed"`
  -> `actual: undefined` (stub `mainBlockers`)
- green: `mainBlockers` lists every staged path. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=371 pass=371 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U130 an unstaged edit the merge would touch blocks landing

- test: `.fork/ci/test/feature-land.test.mjs::U130 an unstaged edit to a file the merge would touch refuses` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U130 an unstaged edit to a file the merge would touch refuses"`
  -> `+ []`
- green: `mainBlockers` also lists modified paths that are in `touched`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=372 pass=372 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U131 an unrelated unstaged edit does not block landing

- test: `.fork/ci/test/feature-land.test.mjs::U131 an unstaged edit to a file the merge does not touch does not refuse` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U131 an unstaged edit to a file the merge does not touch does not refuse"`
  -> passed on first run. Deliberate mutant blocking on every modified file -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=373 pass=373 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U132 phase 2 without a fast-forward stops with merge, never rebase

- test: `.fork/ci/test/feature-land.test.mjs::U132 phase 2 when origin/main is not a fast-forward of main: stops with merge, never rebase` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-land.test.mjs "U132 phase 2 when origin/main is not a fast-forward of main: stops with merge, never rebase"`
  -> `actual: 'phase2'`
- green: with the PR merged and `fastForward === false`: stop, "run git merge --no-ff origin/main (never a rebase), then land again". Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=374 pass=374 fail=0 todo=0
- refactor: none needed
- tasks ticked: T033, T040
- commit: (this commit)

## Cycle: U133 a single valid Status line passes

- test: `.fork/ci/test/feature-status.test.mjs::U133 a spec whose single Status line holds a valid value passes the format check` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U133 a spec whose single Status line holds a valid value passes the format check"`
  -> `actual: undefined` (stub `statusProblem`)
- green: `statusProblem` returns `null` (fake it; U134-U143 force the rules). Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=375 pass=375 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U134 a spec without a Status line fails

- test: `.fork/ci/test/feature-status.test.mjs::U134 a spec with no Status line fails, naming the rule` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U134 a spec with no Status line fails, naming the rule"`
  -> `actual: null`
- green: `statusProblem` returns "no **Status** line" when none matches `^**Status**: …$`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=376 pass=376 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U135 a spec with two Status lines fails

- test: `.fork/ci/test/feature-status.test.mjs::U135 a spec with two Status lines fails` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U135 a spec with two Status lines fails"`
  -> `actual: null`
- green: `statusProblem` returns "more than one **Status** line". Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=377 pass=377 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U201 a Status outside the four values fails the format check

- test: `.fork/ci/test/feature-status.test.mjs::U201 a spec whose single Status line is not one of the four values fails the format check, quoting the value` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U201 a spec whose single Status line is not one of the four values fails the format check, quoting the value"`
  -> `actual: null`
- green: `statusProblem` parses the value with `parseStatus` (feature-model) and quotes an invalid one. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=378 pass=378 fail=0 todo=0
- refactor: none needed
- note: U201 was added to the test list mid-loop: the format check for an invalid value (contracts/status.md Checks 1, A32) had no unit behavior of its own
- commit: (this commit)

## Cycle: U136 Draft with a merged spec branch fails

- test: `.fork/ci/test/feature-status.test.mjs::U136 Draft with its spec branch merged fails` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U136 Draft with its spec branch merged fails"`
  -> `actual: null`
- green: for features with a spec branch, `Draft` while merged fails. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=379 pass=379 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U137 Draft with an unmerged spec branch passes

- test: `.fork/ci/test/feature-status.test.mjs::U137 Draft with its spec branch unmerged passes` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U137 Draft with its spec branch unmerged passes"`
  -> passed on first run. Deliberate mutant failing every Draft with a spec branch -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=380 pass=380 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U138 Spec landed with an unmerged spec branch fails

- test: `.fork/ci/test/feature-status.test.mjs::U138 Spec landed — awaiting fork PR with the spec branch unmerged fails` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U138 Spec landed — awaiting fork PR with the spec branch unmerged fails"`
  -> `actual: null`
- green: `spec-landed` while unmerged fails. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=381 pass=381 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U139 Spec landed with a merged spec branch passes

- test: `.fork/ci/test/feature-status.test.mjs::U139 Spec landed — awaiting fork PR with the spec branch merged passes` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U139 Spec landed — awaiting fork PR with the spec branch merged passes"`
  -> passed on first run. Deliberate mutant failing every `spec-landed` -> 1 failed; restored exactly
- green: no implementation change (Round 4 Q1: phase 1 state passes). Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=382 pass=382 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U140 Landed with an unmerged spec branch fails

- test: `.fork/ci/test/feature-status.test.mjs::U140 Landed with the spec branch unmerged fails` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U140 Landed with the spec branch unmerged fails"`
  -> `actual: null` (captured by the run above, before the change)
- green: `landed` while unmerged fails. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=383 pass=383 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U141 Landed with a merged spec branch passes

- test: `.fork/ci/test/feature-status.test.mjs::U141 Landed with the spec branch merged passes` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U141 Landed with the spec branch merged passes"`
  -> passed on first run. Deliberate mutant failing every `landed` -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=386 pass=386 fail=0 todo=0
- refactor: none needed
- note: deviation: U141-U143 were written in one step; each was run and mutant-checked on its own
- commit: (this commit)

## Cycle: U142 Abandoned passes whether merged or not

- test: `.fork/ci/test/feature-status.test.mjs::U142 Abandoned passes whether the spec branch is merged or not` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U142 Abandoned passes whether the spec branch is merged or not"`
  -> passed on first run. Deliberate mutant failing `abandoned` when merged -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=386 pass=386 fail=0 todo=0
- refactor: none needed
- note: deviation: U141-U143 were written in one step; each was run and mutant-checked on its own
- commit: (this commit)

## Cycle: U143 specs without a spec branch get the format check only

- test: `.fork/ci/test/feature-status.test.mjs::U143 a spec without a spec branch gets the format check only: Landed unmerged passes` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U143 a spec without a spec branch gets the format check only: Landed unmerged passes"`
  -> passed on first run. Deliberate mutant removing the `!hasSpecBranch` early return -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=386 pass=386 fail=0 todo=0
- refactor: none needed
- note: deviation: U141-U143 were written in one step; each was run and mutant-checked on its own
- commit: (this commit)

## Cycle: U144 a reservation record means the feature has a spec branch

- test: `.fork/ci/test/feature-status.test.mjs::U144 a spec with a reservation record counts as having a spec branch` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U144 a spec with a reservation record counts as having a spec branch"`
  -> `actual: undefined` (stub returning `{}`; the first run with an empty stub gave a `TypeError`, not a valid red)
- green: `specBranchState` returns `hasSpecBranch: hasReservation` (merge detection follows in U145). Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=387 pass=387 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U145 the landing and git default merge subjects both count as merged

- test: `.fork/ci/test/feature-status.test.mjs::U145 both the landing subject and git default merge subject count as merged` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U145 both the landing subject and git default merge subject count as merged"`
  -> `AssertionError [ERR_ASSERTION]: [fork] Merge fork/spec-012-foo (land spec 012)` (not recognized as merged)
- green: a subject naming `fork/spec-<id>` counts as merged, and implies a spec branch. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=388 pass=388 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U146 a longer branch name does not count as a merge of a shorter one

- test: `.fork/ci/test/feature-status.test.mjs::U146 a merge subject for fork/spec-012-foo-bar does not count as merging fork/spec-012-foo` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U146 a merge subject for fork/spec-012-foo-bar does not count as merging fork/spec-012-foo"`
  -> `actual: true` (substring match)
- green: the branch must appear as a whole name: not followed by a word character or hyphen. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=389 pass=389 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U147 backfill uses the earliest merge naming the Feature Branch

- test: `.fork/ci/test/feature-status.test.mjs::U147 backfill picks the earliest merge whose subject names the spec Feature Branch` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U147 backfill picks the earliest merge whose subject names the spec Feature Branch"`
  -> `actual: undefined` (stub returning `{ evidence: {} }`; an empty stub first gave a `TypeError`)
- green: `proposeStatus` takes the last (earliest) merge whose subject names the Feature Branch as evidence. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=390 pass=390 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U148 backfill writes via fork PR #N from the PR merge subject

- test: `.fork/ci/test/feature-status.test.mjs::U148 backfill writes via fork PR #N from Merge pull request #N from …` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U148 backfill writes via fork PR #N from Merge pull request #N from …"`
  -> `actual: undefined`
- green: `proposeStatus` formats `Landed <merge date> via fork PR #N` (with `formatStatus`) from `Merge pull request #N from …`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=391 pass=391 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U149 backfill writes via <short SHA> for a local merge

- test: `.fork/ci/test/feature-status.test.mjs::U149 backfill writes via <short SHA> for a merge without a PR number` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U149 backfill writes via <short SHA> for a merge without a PR number"`
  -> `TypeError: Cannot read properties of null (reading '1')` thrown by `proposeStatus` (no case for a merge without a PR number)
- green: without a PR number the Status cites the merge's short SHA. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=392 pass=392 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U150 backfill proposes Draft when nothing merged the feature

- test: `.fork/ci/test/feature-status.test.mjs::U150 backfill proposes Draft when no merge names the Feature Branch` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U150 backfill proposes Draft when no merge names the Feature Branch"`
  -> `TypeError: Cannot read properties of undefined (reading 'subject')` thrown by `proposeStatus`
- green: no matching merge proposes `{ status: 'Draft', evidence: null }`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=393 pass=393 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U151 backfill leaves an already valid Status alone

- test: `.fork/ci/test/feature-status.test.mjs::U151 backfill leaves a spec whose Status is already valid unchanged` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U151 backfill leaves a spec whose Status is already valid unchanged"`
  -> `actual: [Object]` (expected `null`)
- green: `proposeStatus` returns `null` when the `current` Status already parses. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=394 pass=394 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U152 backfill matches the Feature Branch as a whole name

- test: `.fork/ci/test/feature-status.test.mjs::U152 backfill matches the Feature Branch exactly: fork/fork-ci does not match fork/fork-ci-extra` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U152 backfill matches the Feature Branch exactly: fork/fork-ci does not match fork/fork-ci-extra"`
  -> `actual: 'Landed 2026-11-24 via fork PR #8'` (substring match)
- green: `proposeStatus` filters merges with `namesBranch`, the whole-name match. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=395 pass=395 fail=0 todo=0
- refactor: none needed
- tasks ticked: T034, T041
- commit: (this commit)

## Cycle: A32 check-status names stale and legacy Status lines

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A32 check-status exits 1 naming a Draft spec whose fork/spec branch is merged, and a legacy Implemented value` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "A32 check-status exits 1 naming a Draft spec whose fork/spec branch is merged, and a legacy Implemented value"`
  -> `actual: 0` (no check-status subcommand behavior yet)
- green: `check-status [--repo <path>]` reads every `specs/<id>/spec.md` at HEAD, the reservation records and the merge subjects, applies `statusProblem` and `specBranchState`, prints one line per failure and exits 1. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=396 pass=396 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: A34 check-status passes the phase-1 state and fails it unmerged

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A34 after phase 1, check-status passes Spec landed with the branch merged and fails it unmerged` (new)
- red: `node --test --test-name-pattern="^A34 " .fork/ci/test/feature-cli.acceptance.test.mjs`
  -> passed on first run (written after A32 and its units). Deliberate mutant inverting the `spec-landed` rule -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=397 pass=397 fail=0 todo=0
- refactor: none needed
- note: test-after at the acceptance level; the mutant is the evidence
- commit: (this commit)

## U151 corrected (test was wrong against the spec)

- why: U151 asserted that a valid `Draft` with a merge naming the Feature Branch is left unchanged. FR-032 says each landed spec gets `Landed …` (the stale `Draft` of 004, 006 and 007 is exactly what the backfill fixes), and the contract's expected table agrees; only the contract's first sentence said "fails the format check". Found while writing U177.
- change: U151 now asserts null for a valid Status that agrees with the merges (`Landed …` with its merge; `Draft` with no merge). `contracts/status.md` Backfill now says "fails the format check, or reads `Draft` although a merge names its Feature Branch".
- check: `node .fork/ci/bin/tdd.mjs file .fork/ci/test/feature-status.test.mjs` green before any implementation change; the stale-Draft behavior is added as U202.
- commit: (this commit)

## Cycle: U202 backfill replaces a stale Draft with Landed

- test: `.fork/ci/test/feature-status.test.mjs::U202 backfill proposes Landed for a spec reading Draft when a merge names its Feature Branch` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-status.test.mjs "U202 backfill proposes Landed for a spec reading Draft when a merge names its Feature Branch"`
  -> `TypeError: Cannot read properties of null (reading 'status')` (`proposeStatus` returned `null` for a stale Draft)
- green: `proposeStatus` keeps a valid Status only when it is not a Draft contradicted by a merge naming the Feature Branch. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=398 pass=398 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U177 backfill-status --dry-run prints proposals with evidence

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U177 backfill-status --dry-run prints old → new with the evidence and changes nothing` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U177 backfill-status --dry-run prints old → new with the evidence and changes nothing"`
  -> `AssertionError [ERR_ASSERTION]: feature: Unknown option '--dry-run'. …` (the subcommand had no options or behavior)
- green: `backfill-status [--dry-run] [--repo]` (boolean options added to `parseFeatureArgs`) reads every spec on main and `git log --merges --date=short main`, and prints `specs/<id>: "<old>" → "<new>"  (evidence: <sha> <subject>|none)` for each `proposeStatus` proposal. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=399 pass=399 fail=0 todo=0
- refactor: none needed
- note: writing U177 exposed that U151 contradicted FR-032 (stale Draft); U151 was corrected and U202 added before this green
- commit: (this commit)

## Cycle: U178 backfill-status makes one commit with only the changed specs

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U178 backfill-status makes exactly one commit containing only the changed spec files` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U178 backfill-status makes exactly one commit containing only the changed spec files"`
  -> `actual: 'aa7b…', expected: '38b0…'` (no commit was made)
- green: without `--dry-run`, `backfillStatus` rewrites each proposed Status line in the fork-main checkout and makes one `[fork] Spec status backfill` commit of exactly those files, under the lock and through a grant. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=400 pass=400 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U179 backfill-status refuses when it would change the held feature

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U179 backfill-status refuses when a target spec folder is held in the fork-main checkout` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U179 backfill-status refuses when a target spec folder is held in the fork-main checkout"`
  -> `actual: 0` (it committed over the held feature)
- green: before writing, `backfillStatus` refuses when the fork-main checkout's holder is one of the changed folders (FR-032: run while not held). Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=401 pass=401 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: A33 after the backfill, check-status passes

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A33 after backfill-status, check-status exits 0 on a fixture shaped like specs 001-009` (new)
- red: `node --test --test-name-pattern="^A33 " .fork/ci/test/feature-cli.acceptance.test.mjs`
  -> first run failed on the fixture (`specs/003-f3: Status "" — no **Status** line`: the untouched fixture specs had no Status line, unlike every real spec); fixture corrected. Then passed (written after U177-U179); deliberate mutant skipping the real write -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=402 pass=402 fail=0 todo=0
- refactor: none needed
- note: fixture fix, not a code change; test-after at the acceptance level
- commit: (this commit)

## Cycle: A22 land merges a fork-lane spec branch and removes its worktree and branch

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A22 land of a finished fork-lane feature merges its spec branch with a merge commit and removes its clean worktree and branch` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "A22 land of a finished fork-lane feature merges its spec branch with a merge commit and removes its clean worktree and branch"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:` `actual: 1` (no land behavior)
- green: `land <id>` reads the reservation record from main, merges the spec branch with `--no-ff` and the subject `[fork] Merge <branch> (land spec NNN)`, removes the worktree on that branch and deletes the branch. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=403 pass=403 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U171 the landing merge subject names the spec branch and number

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U171 land merge commit subject is [fork] Merge fork/spec-<id> (land spec NNN)` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U171 land merge commit subject is [fork] Merge fork/spec-<id> (land spec NNN)"`
  -> passed on first run (A22 already uses the subject). Deliberate mutant subject `Merge <branch>` -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=404 pass=404 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U203 a fork-lane land writes Landed <date> via <merge sha>

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U203 a fork-lane land writes Status Landed <date> via <merge sha>` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "A30 a fork-lane land writes Status Landed <date> via <merge sha>"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /^\*\*Status\*\*: Landed 2026-11-28 via 3824c27$/m` (run under its first name, A30; renamed U203 before green)
- green: after the merge, `land` rewrites the Status line in the fork-main checkout to `Landed <today> via <merge short SHA>` and commits it alone through a grant (`writeStatus`). Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=405 pass=405 fail=0 todo=0
- refactor: none needed
- note: U203 added to the list mid-loop: A30 covers both lanes, so the fork half became its own unit behavior and A30 stays open for the end-to-end test
- commit: (this commit)

## Cycle: U170 land releases the feature in every checkout holding it

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U170 land removes feature.json in every checkout whose holder is the landed feature` (new)
- red: `node --test --test-name-pattern="^U170 " .fork/ci/test/feature-cli.acceptance.test.mjs`
  -> `AssertionError [ERR_ASSERTION]: …` (the fork-main checkout still held the landed feature)
- green: `land` calls `releaseEverywhere`, clearing feature.json in every worktree whose holder is `specs/<id>`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=406 pass=406 fail=0 todo=0
- refactor: none needed
- note: first run crashed (`untracked working tree files would be overwritten by merge`) because the fixtures did not ignore `.specify/feature.json` like the real `.specify/.gitignore`; fixtures corrected before the red above
- commit: (this commit)

## Cycle: A25 land keeps a worktree with uncommitted work and lists it

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A25 land keeps a worktree with uncommitted or unmerged work and lists it` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "A25 land keeps a worktree with uncommitted or unmerged work and lists it"`
  -> `fatal: '…/.worktrees/spec-011-foo-bar' contains modified or untracked files, use --force to delete it` (land crashed)
- green: cleanup moved into `cleanUp`: a worktree with `git status --porcelain` output is kept and printed as `kept <path>: uncommitted changes`, its branch kept too; clean ones are removed. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=407 pass=407 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: A26 land never pushes and reports the ahead count

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A26 after land the bare origin is unchanged and the report gives how many commits main is ahead` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "A26 after land the bare origin is unchanged and the report gives how many commits main is ahead"`
  -> `The input did not match the regular expression /^main is 3 commits ahead of origin\/main; nothing was pushed$/m. Input: ''`
- green: `land` ends with `reportAhead`: "main is N commit(s) ahead of origin/main; nothing was pushed" (or that there is no origin/main). Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=408 pass=408 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: A29 land refuses until the verdict and pre-merge tasks are done

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A29 land with a missing, FAIL or BLOCKED verdict, or an open pre-merge task, merges nothing and names each missing item` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "A29 land with a missing, FAIL or BLOCKED verdict, or an open pre-merge task, merges nothing and names each missing item"`
  -> `actual: 0` (land merged without checking the gates)
- green: `land` reads `tdd/verification.md` and `tasks.md` from the spec branch and refuses with every `gateProblems` item before any merge (FR-017). Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=409 pass=409 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: A35 land refuses over staged work in the fork-main checkout

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A35 land refuses while the fork-main checkout has a staged file, and unrelated unstaged edits do not block` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "A35 land refuses while the fork-main checkout has a staged file, and unrelated unstaged edits do not block"`
  -> `actual: '…Error: Command failed: git … merge … error: Your local changes to the following files would be overwritten by merge: specs/009-f9/spec.md'` (a crash, not a refusal)
- green: `land` runs `refuseBusyMain` before merging: staged paths, and modified paths the merge would touch (`git diff main...<branch>`), refuse with `mainBlockers` lines; nothing is stashed or reset. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=410 pass=410 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: A23 land phase 1 merges the spec branch and stops with instructions

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A23 land phase 1 of a PR-lane feature merges the spec branch, stops with instructions, and leaves the code worktree and ledger alone` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "A23 land phase 1 of a PR-lane feature merges the spec branch, stops with instructions, and leaves the code worktree and ledger alone"`
  -> `The input did not match the regular expression /^\*\*Status\*\*: Spec landed — awaiting fork PR$/m` (land treated the staged feature like the fork lane)
- green: `land` now follows `selectPhase`: it reads the lane from the reservation, merged state from main's merge subjects and, for PR lanes, `origin` after a fetch (`remoteState`; PR merged = a `Merge pull request #N … /<codeBranch>` subject on origin/main, `forkPrNumber`). Phase 1 runs the gates and the busy-main check, merges, writes `Spec landed — awaiting fork PR` and prints the push / merge-PR / run-again instruction; the code worktree and ledger are untouched. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=411 pass=411 fail=0 todo=0
- refactor: none needed
- note: restructuring dropped `refuseBusyMain` and `reportAhead` once (ReferenceError in A22, A25, A26, A35); both restored before this green, full file 45/45
- commit: (this commit)

## Cycle: A27 a rerun before pushing stops with the unpushed count

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A27 a land rerun after phase 1 with main still ahead of origin stops, reports the unpushed count, and says to push` (new)
- red: `node --test --test-name-pattern="^A27 " .fork/ci/test/feature-cli.acceptance.test.mjs`
  -> passed on first run (written after U117 and A23). Deliberate mutant sending every unmerged-PR rerun to "merge the fork PR" -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=412 pass=412 fail=0 todo=0
- refactor: none needed
- note: test-after at the acceptance level; the mutant is the evidence
- commit: (this commit)

## Cycle: A28 land phase 2 fast-forwards, writes Landed and the ledger row last, cleans up

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A28 after a simulated fork PR merge, land phase 2 fast-forwards main, adds the ledger row last, releases and cleans up` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "A28 after a simulated fork PR merge, land phase 2 fast-forwards main, adds the ledger row last, releases and cleans up"`
  -> `Error: Command failed: git merge-base --is-ancestor origin/main main` (main was not updated)
- green: `phase2`: busy-main check against origin/main, `git merge --ff-only origin/main`, Status `Landed <today> via fork PR #N` (N from the merge subject), then the ledger row (`ledgerRow`, `upsertLedger` in feature-land) as the last commit through a grant, release everywhere, clean up both branches. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=413 pass=413 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U172 the ledger row fills the mechanical cells and leaves the rest to the owner

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U172 land writes ledger cells PR, Kind, Title, Spec, Head SHA and Merged into fork, and leaves test commits and Notes as —` (new)
- red: `node --test --test-name-pattern="^U172 " .fork/ci/test/feature-cli.acceptance.test.mjs`
  -> passed on first run (A28's row). Deliberate mutant writing Kind `own` for a staged PR -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=414 pass=414 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U173 land updates an existing ledger row instead of adding another

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U173 land replaces the cells of an existing ledger row with the same Spec link instead of adding a second row` (new)
- red: `node --test --test-name-pattern="^U173 " .fork/ci/test/feature-cli.acceptance.test.mjs`
  -> `actual: 2` (a second row was appended)
- green: `upsertLedger` replaces the table row carrying the same `[specs/<id>/]` link, else appends. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=415 pass=415 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: A24 A30 close outer loop: ledger last, Status across both lanes

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A24 when a PR-lane feature lands, the ledger row is the last commit, after the code is on main`, `.fork/ci/test/feature-cli.acceptance.test.mjs::A30 Status reads Landed via sha after a fork-lane land; Spec landed after phase 1 and Landed via fork PR after phase 2 for a staged feature` (new)
- red: `node --test --test-name-pattern="^A(24|30) " .fork/ci/test/feature-cli.acceptance.test.mjs`
  -> both passed on first run (written after U203, A23, A28). Deliberate mutants, each restored exactly: A24 ledger commit before the Status commit -> 1 failed; A30 phase 1 writing Draft -> 1 failed
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=417 pass=417 fail=0 todo=0
- refactor: none needed
- note: test-after at the acceptance level; the mutants are the evidence
- tasks ticked: T036
- commit: (this commit)

## Cycle: U174 abandon refuses a landed feature

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U174 abandon refuses a feature whose Status reads Landed` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U174 abandon refuses a feature whose Status reads Landed"`
  -> `actual: 0` (abandon had no behavior)
- green: `abandon <id>` reads the Status on main and refuses "… has landed (…)". Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=418 pass=418 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U175 abandon writes a minimal spec.md when only the reservation exists

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U175 abandon writes a minimal spec.md with the title and the Status when the folder holds only the reservation record` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U175 abandon writes a minimal spec.md with the title and the Status when the folder holds only the reservation record"`
  -> `Error: Command failed: git show main:specs/011-dropped/spec.md` (nothing was written)
- green: `abandon` writes `Abandoned <today>` into the spec on main, or a minimal `# <id>` spec.md with that Status, and commits only that file under the lock through a grant. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=419 pass=419 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U176 abandon removes a clean, fully merged worktree and branch

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U176 abandon removes a clean worktree and branch whose commits are all on main` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U176 abandon removes a clean worktree and branch whose commits are all on main"`
  -> `AssertionError [ERR_ASSERTION]: The expression evaluated to a falsy value:` (the worktree was still there)
- green: `abandon` releases the feature everywhere and runs `cleanUp` on its branches; `cleanUp` now also keeps (and lists) a branch with commits not on main. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=420 pass=420 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: A31 close outer loop: abandon keeps unfinished work and merges nothing

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A31 abandon of a feature with a dirty worktree and an unmerged branch commits Abandoned, releases it, keeps and lists both, and merges nothing` (new)
- red: `node --test --test-name-pattern="^A31 " .fork/ci/test/feature-cli.acceptance.test.mjs`
  -> passed on first run (written after U174-U176). Deliberate mutant dropping `releaseEverywhere` from abandon -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=421 pass=421 fail=0 todo=0
- refactor: none needed
- note: test-after at the acceptance level; the mutant is the evidence
- commit: (this commit)

## Cycle: A41 close outer loop: tool commits carry only their own paths

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::A41 with another feature's file staged throughout, no tool commit carries a path beyond what that tool needs` (new)
- red: `node --test --test-name-pattern="^A41 " .fork/ci/test/feature-cli.acceptance.test.mjs`
  -> passed once its fixture was realistic (written after the tools). Deliberate mutant committing everything staged without `--only` -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=422 pass=422 fail=0 todo=0
- refactor: none needed
- note: fixture fixes before the passing run: `guardedForkRepo`'s upstream/main now points at an empty commit (it had marked specs/ as upstream-owned, so Principle V refused the setup commit), the setup commit runs before the checkout is held, and the fixture specs carry Status lines like every real spec
- tasks ticked: T026, T032, T035, T037, T038, T042, T043, T044, T071
- commit: (this commit)

## Cycle: U194 fork-ci runs check-status in an always-on step

- test: `.fork/ci/test/feature-docs.test.mjs::U194 the fork-ci self-test job runs feature.mjs check-status in an always-on Spec Status check step` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-docs.test.mjs "U194 the fork-ci self-test job runs feature.mjs check-status in an always-on Spec Status check step"`
  -> `AssertionError [ERR_ASSERTION]: no "Spec Status check" step in the self-test job`
- green: `.github/workflows/fork-ci.yml` self-test job gains "Spec Status check" (`node .fork/ci/bin/feature.mjs check-status`) right after the needed check, with no `if:`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=423 pass=423 fail=0 todo=0
- refactor: none needed
- note: actionlint not run locally (it is downloaded and checksum-verified only inside the workflow); quickstart and the push run cover it
- tasks ticked: T039, T045
- commit: (this commit)

## Cycle: U183 the constitution is v1.4.0 with a spec 010 Sync Impact entry

- test: `.fork/ci/test/feature-docs.test.mjs::U183 the constitution reads version 1.4.0, with a Sync Impact Report entry naming spec 010` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-docs.test.mjs "U183 the constitution reads version 1.4.0, with a Sync Impact Report entry naming spec 010"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /^\*\*Version\*\*: 1\.4\.0 \|/m`
- green: `.specify/memory/constitution.md`: Sync Impact Report entry 1.3.0 → 1.4.0 (MINOR, spec 010) and footer Version 1.4.0, Last Amended 2026-11-28. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=424 pass=424 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U184 the old fork-main-only rule is gone from the constitution

- test: `.fork/ci/test/feature-docs.test.mjs::U184 the constitution no longer says spec-kit commands must run from the fork-main checkout` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-docs.test.mjs "U184 the constitution no longer says spec-kit commands must run from the fork-main checkout"`
  -> ``AssertionError [ERR_ASSERTION]: The input was expected to not match the regular expression /Spec-kit commands \(`\/speckit-\*`\) MUST run from the fork-`main` checkout/``
- green: Lanes & Branching replaces that bullet with "Parallel sessions: one holding feature per checkout" (spec worktree per feature, made by `feature.mjs new`) and "Code worktrees for PR lanes" (absolute path in the plan, task paths rooted there). Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=425 pass=425 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: A36 close outer loop: the constitution states the parallel-sessions rule

- test: `.fork/ci/test/feature-docs.test.mjs::A36 the constitution Lanes & Branching runs spec-kit in the spec worktree, or fork-main for at most one feature, and keeps the code-worktree path rule` (new)
- red: `node --test --test-name-pattern="^A36 " .fork/ci/test/feature-docs.test.mjs`
  -> passed on first run (the U184 replacement already states it). Deliberate mutant weakening "at most one feature at a time" -> 1 failed; restored exactly
- green: no change beyond U184. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=426 pass=426 fail=0 todo=0
- refactor: none needed
- tasks ticked: T046, T050
- commit: (this commit)

## Cycle: A37 the runbook gives the start-up recipe

- test: `.fork/ci/test/feature-docs.test.mjs::A37 the runbook start-up recipe goes from feature.mjs new to a running session in the new spec worktree` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-docs.test.mjs "A37 the runbook start-up recipe goes from feature.mjs new to a running session in the new spec worktree"`
  -> `AssertionError [ERR_ASSERTION]: no "## Parallel sessions" section in .fork/README.md`
- green: `.fork/README.md` gains "## Parallel sessions" with "Start a new feature": `feature.mjs new`, the printed `cd … && claude` line, and specify filling the reserved folder. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=427 pass=427 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U185 the runbook says release, then set

- test: `.fork/ci/test/feature-docs.test.mjs::U185 the runbook names release-then-set in place of switch-and-switch-back` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-docs.test.mjs "U185 the runbook names release-then-set in place of switch-and-switch-back"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /release, then set/`
- green: Parallel sessions gains "Switch a checkout to another feature" (release, then set), and "The active feature, per checkout" drops "Switch back afterwards" for release-then-set. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=428 pass=428 fail=0 todo=0
- refactor: none needed
- note: the first green attempt still failed on case ("Release, then set"); the uncommitted test was made case-insensitive in the same cycle
- commit: (this commit)

## Cycle: U186 the runbook describes land and its two phases

- test: `.fork/ci/test/feature-docs.test.mjs::U186 the runbook describes land and its two phases for PR lanes` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-docs.test.mjs "U186 the runbook describes land and its two phases for PR lanes"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /node \.fork\/ci\/bin\/feature\.mjs land <id>/` (captured by the run above)
- green: Parallel sessions gains "Land a finished feature": gates, the fork lane, and phase 1 / phase 2 for PR lanes. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=429 pass=429 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U187 the runbook describes abandon

- test: `.fork/ci/test/feature-docs.test.mjs::U187 the runbook describes abandon` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-docs.test.mjs "U187 the runbook describes abandon"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /node \.fork\/ci\/bin\/feature\.mjs abandon <id>/` (captured above)
- green: Parallel sessions gains "Abandon a feature". Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=430 pass=430 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U188 the runbook gives tracker guidance

- test: `.fork/ci/test/feature-docs.test.mjs::U188 the runbook gives tracker guidance: pin per worktree, or auto` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-docs.test.mjs "U188 the runbook gives tracker guidance: pin per worktree, or auto"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /pin it per worktree/`
- green: Parallel sessions gains "Tracker panel": pin it per worktree, or `auto`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=431 pass=431 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U189 the runbook says owner-only commands run in the owner's terminal

- test: `.fork/ci/test/feature-docs.test.mjs::U189 the runbook says owner-only commands run in the owner own terminal` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-docs.test.mjs "U189 the runbook says owner-only commands run in the owner own terminal"`
  -> ``AssertionError [ERR_ASSERTION]: The input did not match the regular expression /`release`, `land`, `abandon` and a real `backfill-status` are owner-only…/``
- green: Parallel sessions gains "Who runs what": owner-only commands in your own terminal, what agents may run, and the `!` caveat (research R2). Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=432 pass=432 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: A38 the runbook documents the fallback and its limits

- test: `.fork/ci/test/feature-docs.test.mjs::A38 the runbook fallback says it fixes the active feature, not the shared staging area, numbering or the tracker pin` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-docs.test.mjs "A38 the runbook fallback says it fixes the active feature, not the shared staging area, numbering or the tracker pin"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /SPECIFY_FEATURE_DIRECTORY=specs\/<id> SPECIFY_FEATURE_NO_PERSIST=1 claude/`
- green: Parallel sessions gains "Fallback: a second session without a worktree" with the command and its limits. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=433 pass=433 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: A39 the runbook keeps the old procedure for 006, 007 and 009 only

- test: `.fork/ci/test/feature-docs.test.mjs::A39 the runbook keeps the old fork-main procedure, marked as applying only to 006, 007 and 009` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-docs.test.mjs "A39 the runbook keeps the old fork-main procedure, marked as applying only to 006, 007 and 009"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /In a feature's own spec worktree/` (captured above)
- green: "Where spec-kit runs" now points to the spec worktree and keeps the fork-main procedure only for 006, 007 and 009; staging step 1 is labelled the same way. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=434 pass=434 fail=0 todo=0
- refactor: none needed
- tasks ticked: T047, T072
- commit: (this commit)

## Cycle: U190 docs drift: every named subcommand exists

- test: `.fork/ci/test/feature-docs.test.mjs::U190 every feature.mjs <subcommand> named in the runbook, the CI README or the constitution is one the CLI accepts` (new)
- red: `node --test --test-name-pattern="^U190 " .fork/ci/test/feature-docs.test.mjs`
  -> passed on first run (the docs were written after the CLI). Deliberate mutant removing `abandon` from `FEATURE_COMMANDS` -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=435 pass=435 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U191 docs drift: every named option exists

- test: `.fork/ci/test/feature-docs.test.mjs::U191 every --option named next to feature.mjs in those docs is one the CLI accepts for that subcommand` (new)
- red: `node --test --test-name-pattern="^U191 " .fork/ci/test/feature-docs.test.mjs`
  -> passed on first run. Deliberate mutant removing `--pr` from `new` -> 1 failed; restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=436 pass=436 fail=0 todo=0
- refactor: none needed
- tasks ticked: T048, T051, T052
- commit: (this commit)

## Correction: U191 (the entry above is wrong)

- what was wrong: the U191 entry says its deliberate mutant (`--pr` removed from `new`) gave "1 failed". It did not: the run printed `ℹ fail 0`, and the close step used red text written before the run. U191 is reopened (PENDING); T048, T051 and T052, ticked on the strength of it, are unticked.
- cause: the test's pattern ``feature\.mjs (?!<)([a-z][\w-]*)([^\n`|]*)`` stopped at the first `|`, so `--lane fork|upstream|staged [--pr <N>]` never showed its `--pr`.
- fix: the pattern now runs to the closing backtick or the line end (`[^\n`]*`); the cycle is redone below with the mutant run first.
- commit: (this commit)

## Cycle: U191 docs drift: every named option exists (redone)

- test: `.fork/ci/test/feature-docs.test.mjs::U191 every --option named next to feature.mjs in those docs is one the CLI accepts for that subcommand` (new)
- red: `node --test --test-name-pattern="^U191 " .fork/ci/test/feature-docs.test.mjs`
  -> with the corrected pattern, passed on first run; deliberate mutant removing `--pr` from `new` -> `ℹ fail 1` (observed in this run, before closing); restored exactly
- green: test pattern corrected to read up to the closing backtick (see the correction entry); no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=436 pass=436 fail=0 todo=0
- refactor: none needed
- tasks ticked: T048, T051, T052
- commit: (this commit)

## Cycle: U192 the templates no longer say spec-kit runs from fork main

- test: `.fork/ci/test/feature-docs.test.mjs::U192 neither template says spec-kit commands run from the fork-main checkout` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-docs.test.mjs "U192 neither template says spec-kit commands run from the fork-main checkout"`
  -> `AssertionError [ERR_ASSERTION]: plan-template.md`
- green: plan-template Worktree wording: "none (the feature's spec worktree)", "spec-kit commands run in the feature's spec worktree"; tasks-template `<ROOT>` is the spec worktree for fork features. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=437 pass=437 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U193 the tasks template has a Post-merge recording phase

- test: `.fork/ci/test/feature-docs.test.mjs::U193 the tasks template has a Post-merge recording phase heading` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-docs.test.mjs "U193 the tasks template has a Post-merge recording phase heading"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /^## Phase N\+1: Post-merge recording/m`
- green: tasks-template gains "## Phase N+1: Post-merge recording" before Dependencies, explaining that land skips its open tasks. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=438 pass=438 fail=0 todo=0
- refactor: none needed
- tasks ticked: T049, T053
- commit: (this commit)

## Cycle: U197 template changes the docs tests read trigger the self-test

- test: `.fork/ci/test/self-test-needed.test.mjs::U197 a change under .specify/templates/ triggers the self-test (spec 010 docs tests read it)` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/self-test-needed.test.mjs "U197 a change under .specify/templates/ triggers the self-test (spec 010 docs tests read it)"`
  -> `actual: false`
- green: `self-test-needed.mjs` EXACT adds `.specify/templates/plan-template.md` and `tasks-template.md`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=439 pass=439 fail=0 todo=0
- refactor: none needed
- note: a first attempt widened the prefix to `.specify/templates/` and broke spec 003's U36 (`spec-template.md` must not trigger); reverted and narrowed to the two templates feature-docs reads, without touching U36
- commit: (this commit)

## Cycle: U198 specify-skill changes trigger the self-test

- test: `.fork/ci/test/self-test-needed.test.mjs::U198 a change to .claude/skills/speckit-specify/ triggers the self-test` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/self-test-needed.test.mjs "U198 a change to .claude/skills/speckit-specify/ triggers the self-test"`
  -> `actual: false`
- green: PREFIXES adds `.claude/skills/speckit-specify/`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=440 pass=440 fail=0 todo=0
- refactor: none needed
- commit: (this commit)

## Cycle: U199 other skills do not trigger the self-test

- test: `.fork/ci/test/self-test-needed.test.mjs::U199 a change to another skill, such as .claude/skills/speckit-plan/, does not trigger it` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/self-test-needed.test.mjs "U199 a change to another skill, such as .claude/skills/speckit-plan/, does not trigger it"`
  -> passed on first run. Deliberate mutant widening the prefix to `.claude/skills/speckit-` -> `pass=0 fail=1` (observed in a separate run before closing); restored exactly
- green: no implementation change. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=441 pass=441 fail=0 todo=0
- refactor: none needed
- tasks ticked: T055
- commit: (this commit)

## U28 amended (spec 005 test, owner decision)

- why: U195 needs `.claude/settings.json` to register the feature guard on the file-write hook, plus Bash PreToolUse and PostToolUse entries. Spec 005's U28 required exactly one PreToolUse entry with exactly one hook. The owner chose to amend U28 (2026-11-28), as with U29.
- change: `.fork/ci/test/principle-v-docs.test.mjs::U28` still requires the first PreToolUse entry to match `Write|Edit|MultiEdit|NotebookEdit` and its first hook to be the Principle V command with a 30 s timeout; it no longer requires that entry and hook to be the only ones.
- check: the amended test passes on the unchanged settings (4 pass); a mutant settings file with `--staged` instead of `--hook` fails it (`ℹ fail 1`, observed before this entry); restored exactly. Spec 005's acceptance `hookCommand()` reads the first command hook, which stays Principle V.
- commit: (this commit)

## Cycle: U195 settings.json registers the three feature-guard hooks

- test: `.fork/ci/test/feature-docs.test.mjs::U195 .claude/settings.json registers the file hook with both guards, Bash PreToolUse --bash-pre and Bash PostToolUse --bash-post, each with a 30 s timeout` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-docs.test.mjs "U195 .claude/settings.json registers the file hook with both guards, Bash PreToolUse --bash-pre and Bash PostToolUse --bash-post, each with a 30 s timeout"`
  -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:` (only the Principle V hook was registered)
- green: `.claude/settings.json`: the file-write entry runs Principle V then `feature-guard.mjs --hook`; a Bash PreToolUse entry runs `--bash-pre`; a Bash PostToolUse entry runs `--bash-post`; each 30 s. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=442 pass=442 fail=0 todo=0
- refactor: none needed
- note: before registering, the guard was run by hand on this checkout (own plan allowed, 009 spec denied, `ls` allowed with no post-message, about 0.05 s per call); U28 amended first by owner decision
- tasks ticked: T057, T058
- commit: (this commit)

## T058 in-session check (guard live)

- After registration, in this Claude Code session (holder `specs/010-parallel-sessions`): an Edit of `specs/009-stage-pr-513-mcp-auth-401/spec.md` was refused by the PreToolUse hook with "specs/009-stage-pr-513-mcp-auth-401 belongs to feature 009-stage-pr-513-mcp-auth-401; this session is held by 010-parallel-sessions; work on 009-stage-pr-513-mcp-auth-401 from its own worktree"; `git status` stayed clean. This entry itself was written by an Edit inside `specs/010-parallel-sessions/`, which the hook allowed.
- commit: (this commit)

## Notes: implement phase (Sonnet streams)

- Stream D (T001, T004, T052, T054) and Stream R (T002, T056) ran on Sonnet in isolated worktrees; both worktrees were created from fork `main` (`89bfd059`) instead of this branch and fast-forwarded themselves to `3ddb24ad` first. D merged as a fast-forward (`93d5054c`), R with a merge commit (`64e7fa30`); 447 tests pass (442 + 5 helper tests), no assertion changed.
- T001 finding (not fixed, owner decision): `core.hooksPath` is the absolute `/Users/mfelker/Projects/ob1/.fork/githooks` (from `.git/config`), so every worktree's commits run that hook. Code worktrees cut from upstream (`contrib-thought-attachments`, `atomizer-tests`) have no `.fork/ci/bin/`, so the hook's `node "$(git rev-parse --show-toplevel)/.fork/ci/bin/…"` cannot start there. This predates spec 010 (spec 005 assumed the relative `.fork/githooks`, which git skips in worktrees that lack it); the chained hook keeps the same assumption.

## Cycle: U204 Status dates are the local calendar date

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U204 Status dates written by land and abandon are the local calendar date, not UTC` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U204 Status dates written by land and abandon are the local calendar date, not UTC"`
  -> `AssertionError [ERR_ASSERTION]: Pacific/Pago_Pago` (the Status carried the UTC date)
- green: `today()` in `bin/feature.mjs` builds YYYY-MM-DD from local `getFullYear/getMonth/getDate`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=448 pass=448 fail=0 todo=0
- refactor: none needed
- note: found by Stream V (scratch quickstart: 2026-11-29 written at 19:48 EST on 2026-11-28). The first test used only UTC+14 and passed by timing; strengthened to two zones before the fix. The fix turned U175 and U203 red because their expectations were computed in UTC, i.e. they encoded the bug; both now use a local-date helper `localToday` (a test correction, stated here). The reservation record's `reserved` date in `reserve()` still uses UTC: reported, not changed
- commit: (this commit)

## Cycle: U205 pre-commit skips a checkout without .fork/ci

- test: `.fork/ci/test/feature-guard.acceptance.test.mjs::U205 pre-commit skips, with a one-line note, a checkout that has no .fork/ci (an upstream-cut code worktree)` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "U205 pre-commit skips, with a one-line note, a checkout that has no .fork/ci (an upstream-cut code worktree)"`
  -> `Error: Cannot find module '…/.fork/ci/bin/principle-v-guard.mjs'` (and the same for feature-guard.mjs): the commit was refused
- green: `.fork/githooks/pre-commit` exits 0 with "fork guards: no .fork/ci in this checkout (not a fork checkout), skipped" when the top level has no `.fork/ci`. Suite `node .fork/ci/bin/tdd.mjs suite` -> adapter node-plain pass; node --test: tests=449 pass=449 fail=0 todo=0
- refactor: none needed
- note: owner decision 2026-11-28 (core.hooksPath finding): restore the relative `.fork/githooks` and harden the hook. The live clone had an absolute hooksPath, so code worktrees (contrib-thought-attachments, atomizer-tests) could not commit
- commit: (this commit)

## core.hooksPath fixed (owner decision 2026-11-28)

- before: `.git/config` had `core.hookspath /Users/mfelker/Projects/ob1/.fork/githooks` (absolute). Running that hook in `contrib-thought-attachments` gave `Error: Cannot find module '…/contrib-thought-attachments/.fork/ci/bin/principle-v-guard.mjs'`, so code worktrees could not commit.
- fix 1 (code, U205): `.fork/githooks/pre-commit` exits 0 with a note when the checkout has no `.fork/ci`.
- fix 2 (config, outside git): `git -C /Users/mfelker/Projects/ob1 config core.hooksPath .fork/githooks`, the documented relative setting. Afterwards `git hook run --ignore-missing pre-commit` exits 0 with nothing staged in the fork-main checkout, the spec 010 worktree, `contrib-thought-attachments` and `atomizer-tests`.
- runbook: `.fork/README.md` (Principle V guard) now says to keep the path relative, and why.
- commit: (this commit)

## Cycle: U206 owner-only subcommands refuse in an agent shell

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U206 owner-only subcommands refuse in an agent shell (CLAUDECODE set), however the command is spelled` (new)
- setup (test infrastructure, before red): the child-env helpers in `feature-cli.acceptance`, `feature-guard.acceptance` and `tdd-cli` drop `CLAUDECODE` from `process.env`, as they already drop `SPECIFY_FEATURE_DIRECTORY`, so a suite run inside Claude Code is not an agent shell for the code under test. Suite stayed 449 of 449.
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U206 owner-only subcommands refuse in an agent shell (CLAUDECODE set), however the command is spelled"`
  -> `AssertionError [ERR_ASSERTION]: release:` (release exited 0 in an agent shell)
- green: `refuseAgentShell()` in `bin/feature.mjs` runs before dispatch and refuses release, land, abandon and backfill-status without `--dry-run` when `CLAUDECODE` is set. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=450 pass=450 fail=0
- mutant: dropping the `--dry-run` exemption -> `AssertionError [ERR_ASSERTION]: a dry run stays open to agents` (killed; file restored)
- refactor: none needed
- note: owner decision 2026-11-28 (open item 1, guard limit): harden and document. Stream V got past the text-match check with a shell function in a scratch clone. Documented in research R4 (known limit), FR-025, contracts/feature-cli.md (Common rules) and `.fork/README.md` "Who runs what". Cost: a `!` command in Claude Code likely carries `CLAUDECODE`, so the owner runs these from a real terminal (T062 confirms)
- commit: (this commit)

## Cycle: U207 backfill evidence comes from main's first-parent line

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U207 backfill-status takes its evidence from merges on main's first-parent line, not a stream merge into the feature branch` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U207 backfill-status takes its evidence from merges on main's first-parent line, not a stream merge into the feature branch"`
  -> actual `specs/003-f3: "Draft" → "Landed 2026-11-28 via 0d22537"  (evidence: 0d22537 [fork] Merge stream adapter into fork/tdd-extension (T022))`
- green: `--first-parent` on the backfill's merge log. Suite -> tests=451 pass=451 fail=0. Real dry run: 003 → #16 and 005 → #19 fixed, but 008 fell to Draft (PR #33 came in through `5860df41 Merge remote-tracking branch 'origin/main'`, off the first-parent line). Not committed alone: owner asked for a fallback (U208)
- note: owner decision 2026-11-28 (open item 2): first-parent merges, then a fallback
- commit: (this commit, with U208)

## Cycle: U208 backfill falls back to the full history

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U208 backfill-status falls back to any merge naming the branch when none is on main's first-parent line (a PR merged on GitHub while local main was ahead)` (new)
- red: same runner, U208 name -> actual output had no `specs/008-f8` line (a valid Draft with no first-parent evidence is left alone)
- green: `proposeStatus` takes `mainLine` (first-parent merges) and uses the merges naming the branch there, else those in `merges` (the full history). `backfillStatus` passes both. Suite -> tests=452 pass=452 fail=0. Real dry run `backfill-status --dry-run --repo /Users/mfelker/Projects/ob1`: 001–008 match the contracts/status.md table (#9, #15, #16, #20, #19, #21, #34, #33), 009 unchanged
- mutants: the rule without `mainLine` -> U207 fails; the rule without the fallback -> U208 fails (both killed; file restored)
- refactor: none needed
- also: research R4 records the security-review note that `env -u CLAUDECODE` clears the U206 check (owner to decide on a stronger check)
- commit: (this commit)

## Cycle: U209 the reservation's reserved date is local

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U209 the reservation record's reserved date is the local calendar date, not UTC` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U209 the reservation record's reserved date is the local calendar date, not UTC"`
  -> `AssertionError [ERR_ASSERTION]: Pacific/Pago_Pago` (the record carried the UTC date)
- green: `reserve()` in `bin/feature.mjs` uses `today()`, the local date U204 introduced. Suite -> tests=453 pass=453 fail=0
- refactor: none needed
- note: owner decision 2026-11-28 (open item 6, minor finding reported in the U204 cycle)
- commit: (this commit)

## Cycle: U210 one land refusal lists every problem

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U210 one land refusal lists every problem: the gates and the fork-main checkout together` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-cli.acceptance.test.mjs "U210 one land refusal lists every problem: the gates and the fork-main checkout together"`
  -> `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /staged in the fork-main checkout: specs\/009-f9\/spec\.md/` (the refusal stopped at the gates)
- green: `busyMain()` in `bin/feature.mjs` returns the fork-main checkout's blockers; `land` joins them to `gateProblems()` in one refusal `<id> is not ready to land; nothing was changed:`. Phase 2 keeps `refuseBusyMain()`, which now calls `busyMain()`. Suite -> tests=454 pass=454 fail=0
- mutant: leaving `busyMain()` out of the joined list -> the same AssertionError as red (killed; file restored)
- refactor: the split into `busyMain()` and `refuseBusyMain()` is the refactor
- also (doc only, owner decision 2026-11-28, open item 6): contracts/guard.md says `--bash-post` falls back to the session's newest snapshot; contracts/feature-cli.md lists `backfill-status --repo` and says land lists all problems in one refusal
- commit: (this commit)

## U35 amended (spec 003 test, owner decision)

- why: T069 (owner, 2026-11-28) puts a fork-wide grading rule in the rubric override as a second fork section. Spec 003's U35 required exactly one fork section, so the rule turned it red (`AssertionError [ERR_ASSERTION]: stray fork start delimiter`). The owner chose to amend U35 rather than move the rule out of the rubric.
- change: `.fork/ci/test/tdd-overrides.test.mjs::U35` still requires exactly one `staged-pr evidence` section with its text, and still requires the override to equal the base once every fork section is removed (the upgrade-safety property). It now allows further named `<!-- fork: … -->` sections, provided every start and end delimiter belongs to a matched section. Renamed "…adds only delimited fork sections".
- check: with the new rule present the file passes (4 pass). Mutant: an unmatched `<!-- fork: stray -->` at the end -> `stray fork start delimiter` (killed). Mutant: extra text outside the sections -> `override diverges from base outside the fork sections` (killed). Both restored (`cmp` equal).

## Cycle: U211 the rubric's first-run fork rule

- test: `.fork/ci/test/tdd-overrides.test.mjs::U211 rubric override: a first-run pass whose red is a recorded killed mutant is LIKELY; without one it stays TEST_AFTER` (new)
- red: the rubric override restored to HEAD (`git show HEAD:… >`), then `node .fork/ci/bin/tdd.mjs file .fork/ci/test/tdd-overrides.test.mjs`
  -> `AssertionError [ERR_ASSERTION]: first-run fork section missing`
- green: `.specify/templates/overrides/tdd-test-quality-rubric.md` gains the section `<!-- fork: first-run pass with a recorded mutant (owner rule 2026-11-28, spec 010 T069) -->`. Suite `node .fork/ci/bin/tdd.mjs suite` -> tests=455 pass=455 fail=0
- refactor: none needed
- note: T069 owner decisions (a) LIKELY by fork rule, (b) spec 005 U28/U29 accepted as superseded; both recorded in `tdd/verification.md` "Owner decisions"
- commit: (this commit)

## Remediation T070: U206 split; U212, U213 (verification Findings 1, 12)

- change: `.fork/ci/test/feature-cli.acceptance.test.mjs` U206 now checks only the four refusals and that the hold survives; U212 (new) runs `release` through a shell function and matches the refusal text, not just exit 1; U213 (new) runs `backfill-status --dry-run` with `CLAUDECODE=1` on `backfillRepo()` and asserts exit 0 and the 001 proposal line. Shared `AGENT` and `AGENT_REFUSAL()` replace three copies.
- red (strengthened test against a mutant): `bin/feature.mjs` `refuseAgentShell()` gains `if (process.env.CLAUDECODE && args['dry-run']) process.exit(2);` -> U213 `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:` (the old `assert.notEqual(status, 1)` passed this mutant); restored (`git diff --quiet`).
- green: U206, U212, U213 each `tests=1 pass=1`. Suite green.
- note: test-strengthening task, not a new production behavior; U212 and U213 are new ids for the two behaviors U206 used to carry (Finding 12, eager test).
- commit: (this commit)

## Remediation T071: an independent date oracle without a midnight race (verification Findings 2, 10)

- change: `.fork/ci/test/feature-cli.acceptance.test.mjs`: `localToday()` and the two inlined `node -e` copies of the `getFullYear/getMonth()+1/getDate` formula are replaced by `calendarDate(timeZone)`, which formats with `Intl.DateTimeFormat('en-CA', { timeZone })` (ICU time-zone data, not the Date getters `today()` uses). `datesAround(act, timeZone)` reads that date before and after the CLI run, and U203, U175, U204 and U209 accept exactly those values, so a run across midnight can't fail them.
- red (against a mutant): `bin/feature.mjs:271` `getMonth() + 1` -> `getMonth()` -> U203, U204 and U209 each `tests=1 pass=0 fail=1`; restored (`git diff --quiet`).
- caveat: the old in-test formula also caught this code-only mutant, since it kept its own `+ 1`. What T071 adds is independence: a mistake made in both the code and the test no longer cancels out, and the time zone now comes from `Intl`, not from the child's `TZ` alone.
- green: the four tests `tests=1 pass=1` each. Suite green.
- commit: (this commit)

## Remediation T072: U191 cannot pass on nothing (verification Finding 3)

- change: `.fork/ci/test/feature-docs.test.mjs` U191 first asserts that seven subcommand/option pairs are among those the docs name. `mentions()` is now `prose()` (the old `feature.mjs <sub> …` scan) plus `table()`, which reads the subcommand rows of the CI README's `### \`bin/feature.mjs\`` section. U190 benefits as well.
- red: with only the guard added, `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-docs.test.mjs "U191 every --option named next to feature.mjs in those docs is one the CLI accepts for that subcommand"` -> `AssertionError [ERR_ASSERTION]: expected the docs to name feature.mjs release --checkout`. This is a real gap the audit had not seen: the prose scan found only `new --lane` and `new --pr`, so most documented options had never been checked.
- green: adding `table()` -> the file `tests=19 pass=19`. Suite tests=457 pass=457.
- mutants: `release [--chekout <path>]` in the table -> the guard fails (`…release --checkout`). `land <id> [--force]` in the table -> the drift check fails (`.fork/ci/README.md (table): feature.mjs land --force`). Both restored (`git diff --quiet`).
- commit: (this commit)

## Remediation T073: spec 005 U29 pins the chained hook (verification Findings 4, 6, 16)

- change: `.fork/ci/test/principle-v-docs.test.mjs` U29. The `if (!text.includes('exec node'))` branch and the loose regex are replaced by three unconditional checks:
  - the exact line `root="$(git rev-parse --show-toplevel)"`;
  - the exact line `node "$root/.fork/ci/bin/principle-v-guard.mjs" --staged || status=1`;
  - the hook ends with `exit $status`.
  Renamed from "…execs the staged guard", since the hook no longer execs. Only spec 005's historical cycle log names the old title; its test list doesn't trace it.
- red (against mutants of `.fork/githooks/pre-commit`):
  - `root=` line removed -> `$root must be the top level`;
  - `|| status=1` removed -> `must run the guard with --staged from $root and record its failure`;
  - `exit $status` -> `exit 0` -> `must exit with the recorded status`.
  The old U29 passed the last two, because its regex anchored only the start of the line. Each restored (`git diff --quiet`; mode still 755).
- green: U29 `tests=1 pass=1`; suite tests=457 pass=457.
- note: completes owner decision T069(b). The spec 005 amendments are superseded behavior changes, and U29 is now at least as strict as the original exact-line pin, against the chained form.
- commit: (this commit)

## Remediation T074: commit spawns no longer inherit the session's feature env (verification Finding 7)

- red: `SPECIFY_FEATURE_DIRECTORY=specs/010-parallel-sessions node --test --test-isolation=none .fork/ci/test/` -> `fail 3` (U110, A41, and spec 005's A7 `principle-v-guard.acceptance.test.mjs`); with `=specs/009-f9` -> `fail 4` (A41, A7, U112, U113). The leak was wider than the audit found (U110, U112, U113): A41 and spec 005's A7 also broke, because the commit hook read the session's holder.
- green: `.fork/ci/test/helpers/git-fixture.mjs` exports `hookSafeEnv()` (process.env without `SPECIFY_FEATURE_DIRECTORY`, `CLAUDECODE`, `FORK_FEATURE_GRANT`), and `git()` uses it. It is also used by `feature-guard.acceptance` `tryCommit`, `feature-cli.acceptance` A21's plain commit, and `principle-v-guard.acceptance` `gitCommit` and A8's merge spawn. Only the env changed, no assertion. Results:
  - both values with `CLAUDECODE=1 FORK_FEATURE_GRANT=bogus`: `pass 457 fail 0`;
  - `SPECIFY_FEATURE_DIRECTORY=specs/010-parallel-sessions node .fork/ci/bin/tdd.mjs suite`: tests=457 pass=457.
- note: test-environment fix. A test that needs one of these variables passes it explicitly, as U167, U180 and A20 already do.
- commit: (this commit)

## Remediation T075: full test names in the A10–A20 trace cells (verification Finding 8)

- before: the cells read `…feature-guard.acceptance.test.mjs::A10` (id only), and `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.acceptance.test.mjs "A10"` matched 0 tests (exit 3).
- change: `tdd/test-list.md` only. Each cell now carries the exact `test('…')` title from the file.
- check: `single` on each of A10–A13, A15–A18, A20 (and A14) -> `tests=1 pass=1`.
- commit: (this commit)

## Remediation T076: U109 says why the commit was refused (verification Finding 9)

- change: `.fork/ci/test/feature-guard.acceptance.test.mjs` U109 keeps `status === 1`, and also matches `feature-guard: commit refused (spec 010, parallel sessions)` and `specs/012-new/reservation.json: specs/012-new belongs to feature 012-new; this session is held by 009-f9; …`. The expired grant is ignored and the normal rules refuse the path. The folder counts as existing because the staged file is on disk. My first expected line ("starting a new feature") was wrong, and the test failed on the unmutated code until it was corrected to the observed output, which matches the contract's folder rule.
- red (against mutants):
  - `bin/feature-guard.mjs` `stagedCheck()` gains `if (nonce) throw new Error('grant mutant');` -> the new U109 fails (`…did not match … commit refused`). Run against the same mutant, the old U109 (from `HEAD`) passed (`tests=1 pass=1`), since a crash also exits 1.
  - `lib/feature-state.mjs` `validGrant()` without its expiry check -> U109 fails (`Expected values to be strictly equal`).
  - Both restored (`git diff --quiet`).
- green: U109 `tests=1 pass=1`; suite tests=457 pass=457.
- commit: (this commit)

## Remediation T077: same-level duplicates (verification Finding 11)

- vetted each pair the smell pass named, by reading both tests:
  - **U162 / A1: duplicate.** A1 asserts `deepEqual(feature.json, { feature_directory: 'specs/011-foo-bar' })`, which is everything U162 asserted. U162's test is removed from `feature-cli.acceptance.test.mjs`; its row in `tdd/test-list.md` now traces to A1, with a note.
  - **U96 / A12: kept.** U96 pins `hookEventName: 'PreToolUse'` and `permissionDecision: 'deny'` (the hook JSON contract); A12 reads only the reason.
  - **U98 / A15: kept.** U98 pins the next step `run it by hand: node .fork/ci/bin/feature-guard.mjs --hook`; A15 matches only `^feature-guard failed:`.
  - **U99 / A18: kept.** U99 pins the full message `only the owner may run feature.mjs land; ask the owner to run it in their own terminal`; A18 matches `only the owner may run`.
  - **U101 / A19: kept.** U101 pins `changed the active feature of a checkout held by 011-foo; it was restored`; A19 matches `it was restored`.
  - **U163 / A1: kept.** U163 pins the `reserved 011-foo-bar` and `spec worktree: <path>` lines, which A1 never checks.
  - **A30 / U203: kept.** A30 runs both lanes end to end (fork, staged phase 1, staged phase 2). U203 pins the fork-lane format exactly. That is double-loop testing, not duplication.
  In each kept pair, one wrong-decision bug fails both tests, but a message or format bug fails only the U-test. The rubric's "pins what another test at the same level already pins" does not hold for them.
- check: mutant `lib/feature-state.mjs` `setActive()` writing `dir + 'x'` -> A1 `Expected values to be strictly deep-equal` (A1 still carries U162's assertion; it passes on clean code); restored (`git diff --quiet`).
- green: suite tests=456 pass=456 (457 minus U162's test).
- note: this narrows the audit finding from seven pairs to one, on evidence. The re-audit (T082) should re-judge the six kept pairs on its own.
- commit: (this commit)

## Remediation T078: the grant TTL is named (verification Finding 13)

- change: `const GRANT_TTL_MS = 60_000` is defined, citing data-model.md's Commit grant (`expires` +60 s), in `.fork/ci/test/feature-state.test.mjs` and `.fork/ci/test/feature-guard.acceptance.test.mjs`. The literals now read as boundaries:
  - `60_001` -> `GRANT_TTL_MS + 1` (U60);
  - `59_000` -> `GRANT_TTL_MS - 1000` (U61);
  - `120_000` -> `2 * GRANT_TTL_MS` (U109).
- check: mutant `lib/feature-state.mjs` `createGrant()` default `ttlMs = 61_000` -> `feature-state.test.mjs` `tests=17 pass=16 fail=1` (U60); restored (`git diff --quiet`). Suite tests=456 pass=456.
- commit: (this commit)

## Remediation T079: the git fixture helpers instead of hand-rolled calls (verification Finding 14)

- change: refactor of tests only, done mechanically and checked by count:
  - `git(repo, ['checkout', '-q', '-b', X(, base)])` -> `branch(repo, X(, base)); checkout(repo, X);`;
  - `git(repo, ['checkout', '-q', X])` -> `checkout(repo, X)`;
  - `git(repo, ['branch', X])` -> `branch(repo, X)`;
  - `git(repo, ['worktree', 'add', '-q', '-b', B, wt, 'main'])` -> `worktreeAdd(repo, wt, B, 'main')`.
  That is 8 calls in `feature-git.test.mjs` and 17 in `feature-cli.acceptance.test.mjs`; afterwards a grep finds none left. `helpers/git-fixture.mjs` now exports `identityEnv()`: `feature-cli.acceptance`'s `IDENTITY` is `identityEnv()` instead of a copied block, and `feature-guard.acceptance` `tryCommit` uses it instead of its separate `'O'` / `o@e.t` identity. `git(repo, ['branch', '-q', '-D', 'pr'])` stays, as there is no delete helper.
- check: no assertion changed. Suite tests=456 pass=456 before and after.
- commit: (this commit)

## Remediation T080: FR-027 coverage, owner decision (verification Finding 15)

- decision (owner, 2026-11-28): accept U182's text pin. No script writes the `**Feature Branch**` line (`grep` over `.specify/scripts`, `.fork/ci/lib`, `.fork/ci/bin` finds only its readers: `lib/tdd-status.mjs` and `bin/feature.mjs` backfill). The model writes it, following `.claude/skills/speckit-specify/SKILL.md` step 3, so there is no code path to run in a fixture. The readers are tested.
- declined alternative: a `check-status` rule failing a staged or upstream spec whose Feature Branch differs from its reservation's `codeBranch`.
- no code or test change.
- commit: (this commit)

## Remediation T081: A31 builds the scenario it claims (verification Finding 16)

- finding, made sharper: A31 used a fork-lane feature, which has no code branch. Its dirty spec worktree hit `cleanUp()`'s "uncommitted changes" `continue`, so the test checked one kept worktree and one line, and never the unmerged branch. US3-AS10 describes a dirty spec worktree *and* a code branch with 2 unmerged commits, and wants "both worktrees and branches kept and listed".
- change: A31 now uses `finishedStaged()`. It adds 2 commits in the code worktree, dirties the spec worktree, holds the feature, and abandons. It asserts:
  - one commit on main;
  - `Abandoned <date>`;
  - no merge;
  - the feature is released;
  - both worktrees exist and both branches are listed;
  - `kept <spec wt>: uncommitted changes` and `kept <code wt>: stage/pr-600-foo-bar has commits that are not on main`.
  Name unchanged, since it is now true. A shared `escape()` builds the path regexes (and closes the unescaped-path LOW for these lines).
- result on current code: pass. The code already met the scenario; only the test fixture fell short of it.
- red (against mutants of `bin/feature.mjs` `cleanUp()`):
  - the "has commits that are not on main" `console.log` dropped -> new A31 fails (`…did not match … ^kept`), while the old A31 (from `HEAD`) `tests=1 pass=1`;
  - the unmerged branch force-removed with its worktree -> new A31 fails (`both worktrees kept`), the old A31 passes.
  Restored (`git checkout`, `git diff --quiet`).
- green: suite tests=456 pass=456.
- commit: (this commit)

## Remediation T083: U103 catches a crashing --bash-post (re-audit Finding 1)

- change: `.fork/ci/test/feature-guard.acceptance.test.mjs` U103 asserts `r.status === 0` (the message is the stderr) and `r.stderr === ''`, before its existing `stdout === ''` and feature.json checks.
- red (against a mutant): `bin/feature-guard.mjs` `bashPost()`'s `if (!snap.holder) return;` -> `throw new Error("mutant")` -> new U103 fails (the assertion message is the crash's stack). The old U103 (from `HEAD`) passes that mutant (`tests=1 pass=1`). Restored (`git checkout`, `git diff --quiet`).
- green: suite tests=456 pass=456.
- note: the re-audit also observes that `--bash-post` is the only hook mode without an error wrapper. T083 pins the test. The wrapper itself is not in scope here and is noted for the owner (a crash there surfaces to the agent as a hook error rather than failing closed).
- commit: (this commit)

## Remediation T084: U126 proves "any case" (re-audit Finding 2)

- change: `.fork/ci/test/feature-land.test.mjs` U126 loops over `Phase 8: Landing and post-merge recording`, `Phase N+1: Post-merge recording` (the heading in `.specify/templates/tasks-template.md:174`) and `Phase 9: POST-MERGE`. Each must leave `gateProblems()` empty; the heading is the assertion message.
- red (against a mutant): `lib/feature-land.mjs` `/post-merge/i` -> `/post-merge/` -> new U126 fails (`AssertionError [ERR_ASSERTION]: Phase N+1: Post-merge recording`). The old U126 (from `HEAD`) passes that mutant. Restored (`git checkout`, `git diff --quiet`).
- green: suite tests=456 pass=456.
- commit: (this commit)

## Remediation T085: spec 003 U35 accepts only the reviewed fork sections (re-audit Finding 3)

- finding: the T069 amendment (cycle-log "U35 amended") let any delimited `<!-- fork: … -->` section into either override. The re-audit appended an unreviewed playbook section reading "Any agent may skip the red step." and U35 still passed. The test guarding the grading standard had lost its guard.
- change: `.fork/ci/test/tdd-overrides.test.mjs`. `ANY_SECTION` now captures the section name, and a `REVIEWED` table lists the allowed names per override, in order:
  - `tdd-test-quality-rubric.md`: `staged-pr evidence`, then `first-run pass with a recorded mutant (owner rule 2026-11-28, spec 010 T069)`;
  - `tdd-loop-playbook.md`: `staged-pr evidence`.
  U35 `deepEqual`s the found names to that list (`fork sections must be exactly the reviewed ones`). The base-equality, delimiter and staged-section checks are unchanged. A new fork section now needs a matching edit to `REVIEWED`, which makes it a reviewed test change.
- red (against the re-audit's mutant): `<!-- fork: unreviewed -->\nAny agent may skip the red step.\n<!-- /fork -->` appended to `.specify/templates/overrides/tdd-loop-playbook.md` -> new U35 fails. The T069 U35 (from `HEAD`) passes it (`tests=4 pass=4`). Restored (`git diff --quiet`).
- green: the file `tests=4 pass=4`; suite tests=456 pass=456.
- amendment record: this narrows the owner-approved T069 amendment back to exactly what T069 needed (one extra, named section). It tightens spec 003's test and loosens nothing.
- commit: (this commit)

## Cycle: U214 prefix-named feature folders are distinct (re-audit Finding 4, T086)

- test: `.fork/ci/test/feature-guard.test.mjs::U214 a feature folder whose name is a prefix of the holder's (or the other way round) is another feature's folder` (new)
- red: `node .fork/ci/bin/tdd.mjs single .fork/ci/test/feature-guard.test.mjs "U214 a feature folder whose name is a prefix of the holder's (or the other way round) is another feature's folder"` -> passed on first run: `lib/feature-guard.mjs:23` compares `folder !== name(holder)` exactly.
- deliberate mutants (fork first-run rule):
  - `!name(holder).startsWith(folder)` -> `AssertionError [ERR_ASSERTION]: specs/011-foo-bar writing specs/011-foo`;
  - `!folder.startsWith(name(holder))` -> `AssertionError [ERR_ASSERTION]: specs/011-foo writing specs/011-foo-bar`.
  Each restored (`git checkout`, `git diff --quiet`).
- green: no implementation change. Suite green.
- commit: (this commit)

## Remediation T087: U92 covers `node --eval` (re-audit Finding 5)

- change: `.fork/ci/test/feature-shell.test.mjs` U92 adds `node --eval "require('fs').writeFileSync(…feature.json…)"` and is renamed `U92 detects inline python -c, node -e or --eval, or deno eval code naming .specify/feature.json as a write`. The `tdd/test-list.md` row now matches.
- red (against a mutant): `lib/feature-shell.mjs` `node\s+(?:-e|--eval)` -> `node\s+-e` -> new U92 fails (`AssertionError … node --eval …`). The old `feature-shell.test.mjs` (from `HEAD`) passes it (`tests=13 pass=13`). Restored (`git checkout`, `git diff --quiet`).
- green: suite tests=457 pass=457.
- note: the agent's own Bash guard refused the first attempt at this edit, because the command text held a `python3 -c` together with the feature.json path. That is U92's rule working on its author; the edit was rerun from a script file.
- commit: (this commit)

## Remediation T088: allow checks assert a clean exit, deny checks say what they expected (re-audit Findings 6, 15)

- change, `.fork/ci/test/feature-guard.acceptance.test.mjs`:
  - `assertAllowed(r, label)` asserts exit 0, `stderr === ''` and `stdout === ''`. It replaces seven stdout-only checks: U95, U97 (`same`), U100, A11, and the inline `guard('--hook', …).stdout === ''` checks in A16, A17 and A20. U103 already had its own stricter check (T083).
  - `reasonOf(r)` asserts `stdout !== ''` (`expected a deny, got an allow (exit N): <stderr>`) and `permissionDecision === 'deny'` before returning the reason.
- change, `.fork/ci/test/feature-cli.acceptance.test.mjs`: `fileHook()` returns the spawn result, not just stdout. A14 matches `.stdout` for the deny, and checks exit 0 and empty stderr and stdout for the allow.
- mutants (each restored, `git checkout`, `git diff --quiet`):
  - R2 (re-audit), `lib/feature-guard.mjs` new-folder rule returns `{ allowed: true }` -> new A10 `AssertionError [ERR_ASSERTION]: expected a deny, got an allow (exit 0)`. The old A10 failed with `SyntaxError: Unexpected end of JSON input`.
  - A load-time crash: `throw new Error('load-time mutant')` before `bin/feature-guard.mjs`'s dispatch -> new A11 `expected an allow: exit 1: …`. The old A11 (from `HEAD`) passes it (`tests=1 pass=1`). U95 already checked status, so it caught this before too.
- green: the file `tests=30 pass=30`; suite tests=457 pass=457.
- commit: (this commit)

## Cycle: U215, U216 the shared spawn env and identity (re-audit Findings 7, 12, T089)

- tests: `.fork/ci/test/git-fixture.test.mjs::U215 hookSafeEnv drops the variables that steer the fork hooks and node:test, and keeps the rest` and `::U216 identityEnv gives the fixture owner as author and committer, or the identities passed` (new). U215 sets the variables on `process.env` for the call and restores the original env in `finally`.
- red: U215 -> `AssertionError [ERR_ASSERTION]: NODE_TEST_CONTEXT` (`hookSafeEnv()` kept it). U216 passed on its first run (`identityEnv()` existed since T079); deliberate mutant `GIT_COMMITTER_EMAIL: author.email` in `helpers/git-fixture.mjs` -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal` (fork first-run rule); restored.
- green: `hookSafeEnv()` also drops `NODE_TEST_CONTEXT`. These hand-rolled strips are replaced by `hookSafeEnv()`, with no assertion changed:
  - `feature-cli.acceptance.test.mjs`: `feature()`, `featureAsync()`, `fileHook()` and U212's wrapped spawn;
  - `feature-guard.acceptance.test.mjs`: `guard()`;
  - `tdd-cli.test.mjs`: two spawns;
  - `principle-v-guard.acceptance.test.mjs` (spec 005): `gitCommit`.
  Spec 005's two copies of the owner identity become `...identityEnv()`.
- slip, fixed before commit: the import helper first put `import { hookSafeEnv }` inside `tdd-cli.test.mjs`'s `ENV_PROBE` template string (the last `import` line in the file), giving `ReferenceError: hookSafeEnv is not defined` in 12 tests. The import moved to the module header, and the template is byte-identical to before.
- check: suite tests=459 pass=459. With `SPECIFY_FEATURE_DIRECTORY=specs/010-parallel-sessions CLAUDECODE=1 FORK_FEATURE_GRANT=bogus`: tests=459 pass=459.
- commit: (this commit)

## Remediation T090: A30 pins US3-AS9 exactly, in both lanes (re-audit Finding 8)

- decision (owner, 2026-11-29): keep and strengthen A30, so every acceptance scenario keeps its own A test (A1–A39). The re-audit had judged it redundant with U203, A23 and A28.
- change: `.fork/ci/test/feature-cli.acceptance.test.mjs` A30. A `landed()` helper runs `land` inside `datesAround()` and asserts exit 0 for each of the three calls. The Status is compared exactly:
  - fork lane: `Landed <date> via <git log --merges -1 %h>`;
  - staged phase 1: `Spec landed — awaiting fork PR`;
  - staged phase 2: `Landed <date> via fork PR #41`.
  The old regexes accepted any date and any 7+ hex SHA.
- mutants on `bin/feature.mjs` phase 2 (each restored, `git checkout`):
  - `pr: forkPr + 1` -> new A30 fails (`staged phase 2: Landed … #42`); the old A30 failed too.
  - `date: '2000-01-01'` -> new A30 fails (`staged phase 2: Landed 2000-01-01 …`); the old A30 (from `HEAD`) passed (`tests=1 pass=1`).
- green: A30 `tests=1 pass=1`; suite tests=459 pass=459.
- commit: (this commit)

## Remediation T091: U172 and U173 use real ledger values; U65 can't pass by directory order (re-audit Findings 9, 10)

- change: `.fork/ci/test/feature-cli.acceptance.test.mjs`:
  - U172 runs phase 2 inside `datesAround()` and asserts exit 0. It compares the nine cells exactly to `head` (`rev-parse --short=12 origin/stage/pr-600-foo-bar`), `mergeSha` (`rev-parse --short=8 origin/main`) and one of the dates. Before, it masked the date and the merge sha as `DATE` and `` `MERGE` ``.
  - U173 also checks that the replaced Title (`foo-bar`), Head SHA and "Merged into fork" cells hold the new values.
- change: `.fork/ci/test/feature-state.test.mjs` U65 writes `tu-z` (T0), `tu-m` (T0+5 s, the newest) and `tu-a` (T0+1 s). The newest is neither first nor last by name, nor first or last written.
- mutants (each restored, `git checkout`, `git diff --quiet`):
  - `bin/feature.mjs` ledger `mergeSha` from `record.codeBranch` (the PR head) -> new U172 fails (row mismatch) and new U173 fails (`Merged into fork replaced`). The old U172 (from `HEAD`) passes it (`tests=1 pass=1`).
  - `lib/feature-state.mjs` `findSnapshot()` returns `all.at(-1)` -> new U65 fails; the old U65 passes it.
  - `findSnapshot()` returns `all[0]` -> new U65 fails (the old one failed too).
- green: suite tests=459 pass=459.
- commit: (this commit)

## Remediation T092: one mechanism per acceptance test; labelled assertions (re-audit Finding 11)

- change, `.fork/ci/test/feature-guard.acceptance.test.mjs`:
  - A15 keeps only the file-hook deny on unreadable input. **A42** (new) holds the commit-hook refusal on an unreadable `feature.json`.
  - A19 keeps only the pre-hook deny of `echo … > .specify/feature.json`. **A43** (new) holds the post-hook restore and its message.
- change, `.fork/ci/test/feature-cli.acceptance.test.mjs`:
  - A35 keeps the staged-file refusal (main unchanged, the file left staged). **A44** (new) holds "an unrelated unstaged edit does not block, and is left in place".
  - A1's nine assertions and A28's seven get messages (A31's style). A28's ancestry check, which used to rely on `git()` throwing, is `assert.doesNotThrow(…, 'main contains origin/main (fast-forward)')`. A1's start line uses `escape()`.
- test list: A15, A19 and A35 rows are narrowed to their one mechanism. A42, A43 and A44 are added after A41, each tracing the same scenario and FRs as its parent (US2-AS6, US2-AS10, US3-AS14).
- slip, fixed before commit: A42's title `checkout's` first broke the file (`SyntaxError: missing ) after argument list`, the suite dropped to 431 tests); it is now escaped in the source.
- check: `single` on A15, A19, A35, A42, A43, A44 -> `tests=1 pass=1` each. Suite tests=462 pass=462. No assertion was weakened: every assertion of the three old tests is in exactly one of the six.
- commit: (this commit)

## Remediation T093: LOW findings (re-audit Findings 13, 14, 16)

- U197 (`self-test-needed.test.mjs`), renamed `U197 a change to the plan or tasks template triggers the self-test (spec 010 docs tests read them)`, asserts both `.specify/templates/tasks-template.md` and `plan-template.md` with labels. The old name claimed all of `.specify/templates/`; U36 rightly keeps `spec-template.md` out. Mutant: `plan-template.md` dropped from `lib/self-test-needed.mjs` -> `AssertionError [ERR_ASSERTION]: plan template` (the old U197 passed it); restored.
- unescaped regex paths in `feature-cli.acceptance.test.mjs` (U163 `spec worktree:`, U181 `held in …`, U165 `released … in`, A31-era kept line) now use the shared `escape()`.
- `mustRun(repo, args)` asserts a setup step's exit 0 with the stderr as message. It replaces 8 unchecked `feature(repo, […])` statements in U171, U172, U173, U174, U175, U176 and A24. A30's were already checked in T090.
- `git-fixture.test.mjs`: the empty-bare-remote `rev-parse` throw now has a matcher (`/Needed a single revision|unknown revision|fatal/`), and the detached-HEAD `symbolic-ref` throw `{ status: 1 }`, each with a message.
- U68 is renamed `…keeps a snapshot exactly 24 hours old (the boundary is not stale)`, which is what its `now: T0 - DAY` tests. The test-list rows of U197 and U68 match.
- process (Finding 13): from this point on, every mutant line in the cycle log records the decisive failure line (as T083–T093 do), not only `1 failed`. The earlier first-run entries stay as written. The re-audit's 9 replays of them all killed.
- green: suite tests=462 pass=462; U197 and U68 `tests=1 pass=1` through `single`.
- not done: `realpathSync(makeRepo().dir)` repeated in 5 places (Finding 16, duplicated setup) is left as is; T093 did not name it.
- commit: (this commit)

## Remediation T095: a pre-merge heading after a post-merge one ends the exemption (re-audit T094 Finding 1, HIGH)

- change: `.fork/ci/test/feature-land.test.mjs` U125 keeps its case and adds `## Phase 8: Landing and post-merge recording` (open T064) followed by `## Phase 9: TDD remediation` (open T082). `gateProblems()` must return exactly `['open pre-merge task T082']`.
- red (against the re-audit's mutant): `lib/feature-land.mjs` `postMerge = /post-merge/i.test(line)` -> `postMerge = postMerge || /post-merge/i.test(line)` -> new U125 fails with `AssertionError [ERR_ASSERTION]: a later pre-merge section`. The old U125 (from `HEAD`) passes it (`tests=1 pass=1 fail=0`). Source restored (`git diff --quiet`).
- why it matters: under that mutant, this feature's own open T082/T094/T107 would stop blocking `land`.
- green: suite tests=462 pass=462.
- commit: (this commit)

## Cycle: U217 a tool commit is seen running both commit guards (re-audit T094 Finding 2, HIGH, T096)

- test: `.fork/ci/test/feature-cli.acceptance.test.mjs::U217 a tool commit runs the commit hooks: both guards check the reservation commit with --staged` (new).
- method: `new` runs with `NODE_OPTIONS=--require <trace.cjs>`. The preload appends `process.argv.slice(1)` to a log, but only in a process whose script is `principle-v-guard.mjs` or `feature-guard.mjs`, i.e. the guards the fixture's real `.fork/githooks/pre-commit` starts. The test asserts the log is exactly those two, with `--staged`, in that order.
- why not the task's first idea: a tool commit is `git commit --only <paths>`, so a separately staged upstream path never reaches the hook's index, and a refusal through it can't be provoked.
- red: passed on first run (the hooks do run). Deliberate mutant (fork first-run rule): `lib/feature-git.mjs` `commitPaths()` with `'--no-verify'` -> `AssertionError [ERR_ASSERTION]: the pre-commit hook ran both guards, in order`. Restored (`git diff --quiet`). The re-audit found no earlier test that fails this mutant.
- green: suite green.
- commit: (this commit)

## Remediation T097: the backfill's evidence date is checked against a past merge date (re-audit T094 Finding 3, HIGH; before T064)

- change, `.fork/ci/test/helpers/git-fixture.mjs`: `merge(…, { date })` sets `GIT_AUTHOR_DATE` and `GIT_COMMITTER_DATE`.
- change, `.fork/ci/test/feature-cli.acceptance.test.mjs`: `backfillRepo()` merges PR #9 on `PR9_DATE = '2026-11-24T12:00:00+00:00'`; U207's stream merge on 2026-11-24 and PR #16 on 2026-11-25; U208's PR #33 on 2026-11-27. Exact dates are now asserted:
  - U177's proposal: `Landed 2026-11-24 via fork PR #9`;
  - U178's committed Status: the same, labelled `the merge date, not today`;
  - U207: `Landed 2026-11-25 via fork PR #16`;
  - U208: `Landed 2026-11-27 via fork PR #33`.
  Before, every fixture merged "now" and the tests matched `\d{4}-\d{2}-\d{2}`.
- red (against the re-audit's mutant): `bin/feature.mjs` backfill `return { sha, date: new Date().toLocaleDateString('sv'), subject }` -> U177, U207, U208 fail (`…did not match the regular expression /^specs…`), U178 fails (`the merge date, not today`). The old versions, run with `HEAD`'s test file *and* `HEAD`'s helper, each pass it (`tests=1 pass=1 fail=0`). Restored (`git checkout`, `git diff --quiet`).
- green: suite tests=463 pass=463.
- note: one adapter suite run right after the mutant loop reported `pass=462 fail=1` without a name. Five later runs (two adapter, three direct `node --test`) were clean, so the flaky test is not identified. Recorded here so the re-audit can look at determinism.
- commit: (this commit)

## Remediation T098: A28 proves phase 2 fast-forwards (re-audit T094 Finding 4, HIGH)

- change: `.fork/ci/test/feature-cli.acceptance.test.mjs` A28 adds, after its ancestry check:
  - `git rev-list --merges origin/main..main` is `''` (`phase 2 adds no merge commit`);
  - `main~2` equals `origin/main` (`main is origin/main plus two commits`: the Status commit, then the ledger row).
- red (against the re-audit's mutant): `bin/feature.mjs:132` `['merge', '-q', '--ff-only', 'origin/main']` -> `['merge', '-q', '--no-ff', '-m', 'mutant merge', 'origin/main']` -> new A28 `AssertionError [ERR_ASSERTION]: phase 2 adds no merge commit`. The old A28 (from `HEAD`) passes it (`tests=1 pass=1 fail=0`). Source restored.
- green: suite tests=463 pass=463.
- commit: (this commit)

## Remediation T099: recorded reds for the split tests A42, A43, A44 (re-audit T094 Finding 5)

- why: T092 split these out of A15, A19 and A35 without a red of their own, so the re-audit graded them `TEST_AFTER`. Under the fork first-run rule each needs a recorded killed mutant of the code it pins.
- A42 `…the commit hook refuses the commit with feature-guard failed:`: mutant `bin/feature-guard.mjs` `--staged` catch `process.exitCode = 1` -> `= 0` -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:` (exit 0, not 1).
- A43 `…the shell post-hook restores an indirect change of feature.json and says so`: mutant `bin/feature-guard.mjs` `bashPost()` `writeFileSync(file, snap.featureJson)` removed -> `AssertionError [ERR_ASSERTION]: feature.json restored`.
- A44 `land is not blocked by an unrelated unstaged edit…`: mutant `lib/feature-land.mjs` `mainBlockers()` `modified.filter(p => touched.includes(p))` -> `modified` -> `AssertionError [ERR_ASSERTION]: feature: refused: 011-foo-bar is not ready to land; nothing wa…`.
- each restored (`git checkout`, `git diff --quiet`). Suite tests=463 pass=463.
- commit: (this commit)

## Cycle: U218, U219 the shell hook modes fail closed (re-audit T094 Finding 7, owner decision T101)

- decision (owner, 2026-11-29): wrap `--bash-pre` and `--bash-post` so a failure fails closed, as `contracts/guard.md:5` ("Every mode fails closed") and FR-015/FR-025 say. Accepted cost: a broken guard blocks every Bash command in a held checkout until it is fixed, as `--hook` already does for file writes.
- tests: `.fork/ci/test/feature-guard.acceptance.test.mjs`:
  - `::U218 --bash-pre fails closed: on input it cannot read it denies the command with feature-guard failed: and how to run it by hand`;
  - `::U219 --bash-post fails closed: on input it cannot read it returns a block reason saying it could not check`.
  Both are new; each sends `{not json`.
- red: each `node .fork/ci/bin/tdd.mjs single …` -> `AssertionError [ERR_ASSERTION]: <anonymous_script>:1`. The guard exited 1 with a raw `JSON.parse` error on stderr, and Claude Code treats that as a non-blocking hook error, so the command would have run.
- green: `bin/feature-guard.mjs` adds `bashPreGuarded()`, which catches into `denyJson('feature-guard failed: <msg>. The command was refused; fix the guard or run it by hand: node .fork/ci/bin/feature-guard.mjs --bash-pre')`, and `bashPostGuarded()`, which catches into `{ decision: 'block', reason: 'feature-guard failed: <msg>. It could not check whether the command changed the active feature; run node .fork/ci/bin/feature.mjs where, and fix the guard or run it by hand: … --bash-post' }`. The dispatch calls them. U218, U219 `tests=1 pass=1`; suite tests=465 pass=465.
- check: the T083 crash mutant (`if (!snap.holder) throw`) now produces the block message instead of a crash, and U103 still fails on it (`Expected values to be strictly equal`, since stdout is no longer empty). The mutant was reverted by exact text, so the wrappers were kept; `grep -c mutant` is 0.
- refactor: none needed.
- commit: (this commit)

## Cycle: U220–U222 the stale-lock report and snapshot pruning are wired in (re-audit T094 Finding 8, owner decision T102)

- decision (owner, 2026-11-29): wire both, so the code does what data-model.md promises. A stale lock "is reported and never removed automatically" (line 70). "Snapshots older than 24 h are removed by the next pre-hook" (line 82).
- U221 (CLI, new): a fork repo with `.git/fork-feature/lock/owner.json` naming an exited pid, started 60 min ago. `new` must refuse within 10 s with `…; it looks stale (older than 10 minutes and pid <pid> is gone). It is never removed automatically: check that no feature.mjs command is running, then remove it by hand: rm -r '<lock>'`, keep the lock, and reserve nothing.
  - red: `AssertionError [ERR_ASSERTION]: refused without waiting out the 30 s lock timeout`.
  - green: `lib/feature-git.mjs` `acquireLock()` checks `lockIsStale(dir)` on each `EEXIST` and throws that message.
  - mutant `if (false && lockIsStale(dir))` -> the same red line (killed).
- U220 (unit, new): an old lock whose pid is alive is not stale. It passed on first run, because `lockIsStale()` already had `&& !isAlive(owner.pid)`. Deliberate mutant `&& true` -> `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:` (fork first-run rule). A CLI form would have to wait out the 30 s timeout, so this case stays a unit test.
- U222 (acceptance, new): a 25 h old and a 23 h old snapshot are written, then `--bash-pre` runs for a new tool call. The old one must be gone, the young one kept, and the new one written.
  - red: `AssertionError [ERR_ASSERTION]: the 25 h old snapshot is removed`.
  - green: `bin/feature-guard.mjs` `bashPre()` calls `pruneSnapshots(await stateDir(root))` before `writeSnapshot()`.
  - mutant: the call commented out -> the same red line (killed).
- every mutant restored (`cmp`). `git grep -n 'lockIsStale\|pruneSnapshots' -- .fork/ci/bin .fork/ci/lib` shows a caller for each. Suite tests=468 pass=468.
- docs: `data-model.md` line 70 now says the command refuses at once, naming the lock stale and how to remove it by hand.
- commit: (this commit)

## Remediation T100: A13 asserts a clean allow (re-audit T094 Finding 6)

- change: `.fork/ci/test/feature-guard.acceptance.test.mjs` A13 uses `assertAllowed(guard('--hook', …), rel)` for `specs/009-f9/tasks.md` and `specs/011-foo/tasks.md`. T088 had missed A13, which still checked `stdout === ''` only.
- red (against a mutant): `bin/feature-guard.mjs` `--hook` dispatch replaced by `process.stderr.write('mutant\n'); process.exit(1);` -> new A13 `AssertionError [ERR_ASSERTION]: specs/009-f9/tasks.md: exit 1: mutant`. The old A13 (from `HEAD`) passes it (`tests=1 pass=1 fail=0`). Restored.
- commit: (this commit, with T103–T105)

## Remediation T103: only the exact `(post-merge)` marker exempts a task (re-audit T094 Finding 9)

- change: `.fork/ci/test/feature-land.test.mjs` U125 adds `## Phase 3: User Story 1` with an open `T011 [US1] prepare post-merge notes`; `gateProblems()` must return `['open pre-merge task T011']`.
- red (against a mutant): `lib/feature-land.mjs` `line.includes("(post-merge)")` -> `line.includes("post-merge")` -> new U125 `AssertionError [ERR_ASSERTION]: a task that only mentions post-merge`. The old U125 passes it. Restored.
- commit: (this commit, with T100, T104, T105)

## Remediation T104: `.specify` must start a path segment (re-audit T094 Finding 10)

- change: `.fork/ci/test/feature-shell.test.mjs` U94 adds `echo '{}' > x.specify/feature.json` and `… > foo/my.specify/feature.json`, both of which must not count as writes to the active feature. The task named `foo/.specify-old/feature.json`; that path never matched `\.specify/feature\.json`, so it couldn't tell the boundary apart. The two used here do.
- red (against a mutant): `lib/feature-shell.mjs` `ACTIVE` without its `(?:^|[\s'"=/])` prefix -> new U94 `AssertionError [ERR_ASSERTION]: x.specify/`. The old U94 passes it. Restored.
- commit: (this commit, with T100, T103, T105)

## Remediation T105: U110 proves its hook ran (re-audit T094 Finding 11)

- change: `.fork/ci/test/feature-guard.acceptance.test.mjs` U110, after its `--only` commit of the holder's own `plan.md`, tries `git commit --only -- specs/011-foo/stray.md` in the same repo. It must throw with `specs/011-foo/stray.md: specs/011-foo belongs to feature 011-foo`, and HEAD must not move (`the stray commit was refused`). Before, U110 passed whether or not a hook ran.
- red (against a mutant): the test with `installFeatureHook(repo)` skipped -> new U110 `AssertionError [ERR_ASSERTION]: Missing expected exception.`. The old U110, likewise without the hook, passes (`tests=1 pass=1 fail=0`).
- green: suite tests=468 pass=468.
- commit: (this commit, with T100, T103, T104)

## Remediation T106: LOW findings (re-audit T094 Findings 12, 13)

- U61 (`feature-state.test.mjs`) is renamed `U61 a grant is valid up to and including its expiry instant, exactly 60 s after it was issued`. It asserts validity at `T0 + GRANT_TTL_MS - 1` and at `T0 + GRANT_TTL_MS`; U60 already pins `+ 1`. Mutants in `lib/feature-state.mjs`:
  - V2, TTL `60_000` -> `59_500`: `AssertionError [ERR_ASSERTION]: 1 ms before expiry`;
  - V3, `now > expires` -> `>=`: `AssertionError [ERR_ASSERTION]: at the expiry instant`.
  The old `feature-state.test.mjs` passes both (`tests=17 pass=17 fail=0`). Restored.
- names now match what the tests assert:
  - A25 `land keeps a worktree with uncommitted work and lists it` (unmerged work is A31's);
  - U204 `Status dates written by abandon are the local calendar date, not UTC` (`land` uses the same `today()`, pinned by U203).
  The test-list rows match.
- U166 also asserts no `.specify/feature.json` is created, HEAD is unchanged and `git status --short` is empty. Mutant: `release()` writes `feature.json` when unheld -> new U166 `AssertionError [ERR_ASSERTION]: no feature.json created`; the old U166 passes it. Restored.
- `mustRun` in U203 (`land`) and U204 (`new`).
- A24's ancestry check is `assert.doesNotThrow(…, 'the code is on main before the ledger commit')`.
- `shQuote(path)` (single quotes, embedded `'` escaped) is used in U212's `sh -c` and `installFeatureHook`'s pre-commit script, in both acceptance files.
- `git-fixture.test.mjs`: the empty-remote matcher `/Needed a single revision|unknown revision|fatal/` -> `/Needed a single revision/` (git's actual message).
- not done (not in T106): the duplicated `specs/001-010` loop and tooling copy, `realpathSync(makeRepo().dir)` ×5, and Finding 14 (fixtures copy the working tree's `.fork/ci`, not `HEAD`).
- green: suite tests=468 pass=468; U61, A25, U204, U166 each `tests=1 pass=1` through `single`.
- commit: (this commit)

## Remediation T108: U170 has a bystander checkout (re-audit T107 Finding 1)

- change: `.fork/ci/test/feature-cli.acceptance.test.mjs` U170 adds a worktree `.worktrees/bystander` whose `.specify/feature.json` holds `specs/009-f9`. After `land`, it asserts that file still exists (`a checkout holding another feature keeps its feature.json`) and is byte-identical (`… is left alone`). The existence check comes first so a failure is an assertion, not an `ENOENT` from `readFileSync`.
- red (against a mutant): F7, `bin/feature.mjs` `releaseEverywhere()` ``if (held === `specs/${id}`) clearActive(path);`` -> `if (held) clearActive(path);` -> new U170 `AssertionError [ERR_ASSERTION]: a checkout holding another feature keeps its feature.json`. The old U170 (from `HEAD`) passes it (`tests=1 pass=1 fail=0`). Restored.
- green: suite tests=468 pass=468.
- commit: (this commit)

## Remediation T109: abandon releases the feature's holders and only them (re-audit T107 Finding 2)

- change: new U223 in `.fork/ci/test/feature-cli.acceptance.test.mjs` (FR-030). A fork-lane `new dropped`; fork-main's `.specify/feature.json` holds `specs/009-f9`; a worktree `.worktrees/side` holds `specs/011-dropped`. After `abandon 011-dropped`, the side worktree's `feature.json` is gone, and fork-main's exists and is byte-identical. A31 is unchanged: its fork-main checkout holds the abandoned feature, which keeps that case covered.
- red (against a mutant): AB, `bin/feature.mjs` `abandon()` `releaseEverywhere(main, id);` -> `clearActive(main);` -> U223 `AssertionError [ERR_ASSERTION]: the worktree holding the abandoned feature is released`. The old test file passes it (`tests=66 pass=66 fail=0`). Restored.
- green: suite tests=470 pass=470.
- commit: (this commit, with T110)

## Remediation T110: abandon keeps the rest of spec.md (re-audit T107 Finding 3)

- deviation from the task text: the task asked for the check in A31. A31's fixture has `spec.md` only on the spec branch, so `git show main:specs/<id>/spec.md` fails, `specText` is null and `abandon` writes the 3-line stub. The F6 mutant is in the `if (specText)` branch, which A31 never reaches. A numstat check added to A31 fails on the real code (`3\t0`) and says nothing about F6.
- change: new U224 in `.fork/ci/test/feature-cli.acceptance.test.mjs` (FR-030). A fork-lane `new dropped`, then a 9-line `specs/011-dropped/spec.md` (Feature Branch, Status, a Requirements section) committed to main. After `abandon`, the Status line reads `Abandoned <date>` and `git diff --numstat <before> main -- <spec.md>` is `1\t1\t<spec.md>`.
- red (against a mutant): F6, `bin/feature.mjs` `abandon()` `if (specText)` branch writes `# ${id}\n\n**Status**: ${abandoned}\n` -> U224 `AssertionError [ERR_ASSERTION]: only the Status line of spec.md changed`. The old test file passes it (`tests=66 pass=66 fail=0`). Restored.
- green: suite tests=470 pass=470.
- commit: (this commit, with T109)

## Remediation T111: the lock's liveness check is pinned without a stub (re-audit T107 Finding 4)

- change: `.fork/ci/test/feature-git.test.mjs` adds `exitedPid()` (spawns a node process, returns its pid after asserting `process.kill(pid, 0)` throws `ESRCH`) and two tests:
  - U225: `lockIsStale()` with the default `isAlive` on a 60-minute-old lock: owned by `process.pid` -> `false`; owned by `exitedPid()` -> `true`;
  - U226: `acquireLock(dir, { timeoutMs: 300 })` on a 60-minute-old lock owned by `process.pid` throws `^lock is held by pid <pid> since `, does not match `/stale/`, and leaves the lock in place. <!-- markdownlint-disable-line MD038 -->
  U44, U45 and U220 stub `isAlive`, so before this nothing ran `pidAlive`'s live branch.
- red (against mutants):
  - S3, `lib/feature-git.mjs` `acquireLock()` `if (lockIsStale(dir)) {` -> `if (lockIsStale(dir, { isAlive: () => false })) {` -> U226 `AssertionError [ERR_ASSERTION]: a live session's lock is never called stale` (U225 passes: it calls `lockIsStale` directly);
  - S3b, `pidAlive()` `return true;` -> `return false;` -> U225 `AssertionError [ERR_ASSERTION]: a lock owned by a live pid is not stale`, and U226 as above.
  The old `feature-git.test.mjs` passes both (`tests=17 pass=17 fail=0`), and so does U221. Restored.
- green: suite tests=472 pass=472.
- commit: (this commit)

## Remediation T112: negative-control sweep (re-audit T107 verdict paragraph)

Every test-list row whose text says *every*, *only*, *release(s)*, *remove(s)* or *keep(s)* (53 rows) was checked: does the fixture hold something the command must leave alone, and does the test assert it was left alone?

- changed (3), each with a killed over-applying mutant the old file passed (`tests=68 pass=68 fail=0`):
  - A22 and U176 add `bystanderWorktree(repo)`: a clean `.worktrees/spec-012-other` on `fork/spec-012-other`, all of whose commits are on main. After `land` (A22) and `abandon` (U176), it and its branch must remain. Mutant C1, `bin/feature.mjs` `cleanUp()` iterating `[...branches, ...every fork/spec-* branch]` -> both `AssertionError [ERR_ASSERTION]: another feature's clean worktree is kept`.
  - U165 adds a worktree `side` holding the same feature (`specs/009-f9`); after `release` in fork-main, its hold must remain. Mutant R1, `release()` `clearActive(root)` -> `releaseEverywhere(mainCheckout(root), <id>)` -> `AssertionError [ERR_ASSERTION]: another checkout holding the same feature keeps its hold`.
  Restored after each.
- already controlled (checked, no change):
  - holds: U170 (T108), U223 (T109), A31 (kept worktrees and branches, nothing merged), U166 (no `feature.json`, no commit, clean status), U167 (refusal), A28 (releases via `releaseEverywhere`, pinned by U170 and U223);
  - commits: A7 and A21 (unrelated staged and unstaged changes stay put), U178 (exact `diff-tree` file list), U224 (T110), A41 (exact file list per tool commit);
  - removals: A25 and A31 (dirty or unmerged work kept and listed), U44 and U221 (stale lock left in place), U225 and U226 (T111), U67/U68/U222 (younger snapshots and the 24 h boundary kept), U102 (restored byte for byte), U175 (minimal stub only when no `spec.md` exists; U224 covers the other branch).
- not state-changing (no negative control applies):
  - decisions on one checkout: A14, A16, A17, U43, U71;
  - owner-only classification and refusal: A18, U80, U82–U88, U99, U206, U212;
  - classification and phase selection: U110, U115, U120, U143;
  - refusal listing: U210; env filter (asserts the kept keys): U215; output: U163;
  - docs: A36, A39, U185, U189, U190, U191; existing behavior: U200.
- green: suite tests=472 pass=472.
- commit: (this commit)

## Remediation T113: the shell hooks fail closed on an unreadable feature.json (re-audit T107 Finding 5)

- change: `.fork/ci/test/feature-guard.acceptance.test.mjs`, two tests (FR-015):
  - U227: a held checkout whose `feature.json` is `{broken`; `--bash-pre` on `ls` denies with `^feature-guard failed: \.specify/feature\.json is not valid JSON: … --bash-pre`;
  - U228: `--bash-pre` snapshots a valid hold for `node ./tool.mjs`, the file becomes `{broken`, and `--bash-post` must return `decision: "block"` and restore the file byte for byte.
- deviation from the task text: the task expected a block from `--bash-post` when `feature.json` is `{broken`. `--bash-post` never reads the file through `holder()`; it compares the raw text with the pre-hook's snapshot. A corrupt file before the command is denied by the pre-hook (U227), so the post-hook's case is a command that corrupts the file. U228's command text hides the write, as U102's does; a visible redirect into the active-feature file is denied by the pre-hook before it runs.
- red (against mutants, `bin/feature-guard.mjs`):
  - M1, `bashPre()` `const held = holder(root);` inside `try {} catch {}` -> U227 `AssertionError [ERR_ASSERTION]: a command in a checkout with an unreadable feature.json is denied`;
  - M2, `bashPreGuarded()` `if (e instanceof SyntaxError)` before the deny -> U227, the same line (U218's stdin error is a `SyntaxError`, so U218 passes it);
  - P1, `bashPost()` returns early when `holder(root)` throws -> U228 `AssertionError [ERR_ASSERTION]: the post-hook blocks`.
  The old test file passes all three (`tests=35 pass=35 fail=0`). Restored.
- green: suite tests=474 pass=474.
- commit: (this commit)

## T114: snapshot pruning is safe under parallel sessions, and --bash-post deletes its snapshot (re-audit T107 Finding 6)

- owner decision (2026-11-29): make pruning safe, and make `--bash-post` delete the snapshot as `data-model.md` says (both code changes, not doc amendments).
- red (tests first, against the code at `600f0863`):
  - U229 (`feature-state.test.mjs`): an old snapshot plus a half-written `partial.json` in one session -> `AssertionError [ERR_ASSERTION]: Got unwanted exception: an unparsable snapshot does not stop the prune`;
  - U230: pruning a session's only old snapshot -> `AssertionError [ERR_ASSERTION]: the emptied session folder is kept`;
  - U231 (`feature-guard.acceptance.test.mjs`): 2,000 snapshots 25 h old in 200 sessions, then 6 `--bash-pre` processes at once, each in its own session -> `AssertionError [ERR_ASSERTION]: parallel --bash-pre 1`, whose reason is `feature-guard failed: ENOENT: no such file or directory, open …` (the race the audit reproduced);
  - U232: `--bash-pre` then an unchanged `--bash-post` -> `AssertionError [ERR_ASSERTION]: deleted after an unchanged command`.
- green:
  - `lib/feature-state.mjs` `pruneSnapshots()`: a session folder that can't be read is skipped, a file that vanishes or can't be parsed is skipped, old files are removed with `force: true`, and no session folder is removed (its writer may be about to write into it). New `deleteSnapshot()`.
  - `findSnapshot()` returns `null`, not `undefined`, for an emptied session folder. U67 caught this: it expects `null`, which it used to get because the folder was gone.
  - `bin/feature-guard.mjs` `bashPost()` deletes the tool call's snapshot right after reading it, before any return.
  - `data-model.md` Shell snapshot: pruning skips vanished or unparsable files and never removes a session folder.
  - U229–U232 pass; U231 passed three more reruns.
- mutants (each killed, restored to the fixed code):
  - K1, prune rethrows on an unparsable file -> U229 `Got unwanted exception`;
  - K2, prune removes emptied session folders again -> U230 `the emptied session folder is kept`;
  - K3, `bashPost()` without `deleteSnapshot` -> U232 `deleted after an unchanged command`;
  - `findSnapshot()` without `?? null` -> U67 (seen while going green).
- green: suite tests=478 pass=478.
- commit: (this commit)

## T115: the lock refusals are `feature: refused:` lines (re-audit T107 Finding 7)

- red (tests first, against `3e93895f`):
  - U221 (`feature-cli.acceptance.test.mjs`) also asserts `/^feature: refused: lock is held by /m` and no `/^\s+at /m` line -> `AssertionError [ERR_ASSERTION]: reported as feature: refused:` (stderr was the uncaught `Error` and its stack);
  - U226 (`feature-git.test.mjs`) asserts the timeout refusal is a `LockBusy` -> `SyntaxError: The requested module '../lib/feature-git.mjs' does not provide an export named 'LockBusy'`.
- green: `lib/feature-git.mjs` exports `class LockBusy extends Error`, and `acquireLock()` throws it for the stale refusal and the timeout refusal. `bin/feature.mjs`'s top-level handler reports `Refusal` or `LockBusy` as `feature: refused: <message>`, exit 1 (`contracts/feature-cli.md` Common rules). Both tests pass.
- mutants (each killed, restored to the fixed code):
  - the timeout `throw new LockBusy(` -> `throw new Error(` -> U226 `the timeout refusal is a LockBusy, which feature.mjs reports as feature: refused:`;
  - the handler without `|| e instanceof LockBusy` -> U221 `reported as feature: refused:`.
- not covered end to end: the timeout refusal through the CLI, which would wait out the 30 s timeout. U226 pins its class; the handler mapping is the one U221 pins.
- green: suite tests=478 pass=478.
- commit: (this commit)

## Remediation T116: list names every holder (re-audit T107 Finding 8)

- change: `.fork/ci/test/feature-cli.acceptance.test.mjs` U181, after `new foo-bar`, makes the fork-main checkout hold `specs/011-foo-bar` as well as the spec worktree, and asserts the exact line `011-foo-bar  (reserved)  fork  held in <fork-main>, <spec worktree>` (worktree-list order, fork-main first).
- red (against a mutant): L1, `bin/feature.mjs` `list()` `held.join(', ')` -> `held[0]` -> new U181 `AssertionError [ERR_ASSERTION]: both holders, fork-main first`. The old U181 passes it (`tests=1 pass=1 fail=0`). Restored.
- green: suite tests=478 pass=478.
- commit: (this commit)

## Remediation T117: land writes the local calendar date in every zone (re-audit T107 Finding 9)

- change (`.fork/ci/test/feature-cli.acceptance.test.mjs`, FR-026):
  - U203, renamed `… Landed <local calendar date> via <merge sha>, not the UTC date`, runs its fork-lane `land` once under `TZ=Pacific/Kiritimati` (UTC+14) and once under `TZ=Pacific/Pago_Pago` (UTC-11), each with `datesAround(…, tz)`;
  - new U233: a staged feature under each zone; phase 1, push, fork PR #41 merged, then phase 2. The Status must read `Landed <local date> via fork PR #41` and the ledger row `| <local date> via [fork #41]`.
  A30 is unchanged; U233 carries the zone check for phase 2, so A30's two-lane walk-through doesn't run twice per zone.
- red (against mutants, each `today()` -> `new Date().toISOString().slice(0, 10)` in `bin/feature.mjs`), run at 17:26 UTC:
  - D1, `land()` fork-lane Status -> U203 `AssertionError [ERR_ASSERTION]: Pacific/Kiritimati`; the old U203 passes it;
  - D2, `phase2()` Status -> U233 `Pacific/Kiritimati: Status`; A30 passes it;
  - D3, `phase2()` ledger row date -> U233 `Pacific/Kiritimati: ledger row`; A30 passes it.
  At any instant one of the two zones is on a different date than UTC, so these fail at any hour. Restored.
- green: suite tests=479 pass=479.
- commit: (this commit)

## T118: where prints the checkout and the lane (re-audit T107 Finding 10)

- owner decision (2026-11-29): print the lane, as `contracts/feature-cli.md` says, rather than drop it from the contract.
- red (test first): U180 (`feature-cli.acceptance.test.mjs`, renamed `… the checkout and the lane`) asserts the whole `where` output: unheld -> `holder: none`, `checkout: <repo>`, `lane: -`; held through `feature.json` by `specs/009-f9`, which has no reservation record -> `lane: -`; after `new foo-bar --lane fork`, held through `SPECIFY_FEATURE_DIRECTORY` by `specs/011-foo-bar` -> `lane: fork`. Against the code at `61af5754`: `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal` (no lane line).
- green: `bin/feature.mjs` `where()` prints `lane: <lane>`, read from `main:<holder>/reservation.json` in the fork-main checkout, `-` when unheld or there is no record. `contracts/feature-cli.md` `where` names the three lines.
- mutants (each killed, restored to the fixed code):
  - W1, no `checkout:` line (the task's mutant) -> U180 `Expected values to be strictly equal`; the old U180 passes it (`tests=1 pass=1 fail=0`);
  - W2, `lane: -` always -> U180 `the lane from the reservation record on main`.
- green: suite tests=479 pass=479.
- commit: (this commit)

## Remediation T119: set honours --checkout and an env holder (re-audit T107 Finding 11)

- change: `.fork/ci/test/feature-cli.acceptance.test.mjs`, two tests:
  - U234 (FR-011): from the unheld fork-main checkout, `set 009-f9 --checkout <.worktrees/side>` prints `set 009-f9 in <side>`, writes the side worktree's `feature.json`, and leaves fork-main unheld;
  - U235 (FR-014): `set 009-f9` with `SPECIFY_FEATURE_DIRECTORY=specs/010-f10` exits 1 with `feature: refused: … 010-f10` and writes no `feature.json`.
- red (against mutants, `bin/feature.mjs` `set()`):
  - SC, `toplevel(checkout ?? process.cwd())` -> `toplevel(process.cwd())` -> U234 `The input did not match the regular expression /^set 009-f9 in …/`;
  - SE, `holder(root)` -> `holder(root, {})` -> U235 `Expected values to be strictly equal` (exit 0, not 1).
  The old test file passes both (`tests=69 pass=69 fail=0`). Restored.
- green: suite tests=481 pass=481.
- commit: (this commit)

## Remediation T120: upsertLedger unit tests (re-audit T107 Finding 12)

- change: `.fork/ci/test/feature-land.test.mjs` imports `upsertLedger` and adds three exact-text tests over a small ledger (`LEDGER`, a heading and a two-column-header table with one row):
  - U236: appending `ROW_011` to the ledger ending in `\n`, `\n\n\n` or nothing gives `LEDGER + ROW_011 + '\n'`, with no blank line that would end the table;
  - U237: a ledger with an old `specs/011-foo/` row and a later `specs/012-b/` row: the 011 row is replaced in place, the 012 row kept;
  - U238: a prose line mentioning `[specs/011-foo/]` above the table is kept, and the row is appended.
- red (against mutants, `lib/feature-land.mjs` `upsertLedger()`):
  - UP1, `text.replace(/\n*$/, '').split('\n')` -> `text.split('\n')` -> U236 `AssertionError [ERR_ASSERTION]: "\n"` (and U237, U238);
  - UP2, `l.startsWith('|') && l.includes(spec)` -> `l.includes(spec)` -> U238 `Expected values to be strictly equal` (the prose line was replaced).
  The audit (T107, Finding 12) recorded both surviving the suite at `ffb5a469`; with them applied, the only failing tests are the new ones. Restored.
- green: suite tests=484 pass=484.
- commit: (this commit)

## Remediation T121: a different --pr does not resume a reservation (re-audit T107 Finding 13)

- change: new U239 in `.fork/ci/test/feature-cli.acceptance.test.mjs` (FR-010). A file blocks `.worktrees/stage-pr-600-foo-bar`, so `new foo-bar --lane staged --pr 600` exits 3 after reserving 011. Then `new foo-bar --lane staged --pr 601` must exit 1 with `feature: refused: name "foo-bar" is already used by specs/011-stage-pr-600-foo-bar`, leave `main` where it was, and create no `stage-pr-601-foo-bar` worktree.
- first draft wrong: it expected the 601 rerun to take number 012. The real code refuses it (feature names are unique, FR-010), which is the behavior to pin. Corrected before committing.
- red (against a mutant): `bin/feature.mjs` `resumableReservation()` without `&& samePr` resumes 600's reservation for the 601 run -> U239 `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /^feature: refused: name …/`. The old test file passes it (`tests=71 pass=71 fail=0`). Restored.
- green: suite tests=485 pass=485.
- commit: (this commit)

## Remediation T122: A24 asserts the committed ledger row (re-audit T107 Finding 14)

- change: `.fork/ci/test/feature-cli.acceptance.test.mjs` A24, after its existing checks, reads `main:.fork/staged-prs.md` and asserts exactly one line names `[specs/<id>/]` (`one ledger row for the spec`), that line matches the landed row shape (upstream `#600`, kind `staged`, `… via [fork #41](…) (`<8-hex sha>`)`, status `staged`, notes `—`; `the landed row`), and it is the file's last line (`appended as the last line of the table`). A24 stays separate from A28: A28 walks phase 2's ordering, A24 the ledger content.
- red (against a mutant): `bin/feature.mjs` `phase2()` `writeFileSync(ledger, upsertLedger(readFileSync(ledger, 'utf8'), row))` -> `writeFileSync(ledger, readFileSync(ledger, 'utf8') + '\n')` -> new A24 `AssertionError [ERR_ASSERTION]: one ledger row for the spec`. The old A24 passes it (`tests=1 pass=1 fail=0`): the commit still touches only the ledger. Restored.
- green: suite tests=485 pass=485.
- commit: (this commit)

## Remediation T123: U125 split into one test per case (re-audit T107 Finding 15)

- change: `.fork/ci/test/feature-land.test.mjs` U125 keeps its first case (an open task under `## Phase 3: User Story 1` -> `['open pre-merge task T011']`). Its two later cases are now tests of their own, with test-list rows (FR-017):
  - U240 `a pre-merge heading after a post-merge one ends the exemption` (T095's case);
  - U241 `only the exact (post-merge) marker exempts a task; one that mentions post-merge work does not` (T103's case).
  No assertion changed; each keeps its input and expected list.
- mutants replayed (`lib/feature-land.mjs` `gateProblems()`), each failing exactly one test:
  - V7, `postMerge = /post-merge/i.test(line)` -> `postMerge = postMerge || /post-merge/i.test(line)` -> U240 fails, U125 and U241 pass;
  - V8, `!line.includes("(post-merge)")` -> `!line.includes("post-merge")` -> U241 fails, U125 and U240 pass.
  Restored.
- green: suite tests=487 pass=487.
- commit: (this commit)

## Remediation T124: LOW findings (re-audit T107 Finding 16)

- U207 and U208 (`feature-cli.acceptance.test.mjs`): their merge dates are named constants beside `PR9_DATE` (`STREAM_DATE` 2026-11-24, `PR16_DATE` 2026-11-25, `PR33_DATE` 2026-11-27), and the expected `Landed <date> via fork PR #…` lines are built from them (`PR16_DATE.slice(0, 10)`), so a date is written once.
- U221: right after spawning the short-lived process, `assert.throws(() => process.kill(Number(dead), 0), { code: 'ESRCH' })`, so a reused pid fails the setup visibly instead of making the lock look live. The `< 10_000` ms check is unchanged (the 30 s timeout it guards against is far beyond it).
- `lib/feature-git.mjs` `acquireLock()`: in the stale path, reading `owner.json` again is wrapped; if the lock was removed since `lockIsStale()` read it, the loop `continue`s and tries `mkdirSync` again, instead of throwing a raw `ENOENT`. Not covered by a test: it needs the lock removed between two reads in the same call.
- `lib/feature-land.mjs` `upsertLedger()`'s comment now says the row is appended as the last line (the ledger ends with its table), which is what it does.
- not done: U217's `existsSync(log) ? … : []` (the audit judged it not vacuous).
- green: U207, U208, U221 each `tests=1 pass=1`; suite tests=487 pass=487.
- commit: (this commit)

## Remediation T126: U242, land picks only its own fork PR merge (re-audit T125 Finding 1)

- change: new U242 in `.fork/ci/test/feature-cli.acceptance.test.mjs` (FR-018, FR-019). After phase 1 and a push, a commit made with `git commit-tree` on main is pushed as `stage/pr-700-other` and merged on origin as fork PR #52. `land` must stop with `merge the fork PR, then run land again`, leaving main, the ledger and both worktrees as they were. Once #41 merges, `land` writes `Landed <date> via fork PR #41`, and the one ledger row names `[fork #41]` and not `#52`.
- first run (against existing code): `tests=1 pass=1`; the code was already correct, so the evidence is the mutant (fork first-run rule).
- red (against a mutant): `bin/feature.mjs` `forkPrNumber()` ``/^Merge pull request #\d+ /.test(sub) && sub.endsWith(`/${codeBranch}`)`` -> `/^Merge pull request #\d+ /.test(sub)` -> U242 `AssertionError [ERR_ASSERTION]: another PR merge does not count as the feature PR` (actual: phase 2 ran, `main is 2 commits ahead of origin/main`). The old A28 passes it (`tests=1 pass=1`). Restored.
- green: suite tests=488 pass=488.
- commit: (this commit)

## Remediation T127: U232 keeps a parallel call's snapshot (re-audit T125 Finding 2)

- change: `.fork/ci/test/feature-guard.acceptance.test.mjs` U232 first runs `--bash-pre` for `tu-other` (`sleep 5`, standing for a parallel Bash call in the same session `s1`), then the existing `tu-same` pair. After `tu-same`'s `--bash-post`, `snapshots/s1/tu-other.json` must still exist (`the snapshot of a parallel call in the same session is kept`); `tu-other`'s own `--bash-post` then prints nothing and deletes it. The row now says "and only that one".
- first run (against existing code): `tests=1 pass=1`; the evidence is the mutant (fork first-run rule).
- red (against a mutant): `lib/feature-state.mjs` `deleteSnapshot()` ``rmSync(join(snapshotDir(stateDir, sessionId), `${toolUseId}.json`), { force: true })`` -> `rmSync(snapshotDir(stateDir, sessionId), { recursive: true, force: true })` -> U232 `AssertionError [ERR_ASSERTION]: the snapshot of a parallel call in the same session is kept`. The old U232 (from `git show HEAD:`) passes it (`tests=1 pass=1`). Restored.
- green: suite tests=488 pass=488.
- commit: (this commit)

## Remediation T128: A33 holds a reservation-only spec folder (re-audit T125 Finding 3)

- change: `.fork/ci/test/feature-cli.acceptance.test.mjs` A33 commits `specs/010-reserved/reservation.json` (no `spec.md`) before running `check-status` and `backfill-status`, so the fixture has the shape main has while a feature is in flight. The final `check-status` must still exit 0; its failure message now includes stderr.
- first run (against existing code): `tests=1 pass=1`; the evidence is the mutant (fork first-run rule).
- red (against a mutant): `bin/feature.mjs` `checkStatus()` drop ``if (!files.includes(`specs/${id}/spec.md`)) continue;`` -> A33 fails, `Command failed: git ... show HEAD:specs/010-reserved/spec.md`. The old A33 passes it (`tests=1 pass=1`). Restored.
- green: suite tests=488 pass=488.
- commit: (this commit)

## Remediation T129: U181 end-anchors the unheld feature's line (re-audit T125 Finding 4)

- change: `.fork/ci/test/feature-cli.acceptance.test.mjs` U181 `/^009-f9\s+Draft\s+-/m` -> `/^009-f9\s+Draft\s+-$/m`, so a `held in …` suffix on a feature nobody holds fails it.
- first run (against existing code): `tests=1 pass=1`; the evidence is the mutant (fork first-run rule).
- red (against a mutant): `bin/feature.mjs` `list()` ``holders.filter(h => h.held === `specs/${folder}`)`` -> `holders.filter(h => h.held)` -> U181 `AssertionError [ERR_ASSERTION]: an unheld feature lists no holders`. The old U181 passes it (`tests=1 pass=1`). Restored.
- green: suite tests=488 pass=488.
- commit: (this commit)

## Remediation T130: U158 refuses a name used only by a spec branch (re-audit T125 Finding 5)

- change: `.fork/ci/test/feature-cli.acceptance.test.mjs` U158 adds a second case: branch `fork/spec-012-baz`, no `specs/012-baz` on main. `new baz --lane fork` exits 1 with `feature: refused: name "baz" is already used by branch fork/spec-012-baz`, and main does not move.
- first run (against existing code): `tests=1 pass=1`; the evidence is the mutant (fork first-run rule).
- red (against a mutant): `bin/feature.mjs` `refuseUsedName()` ``b.endsWith(`/${name}`) || b.endsWith(`-${name}`)`` -> ``b.endsWith(`/${name}`)`` -> U158 `AssertionError [ERR_ASSERTION]: a name used only by a fork/spec-<n>-<name> branch is refused`. The old U158 passes it (`tests=1 pass=1`). Restored.
- green: suite tests=488 pass=488.
- commit: (this commit)

## Remediation T131: U77 and U93 pin the guard regexes' anchors (re-audit T125 Finding 6)

- change: `.fork/ci/test/feature-guard.test.mjs` U77 adds `docs/specs/009-x/a.md` to its allowed paths (a nested `specs/` is not the top-level folder). `.fork/ci/test/feature-shell.test.mjs` U93 adds `sed -n 1p .specify/feature.json` and `perl -ne print .specify/feature.json` to its read-only commands (no `-i`).
- first run (against existing code): both `tests=1 pass=1`; the evidence is the mutants (fork first-run rule).
- red (against mutants), one at a time:
  - `lib/feature-guard.mjs` `/^specs\/([^/]+)\//` -> `/specs\/([^/]+)\//` -> U77 `AssertionError [ERR_ASSERTION]: docs/specs/009-x/a.md`; U93 passes; the old U77 passes it. Restored.
  - `lib/feature-shell.mjs` `(?:sed|perl)\s+(?:-\w*\s+)*-\w*i` -> `(?:sed|perl)\s` -> U93 `AssertionError [ERR_ASSERTION]: sed -n 1p .specify/feature.json`; U77 passes; the old U93 passes it. Restored.
- green: suite tests=488 pass=488.
- commit: (this commit)

## Remediation T132: parseStatus checks the SHA form's date and rejects PR #0 (re-audit T125 Finding 7, FM8)

- change: `.fork/ci/test/feature-model.test.mjs` U34 adds `parseStatus('Landed 2026-13-01 via abc1234') === null`. New U243 `U243 rejects fork PR #0 and a PR number with a leading zero` (FR-026): `#0` and `#09` are rejected.
- first run (against existing code): both `tests=1 pass=1`; the evidence is the mutants (fork first-run rule).
- red (against mutants), one at a time:
  - `lib/feature-model.mjs` `if (sha && isDate(sha[1]))` -> `if (sha)` -> U34 `AssertionError [ERR_ASSERTION]: the SHA form checks its date too`; U243 passes. Restored.
  - `via fork PR #([1-9]\d*)$` -> `via fork PR #(\d+)$` -> U243 `AssertionError [ERR_ASSERTION]: #0`; U34 passes. Restored.
  The old `feature-model.test.mjs` (from `git show HEAD:`) passes under each (`tests=35 pass=35`).
- green: suite tests=489 pass=489.
- commit: (this commit)

## Remediation T133: U244, --bash-post deletes an unheld checkout's snapshot (re-audit T125 Finding 8)

- change: new U244 `U244 --bash-post in an unheld checkout deletes its snapshot too` in `.fork/ci/test/feature-guard.acceptance.test.mjs` (FR-011, FR-015). `heldRepo(null)`; `--bash-pre` for `tu-free` writes `snapshots/s1/tu-free.json`; `--bash-post` prints nothing and the file is gone.
- first run (against existing code): `tests=1 pass=1`; the evidence is the mutant (fork first-run rule).
- red (against a mutant): `bin/feature-guard.mjs` `bashPost()` moves `deleteSnapshot(...)` after `if (!snap.holder) return;` -> U244 `AssertionError [ERR_ASSERTION]: the snapshot is deleted`. U232 passes it, and so does the old acceptance file from `git show HEAD:` (`tests=39 pass=39`). Restored.
- green: suite tests=490 pass=490.
- commit: (this commit)

## Remediation T134: U245, land with origin unreachable changes nothing (re-audit T125 Finding 9)

- change: new U245 `U245 a PR-lane land rerun with origin unreachable stops and changes nothing` in `.fork/ci/test/feature-cli.acceptance.test.mjs` (FR-018). After phase 1 and `git push origin main`, `git remote set-url origin <repo>/no-such-remote.git`; `land` again must leave main, the Status, the ledger and both worktrees as they were. Its exit status and message are not pinned (on a failed fetch `remoteState` reports `ahead: 0`, so the message is today's `merge the fork PR, then run land again`).
- first run (against existing code): `tests=1 pass=1`; the evidence is the mutant (fork first-run rule).
- red (against a mutant): `bin/feature.mjs` `remoteState()` catch `return { prMerged: false, ahead: 0, fastForward: true };` -> `prMerged: true` -> U245 `AssertionError [ERR_ASSERTION]: main unchanged`. The old acceptance file from `git show HEAD:` passes it (`tests=73 pass=73`). Restored.
- green: suite tests=491 pass=491.
- commit: (this commit)

## Remediation T135: the --dry-run exemption reads only backfill-status's own arguments (re-audit T125 Finding 10)

- test: `.fork/ci/test/feature-shell.test.mjs` U86 adds two commands that must classify as `backfill-status`: `node .fork/ci/bin/feature.mjs backfill-status && git push --dry-run origin x` and `node .fork/ci/bin/feature.mjs backfill-status; echo --dry-run`.
- red (against the real code at `d6a66ea3`): U86 `AssertionError [ERR_ASSERTION]: node .fork/ci/bin/feature.mjs backfill-status && git push --dry-run origin x`. Checked separately: the old `ownerOnlyCommand` returns `null` for both new commands.
- green: `lib/feature-shell.mjs` `ownerOnlyCommand()` captures the subcommand's arguments as `([^;&|\n)]*)` and tests `--dry-run` against that capture instead of the whole command. `feature-shell.test.mjs` 13 of 13; U213 passes (`backfill-status --dry-run` still runs in an agent shell).
- observed: once the fix was in the tree, this session's own Bash guard (which loads the worktree's `lib/`) refused a command whose text held `feature.mjs backfill-status && git push --dry-run`, which is the intended behavior.
- green: suite tests=491 pass=491.
- commit: (this commit)

## Remediation T136: U246 pins pruning's force: true deterministically (re-audit T125 Finding 11)

- change: new U246 `U246 pruning tolerates an old snapshot that another session removes between its read and its delete` in `.fork/ci/test/feature-state.test.mjs` (FR-015). It replaces `fs.readFileSync` on the `node:fs` module object with a wrapper that reads, then `rmSync`s the old snapshot, and calls `syncBuiltinESMExports()` so `lib/feature-state.mjs`'s named import sees it; the original is restored in `finally`. So the file is listed and read, then gone before pruning deletes it, on every run. U231's row is marked as a concurrency probe.
- first run (against existing code): `tests=1 pass=1`; file 20 of 20. The evidence is the mutant (fork first-run rule).
- red (against a mutant): `lib/feature-state.mjs` `pruneSnapshots()` `rmSync(join(dir, file), { force: true })` -> `rmSync(join(dir, file))` -> U246 `Got unwanted exception: a snapshot gone before its delete does not stop the prune` / `ENOENT: no such file or directory, lstat '…/snapshots/s1/old.json'`, on 3 of 3 runs. The old file from `git show HEAD:` passes it (`tests=19 pass=19`). Restored.
- green: suite tests=492 pass=492.
- commit: (this commit)

## Remediation T137: LOW batch, and set's refusal in an env-held session (re-audit T125 Findings 12-13)

- `.fork/ci/test/feature-cli.acceptance.test.mjs`:
  - `finishedFeature`'s JSDoc moved from above `bystanderWorktree` to above `finishedFeature`.
  - new `heldCheckout(repo, name, id = null)`: a worktree `.worktrees/<name>` on branch `<name>` from main, holding `specs/<id>` when given. Used by U165 (`side`, 009), U170 (`side` holding the landed feature; `bystander` holding 009, whose bytes are read back for the byte-for-byte check), U223 (`side`, 011-dropped) and U234 (`side`, unheld). No assertion changed.
  - U235 now matches the whole refusal line: `feature: refused: this session is held by 010-f10 through SPECIFY_FEATURE_DIRECTORY for its whole life; start a session without it to change features`.
- red (U235, against the real code at `058f3cd6`): `actual: 'feature: refused: this checkout is held by 010-f10; to work on 009-f9, ask the owner to release 010-f10, then run feature.mjs set 009-f9'`. The old `/^feature: refused: .*010-f10/m` accepted the generic hold refusal, whose advice cannot work there: `release` refuses for an env-held session.
- green: `bin/feature.mjs` new `refuseEnvHold()`, called first by `release` (unchanged text) and by `set`. `contracts/feature-cli.md` `set` says it gives `release`'s refusal in such a session (FR-014).
- `.fork/ci/test/feature-git.test.mjs` U226: `assert.throws(() => acquireLock(…), { constructor: LockBusy, message: /^lock is held by pid <pid> since [^;]*: <lock path>$/ })`, replacing the captured-error pattern; the stale refusal continues `; it looks stale`, so the anchored message still rules it out. Replayed: S3 (`lockIsStale` ignores `isAlive`) fails U226; a timeout thrown as a plain `Error` fails U226. Restored.
- `tasks.md`: each `Done` note now carries the local date of the spec 010 commit that ticked its task (script-checked against `git log`): 33 notes, T090–T106 and T108–T124, 2026-11-28 -> 2026-11-29; 31 already matched. Cause: the record helper wrote a fixed date; it now writes the day it runs.
- not done: trimming A24's cell regex (optional in the finding). A24 is the one check on the committed ledger file; U172/U173 read the working tree.
- green: suite tests=492 pass=492.
- commit: (this commit)

## Remediation T138: bystander sweep by data (re-audit T125, replacing T112's keyword sweep)

- method: for each function that selects among several items, one over-selection mutant (it also selects items it should skip), applied alone, the whole suite run (`node --test --test-isolation=none test/`, 492 tests), then the file restored byte for byte. A kill means some test's fixture holds an item that must not be selected and asserts it is not. The source tree was checked clean after each batch. Scripts: the session scratchpad's `sweep.mjs` and `sweep.json`.
- results:

| Mutant | Items | Function | Result | Control (first failing test) |
|---|---|---|---|---|
| B1 | worktrees | `cleanUp (bin/feature.mjs)` | killed | A22 |
| B2 | holders | `releaseEverywhere (bin/feature.mjs)` | killed | U170 |
| B3 | spec folders | `refuseUsedName, folders (bin/feature.mjs)` | survived -> killed | U247 (added) |
| B4 | branches | `refuseUsedName, branches (bin/feature.mjs)` | survived -> killed | U247 (added) |
| B5 | worktrees | `refuseUsedName, worktrees (bin/feature.mjs)` | survived -> killed | U247 (added) |
| B6 | spec folders | `backfillStatus held check (bin/feature.mjs)` | killed | A41 |
| B7 | merge subjects | `namesBranch suffix (lib/feature-status.mjs)` | killed | U146 |
| B8 | merge subjects | `namesBranch prefix (lib/feature-status.mjs)` | survived -> killed | U248 (added) |
| B9 | PR merges | `proposeStatus first-parent preference (lib/feature-status.mjs)` | killed | U207 |
| B10 | PR merges | `proposeStatus earliest (lib/feature-status.mjs)` | killed | U147 |
| B11 | paths | `mainBlockers modified and touched (lib/feature-land.mjs)` | killed | A44 |
| B12 | ledger rows | `upsertLedger table row (lib/feature-land.mjs)` | killed | U238 |
| B13 | paths | `stagedCheck grant paths (bin/feature-guard.mjs)` | killed | U108 |
| B14 | spec folders | `nextNumber numbered folders (lib/feature-model.mjs)` | killed | U17 |
| B15 | snapshots | `findSnapshot newest fallback (lib/feature-state.mjs)` | killed | U65 |
| B16 | snapshots | `pruneSnapshots age (lib/feature-state.mjs)` | killed | U222 |
| B17 | holders | `list holders (bin/feature.mjs)` | killed | U181 |
| B18 | PR merges | `forkPrNumber (bin/feature.mjs)` | killed | U242 |

- controls added for the survivors:
  - U247 `U247 new accepts a name that is only part of a used name (folder, branch and worktree contain foo-bar; new foo is allowed)` (FR-010): `specs/010-foo-bar`, branch `contrib/mfelker/foo-bar` and worktree `.worktrees/contrib-foo-bar` exist; `new foo --lane fork` exits 0 and prints `reserved 011-foo`. Each of B3, B4, B5 (`.endsWith(...)` -> `.includes(name)` for folders, branches, worktrees) fails it alone.
  - U248 `U248 a merge subject for oldfork/spec-012-foo does not count as merging fork/spec-012-foo` (FR-031): `specBranchState` with the subject `Merge branch 'oldfork/spec-012-foo'` is not merged. B8 (`namesBranch` without `(^|[\s'/])`) fails it.
- first run (against existing code): U247 and U248 each `tests=1 pass=1`; the evidence is the replayed mutants, each killed (`fail=1`, the new test).
- not swept: functions that select one item by an exact key already pinned (`lock`, grant nonce, `decide`'s folder name, covered by earlier audits), and `existingFolders`, which unions rather than selects.
- green: suite tests=494 pass=494.
- commit: (this commit)

## Remediation T140 U249: the ledger merge SHA is the feature PR's merge commit (re-audit T139 Finding 1)

- `.fork/ci/test/helpers/git-fixture.mjs`: `mergeRemotePr` returns the SHA of the merge commit it makes.
- `.fork/ci/test/feature-cli.acceptance.test.mjs`: U172 and U173 take the expected Merged into fork SHA from that return value instead of `rev-parse --short=8 origin/main` (the same rule as the code). New U249: #41 merges, then #52 merges after it, then phase 2; the row names #41's merge commit and not #52's.
- red (U249, against `b0afb276`'s `bin/feature.mjs`): `actual: '... 2026-11-29 via [fork #41](https://github.com/mfelker/OB1/pull/41) (`a96d63a4`) | staged | — |'`, `expected: /via \[fork #41\]\(...\) \(`78f363d5`\) \|/`. The cell held `origin/main`'s tip, the later #52 merge.
- green: `bin/feature.mjs` `forkPrNumber` becomes `forkPrMerge`, which returns `{ number, sha }` from one `git log --merges --format=%h%x09%s --abbrev=8 origin/main` scan; phase 2 uses both, and `remoteState` tests it for null. `feature-cli.acceptance.test.mjs` 76 of 76.
- green: suite tests=495 pass=495.
- commit: (this commit)

## Remediation T155 (part): the ledger Title is the fork PR title (research R15, owner's call)

- Owner decision (2026-11-29): the code follows R15. The Title cell is the fork PR title, which GitHub writes as the first line of the merge commit's body; failing that, the spec's `#` heading without the template's `Feature Specification:`; failing that, the id. R15 now says so, and that the merge SHA is the PR's own merge commit.
- `.fork/ci/test/helpers/git-fixture.mjs`: `mergeRemotePr` takes an optional `title`, written as the merge message body.
- red (U172, PR title `[recipes] Foo bar (staged #600)`): `actual` Title cell `foo-bar`, the spec heading.
- red (U250, new, `feature-land.test.mjs`): `does not provide an export named 'ledgerTitle'`. Its prefix case was then shown live: with the regex `/^# (.*)$/m` (no prefix strip) it fails with `actual: 'Feature Specification: Foo bar (one feature per worktree)'`. Restored.
- green: `lib/feature-land.mjs` new `ledgerTitle({ prTitle, specText, id })`; phase 2 reads `git log -1 --format=%b <merge>`'s first line. U173 (no PR title) still gets `foo-bar` from the heading.
- green: suite tests=496 pass=496.
- commit: (this commit)

## Remediation T141 U251: --hook judges a MultiEdit by the file after all its edits (re-audit T139 Finding 3)

- `.fork/ci/test/feature-guard.acceptance.test.mjs`: new `multiEdit(repo, rel, edits)` input builder and U251. A held checkout (011-foo) gets two MultiEdits of `.specify/feature.json`: `011→009` then `009-foo→009-f9` (denied, `to work on 009-f9`), and `011-foo→009-f9` then `009-f9→011-foo` (allowed).
- first run: pass against the existing code (fork first-run rule).
- mutant X1 (`bin/feature-guard.mjs` `contentAfter`: `toolInput.edits ?? [toolInput]` → `[toolInput]`): U251 fails, `SyntaxError: Unexpected end of JSON input` (no deny written: the switch was allowed). Restored.
- mutant (only the first edit: `.slice(0, 1)`): U251 fails, `actual: 'this checkout is held by 011-foo; to work on 009-foo, ...'`, `expected: /to work on 009-f9/`. Restored.
- HEAD's `feature-guard.acceptance.test.mjs` under X1: 40 of 40 pass (the gap was real).
- green: suite tests=497 pass=497.
- commit: (this commit)

## Remediation T142 U55: an empty feature_directory is invalid, never "not held" (re-audit T139 Finding 4)

- `.fork/ci/test/feature-state.test.mjs` U55: the bad inputs add `{"feature_directory": ""}`.
- first run: pass against the existing code (fork first-run rule).
- mutant X30 (`lib/feature-state.mjs` `holder`: `typeof dir !== 'string' || dir === ''` → `typeof dir !== 'string'`): U55 fails, `Missing expected exception: {"feature_directory":""}`. Restored.
- HEAD's `feature-state.test.mjs` under X30: 20 of 20 pass (the gap was real).
- green: suite tests=497 pass=497.
- commit: (this commit)

## Remediation T143 U252: an upstream-bound feature's ledger row (re-audit T139 Finding 5)

- `.fork/ci/test/feature-land.test.mjs` new U252: `ledgerRow({ record: { lane: 'upstream' }, … })` equals the whole row `| to be opened | own | [recipes] Foo | [specs/011-foo/](../specs/011-foo/) | \`abcdef123456\` | — | 2026-12-01 via [fork #41](…/pull/41) (\`0123abcd\`) | staged | — |`. A unit test, since the lane changes only these two cells and every other cell is pinned end to end by U172.
- first run: pass against the existing code (fork first-run rule).
- mutant X29 (Kind `${record.lane === 'staged' ? 'staged' : 'own'}` → `staged`): U252 fails, `actual: '| to be opened | staged | …'`. Restored.
- mutant X45 (PR → `${UPSTREAM_PR(record.pr)}`): U252 fails, `actual: '| [#undefined](…/pull/undefined) | own | …'`. Restored.
- HEAD's `feature-land.test.mjs` under X29 and under X45: 24 of 24 pass each (the gap was real).
- green: suite tests=498 pass=498.
- commit: (this commit)

## Remediation T144 U246: no tautology, and the prune continues past the raced snapshot (re-audit T139 Finding 2)

- `.fork/ci/test/feature-state.test.mjs` U246: `assert.ok(!existsSync(old))` removed (the read wrapper deletes `old` itself, so it held whatever the prune did). New: a second old snapshot `older`; `raced` counts the wrapper's removals and must be 1; `older` must be gone. The `fs.readFileSync` assignment and `syncBuiltinESMExports()` moved inside the `try`, so a throw there still restores.
- first run: pass against the existing code (fork first-run rule).
- K4 (`rmSync(join(dir, file), { force: true })` → without `force`): U246 fails, `Got unwanted exception`. Restored.
- mutant (return from `pruneSnapshots` after its first delete): U246 fails, `the prune continued past the raced snapshot`. Either readdir order is caught: if `older` comes first, `raced` stays 0. Restored.
- HEAD's `feature-state.test.mjs` under the early-return mutant: 20 of 20 pass (the gap was real).
- green: suite tests=498 pass=498.
- commit: (this commit)

## Remediation T145 U253: phase 2 refuses for a staged file in the fork-main checkout (re-audit T139 Finding 6)

- `.fork/ci/test/feature-cli.acceptance.test.mjs` new U253: `finishedStaged`, phase 1, push, `mergeRemotePr` #41, then `notes.md` staged in the fork-main checkout. `land` exits 1 with `feature: refused: the fork-main checkout has work in the way; nothing was changed:` and `  staged in the fork-main checkout: notes.md`; `main`, the Status (`Spec landed — awaiting fork PR`), the ledger, `git status --short` (`A  notes.md`) and both worktrees are unchanged. <!-- markdownlint-disable-line MD038 -->
- first run: pass against the existing code (fork first-run rule).
- mutant (`bin/feature.mjs` phase 2: `refuseBusyMain(main, 'origin/main');` removed): U253 fails, `actual: 0, expected: 1` (stdout `main is 2 commits ahead of origin/main`: phase 2 ran). Restored.
- HEAD's `feature-cli.acceptance.test.mjs` under that mutant: 76 of 76 pass (the gap was real).
- green: suite tests=499 pass=499.
- commit: (this commit)

## Remediation T146 U245: a failed fetch stops phase 2 even when the PR merge is already fetched (re-audit T139 Finding 7)

- `.fork/ci/test/feature-cli.acceptance.test.mjs` U245: after phase 1 and the push, `mergeRemotePr` #41 and `git fetch origin` run before `origin`'s URL is broken, so the local `origin/main` already holds the merge. New asserts: exit 0, `^merge the fork PR, then run land again$`, and no `^\s+at ` line in stdout or stderr. The unchanged-state asserts stay. <!-- markdownlint-disable-line MD038 -->
- first run: pass against the existing code (fork first-run rule).
- mutant (`remoteState`'s `try`/`catch` around `fetch` removed): U245 fails, `actual: 1, expected: 0`, `Error: Command failed: git -C … fetch -q origin`. Restored.
- mutant RS11 (the catch returns `prMerged: true`): U245 fails, `the stop line`, `actual: 'main is 2 commits ahead of origin/main; nothing was pushed'` (phase 2 ran from the stale `origin/main`). Restored.
- HEAD's `feature-cli.acceptance.test.mjs` under each: 77 of 77 pass (the gaps were real).
- noted, not changed: the stop line names the PR merge, not the failed fetch; the contract has no line for a fetch failure.
- green: suite tests=499 pass=499.
- commit: (this commit)

## Remediation T147 U254: a rerun with a different --lane is refused, not resumed (re-audit T139 Finding 8)

- `.fork/ci/test/feature-cli.acceptance.test.mjs` new U254, next to U239: with `.worktrees` made read-only (restored in a `finally`), `new foo --lane fork` exits 3 (`feature: partial: reserved 011-foo and created no worktree`); `new foo --lane upstream` then exits 1 with `feature: refused: name "foo" is already used by specs/011-foo`, `main` unchanged, no `contrib-foo` worktree and no `contrib/*` branch. (A file in the worktree's place does not make a fork-lane `new` partial: `existsSync(wt)` skips the add.)
- first run: pass against the existing code (fork first-run rule).
- mutant (`bin/feature.mjs` `resumableReservation`: `record.name === name && record.lane === lane && samePr` → without the lane): U254 fails, `refused, not resumed: feature: partial: reserved 011-foo …`, `actual: 3, expected: 1`. Restored.
- HEAD's `feature-cli.acceptance.test.mjs` under that mutant: 77 of 77 pass (the gap was real).
- noted, not changed: a fork-lane spec worktree failure reports `code worktree failed`, though the fork lane has no code worktree.
- green: suite tests=500 pass=500.
- commit: (this commit)

## Remediation T148 U255: one commit behind upstream is already behind (re-audit T139 Finding 9)

- `.fork/ci/test/feature-cli.acceptance.test.mjs` new U255, next to A9: one upstream commit pushed; `new foo-bar --lane upstream` exits 1 with `^feature: refused: main is 1 commit behind upstream/main; sync first`, `main` unchanged, no spec worktree.
- red (against the real code): `actual: 'feature: refused: main is 1 commits behind upstream/main; sync first (constitution VII): …'`. The refusal fired; its count did not agree with 1.
- green: `bin/feature.mjs` `refuseBehindUpstream` writes `commit` for 1, `commits` otherwise (as `reportAhead` and `selectPhase` do). A9 (3 behind) still passes.
- mutant X9 (`behind > 0` → `behind > 1`): U255 fails, `actual: 0, expected: 1` (stdout `reserved 011-foo-bar`). Restored.
- HEAD's `feature-cli.acceptance.test.mjs` under X9: 78 of 78 pass (the gap was real).
- green: suite tests=501 pass=501.
- commit: (this commit)

## Remediation T149 U256: a land rerun after a fork-lane landing reports and changes nothing (re-audit T139 Finding 10)

- `.fork/ci/test/feature-cli.acceptance.test.mjs` new U256: `finishedFeature`, `land` (the spec branch is gone afterwards, asserted), then `land` again: exit 0, `^<id> has already landed: Landed \d{4}-\d{2}-\d{2} via [0-9a-f]{7,}$`, `main` and `git status --short` unchanged. U120 covers `selectPhase`'s report alone; this is the end-to-end rerun.
- first run: pass against the existing code (fork first-run rule).
- mutant X13 (`bin/feature.mjs` `land`: the Status source `${specMerged ? 'main' : branch}` → `${branch}`): U256 fails, `actual: 1, expected: 0`, `Command failed: git … show fork/spec-011-foo-bar:specs/011-foo-bar/spec.md`. Restored.
- HEAD's `feature-cli.acceptance.test.mjs` under X13: 79 of 79 pass (the gap was real).
- green: suite tests=502 pass=502.
- commit: (this commit)

## Remediation T150 U257: --bash-post removes a feature.json added in an env-held session (re-audit T139 Finding 11)

- `.fork/ci/test/feature-guard.acceptance.test.mjs` new U257, next to U101/U102: an unheld checkout, the guard run with `SPECIFY_FEATURE_DIRECTORY=specs/011-foo`; `--bash-pre`, then a feature.json naming 009-f9 is written, then `--bash-post`: exit 0, the file is gone, `decision: block`, reason `^the command changed the active feature of a checkout held by 011-foo; it was restored.`
- first run: pass against the existing code (fork first-run rule).
- mutant X15 (`bin/feature-guard.mjs` `bashPost`: `if (snap.featureJson === null) rmSync(file, { force: true });` → `… {}`): U257 fails, `the added feature.json is removed`. Restored.
- HEAD's `feature-guard.acceptance.test.mjs` under X15: 41 of 41 pass (the gap was real).
- green: suite tests=503 pass=503.
- commit: (this commit)

## Remediation T151 U258: an unheld checkout may write its feature.json from the shell (re-audit T139 Finding 12)

- `.fork/ci/test/feature-guard.acceptance.test.mjs` new U258, after A19: `heldRepo(null)`, `--bash-pre` on `echo '{}' > .specify/feature.json` is allowed (`assertAllowed`: exit 0, empty stdout and stderr).
- first run: pass against the existing code (fork first-run rule).
- mutant X16 (`bin/feature-guard.mjs` `bashPre`: `if (held && writesActiveFeature(` → `if (writesActiveFeature(`): U258 fails with a deny (`feature-guard failed: Cannot read properties of null (reading 'replace')`, the fail-closed path). Restored.
- HEAD's `feature-guard.acceptance.test.mjs` under X16: 42 of 42 pass (the gap was real).
- green: suite tests=504 pass=504.
- commit: (this commit)

## Remediation T152 U86: every feature.mjs call is checked, and a comment is not an argument (re-audit T139 Finding 13)

- `.fork/ci/test/feature-shell.test.mjs` U86 adds, with `F = node .fork/ci/bin/feature.mjs`: `F backfill-status --dry-run && F backfill-status` → `backfill-status`; `F backfill-status --dry-run; F land 010-x` → `land`; `F backfill-status # --dry-run` → `backfill-status`.
- red (against `b0afb276`'s `lib/feature-shell.mjs`): `actual: null, expected: 'backfill-status'` for the first; a probe of the same function gave `null` for all three. The exemption read only the first call, and `# --dry-run` counted as its argument.
- green: `lib/feature-shell.mjs` `ownerOnlyCommand` loops over `matchAll` with the `g` flag, skips a `backfill-status` whose own arguments hold `--dry-run`, and returns the first other owner-only call; the argument class adds `#`. U87 (`--dry-run --repo …` → null) and U213 (the dry run in an agent shell) still pass.
- green: suite tests=504 pass=504.
- commit: (this commit)

## Remediation T153 U232, U259, U260: one test per snapshot behavior, and "its own snapshot" observable (re-audit T139 Finding 14)

- `.fork/ci/test/feature-guard.acceptance.test.mjs`: shared `snapshotFile(repo, id)`. U232 now holds only its own behavior: `tu-same` deleted after an unchanged command, `tu-changed` after a restore. New U259: `tu-other` and `tu-same` pre-hooks, `tu-same`'s post; `tu-other`'s snapshot still exists. New U260: `tu-other`'s pre-hook, then feature.json rewritten pretty-printed (same holder, different bytes), then `tu-same`'s pre-hook; `tu-other`'s post blocks and restores the compact bytes it saw, and `tu-same`'s snapshot is kept.
- first run: all three pass against the existing code (fork first-run rule).
- mutant (`lib/feature-state.mjs` `findSnapshot`: the exact-match line `if (existsSync(exact)) return …` removed): U260 fails, `SyntaxError: Unexpected end of JSON input` (no block: it compared with `tu-same`'s newer snapshot). Restored.
- mutant SN5 (`deleteSnapshot` removes the whole session folder): U259 fails, `the still-running call keeps its snapshot`; U260 fails, `tu-same, still running, keeps its snapshot`. Restored.
- HEAD's `feature-guard.acceptance.test.mjs` under the lookup mutant: 43 of 43 pass (the gap was real).
- green: suite tests=506 pass=506.
- commit: (this commit)

## Remediation T154: the suite removes its fixture repos (re-audit T139 Finding 15)

- red (measured at `4d800313`): `T=$(mktemp -d) && TMPDIR=$T node --test test/` in `.fork/ci` left 120868 KB in `$T`: 218 `fork-ci-` repos (about 68 MB), a `fork-ci-venv-` Python venv from `run-folder` (29 MB), `fork-tdd-cli-` (7 MB), `fork-gh-`, `fork-origin-` and `fork-upstream-` remotes, and Node 26's `node-compile-cache` (2.6 MB).
- green: new `.fork/ci/test/helpers/temp-root.mjs` makes one `fork-ci-run-` folder, sets `TMPDIR` (and `FORK_CI_TEMP_ROOT`, so it runs once per process) to it, and removes it on `exit`. `os.tmpdir()` reads `TMPDIR` on each call and child processes inherit it, so none of the 33 `mkdtempSync(join(tmpdir(), …))` call sites changed. Every `*.test.mjs` imports it first (36 files, one line each). `run-folder` and `tdd.mjs` (specs 001 and 003) are unchanged: their temp folders now land inside the removed one when run from the tests.
- green: the same measurement leaves 0 KB; `node --test test/` 506 of 506.
- green: suite tests=506 pass=506.
- commit: (this commit)

## Remediation T155 U261, U39, U226, U86, U93: the LOW batch (re-audit T139 Finding 16)

- R15 Title (owner's call, 2026-11-29): the code follows R15; done separately in `138946c2` (U250, U172).
- X10: new U261 in `feature-cli.acceptance.test.mjs`: a fork-lane `land`, `git push origin main`, one more local commit, then `land` again: `^main is 1 commit ahead of origin/main; nothing was pushed$`. First run passed (fork first-run rule). Mutant (`reportAhead` always `commits`): fails, `actual: '… has already landed: … \nmain is 1 commits ahead of origin/main; nothing was pushed'`. Restored.
- X44: U39 (`feature-git.test.mjs`) loops over `git rebase --merge` and `git rebase --apply`, asserts the backend's state folder (`rebase-merge`, `rebase-apply`) exists, then `operationInProgress` is `rebase`. First run passed. Mutant (`|| existsSync(join(gitDir, 'rebase-apply'))` removed): fails, `--apply`, `actual: null`. Restored.
- Y2: U226 measures the time to the throw and requires at least its 300 ms timeout. First run passed. Mutant (`if (Date.now() >= deadline)` → `if (true)`): fails, `refused after 8 ms, before its 300 ms timeout`. Restored. Its hand-rolled escaper is replaced by `escapeRegExp` from new `test/helpers/text.mjs`; the CLI tests' `escape` is that function (81 of 81).
- U86 is renamed `… each feature.mjs backfill-status call without its own --dry-run …, whatever the separator` and adds `| grep --dry-run`, a newline, and `echo $(F backfill-status) --dry-run`. Mutants: dropping `|` from the argument class fails it on the pipe case; dropping `)` fails it on the `$( … )` case. Restored. U93 is renamed `… with cat, jq, grep, sed -n or perl -ne`, its cases since T131.
- not done: X2 (`replace_all` ignored), judged near-equivalent by the audit for a one-key `feature.json`.
- green: suite tests=507 pass=507.
- commit: (this commit)
