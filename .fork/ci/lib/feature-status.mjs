// Spec Status checks and backfill for spec 010 (contracts/status.md). Pure.
import { formatStatus, parseStatus } from './feature-model.mjs';

/**
 * The problem with one spec's Status, or null when it passes (FR-031). `specText` is the spec.md
 * text, `hasSpecBranch` whether the feature has a fork/spec-<id> branch, `merged` whether it is merged.
 */
const STATUS_LINE = /^\*\*Status\*\*: (.*)$/gm;

export function statusProblem({ specText, hasSpecBranch, merged }) {
  const lines = [...specText.matchAll(STATUS_LINE)];
  if (lines.length === 0) return 'no **Status** line';
  if (lines.length > 1) return 'more than one **Status** line';
  const value = lines[0][1];
  const status = parseStatus(value);
  if (!status) return `Status "${value}" is not one of Draft, Spec landed — awaiting fork PR, Landed <date> via …, Abandoned <date>`;
  if (!hasSpecBranch) return null;
  if (status.kind === 'draft' && merged) return 'Status is Draft but the spec branch is merged into main';
  if (status.kind === 'spec-landed' && !merged) return 'Status says the spec landed but the spec branch is not merged into main';
  if (status.kind === 'landed' && !merged) return 'Status says Landed but the spec branch is not merged into main';
  return null;
}

/** True when `subject` names `branch` as a whole branch name (not a prefix of a longer one). */
function namesBranch(subject, branch) {
  const escaped = branch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[\\s'/])${escaped}(?![\\w-])`).test(subject);
}

/** Whether feature `id` has a spec branch and whether it is merged, from its record and main's merge subjects (research R11). */
export function specBranchState({ id, hasReservation, subjects }) {
  const branch = `fork/spec-${id}`;
  const names = new RegExp(`(^|[\\s'/])${branch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`);
  const merged = subjects.some(sub => names.test(sub));
  return { hasSpecBranch: hasReservation || merged, merged };
}

/**
 * The Status to backfill for a spec from merges reachable from main (newest first, as git log
 * lists them): { status, evidence } where evidence is the merge used, or null (FR-032, research R13).
 * Returns null when the `current` Status is already valid.
 */
export function proposeStatus({ featureBranch, merges, current }) {
  if (current !== undefined && parseStatus(current)) return null;
  const named = merges.filter(m => namesBranch(m.subject, featureBranch));
  const earliest = named.at(-1);
  if (!earliest) return { status: 'Draft', evidence: null };
  const pr = /^Merge pull request #(\d+) /.exec(earliest.subject)?.[1];
  const via = pr ? { pr: Number(pr) } : { sha: earliest.sha };
  return { status: formatStatus({ kind: 'landed', date: earliest.date, ...via }), evidence: earliest };
}
