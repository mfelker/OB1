// git I/O for spec 010's feature tools (plan.md: worktree list, lock, path-limited commit,
// merge subjects, ahead/behind). Thin wrappers; the rules live in the pure lib/ modules.
import { execFileSync } from 'node:child_process';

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
