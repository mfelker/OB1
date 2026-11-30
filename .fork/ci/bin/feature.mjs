#!/usr/bin/env node
// Spec 010 feature tools (contracts/feature-cli.md): new | release | set | land | abandon |
// check-status | backfill-status | where | list.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { UsageError, parseFeatureArgs } from '../lib/args.mjs';
import { codeBranch, codeWorktree, featureId, formatStatus, nextNumber, parseStatus, specBranch, specWorktree } from '../lib/feature-model.mjs';
import {
  LockBusy, acquireLock, commitPaths, countAhead, featureStateDir, git, mainCheckout, mergeSubjects, operationInProgress, toplevel, worktreePaths,
} from '../lib/feature-git.mjs';
import { proposeStatus, specBranchState, statusProblem } from '../lib/feature-status.mjs';
import { gateProblems, ledgerRow, ledgerTitle, mainBlockers, selectPhase, upsertLedger } from '../lib/feature-land.mjs';
import { clearActive, consumeGrant, createGrant, holder, setActive, writeReservation } from '../lib/feature-state.mjs';
import { decide } from '../lib/feature-guard.mjs';

/** A precondition failed: printed as `feature: refused: …`, exit 1, nothing changed. */
class Refusal extends Error {}

/** Something was created before a step failed: printed as `feature: partial: …`, exit 3. */
class Partial extends Error {}

/** Reserve the next number on main and create the feature's worktrees (contracts/feature-cli.md `new`). */
function newFeature({ name, lane, pr }) {
  const main = mainCheckout(process.cwd());
  const operation = operationInProgress(main);
  if (operation) throw new Refusal(`the fork-main checkout ${main} has a ${operation} in progress; finish or abort it, then run new again`);
  const resumed = resumableReservation(main, { name, lane, pr });
  if (!resumed) refuseUsedName(main, name);
  const prHead = lane === 'staged' ? fetchPrHead(main, pr) : undefined;
  if (lane === 'upstream') refuseBehindUpstream(main);
  const feature = resumed ?? reserve(main, { name, lane, pr });
  const id = featureId(feature);
  const wt = specWorktree(main, feature);
  const code = codeWorktree(main, feature);
  let step = 'spec';
  try {
    if (!existsSync(wt)) {
      addWorktree(main, wt, specBranch(feature), ['main']);
      setActive(wt, `specs/${id}`);
    }
    step = 'code';
    if (code && !existsSync(join(code, '.git'))) {
      addWorktree(main, code, codeBranch(feature), lane === 'upstream' ? ['--no-track', 'upstream/main'] : [prHead]);
    }
  } catch (e) {
    throw new Partial(`reserved ${id} and created ${existsSync(wt) ? wt : 'no worktree'}; ${step} worktree failed: `
      + `${(e.stderr ?? e.message).trim()}. Fix the cause, then run the same command again (it keeps number ${feature.number})`);
  }
  console.log(`reserved ${id}`);
  console.log(`spec worktree: ${wt}`);
  if (code) console.log(`code worktree: ${code}`);
  console.log('start the session with:');
  console.log(`cd '${wt}' && claude`);
}

/** A session held through SPECIFY_FEATURE_DIRECTORY keeps that feature for its whole life (FR-014): neither release nor set changes it. */
function refuseEnvHold() {
  const fromEnv = process.env.SPECIFY_FEATURE_DIRECTORY;
  if (fromEnv) {
    throw new Refusal(`this session is held by ${fromEnv.replace(/^specs\//, '')} through SPECIFY_FEATURE_DIRECTORY for its whole life; start a session without it to change features`);
  }
}

/** End the hold of a checkout (contracts/feature-cli.md `release`; owner only, FR-025). */
function release({ checkout }) {
  refuseEnvHold();
  const root = toplevel(checkout ?? process.cwd());
  const held = holder(root, {});
  if (!held) return console.log(`not held: ${root} has no active feature`);
  clearActive(root);
  console.log(`released ${held.replace(/^specs\//, '')} in ${root}`);
}

