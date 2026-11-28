// git I/O for spec 010's feature tools (plan.md: worktree list, lock, path-limited commit,
// merge subjects, ahead/behind). Thin wrappers; the rules live in the pure lib/ modules.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

function gitOut(dir, args, env = {}) {
  return execFileSync('git', ['-C', dir, ...args], {
    encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

/** Absolute path of the worktree that has `main` checked out (the fork-main checkout). */
export function mainCheckout(dir) {
  let path;
  for (const line of gitOut(dir, ['worktree', 'list', '--porcelain']).split('\n')) {
    if (line.startsWith('worktree ')) path = line.slice('worktree '.length);
    if (line === 'branch refs/heads/main') return path;
  }
  throw new Error('no worktree has main checked out; check out main in the fork-main checkout');
}

/** 'merge' | 'rebase' | 'cherry-pick' when that operation is in progress in the checkout at `dir`, else null. */
export function operationInProgress(dir) {
  const gitDir = gitOut(dir, ['rev-parse', '--absolute-git-dir']);
  if (existsSync(join(gitDir, 'MERGE_HEAD'))) return 'merge';
  if (existsSync(join(gitDir, 'rebase-merge')) || existsSync(join(gitDir, 'rebase-apply'))) return 'rebase';
  if (existsSync(join(gitDir, 'CHERRY_PICK_HEAD'))) return 'cherry-pick';
  return null;
}
