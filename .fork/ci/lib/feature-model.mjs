// Pure feature model for spec 010 (data-model.md Feature): names, ids, branches, numbers, Status.
// No I/O: every function takes plain values and returns plain values.

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_NAME = 40;

/** null when `name` is a valid feature name, else a one-line reason (Feature.name). */
export function checkName(name) {
  if (!KEBAB.test(name)) return `name "${name}" is not kebab-case (lowercase letters and digits, single hyphens)`;
  if (name.length > MAX_NAME) return `name "${name}" is longer than ${MAX_NAME} characters`;
  return null;
}

/** The spec folder name under specs/ (Feature.id). */
export function featureId({ number, name, lane, pr }) {
  return lane === 'staged' ? `${number}-stage-pr-${pr}-${name}` : `${number}-${name}`;
}

/** The spec branch: fork/spec-<id> (Feature.specBranch). */
export function specBranch(feature) {
  return `fork/spec-${featureId(feature)}`;
}

/** The branch the code lives on (Feature.codeBranch). */
export function codeBranch(feature) {
  if (feature.lane === 'upstream') return `contrib/mfelker/${feature.name}`;
  if (feature.lane === 'staged') return `stage/pr-${feature.pr}-${feature.name}`;
  return specBranch(feature);
}

/** The spec worktree path under the repo (Feature.specWorktree). */
export function specWorktree(repo, feature) {
  return `${repo}/.worktrees/spec-${featureId(feature)}`;
}

/** The code worktree path, or null when the lane has none (Feature.codeWorktree). */
export function codeWorktree(repo, feature) {
  if (feature.lane === 'fork') return null;
  if (feature.lane === 'staged') return `${repo}/.worktrees/stage-pr-${feature.pr}-${feature.name}`;
  return `${repo}/.worktrees/contrib-${feature.name}`;
}

/** The next spec number after the folder names under specs/ (Feature.number). */
export function nextNumber(folderNames) {
  const numbers = folderNames.filter(n => /^\d{3}-/.test(n)).map(n => Number(n.slice(0, 3)));
  const highest = Math.max(0, ...numbers);
  return String(highest + 1).padStart(3, '0');
}

const LANES = ['fork', 'upstream', 'staged'];

/** null when lane and pr form a valid pair, else a one-line reason (Feature.lane, Feature.pr). */
export function checkLane(lane, pr) {
  if (!LANES.includes(lane)) return `lane "${lane}" is not one of ${LANES.join(', ')}`;
  if (lane === 'staged' && pr === undefined) return 'the staged lane needs --pr <N>';
  if (lane !== 'staged' && pr !== undefined) return '--pr is only for the staged lane';
  if (lane === 'staged' && !/^[1-9]\d*$/.test(String(pr))) return `PR number "${pr}" is not a positive integer`;
  return null;
}

/** True for a real calendar date written YYYY-MM-DD. */
function isDate(text) {
  const [y, m, d] = text.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** The Status value parsed into { kind, ... }, or null when it is not one of the four (FR-026). */
export function parseStatus(text) {
  if (text === 'Draft') return { kind: 'draft' };
  if (text === 'Spec landed — awaiting fork PR') return { kind: 'spec-landed' };
  const sha = /^Landed (\d{4}-\d{2}-\d{2}) via ([0-9a-f]{7,40})$/.exec(text);
  if (sha && isDate(sha[1])) return { kind: 'landed', date: sha[1], sha: sha[2] };
  const pr = /^Landed (\d{4}-\d{2}-\d{2}) via fork PR #([1-9]\d*)$/.exec(text);
  if (pr && isDate(pr[1])) return { kind: 'landed', date: pr[1], pr: Number(pr[2]) };
  const abandoned = /^Abandoned (\d{4}-\d{2}-\d{2})$/.exec(text);
  if (abandoned && isDate(abandoned[1])) return { kind: 'abandoned', date: abandoned[1] };
  return null;
}

/** The Status line value of a spec text, or undefined. */
export const statusOf = text => text.match(/^\*\*Status\*\*: (.*)$/m)?.[1];

/** The Status line text for a parsed Status (the inverse of parseStatus). */
export function formatStatus(status) {
  switch (status.kind) {
    case 'draft': return 'Draft';
    case 'spec-landed': return 'Spec landed — awaiting fork PR';
    case 'landed': return `Landed ${status.date} via ${status.pr ? `fork PR #${status.pr}` : status.sha}`;
    case 'abandoned': return `Abandoned ${status.date}`;
  }
}
