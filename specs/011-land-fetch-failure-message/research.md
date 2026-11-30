# Research: Land reports a failed origin fetch

## R1 Where the wrong message comes from

- **Decision**: fix at the source. `remoteState` returns `{ fetchError }` instead of fake "not merged, 0 ahead" values; `selectPhase` stops on it.
- **Rationale**: the fake values are what make the two states look the same. Only one stop rule changes, and `selectPhase` stays pure and unit-testable.
- **Alternatives considered**: throwing a `Refusal` from `remoteState`. Rejected because it would also block the phase-1 path, which is local and works offline (spec Edge Cases), and it changes the exit code from the existing stop convention.

## R2 Where the new rule sits in `selectPhase`

- **Decision**: after `landed → report`, `fork → land` and `!specMerged → phase1`, before every rule that reads `prMerged`, `ahead` or `fastForward`.
- **Rationale**: those three rules don't need origin; every rule after them does.

## R3 Existing test U245

- **Decision**: correct U245's stop-line assertion to the new message, and add a check that the old advice is absent. Its "changes nothing" assertions stay.
- **Rationale**: U245 already builds the exact scenario (spec merged, PR merged on origin, origin URL broken) and pinned the misleading text.

## R4 The trailing `main is N commits ahead` report

- **Decision**: leave it. It reads the local `origin/main` ref and changes nothing; out of scope ("keep small").
