// Landing decisions for spec 010 (contracts/feature-cli.md `land`): phase selection and gates. Pure.
import { reportVerdict } from './tdd-status.mjs';

/**
 * The next landing step for a feature, from data-model.md Landing state:
 * { lane, status (parsed Status), specMerged, prMerged, ahead, fastForward }.
 * Returns { action, message? } with action one of 'land' | 'phase1' | 'phase2' | 'stop' | 'report'.
 */
export function selectPhase(state) {
  if (state.status?.kind === 'landed') return { action: 'report' };
  if (state.lane === 'fork') return { action: 'land' };
  if (!state.specMerged) return { action: 'phase1' };
  if (state.fetchError !== undefined) {
    const first = state.fetchError.split('\n').map(l => l.trim()).find(Boolean);
    return { action: 'stop', message: `cannot fetch origin${first ? `: ${first}` : ''}; fix access to origin, then run land again` };
  }
  if (state.prMerged && state.fastForward === false) {
    return { action: 'stop', message: 'origin/main is not a fast-forward of main; run git merge --no-ff origin/main (never a rebase), then land again' };
  }
  if (state.prMerged) return { action: 'phase2' };
  if (state.ahead === 0 && !state.prMerged) return { action: 'stop', message: 'merge the fork PR, then run land again' };
  const plural = state.ahead === 1 ? 'commit' : 'commits';
  return { action: 'stop', message: `main is ${state.ahead} ${plural} ahead of origin/main; push main before merging the fork PR` };
}

/**
 * What blocks landing (FR-017): `verification` is tdd/verification.md text or null, `tasks` the
 * tasks.md text. Returns the list of missing items, empty when the gates pass.
 */
export function gateProblems({ verification, tasks }) {
  const problems = [];
  if (verification === null) problems.push('tdd/verification.md is missing (run /speckit-tdd-verify)');
  else {
    const verdict = reportVerdict(verification);
    if (!['PASS', 'PASS_WITH_GAPS'].includes(verdict)) problems.push(`tdd/verification.md verdict is ${verdict} (needs PASS or PASS_WITH_GAPS)`);
  }
  let postMerge = false;
  for (const line of tasks.split('\n')) {
    if (/^#+ /.test(line)) postMerge = /post-merge/i.test(line);
    const open = /^- \[ \] (T\d+)/.exec(line);
    if (open && !postMerge && !line.includes("(post-merge)")) problems.push(`open pre-merge task ${open[1]}`);
  }
  return problems;
}

/**
 * Why the fork-main checkout cannot take a merge or fast-forward now (FR-021): `staged` and
 * `modified` are its staged and unstaged paths, `touched` the paths the merge would change.
 */
export function mainBlockers({ staged, modified, touched }) {
  return [
    ...staged.map(p => `staged in the fork-main checkout: ${p}`),
    ...modified.filter(p => touched.includes(p)).map(p => `modified in the fork-main checkout and changed by the merge: ${p}`),
  ];
}

const UPSTREAM_PR = n => `[#${n}](https://github.com/NateBJones-Projects/OB1/pull/${n})`;
const FORK_PR = n => `[fork #${n}](https://github.com/mfelker/OB1/pull/${n})`;

/** The ledger's Title cell (research R15): the fork PR title, or else the spec's `# ` heading without its template prefix, or else the id. */
export function ledgerTitle({ prTitle, specText, id }) {
  return prTitle || specText.match(/^# (?:Feature Specification: )?(.*)$/m)?.[1] || id;
}

/** The .fork/staged-prs.md row for a landed PR-lane feature (research R15). */
export function ledgerRow({ record, id, title, headSha, date, forkPr, mergeSha }) {
  return `| ${record.lane === 'staged' ? UPSTREAM_PR(record.pr) : 'to be opened'} | ${record.lane === 'staged' ? 'staged' : 'own'} | ${title} | `
    + `[specs/${id}/](../specs/${id}/) | \`${headSha}\` | — | ${date} via ${FORK_PR(forkPr)} (\`${mergeSha}\`) | staged | — |`;
}

/** The ledger text with `row` replacing the table row for the same Spec link, or else appended as the last line (the ledger ends with its table). */
export function upsertLedger(text, row) {
  const spec = /\[specs\/[^\]]+\/\]/.exec(row)[0];
  const lines = text.replace(/\n*$/, '').split('\n');
  const at = lines.findIndex(l => l.startsWith('|') && l.includes(spec));
  if (at >= 0) lines[at] = row;
  else lines.push(row);
  return `${lines.join('\n')}\n`;
}
