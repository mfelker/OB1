import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  makeRepo, writeFiles, commit, branch, checkout, merge, addRemoteRef, git,
  bareRemote, worktreeAdd, pushPullHead, mergeRemotePr,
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
  assert.throws(() => git(upstream, ['rev-parse', '--verify', 'main']));
});

test('worktreeAdd creates a worktree on a new branch, or detached when the branch is null', () => {
  const repo = makeRepo();
  writeFiles(repo, { 'x.txt': '1' });
  const sha = commit(repo, 'base');
  const side = worktreeAdd(repo, join(repo.dir, '.worktrees', 'side'), 'side', 'main');
  assert.equal(git(side, ['symbolic-ref', '--short', 'HEAD']), 'side');
  const loose = worktreeAdd(repo, join(repo.dir, '.worktrees', 'loose'), null, 'main');
  assert.equal(git(loose, ['rev-parse', 'HEAD']), sha);
  assert.throws(() => git(loose, ['symbolic-ref', '-q', 'HEAD']));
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
