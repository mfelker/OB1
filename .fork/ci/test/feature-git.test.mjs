import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { escapeRegExp } from './helpers/text.mjs';
import { addRemoteRef, branch, checkout, commit, git, identityEnv, makeRepo, merge, worktreeAdd, writeFiles } from './helpers/git-fixture.mjs';
import { LockBusy, acquireLock, commitPaths, countAhead, lockIsStale, lockPath, mainCheckout, mergeSubjects, operationInProgress } from '../lib/feature-git.mjs';

/** A repo on main with one commit, its dir resolved through symlinks (macOS /var → /private/var). */
function repoWithCommit() {
  const repo = makeRepo();
  repo.dir = realpathSync(repo.dir);
  writeFiles(repo, { 'README.md': '# r\n' });
  commit(repo, 'base');
  return repo;
}

test('U36 finds the fork-main checkout from a linked worktree', () => {
  const repo = repoWithCommit();
  const wt = join(repo.dir, '.worktrees', 'spec-011-x');
  worktreeAdd(repo, wt, 'fork/spec-011-x', 'main');
  assert.equal(mainCheckout(wt), repo.dir);
});

test('U37 reports an error when no worktree has main checked out', () => {
  const repo = repoWithCommit();
  branch(repo, 'other');
  checkout(repo, 'other');
  assert.throws(() => mainCheckout(repo.dir), /no worktree has main checked out/);
});

/** Two branches that both change README.md, so merging, rebasing or cherry-picking one onto the other stops on a conflict. */
function conflictingBranches() {
  const repo = repoWithCommit();
  branch(repo, 'side');
  checkout(repo, 'side');
  writeFiles(repo, { 'README.md': '# side\n' });
  commit(repo, 'side');
  checkout(repo, 'main');
  writeFiles(repo, { 'README.md': '# main\n' });
  commit(repo, 'main');
  return repo;
}

const attempt = (repo, args) => { try { git(repo, args); } catch { /* conflict expected */ } };

test('U38 reports a merge in progress', () => {
  const repo = conflictingBranches();
  attempt(repo, ['merge', 'side']);
  assert.equal(operationInProgress(repo.dir), 'merge');
});

test('U39 reports a rebase in progress, merge-based or apply-based', () => {
  // Both backends (re-audit T139 Finding 16, X44): rebase-merge, and rebase-apply from git rebase --apply or git am.
  for (const backend of ['--merge', '--apply']) {
    const repo = conflictingBranches();
    checkout(repo, 'side');
    attempt(repo, ['rebase', backend, 'main']);
    const gitDir = git(repo, ['rev-parse', '--absolute-git-dir']);
    assert.ok(existsSync(join(gitDir, backend === '--merge' ? 'rebase-merge' : 'rebase-apply')), `${backend} left its state folder`);
    assert.equal(operationInProgress(repo.dir), 'rebase', backend);
  }
});

test('U40 reports a cherry-pick in progress', () => {
  const repo = conflictingBranches();
  attempt(repo, ['cherry-pick', 'side']);
  assert.equal(operationInProgress(repo.dir), 'cherry-pick');
});

test('U41 acquires the clone-wide lock when it is free', () => {
  const repo = repoWithCommit();
  const release = acquireLock(repo.dir);
  assert.equal(typeof release, 'function');
  assert.equal(JSON.parse(readFileSync(join(lockPath(repo.dir), 'owner.json'), 'utf8')).pid, process.pid);
});

test('U42 a second acquire while the lock is held times out with the holder pid and start time', () => {
  const repo = repoWithCommit();
  acquireLock(repo.dir);
  assert.throws(() => acquireLock(repo.dir, { timeoutMs: 200 }),
    new RegExp(`lock is held by pid ${process.pid} since \\d{4}-\\d{2}-\\d{2}T`));
});

test('U43 after a release, the next acquire succeeds', () => {
  const repo = repoWithCommit();
  const release = acquireLock(repo.dir);
  release();
  assert.equal(typeof acquireLock(repo.dir, { timeoutMs: 200 }), 'function');
});

const MINUTE = 60_000;

/** A lock left by `pid`, started `ageMs` before `now`. */
function leftLock(repo, { pid, ageMs, now }) {
  const lock = lockPath(repo.dir);
  mkdirSync(lock, { recursive: true });
  writeFileSync(join(lock, 'owner.json'), JSON.stringify({ pid, host: 'h', started: new Date(now - ageMs).toISOString() }));
  return lock;
}

test('U44 a lock older than 10 minutes whose pid is gone is reported stale and not removed', () => {
  const repo = repoWithCommit();
  const now = Date.parse('2026-12-01T12:00:00Z');
  const lock = leftLock(repo, { pid: 999_999, ageMs: 10 * MINUTE + 1, now });
  assert.equal(lockIsStale(repo.dir, { now, isAlive: () => false }), true);
  assert.ok(existsSync(lock));
});

test('U45 a lock younger than 10 minutes whose pid is gone is not reported stale', () => {
  const repo = repoWithCommit();
  const now = Date.parse('2026-12-01T12:00:00Z');
  leftLock(repo, { pid: 999_999, ageMs: 10 * MINUTE, now });
  assert.equal(lockIsStale(repo.dir, { now, isAlive: () => false }), false);
});

test('U220 a lock older than 10 minutes whose pid is still alive is not reported stale', () => {
  const repo = repoWithCommit();
  const now = Date.parse('2026-12-01T12:00:00Z');
  leftLock(repo, { pid: 999_999, ageMs: 10 * MINUTE + 1, now });
  assert.equal(lockIsStale(repo.dir, { now, isAlive: () => true }), false);
});

