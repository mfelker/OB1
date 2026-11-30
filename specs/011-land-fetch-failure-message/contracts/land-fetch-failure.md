# Contract: `land` when origin cannot be fetched

Amends the phase table in [spec 010 contracts/feature-cli.md](../../010-parallel-sessions/contracts/feature-cli.md#land) with one row, evaluated before the other "spec merged" rows:

| Lane | State | Action |
|------|-------|--------|
| upstream, staged | spec merged, `git fetch origin` failed | stop, exit `0`, nothing changed: `cannot fetch origin: <git error>; fix access to origin, then run land again` (with no `: <git error>` part when git printed nothing) |

The message never contains "merge the fork PR" or "push main".
