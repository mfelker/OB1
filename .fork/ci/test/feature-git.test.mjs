import { test } from 'node:test';
import assert from 'node:assert/strict';
import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import { commit, git, makeRepo, writeFiles } from './helpers/git-fixture.mjs';
import { mainCheckout } from '../lib/feature-git.mjs';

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
  git(repo, ['worktree', 'add', '-q', '-b', 'fork/spec-011-x', wt, 'main']);
  assert.equal(mainCheckout(wt), repo.dir);
});

test('U37 reports an error when no worktree has main checked out', () => {
  const repo = repoWithCommit();
  git(repo, ['checkout', '-q', '-b', 'other']);
  assert.throws(() => mainCheckout(repo.dir), /no worktree has main checked out/);
});