/** Set the active feature of an unheld checkout (contracts/feature-cli.md `set`). */
function set({ id, checkout }) {
  refuseEnvHold();
  const root = toplevel(checkout ?? process.cwd());
  const d = decide({ relPath: '.specify/feature.json', holder: holder(root), newActive: `specs/${id}`, folders: new Set() });
  if (!d.allowed) throw new Refusal(d.reason);
  setActive(root, `specs/${id}`);
  console.log(`set ${id} in ${root}`);
}

/** Every spec's Status at HEAD against contracts/status.md (FR-031); exit 1 listing each failure. */
function checkStatus({ repo }) {
  const root = toplevel(repo ?? process.cwd());
  const files = git(root, ['ls-tree', '-r', '--name-only', 'HEAD', 'specs/']).split('\n');
  const subjects = mergeSubjects(root, 'HEAD');
  const failures = [];
  for (const id of new Set(files.map(f => f.split('/')[1]).filter(Boolean))) {
    if (!files.includes(`specs/${id}/spec.md`)) continue;
    const specText = git(root, ['show', `HEAD:specs/${id}/spec.md`]);
    const state = specBranchState({ id, hasReservation: files.includes(`specs/${id}/reservation.json`), subjects });
    const problem = statusProblem({ specText, ...state });
    if (problem) failures.push(`specs/${id}: Status "${specText.match(/^\*\*Status\*\*: (.*)$/m)?.[1] ?? ''}" — ${problem}`);
  }
  for (const line of failures) console.log(line);
  if (failures.length) process.exitCode = 1;
}

/** Land a finished feature (contracts/feature-cli.md `land`; owner only, FR-017 to FR-021). */
function land({ id }) {
  const main = mainCheckout(process.cwd());
  const record = JSON.parse(git(main, ['show', `main:specs/${id}/reservation.json`]));
  const branch = record.specBranch;
  const specMerged = specBranchState({ id, hasReservation: true, subjects: mergeSubjects(main, 'main') }).merged;
  const statusText = git(main, ['show', `${specMerged ? 'main' : branch}:specs/${id}/spec.md`]);
  const state = { lane: record.lane, status: parseStatus(statusOf(statusText) ?? ''), specMerged, ...remoteState(main, record) };
  const decision = selectPhase(state);
  if (decision.action === 'report') console.log(`${id} has already landed: ${statusOf(statusText)}`);
  if (decision.action === 'stop') console.log(decision.message);
  if (decision.action === 'land' || decision.action === 'phase1') {
    const read = file => {
      try {
        return git(main, ['show', `${branch}:specs/${id}/${file}`]);
      } catch {
        return null;
      }
    };
    const problems = [...gateProblems({ verification: read('tdd/verification.md'), tasks: read('tasks.md') ?? '' }), ...busyMain(main, branch)];
    if (problems.length) throw new Refusal(`${id} is not ready to land; nothing was changed:\n  ${problems.join('\n  ')}`);
    git(main, ['merge', '-q', '--no-ff', '-m', `[fork] Merge ${branch} (land spec ${record.number})`, branch]);
    const mergeSha = git(main, ['rev-parse', '--short', 'HEAD']);
    if (decision.action === 'land') {
      writeStatus(main, id, formatStatus({ kind: 'landed', date: today(), sha: mergeSha }));
      releaseEverywhere(main, id);
      cleanUp(main, [branch]);
    } else {
      writeStatus(main, id, formatStatus({ kind: 'spec-landed' }));
      console.log('phase 1 done: push main, then merge the fork PR, then run land again');
    }
  }
  if (decision.action === 'phase2') phase2(main, id, record, statusText);
  reportAhead(main);
}

