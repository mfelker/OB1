// git I/O for spec 010's feature tools (plan.md: worktree list, lock, path-limited commit,
// merge subjects, ahead/behind). Thin wrappers; the rules live in the pure lib/ modules.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { dirname, join } from 'node:path';

/** Run git in `dir` and return trimmed stdout; a failure throws with git's stderr on the error. */
export function git(dir, args, env = {}) {
  return execFileSync('git', ['-C', dir, ...args], {
    encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

/** The top-level directory of the checkout containing `dir`. */
export function toplevel(dir) {
  return git(dir, ['rev-parse', '--show-toplevel']);
}

/** Absolute paths of every worktree of the clone `dir` belongs to (the main one first). */
export function worktreePaths(dir) {
  return git(dir, ['worktree', 'list', '--porcelain']).split('\n')
    .filter(l => l.startsWith('worktree ')).map(l => l.slice('worktree '.length));
}

/** Absolute path of the worktree that has `main` checked out (the fork-main checkout). */
export function mainCheckout(dir) {
  let path;
  for (const line of git(dir, ['worktree', 'list', '--porcelain']).split('\n')) {
    if (line.startsWith('worktree ')) path = line.slice('worktree '.length);
    if (line === 'branch refs/heads/main') return path;
  }
  throw new Error('no worktree has main checked out; check out main in the fork-main checkout');
}

/** 'merge' | 'rebase' | 'cherry-pick' when that operation is in progress in the checkout at `dir`, else null. */
export function operationInProgress(dir) {
  const gitDir = git(dir, ['rev-parse', '--absolute-git-dir']);
  if (existsSync(join(gitDir, 'MERGE_HEAD'))) return 'merge';
  if (existsSync(join(gitDir, 'rebase-merge')) || existsSync(join(gitDir, 'rebase-apply'))) return 'rebase';
  if (existsSync(join(gitDir, 'CHERRY_PICK_HEAD'))) return 'cherry-pick';
  return null;
}

/** <git-common-dir>/fork-feature: state shared by every worktree of the clone. */
export function featureStateDir(dir) {
  return join(git(dir, ['rev-parse', '--path-format=absolute', '--git-common-dir']), 'fork-feature');
}

/** The clone-wide lock directory, shared by every worktree (data-model.md Lock). */
export function lockPath(dir) {
  return join(featureStateDir(dir), 'lock');
}

const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function holder(lock) {
  try {
    const { pid, started } = JSON.parse(readFileSync(join(lock, 'owner.json'), 'utf8'));
    return `pid ${pid} since ${started}`;
  } catch {
    return 'an unknown process';
  }
}

/** The clone-wide lock is held by someone else; feature.mjs reports it as `feature: refused:` (contracts/feature-cli.md). */
export class LockBusy extends Error {}

/** Take the clone-wide lock; returns a function that releases it. */
export function acquireLock(dir, { timeoutMs = 30_000 } = {}) {
  const lock = lockPath(dir);
  mkdirSync(dirname(lock), { recursive: true });
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    try {
      mkdirSync(lock);
      break;
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      // A stale lock (data-model: reported, never removed automatically) is refused at once: its pid is gone, so waiting can't help (U221).
      if (lockIsStale(dir)) {
        let pid;
        try {
          ({ pid } = JSON.parse(readFileSync(join(lock, 'owner.json'), 'utf8')));
        } catch {
          continue; // removed since lockIsStale read it: try to take it again
        }
        throw new LockBusy(`lock is held by ${holder(lock)}: ${lock}; it looks stale (older than 10 minutes and pid ${pid} is gone). `
          + `It is never removed automatically: check that no feature.mjs command is running, then remove it by hand: rm -r '${lock}'`);
      }
      if (Date.now() >= deadline) throw new LockBusy(`lock is held by ${holder(lock)}: ${lock}`);
      sleep(100);
    }
  }
  writeFileSync(join(lock, 'owner.json'), JSON.stringify({ pid: process.pid, host: hostname(), started: new Date().toISOString() }));
  return () => rmSync(lock, { recursive: true, force: true });
}

const STALE_MS = 10 * 60_000;

/** True when the lock exists, is older than 10 minutes and its pid is gone. Never removes it. */
export function lockIsStale(dir, { now = Date.now(), isAlive = pidAlive } = {}) {
  let owner;
  try {
    owner = JSON.parse(readFileSync(join(lockPath(dir), 'owner.json'), 'utf8'));
  } catch {
    return false;
  }
  return now - Date.parse(owner.started) > STALE_MS && !isAlive(owner.pid);
}

function pidAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
}

/** Commit exactly `paths` in the checkout at `dir`, leaving every other staged and unstaged change alone (research R5). */
export function commitPaths(dir, paths, message, env = {}) {
  git(dir, ['add', '--', ...paths], env);
  git(dir, ['commit', '-q', '--only', '-m', message, '--', ...paths], env);
  return git(dir, ['rev-parse', 'HEAD']);
}

/** Subjects of every merge commit reachable from `ref`, not only first-parent ones (research R13). */
export function mergeSubjects(dir, ref = 'HEAD') {
  return git(dir, ['log', '--merges', '--format=%s', ref]).split('\n').filter(Boolean);
}

/** How many commits `a` has that `b` lacks (`git rev-list --count b..a`). */
export function countAhead(dir, a, b) {
  return Number(git(dir, ['rev-list', '--count', `${b}..${a}`]));
}
