import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  makeRepo, writeFiles, commit, branch, checkout, merge, addRemoteRef, git,
  bareRemote, worktreeAdd, pushPullHead, mergeRemotePr, hookSafeEnv, identityEnv,
} from './helpers/git-fixture.mjs';

test('makeRepo creates an empty git repo with a main branch', () => {
  const repo = makeRepo();
  assert.ok(existsSync(join(repo.dir, '.git')));
  assert.equal(git(repo, ['symbolic-ref', '--short', 'HEAD']), 'main');
});

test('writeFiles writes nested files and null deletes them', () => {
  const repo = makeRepo();
  writeFiles(repo, { 'a/b/c.txt': 'hello' });
  assert.equal(readFileSync(join(repo.dir, 'a/b/c.txt'), 'utf8'), 'hello');
  writeFiles(repo, { 'a/b/c.txt': null });
  assert.ok(!existsSync(join(repo.dir, 'a/b/c.txt')));
});

test('commit returns the new sha and supports committer override', () => {
  const repo = makeRepo();
  writeFiles(repo, { 'x.txt': '1' });
  const sha = commit(repo, 'first', { committer: { name: 'GitHub', email: 'noreply@github.com' } });
  assert.match(sha, /^[0-9a-f]{40}$/);
  assert.equal(git(repo, ['log', '-1', '--format=%cn <%ce>']), 'GitHub <noreply@github.com>');
});

test('branch, checkout and no-ff merge produce a two-parent merge commit', () => {
  const repo = makeRepo();
  writeFiles(repo, { 'x.txt': '1' });
  commit(repo, 'base');
  branch(repo, 'feature');
  checkout(repo, 'feature');
  writeFiles(repo, { 'y.txt': '2' });
  commit(repo, 'feature work');
  checkout(repo, 'main');
  const m = merge(repo, 'feature', { noFf: true, message: 'custom merge' });
  assert.equal(git(repo, ['rev-list', '--parents', '-n', '1', m]).split(' ').length, 3);
  assert.equal(git(repo, ['log', '-1', '--format=%s', m]), 'custom merge');
});

test('addRemoteRef creates refs/remotes/<name>', () => {
  const repo = makeRepo();
  writeFiles(repo, { 'x.txt': '1' });
  const sha = commit(repo, 'base');
  addRemoteRef(repo, 'upstream/main', sha);
  assert.equal(git(repo, ['rev-parse', 'refs/remotes/upstream/main']), sha);
});

test('bareRemote adds a bare remote, pushes main to it and fetches', () => {
  const repo = makeRepo();
  writeFiles(repo, { 'x.txt': '1' });
  const sha = commit(repo, 'base');
  const origin = bareRemote(repo, 'origin');
  assert.equal(git(origin, ['rev-parse', '--is-bare-repository']), 'true');
  assert.equal(git(origin, ['rev-parse', 'main']), sha);
  assert.equal(git(repo, ['rev-parse', 'refs/remotes/origin/main']), sha);
  assert.equal(git(repo, ['remote', 'get-url', 'origin']), origin.dir);
});

test('bareRemote with no branches creates an empty remote under the given name', () => {
  const repo = makeRepo();
  writeFiles(repo, { 'x.txt': '1' });
  commit(repo, 'base');
  const upstream = bareRemote(repo, 'upstream', { branches: [] });
  assert.equal(git(repo, ['remote', 'get-url', 'upstream']), upstream.dir);
  assert.throws(() => git(upstream, ['rev-parse', '--verify', 'main']), /Needed a single revision/, 'no main branch on an empty bare remote');
});

test('worktreeAdd creates a worktree on a new branch, or detached when the branch is null', () => {
  const repo = makeRepo();
  writeFiles(repo, { 'x.txt': '1' });
  const sha = commit(repo, 'base');
  const side = worktreeAdd(repo, join(repo.dir, '.worktrees', 'side'), 'side', 'main');
  assert.equal(git(side, ['symbolic-ref', '--short', 'HEAD']), 'side');
  const loose = worktreeAdd(repo, join(repo.dir, '.worktrees', 'loose'), null, 'main');
  assert.equal(git(loose, ['rev-parse', 'HEAD']), sha);
  assert.throws(() => git(loose, ['symbolic-ref', '-q', 'HEAD']), { status: 1 }, 'a detached worktree has no symbolic HEAD');
});

test('pushPullHead publishes a ref as refs/pull/<n>/head on the remote', () => {
  const repo = makeRepo();
  writeFiles(repo, { 'x.txt': '1' });
  const sha = commit(repo, 'base');
  const upstream = bareRemote(repo, 'upstream');
  pushPullHead(repo, 'upstream', 'main', 600);
  assert.equal(git(upstream, ['rev-parse', 'refs/pull/600/head']), sha);
});

test('mergeRemotePr no-ff merges a remote branch into main with the hosting merge subject', () => {
  const repo = makeRepo();
  writeFiles(repo, { 'x.txt': '1' });
  commit(repo, 'base');
  const origin = bareRemote(repo, 'origin');
  branch(repo, 'feat');
  checkout(repo, 'feat');
  writeFiles(repo, { 'y.txt': '2' });
  commit(repo, 'feat work');
  git(repo, ['push', '-q', 'origin', 'feat']);
  mergeRemotePr(origin, 'feat', 41);
  assert.equal(git(origin, ['log', '-1', '--format=%s', 'main']), 'Merge pull request #41 from mfelker/feat');
  assert.equal(git(origin, ['rev-list', '--parents', '-n', '1', 'main']).split(' ').length, 3);
});

test('U215 hookSafeEnv drops the variables that steer the fork hooks and node:test, and keeps the rest', () => {
  const saved = { ...process.env };
  Object.assign(process.env, { SPECIFY_FEATURE_DIRECTORY: 'specs/010-x', CLAUDECODE: '1', FORK_FEATURE_GRANT: 'nonce', NODE_TEST_CONTEXT: 'child', FORK_KEEP_ME: 'kept' });
  try {
    const env = hookSafeEnv();
    for (const name of ['SPECIFY_FEATURE_DIRECTORY', 'CLAUDECODE', 'FORK_FEATURE_GRANT', 'NODE_TEST_CONTEXT']) assert.ok(!(name in env), name);
    assert.equal(env.FORK_KEEP_ME, 'kept');
    assert.equal(env.PATH, process.env.PATH);
  } finally {
    for (const name of Object.keys(process.env)) if (!(name in saved)) delete process.env[name];
    Object.assign(process.env, saved);
  }
});

test('U216 identityEnv gives the fixture owner as author and committer, or the identities passed', () => {
  assert.deepEqual(identityEnv(), {
    GIT_AUTHOR_NAME: 'Fork Owner', GIT_AUTHOR_EMAIL: 'owner@example.test',
    GIT_COMMITTER_NAME: 'Fork Owner', GIT_COMMITTER_EMAIL: 'owner@example.test',
  });
  const bot = { name: 'Bot', email: 'bot@example.test' };
  assert.equal(identityEnv(bot).GIT_AUTHOR_NAME, 'Bot');
  assert.equal(identityEnv(undefined, bot).GIT_COMMITTER_EMAIL, 'bot@example.test');
  assert.equal(identityEnv(undefined, bot).GIT_AUTHOR_NAME, 'Fork Owner');
});
