// The feature guard's two refusal texts for a write to another feature's spec folder, as
// specs/016-landed-spec-refusal/contracts/guard-landed.md gives them. Written out here, never
// imported from the guard, so a test compares the guard with its contract.

/** The refusal for a spec that has not landed (spec 010, unchanged). */
export const todaysMessage = (target, held) =>
  `specs/${target} belongs to feature ${target}; this session is held by ${held}; work on ${target} from its own worktree`;

/** The refusal for a landed spec (spec 016). */
export const landedReason = (target, held) =>
  `specs/${target} belongs to feature ${target}, which has landed; this session is held by ${held}. `
  + `Two routes work: (1) the owner, in their own terminal, releases ${held}, sets ${target}, commits, then releases ${target} and sets ${held} again; `
  + '(2) make the change in a worktree that holds no feature, on a fork/ branch, and land it with a fork PR. '
  + 'Steps: .fork/README.md, "Change a landed spec\'s folder"';
