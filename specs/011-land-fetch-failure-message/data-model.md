# Data Model: Land reports a failed origin fetch

## Landing state (amends spec 010 data-model.md)

| Field | Change |
|-------|--------|
| `fetchError` | **new**, optional string. Present only for PR lanes when `git fetch origin` failed: git's stderr (or the error message), trimmed; may be `''`. The stop shows only its first non-empty line (U265). When present, `prMerged`, `ahead` and `fastForward` are absent. |

Selection: `landed → report`; `fork → land`; `!specMerged → phase1`; **`fetchError` present → stop (fetch failure)**; then the existing PR-lane rules unchanged.
