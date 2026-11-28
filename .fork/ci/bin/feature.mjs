#!/usr/bin/env node
// Spec 010 feature tools (contracts/feature-cli.md): new | release | set | land | abandon |
// check-status | backfill-status | where | list.
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { UsageError, parseFeatureArgs } from '../lib/args.mjs';
import { codeBranch, codeWorktree, featureId, nextNumber, specBranch, specWorktree } from '../lib/feature-model.mjs';
import { acquireLock, commitPaths, countAhead, mainCheckout, operationInProgress } from '../lib/feature-git.mjs';
import { setActive, writeReservation } from '../lib/feature-state.mjs';

/** A precondition failed: printed as `feature: refused: …`, exit 1, nothing changed. */
class Refusal extends Error {}

const git = (dir, args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

/** Reserve the next number on main and create the feature's worktrees (contracts/feature-cli.md `new`). */
function newFeature({ name, lane, pr }) {
  const main = mainCheckout(process.cwd());
  const operation = operationInProgress(main);
  if (operation) throw new Refusal(`the fork-main checkout ${main} has a ${operation} in progress; finish or abort it, then run new again`);
  const specFolders = git(main, ['ls-tree', '--name-only', 'main', 'specs/']).split('\n').map(p => p.replace(/^specs\//, ''));
  const used = specFolders.find(f => f.endsWith(`-${name}`));
  if (used) throw new Refusal(`name "${name}" is already used by specs/${used}`);
  const branches = git(main, ['for-each-ref', '--format=%(refname:short)', 'refs/heads/']).split('\n');
  const taken = branches.find(b => b.endsWith(`/${name}`) || b.endsWith(`-${name}`));
  if (taken) throw new Refusal(`name "${name}" is already used by branch ${taken}`);
  const worktrees = git(main, ['worktree', 'list', '--porcelain']).split('\n')
    .filter(l => l.startsWith('worktree ')).map(l => l.slice('worktree '.length));
  const occupied = worktrees.find(w => w.endsWith(`-${name}`));
  if (occupied) throw new Refusal(`name "${name}" is already used by worktree ${occupied}`);
  let prHead;
  if (lane === 'staged') {
    try {
      git(main, ['fetch', '-q', 'upstream', `pull/${pr}/head`]);
    } catch (e) {
      throw new Refusal(`cannot fetch upstream pull/${pr}/head: ${(e.stderr ?? e.message).trim()}`);
    }
    prHead = git(main, ['rev-parse', 'FETCH_HEAD']);
  }
  if (lane === 'upstream') {
    git(main, ['fetch', '-q', 'upstream']);
    const behind = countAhead(main, 'upstream/main', 'main');
    if (behind > 0) {
      throw new Refusal(`main is ${behind} commits behind upstream/main; sync first (constitution VII): `
        + 'git switch main && git fetch upstream && git merge --no-ff upstream/main');
    }
  }
  let feature;
  const release = acquireLock(main);
  try {
    const folders = git(main, ['ls-tree', '--name-only', 'main', 'specs/']).split('\n').map(p => p.replace(/^specs\//, ''));
    feature = { number: nextNumber(folders), name, lane, ...(pr === undefined ? {} : { pr: Number(pr) }) };
    const id = featureId(feature);
    writeReservation(join(main, 'specs', id), {
      ...feature, specBranch: specBranch(feature), codeBranch: codeBranch(feature), reserved: new Date().toISOString().slice(0, 10),
    });
    commitPaths(main, [`specs/${id}/reservation.json`], `[fork] Spec ${feature.number}: reserve number for ${name}`);
  } finally {
    release();
  }
  const id = featureId(feature);
  const wt = specWorktree(main, feature);
  git(main, ['worktree', 'add', '-q', '-b', specBranch(feature), wt, 'main']);
  setActive(wt, `specs/${id}`);
  const code = codeWorktree(main, feature);
  if (lane === 'upstream') git(main, ['worktree', 'add', '-q', '--no-track', '-b', codeBranch(feature), code, 'upstream/main']);
  if (lane === 'staged') {
    git(main, ['worktree', 'add', '-q', '-b', codeBranch(feature), code, prHead]);
  }
  console.log(`reserved ${id}`);
  console.log(`spec worktree: ${wt}`);
  if (code) console.log(`code worktree: ${code}`);
  console.log('start the session with:');
  console.log(`cd '${wt}' && claude`);
}

try {
  const args = parseFeatureArgs(process.argv.slice(2));
  if (args.command === 'new') newFeature(args);
} catch (e) {
  if (e instanceof Refusal) {
    process.stderr.write(`feature: refused: ${e.message}\n`);
    process.exit(1);
  }
  if (!(e instanceof UsageError)) throw e;
  process.stderr.write(`feature: ${e.message}\n${e.usage}\n`);
  process.exit(2);
}
