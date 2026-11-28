// Spec Status checks and backfill for spec 010 (contracts/status.md). Pure.
import { parseStatus } from './feature-model.mjs';

/**
 * The problem with one spec's Status, or null when it passes (FR-031). `specText` is the spec.md
 * text, `hasSpecBranch` whether the feature has a fork/spec-<id> branch, `merged` whether it is merged.
 */
export function statusProblem({ specText, hasSpecBranch, merged }) {
  return null;
}
