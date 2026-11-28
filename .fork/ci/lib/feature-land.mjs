// Landing decisions for spec 010 (contracts/feature-cli.md `land`): phase selection and gates. Pure.

/**
 * The next landing step for a feature, from data-model.md Landing state:
 * { lane, status (parsed Status), specMerged, prMerged, ahead, fastForward }.
 * Returns { action, message? } with action one of 'land' | 'phase1' | 'phase2' | 'stop' | 'report'.
 */
export function selectPhase(state) {
  if (state.lane === 'fork') return { action: 'land' };
  return { action: 'phase1' };
}
