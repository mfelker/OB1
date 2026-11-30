# Contract: `land` when origin cannot be fetched

Amends the phase table in [spec 010 contracts/feature-cli.md](../../010-parallel-sessions/contracts/feature-cli.md#land) with one row, evaluated before the other "spec merged" rows:

| Lane | State | Action |
|------|-------|--------|
| upstream, staged | spec merged, `git fetch origin` failed | stop, exit `0`, nothing changed: `cannot fetch origin: <first non-empty line of git's error, trimmed>; fix access to origin, then run land again` (with no `: …` part when git printed nothing) |

Each line of git's error is trimmed before the first non-empty one is chosen, so blank lines, padding and CRLF `\r` never reach the message. The stop releases nothing: every checkout that held the feature still holds it.

The message never contains "merge the fork PR" or "push main".
