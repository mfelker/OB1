// Temp git repositories for fork-ci tests. Zero dependencies.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, realpathSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const OWNER = { name: 'Fork Owner', email: 'owner@example.test' };

/** GIT_AUTHOR_* and GIT_COMMITTER_* for `author` and `committer` (default: the fixture owner). */
export function identityEnv(author = OWNER, committer = OWNER) {
  return {
    GIT_AUTHOR_NAME: author.name,
    GIT_AUTHOR_EMAIL: author.email,
    GIT_COMMITTER_NAME: committer.name,
    GIT_COMMITTER_EMAIL: committer.email,
  };
}

/**
 * process.env without the variables that steer the fork's commit hooks and feature tools, so a
 * suite run from a held session (`SPECIFY_FEATURE_DIRECTORY=specs/<id> … claude`, CLAUDECODE set)
 * behaves as in a plain terminal (spec 010 audit Finding 7), and a spawned `node --test` is not a
 * node:test child. A test passes any of them back explicitly.
 */
export function hookSafeEnv() {
  const { SPECIFY_FEATURE_DIRECTORY: _s, CLAUDECODE: _c, FORK_FEATURE_GRANT: _g, NODE_TEST_CONTEXT: _n, ...env } = process.env;
  return env;
}

/** Run git in the repo and return trimmed stdout. */
export function git(repo, args, env = {}) {
  return execFileSync('git', args, {
    cwd: repo.dir,
    encoding: 'utf8',
    env: { ...hookSafeEnv(), ...identityEnv(), GIT_CONFIG_NOSYSTEM: '1', HOME: repo.dir, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

/** Create an empty repo whose initial branch is `main`. */
export function makeRepo() {
  const repo = { dir: mkdtempSync(join(tmpdir(), 'fork-ci-')) };
  git(repo, ['init', '-q', '-b', 'main']);
  git(repo, ['config', 'commit.gpgsign', 'false']);
  return repo;
}

/** Write files from a { path: content } map; a null content deletes the file. */
export function writeFiles(repo, map) {
  for (const [rel, content] of Object.entries(map)) {
    const abs = join(repo.dir, rel);
    if (content === null) {
      rmSync(abs, { force: true });
      continue;
    }
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content);
  }
}

/** Stage everything and commit; returns the new sha. */
export function commit(repo, message, { author, committer } = {}) {
  git(repo, ['add', '-A']);
  git(repo, ['commit', '-q', '--allow-empty', '-m', message], identityEnv(author, committer));
  return git(repo, ['rev-parse', 'HEAD']);
}

export function branch(repo, name, from = 'HEAD') {
  git(repo, ['branch', name, from]);
}

export function checkout(repo, ref) {
  git(repo, ['checkout', '-q', ref]);
}

/** Merge `ref` into the current branch; returns the resulting HEAD sha. */
export function merge(repo, ref, { noFf = false, message, committer, date } = {}) {
  const args = ['merge', '-q'];
  if (noFf) args.push('--no-ff');
  if (message) args.push('-m', message);
  else args.push('--no-edit');
  args.push(ref);
  // `date` (ISO 8601, e.g. '2026-11-24T12:00:00+00:00') fixes both git dates, so a test can tell a merge's date from today's.
  git(repo, args, { ...identityEnv(OWNER, committer), ...(date ? { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } : {}) });
  return git(repo, ['rev-parse', 'HEAD']);
}

/** Point refs/remotes/<name> at sha (simulates a fetched remote branch). */
export function addRemoteRef(repo, name, sha) {
  git(repo, ['update-ref', `refs/remotes/${name}`, sha]);
}

/**
 * Create a bare repository, add it to `repo` as remote `name`, push `branches` to it and fetch.
 * Returns { dir } (the symlink-resolved path of the bare repository).
 */
export function bareRemote(repo, name = 'origin', { branches = ['main'] } = {}) {
  const remote = { dir: realpathSync(mkdtempSync(join(tmpdir(), `fork-${name}-`))) };
  git(remote, ['init', '-q', '--bare', '-b', 'main']);
  git(repo, ['remote', 'add', name, remote.dir]);
  if (branches.length) git(repo, ['push', '-q', name, ...branches]);
  git(repo, ['fetch', '-q', name]);
  return remote;
}

/** Add a worktree at `path` on a new `branch` from `base`; a null `branch` checks `base` out detached. Returns { dir }. */
export function worktreeAdd(repo, path, branch, base = 'HEAD') {
  const args = branch ? ['-b', branch, path, base] : ['--detach', path, base];
  git(repo, ['worktree', 'add', '-q', ...args]);
  return { dir: path };
}

/** Push `ref` of `repo` to `remote` as refs/pull/<number>/head, like a hosting service's PR head ref. */
export function pushPullHead(repo, remote, ref, number) {
  git(repo, ['push', '-q', remote, `${ref}:refs/pull/${number}/head`]);
}

/** Simulate merging PR `number` for `branch` on the bare `remote`, with the hosting service's merge subject and, given a `title`, the PR title as the message body as GitHub writes it; returns the merge commit's SHA. */
export function mergeRemotePr(remote, branch, number, { user = 'mfelker', into = 'main', title = null } = {}) {
  const work = { dir: realpathSync(mkdtempSync(join(tmpdir(), 'fork-gh-'))) };
  git(work, ['clone', '-q', remote.dir, '.']);
  git(work, ['merge', '-q', '--no-ff', '-m', `Merge pull request #${number} from ${user}/${branch}`, ...(title ? ['-m', title] : []), `origin/${branch}`]);
  git(work, ['push', '-q', 'origin', into]);
  return git(work, ['rev-parse', 'HEAD']);
}