/** The pid of a process that has exited, checked to be gone. */
function exitedPid() {
  const pid = spawnSync(process.execPath, ['-e', 'process.stdout.write(String(process.pid))'], { encoding: 'utf8' }).stdout;
  assert.throws(() => process.kill(Number(pid), 0), { code: 'ESRCH' }, `pid ${pid} has exited`);
  return Number(pid);
}

test('U225 with the real liveness check, an hour-old lock is stale only when its pid has exited', () => {
  // Re-audit T107 Finding 4: U44, U45 and U220 stub isAlive; these use pidAlive itself.
  const now = Date.now();
  const live = repoWithCommit();
  leftLock(live, { pid: process.pid, ageMs: 60 * MINUTE, now });
  assert.equal(lockIsStale(live.dir, { now }), false, 'a lock owned by a live pid is not stale');
  const dead = repoWithCommit();
  leftLock(dead, { pid: exitedPid(), ageMs: 60 * MINUTE, now });
  assert.equal(lockIsStale(dead.dir, { now }), true, 'a lock owned by an exited pid is stale');
});

test('U226 acquireLock on an hour-old lock whose pid is alive waits out its timeout and does not call it stale', () => {
  const repo = repoWithCommit();
  const lock = leftLock(repo, { pid: process.pid, ageMs: 60 * MINUTE, now: Date.now() });
  // A LockBusy, which feature.mjs reports as feature: refused:. The message is the timeout refusal, which ends
  // at the lock path; the stale refusal goes on with "; it looks stale", so a live session's lock is never called stale.
  const started = Date.now();
  assert.throws(() => acquireLock(repo.dir, { timeoutMs: 300 }), {
    constructor: LockBusy,
    message: new RegExp(`^lock is held by pid ${process.pid} since [^;]*: ${escapeRegExp(lock)}$`),
  });
  // It waited (re-audit T139 Finding 16): an immediate LockBusy would match the message too.
  assert.ok(Date.now() - started >= 300, `refused after ${Date.now() - started} ms, before its 300 ms timeout`);
  assert.ok(existsSync(lock), 'the lock is left in place');
});

test('U46 a path-limited commit contains exactly the named paths', () => {
  const repo = repoWithCommit();
  writeFiles(repo, { 'specs/011-x/reservation.json': '{}\n', 'other.txt': 'o\n' });
  git(repo, ['add', 'other.txt']);
  commitPaths(repo.dir, ['specs/011-x/reservation.json'], '[fork] reserve 011', identityEnv());
  assert.equal(git(repo, ['diff-tree', '--no-commit-id', '--name-only', '-r', 'HEAD']), 'specs/011-x/reservation.json');
});

test('U47 a path-limited commit leaves an unrelated staged change staged', () => {
  const repo = repoWithCommit();
  writeFiles(repo, { 'specs/011-x/reservation.json': '{}\n', 'other.txt': 'o\n' });
  git(repo, ['add', 'other.txt']);
  commitPaths(repo.dir, ['specs/011-x/reservation.json'], '[fork] reserve 011', identityEnv());
  assert.equal(git(repo, ['status', '--short', '--', 'other.txt']), 'A  other.txt');
});

test('U48 a path-limited commit leaves an unrelated unstaged edit in place', () => {
  const repo = repoWithCommit();
  writeFiles(repo, { 'specs/011-x/reservation.json': '{}\n', 'README.md': '# edited, not staged\n' });
  commitPaths(repo.dir, ['specs/011-x/reservation.json'], '[fork] reserve 011', identityEnv());
  assert.equal(git(repo, ['status', '--short', '--', 'README.md']), 'M README.md');
  assert.equal(readFileSync(join(repo.dir, 'README.md'), 'utf8'), '# edited, not staged\n');
});

test('U49 lists merge subjects reachable from HEAD, including merges off the first-parent line', () => {
  const repo = repoWithCommit();
  branch(repo, 'stage/pr-521-x');
  checkout(repo, 'stage/pr-521-x');
  writeFiles(repo, { 'x.txt': 'x\n' });
  commit(repo, 'pr work');
  branch(repo, 'joined', 'main');
  checkout(repo, 'joined');
  writeFiles(repo, { 'y.txt': 'y\n' });
  commit(repo, 'local work');
  merge(repo, 'stage/pr-521-x', { noFf: true, message: 'Merge pull request #33 from mfelker/stage/pr-521-x' });
  checkout(repo, 'main');
  writeFiles(repo, { 'z.txt': 'z\n' });
  commit(repo, 'main work');
  merge(repo, 'joined', { noFf: true, message: '[fork] Join diverged main' });
  assert.deepEqual(mergeSubjects(repo.dir).sort(),
    ['Merge pull request #33 from mfelker/stage/pr-521-x', '[fork] Join diverged main'].sort());
});

test('U50 counts commits main has that origin/main lacks', () => {
  const repo = repoWithCommit();
  addRemoteRef(repo, 'origin/main', git(repo, ['rev-parse', 'HEAD']));
  for (const n of [1, 2]) { writeFiles(repo, { [`f${n}.txt`]: `${n}\n` }); commit(repo, `local ${n}`); }
  assert.equal(countAhead(repo.dir, 'main', 'origin/main'), 2);
});

test('U51 counts commits origin/main has that main lacks', () => {
  const repo = repoWithCommit();
  const base = git(repo, ['rev-parse', 'HEAD']);
  writeFiles(repo, { 'r.txt': 'r\n' });
  addRemoteRef(repo, 'origin/main', commit(repo, 'remote work'));
  git(repo, ['reset', '-q', '--hard', base]);
  assert.equal(countAhead(repo.dir, 'origin/main', 'main'), 1);
});
