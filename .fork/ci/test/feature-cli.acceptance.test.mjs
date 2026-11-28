// Spec 010 outer loop: feature.mjs through its real entry point on throwaway git repos.
// Each acceptance test is written first as `todo` (its red recorded in tdd/cycle-log.md) and
// flipped to a plain test in the commit that makes it pass.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { commit, git, makeRepo, writeFiles } from './helpers/git-fixture.mjs';

const FEATURE = join(dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'feature.mjs');
const IDENTITY = {
  GIT_AUTHOR_NAME: 'Fork Owner', GIT_AUTHOR_EMAIL: 'owner@example.test',
  GIT_COMMITTER_NAME: 'Fork Owner', GIT_COMMITTER_EMAIL: 'owner@example.test',
};

/** A repo on `main` holding specs 001–010, like the fork when 010 was the newest spec. */
function forkRepo() {
  const repo = makeRepo();
  repo.dir = realpathSync(repo.dir);
  const specs = {};
  for (let n = 1; n <= 10; n++) specs[`specs/${String(n).padStart(3, '0')}-f${n}/spec.md`] = `# f${n}\n`;
  writeFiles(repo, specs);
  commit(repo, 'specs 001-010');
  return repo;
}

/** Run feature.mjs with `args` from `cwd`; returns { status, stdout, stderr }. */
function feature(repo, args, { cwd = repo.dir, env = {} } = {}) {
  const { NODE_TEST_CONTEXT: _n, SPECIFY_FEATURE_DIRECTORY: _s, ...base } = process.env;
  return spawnSync('node', [FEATURE, ...args], {
    cwd, encoding: 'utf8',
    env: { ...base, ...IDENTITY, GIT_CONFIG_NOSYSTEM: '1', HOME: repo.dir, ...env },
  });
}

test('A1 new --lane fork reserves 011, creates the spec worktree with its active feature, and prints the start line', { todo: true }, () => {
  const repo = forkRepo();
  const before = git(repo, ['rev-parse', 'main']);
  const r = feature(repo, ['new', 'foo-bar', '--lane', 'fork']);
  assert.equal(r.status, 0, r.stderr);

  // One reservation commit on main, containing only the record.
  assert.equal(git(repo, ['rev-parse', 'main~1']), before);
  assert.equal(git(repo, ['diff-tree', '--no-commit-id', '--name-only', '-r', 'main']), 'specs/011-foo-bar/reservation.json');

  // The spec worktree on its spec branch, cut from main at the reservation.
  const wt = join(repo.dir, '.worktrees', 'spec-011-foo-bar');
  assert.equal(git({ dir: wt }, ['symbolic-ref', '--short', 'HEAD']), 'fork/spec-011-foo-bar');
  assert.equal(git({ dir: wt }, ['rev-parse', 'HEAD']), git(repo, ['rev-parse', 'main']));
  assert.deepEqual(JSON.parse(readFileSync(join(wt, '.specify', 'feature.json'), 'utf8')),
    { feature_directory: 'specs/011-foo-bar' });

  // No code worktree for the fork lane: the repo's own checkout plus the spec worktree only.
  const worktrees = git(repo, ['worktree', 'list', '--porcelain']).split('\n').filter(l => l.startsWith('worktree '));
  assert.equal(worktrees.length, 2);
  assert.ok(!existsSync(join(repo.dir, '.worktrees', 'contrib-foo-bar')));

  assert.match(r.stdout, new RegExp(`cd '${wt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}' && claude`));
});
