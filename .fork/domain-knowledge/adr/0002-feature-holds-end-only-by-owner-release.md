# 0002. A checkout's active feature holds it until the owner releases it

**Status**: accepted (2026-11-27, spec 010 grill Round 1 Q2, Round 2 Q2–Q3, Round 3 Q1)

Two sessions in one checkout silently retarget each other's spec-kit work, because the active feature is one per checkout. We made the active feature a hold. While it is set, changing or switching the active feature, or writing into another feature's spec folder, is refused. The hold ends only by release, landing or abandon, and only the owner may run those, enforced by a guard on agent shell commands.

We rejected deriving "in progress" from Status lines, which were stale for 004, 006 and 007, and from spec-branch state, which misses features specified on `main` such as 009. We also rejected letting agents release on instruction, because a refused agent could then release another session's feature. The cost is one deliberate owner step whenever a checkout changes feature.

Related: [CONTEXT.md](../CONTEXT.md) (active feature, feature status), [spec 010](../../../specs/010-parallel-sessions/spec.md) FR-011, FR-014, FR-025.
