# 0003. Spec numbers are reserved by a path-limited commit in the fork-`main` checkout

**Status**: accepted (2026-11-27, spec 010 grill Round 1 Q1, Round 5 Q1)

The bootstrap must claim a spec number on fork `main` at once, while another session may be working in the fork-`main` checkout. Under a lock shared by the whole clone, it commits only the new placeholder folder in that checkout, leaving every other staged and unstaged change alone. The commit guard lets exactly those paths through for the tool's own commit.

The obvious alternative, building the commit elsewhere and moving `main` to it, leaves the fork-`main` checkout showing the reservation as a staged deletion, which that session's next commit would undo (a scratch-repo demo confirmed this). A reservation list held only in the clone's git data was rejected because the number would not be on `main`, or visible on GitHub, until landing.

Related: [CONTEXT.md](../CONTEXT.md) (spec number reservation), [spec 010](../../../specs/010-parallel-sessions/spec.md) FR-003, FR-016, VP-007.
