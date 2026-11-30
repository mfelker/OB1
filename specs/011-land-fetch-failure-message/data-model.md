# Data Model: Land reports a failed origin fetch

## Landing state (amends spec 010 data-model.md)

| Field | Change |
|-------|--------|
| `fetchError` | **new**, optional string. Present only for PR lanes when `git fetch origin` failed: git's stderr (or the error message) as git printed it; may be `''`. The stop shows only its first line that is non-empty after trimming (each line is trimmed, so padding and CRLF `\r` drop out: U265, U266). When present, `prMerged`, `ahead` and `fastForward` are absent. |

Selection: `landed → report`; `fork → land`; `!specMerged → phase1`; **`fetchError` present → stop (fetch failure)**; then the existing PR-lane rules unchanged.