/** Phase 2 for PR lanes, once the fork PR is merged (FR-018, FR-019). */
function phase2(main, id, record, statusText) {
  refuseBusyMain(main, 'origin/main');
  git(main, ['merge', '-q', '--ff-only', 'origin/main']);
  const { number: forkPr, sha: mergeSha } = forkPrMerge(main, record.codeBranch);
  writeStatus(main, id, formatStatus({ kind: 'landed', date: today(), pr: forkPr }));
  const ledger = join(main, '.fork', 'staged-prs.md');
  const row = ledgerRow({
    record, id, title: ledgerTitle({ prTitle: git(main, ['log', '-1', '--format=%b', mergeSha]).split('\n')[0].trim(), specText: statusText, id }), headSha: git(main, ['rev-parse', '--short=12', record.codeBranch]),
    date: today(), forkPr, mergeSha,
  });
  writeFileSync(ledger, upsertLedger(readFileSync(ledger, 'utf8'), row));
  grantedCommit(main, ['.fork/staged-prs.md'], `[fork] Ledger: spec ${record.number} landed via fork PR #${forkPr}`, 'land');
  releaseEverywhere(main, id);
  cleanUp(main, [record.specBranch, record.codeBranch]);
}

/** The fork PR whose merge on origin/main names `codeBranch` (research R9): its number and its merge commit's short SHA (R15), or null. */
function forkPrMerge(main, codeBranch) {
  const merges = git(main, ['log', '--merges', '--format=%h%x09%s', '--abbrev=8', 'origin/main']).split('\n').filter(Boolean).map(l => l.split('\t'));
  const found = merges.find(([, sub]) => /^Merge pull request #\d+ /.test(sub) && sub.endsWith(`/${codeBranch}`));
  return found ? { number: Number(/#(\d+)/.exec(found[1])[1]), sha: found[0] } : null;
}

/** For PR lanes after `git fetch origin`: is the fork PR merged, how far ahead is main, can it fast-forward. */
function remoteState(main, record) {
  if (record.lane === 'fork') return {};
  try {
    git(main, ['fetch', '-q', 'origin']);
  } catch (e) {
    return { fetchError: String(e.stderr ?? e.message ?? '') };
  }
  const ancestor = (a, b) => {
    try {
      git(main, ['merge-base', '--is-ancestor', a, b]);
      return true;
    } catch {
      return false;
    }
  };
  return {
    prMerged: forkPrMerge(main, record.codeBranch) !== null,
    ahead: countAhead(main, 'main', 'origin/main'),
    fastForward: ancestor('main', 'origin/main'),
  };
}

/** Abandon a feature that has not landed (contracts/feature-cli.md `abandon`; owner only, FR-030). */
function abandon({ id }) {
  const main = mainCheckout(process.cwd());
  let specText = null;
  try {
    specText = git(main, ['show', `main:specs/${id}/spec.md`]);
  } catch {
    // only the reservation record is on main
  }
  const status = specText && statusOf(specText);
  if (status && parseStatus(status)?.kind === 'landed') throw new Refusal(`${id} has landed (${status}); abandon is only for features that have not`);
  const abandoned = formatStatus({ kind: 'abandoned', date: today() });
  const path = `specs/${id}/spec.md`;
  const release = acquireLock(main);
  try {
    if (specText) writeFileSync(join(main, path), `${specText.replace(/^\*\*Status\*\*: .*$/m, `**Status**: ${abandoned}`)}\n`);
    else writeFileSync(join(main, path), `# ${id}\n\n**Status**: ${abandoned}\n`);
    grantedCommit(main, [path], `[fork] Spec ${id.slice(0, 3)}: abandoned`, 'abandon');
  } finally {
    release();
  }
  releaseEverywhere(main, id);
  const record = JSON.parse(git(main, ['show', `main:specs/${id}/reservation.json`]));
  cleanUp(main, [...new Set([record.specBranch, record.codeBranch])]);
  console.log(`abandoned ${id}; its number stays taken`);
}

/** FR-021: never merge over another session's work in the fork-main checkout. */
/** What in the fork-main checkout stands in the way of merging `branch` (FR-017; U210 lists it with the gates). */
function busyMain(main, branch) {
  const lines = args => git(main, args).split('\n').filter(Boolean);
  return mainBlockers({
    staged: lines(['diff', '--cached', '--name-only']),
    modified: lines(['diff', '--name-only']),
    touched: lines(['diff', '--name-only', `main...${branch}`]),
  });
}

function refuseBusyMain(main, branch) {
  const blockers = busyMain(main, branch);
  if (blockers.length) throw new Refusal(`the fork-main checkout has work in the way; nothing was changed:\n  ${blockers.join('\n  ')}`);
}

/** FR-021: say how far main is ahead of origin/main; land never pushes. */
function reportAhead(main) {
  let ahead;
  try {
    ahead = countAhead(main, 'main', 'origin/main');
  } catch {
    return console.log('main has no origin/main to compare with; nothing was pushed');
  }
  console.log(`main is ${ahead} ${ahead === 1 ? 'commit' : 'commits'} ahead of origin/main; nothing was pushed`);
}

/** Remove each branch's worktree and the branch when clean and merged into main; keep and list the rest (FR-020). */
function cleanUp(main, branches) {
  for (const branch of branches) {
    const path = worktreePaths(main).find(p => {
      try {
        return git(p, ['symbolic-ref', '--short', '-q', 'HEAD']) === branch;
      } catch {
        return false;
      }
    });
    if (path && git(path, ['status', '--porcelain']) !== '') {
      console.log(`kept ${path}: uncommitted changes`);
      continue;
    }
    if (git(main, ['branch', '--list', branch]) === '') continue;
    try {
      git(main, ['merge-base', '--is-ancestor', branch, 'main']);
    } catch {
      console.log(`kept ${path ?? branch}: ${branch} has commits that are not on main`);
      continue;
    }
    if (path) git(main, ['worktree', 'remove', path]);
    git(main, ['branch', '-d', branch]);
  }
}

/** Remove feature.json in every checkout whose holder is `specs/<id>` (FR-025). */
function releaseEverywhere(main, id) {
  for (const path of worktreePaths(main)) {
    let held = null;
    try {
      held = holder(path, {});
    } catch {
      continue;
    }
    if (held === `specs/${id}`) clearActive(path);
  }
}

/** Today's local calendar date as YYYY-MM-DD (not UTC: a landing at 19:48 EST is still that day). */
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Rewrite specs/<id>/spec.md's Status line in the fork-main checkout and commit it alone, through a grant. */
function writeStatus(main, id, status) {
  const path = `specs/${id}/spec.md`;
  const text = readFileSync(join(main, path), 'utf8');
  writeFileSync(join(main, path), text.replace(/^\*\*Status\*\*: .*$/m, `**Status**: ${status}`));
  grantedCommit(main, [path], `[fork] Spec ${id.slice(0, 3)}: Status ${status}`, 'land');
}

/** The Status line value of a spec text, or undefined. */
const statusOf = text => text.match(/^\*\*Status\*\*: (.*)$/m)?.[1];

/** Propose (and with no --dry-run, commit) Status lines for specs on main from their merges (FR-032). */
function backfillStatus({ 'dry-run': dryRun, repo }) {
  const main = mainCheckout(repo ?? process.cwd());
  const log = extra => git(main, ['log', '--merges', ...extra, '--date=short', '--format=%h%x09%ad%x09%s', 'main']).split('\n').filter(Boolean)
    .map(line => { const [sha, date, subject] = line.split('\t'); return { sha, date, subject }; });
  const merges = log([]);
  const mainLine = log(['--first-parent']);
  const changed = [];
  for (const id of specFolders(main)) {
    let text;
    try {
      text = git(main, ['show', `main:specs/${id}/spec.md`]);
    } catch {
      continue;
    }
    const featureBranch = text.match(/^\*\*Feature Branch\*\*: `([^`]*)`/m)?.[1] ?? `fork/spec-${id}`;
    const proposal = proposeStatus({ featureBranch, merges, mainLine, current: statusOf(text) });
    if (!proposal) continue;
    const evidence = proposal.evidence ? `${proposal.evidence.sha} ${proposal.evidence.subject}` : 'none';
    console.log(`specs/${id}: "${statusOf(text) ?? ''}" → "${proposal.status}"  (evidence: ${evidence})`);
    changed.push({ path: `specs/${id}/spec.md`, text: text.replace(/^\*\*Status\*\*: .*$/m, `**Status**: ${proposal.status}`) });
  }
  if (dryRun || changed.length === 0) return;
  const held = holder(main, {});
  if (held && changed.some(c => c.path.startsWith(`${held}/`))) {
    throw new Refusal(`the fork-main checkout is held by ${held.replace(/^specs\//, '')}, which the backfill would change; release it first`);
  }
  const release = acquireLock(main);
  try {
    for (const c of changed) writeFileSync(join(main, c.path), `${c.text}\n`);
    grantedCommit(main, changed.map(c => c.path), '[fork] Spec status backfill', 'backfill-status');
  } finally {
    release();
  }
}

/** This session's holder and where it comes from (contracts/feature-cli.md `where`). */
function where() {
  const root = toplevel(process.cwd());
  const held = holder(root);
  const source = process.env.SPECIFY_FEATURE_DIRECTORY ? 'env' : 'feature.json';
  console.log(held ? `holder: ${held} (${source})` : 'holder: none');
  console.log(`checkout: ${root}`);
  let lane = '-';
  try {
    if (held) lane = JSON.parse(git(mainCheckout(root), ['show', `main:${held.replace(/\/$/, '')}/reservation.json`])).lane ?? '-';
  } catch {
    // no reservation record on main (a feature from before spec 010): no lane
  }
  console.log(`lane: ${lane}`);
}

/** Every feature on main with its Status, lane and holding checkouts (contracts/feature-cli.md `list`). */
function list() {
  const main = mainCheckout(process.cwd());
  const holders = worktreePaths(main).map(path => {
    try {
      return { path, held: holder(path, {}) };
    } catch {
      return { path, held: null };
    }
  });
  for (const folder of specFolders(main)) {
    const show = file => {
      try {
        return git(main, ['show', `main:specs/${folder}/${file}`]);
      } catch {
        return null;
      }
    };
    const status = show('spec.md')?.match(/^\*\*Status\*\*: (.*)$/m)?.[1] ?? '(reserved)';
    const lane = JSON.parse(show('reservation.json') ?? '{}').lane ?? '-';
    const held = holders.filter(h => h.held === `specs/${folder}`).map(h => h.path);
    console.log([folder, status, lane, held.length ? `held in ${held.join(', ')}` : ''].join('  ').trimEnd());
  }
}

/** Add a worktree on `branch`, creating the branch from `start` unless an earlier partial run already did. */
function addWorktree(main, path, branch, start) {
  const exists = git(main, ['branch', '--list', branch]) !== '';
  const startPoint = start.filter(a => !a.startsWith('--'));
  const flags = start.filter(a => a.startsWith('--'));
  git(main, ['worktree', 'add', '-q', ...(exists ? [path, branch] : [...flags, '-b', branch, path, ...startPoint])]);
}

/** The reservation on main for exactly this name, lane and PR (a rerun after a partial failure), else null. */
function resumableReservation(main, { name, lane, pr }) {
  for (const folder of specFolders(main)) {
    if (!folder.endsWith(`-${name}`)) continue;
    let record;
    try {
      record = JSON.parse(git(main, ['show', `main:specs/${folder}/reservation.json`]));
    } catch {
      return null;
    }
    const samePr = (record.pr ?? undefined) === (pr === undefined ? undefined : Number(pr));
    return record.name === name && record.lane === lane && samePr ? record : null;
  }
  return null;
}

function specFolders(main) {
  return git(main, ['ls-tree', '--name-only', 'main', 'specs/']).split('\n').map(p => p.replace(/^specs\//, ''));
}

/** FR-010: a name already used by a spec folder, a branch or a worktree is refused. */
function refuseUsedName(main, name) {
  const used = specFolders(main).find(f => f.endsWith(`-${name}`));
  if (used) throw new Refusal(`name "${name}" is already used by specs/${used}`);
  const branches = git(main, ['for-each-ref', '--format=%(refname:short)', 'refs/heads/']).split('\n');
  const taken = branches.find(b => b.endsWith(`/${name}`) || b.endsWith(`-${name}`));
  if (taken) throw new Refusal(`name "${name}" is already used by branch ${taken}`);
  const occupied = worktreePaths(main).find(w => w.endsWith(`-${name}`));
  if (occupied) throw new Refusal(`name "${name}" is already used by worktree ${occupied}`);
}

/** The PR head SHA, fetched before anything is reserved (U160). */
function fetchPrHead(main, pr) {
  try {
    git(main, ['fetch', '-q', 'upstream', `pull/${pr}/head`]);
  } catch (e) {
    throw new Refusal(`cannot fetch upstream pull/${pr}/head: ${(e.stderr ?? e.message).trim()}`);
  }
  return git(main, ['rev-parse', 'FETCH_HEAD']);
}

/** Constitution VII: a new upstream-bound branch starts only from a synced main (FR-005). */
function refuseBehindUpstream(main) {
  git(main, ['fetch', '-q', 'upstream']);
  const behind = countAhead(main, 'upstream/main', 'main');
  if (behind > 0) {
    throw new Refusal(`main is ${behind} ${behind === 1 ? 'commit' : 'commits'} behind upstream/main; sync first (constitution VII): `
      + 'git switch main && git fetch upstream && git merge --no-ff upstream/main');
  }
}

/** A path-limited commit in `main` that the commit guard lets through by a single-use grant (FR-016, research R6). */
function grantedCommit(main, paths, message, tool) {
  const state = featureStateDir(main);
  const nonce = createGrant(state, { checkout: main, paths, tool });
  try {
    return commitPaths(main, paths, message, { FORK_FEATURE_GRANT: nonce });
  } finally {
    consumeGrant(state, nonce);
  }
}

/** Under the clone-wide lock: the next number, its record, and a path-limited commit on main. */
function reserve(main, { name, lane, pr }) {
  const release = acquireLock(main);
  try {
    const base = { number: nextNumber(specFolders(main)), name, lane, ...(pr === undefined ? {} : { pr: Number(pr) }) };
    const record = { ...base, specBranch: specBranch(base), codeBranch: codeBranch(base), reserved: today() };
    const id = featureId(base);
    writeReservation(join(main, 'specs', id), record);
    grantedCommit(main, [`specs/${id}/reservation.json`], `[fork] Spec ${base.number}: reserve number for ${name}`, 'new');
    return record;
  } finally {
    release();
  }
}

/**
 * FR-025 second layer (U206): the Bash guard matches command text, so a shell function or alias gets past it.
 * Claude Code sets CLAUDECODE in every agent shell, so the owner-only commands also refuse here.
 */
function refuseAgentShell(args) {
  const ownerOnly = ['release', 'land', 'abandon'].includes(args.command) || (args.command === 'backfill-status' && !args['dry-run']);
  if (ownerOnly && process.env.CLAUDECODE) {
    throw new Refusal(`only the owner may run feature.mjs ${args.command}; this is an agent shell (CLAUDECODE is set). Ask the owner to run it in their own terminal`);
  }
}

try {
  const args = parseFeatureArgs(process.argv.slice(2));
  refuseAgentShell(args);
  if (args.command === 'new') newFeature(args);
  if (args.command === 'where') where();
  if (args.command === 'list') list();
  if (args.command === 'release') release(args);
  if (args.command === 'set') set(args);
  if (args.command === 'check-status') checkStatus(args);
  if (args.command === 'backfill-status') backfillStatus(args);
  if (args.command === 'land') land(args);
  if (args.command === 'abandon') abandon(args);
} catch (e) {
  if (e instanceof Refusal || e instanceof LockBusy) {
    process.stderr.write(`feature: refused: ${e.message}\n`);
    process.exit(1);
  }
  if (e instanceof Partial) {
    process.stderr.write(`feature: partial: ${e.message}\n`);
    process.exit(3);
  }
  if (!(e instanceof UsageError)) throw e;
  process.stderr.write(`feature: ${e.message}\n${e.usage}\n`);
  process.exit(2);
}
