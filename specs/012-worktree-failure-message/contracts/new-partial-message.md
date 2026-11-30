# Contract amendment: `feature new` partial-failure message

Amends `specs/010-parallel-sessions/contracts/feature-cli.md` (`new`, exit 3).

When a worktree cannot be created after the number is reserved, `new` exits `3` and prints to stderr:

```text
feature: partial: reserved <id> and created <spec worktree path | no worktree>; <step> worktree failed: <git error>. Fix the cause, then run the same command again (it keeps number <NNN>)
```

`<step>` is the worktree whose creation failed:

| Failed step | `<step>` | Lanes |
|-------------|----------|-------|
| Spec worktree (including setting its active feature) | `spec` | fork, upstream, staged |
| Code worktree | `code` | upstream, staged |

Everything except `<step>` is unchanged from spec 010.
