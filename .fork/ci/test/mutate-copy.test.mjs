import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { commit, git, makeRepo, writeFiles } from './helpers/git-fixture.mjs';
import {
  applyMutant, changesSince, checkSyntax, confirmEdits, CopyError, makeRun, removeRun, resetCopy, snapshot,
} from '../lib/mutate-copy.mjs';

/** A committed repository with these files; its dir is the "real worktree". */
function tree(files) {
  const repo = makeRepo();
  writeFiles(repo, files);
  commit(repo, 'fixture');
  return repo;
}
const read = (run, rel) => (existsSync(join(run.copy, rel)) ? readFileSync(join(run.copy, rel), 'utf8') : null);
const CODE = 'const a = 1;\nconst b = 2;\n';
const codeRun = (files = {}) => makeRun(tree({ 'src/m.mjs': CODE, ...files }).dir);
const edit = (find, replace, file = 'src/m.mjs') => ({ file, find, replace });

test('S017-U8 the copy has tracked, modified and new files as they are now, without deleted ones', () => {
  const repo = tree({ 'kept.txt': 'kept', 'changed.txt': 'old', 'deleted.txt': 'x' });
  writeFiles(repo, { 'changed.txt': 'new', 'deleted.txt': null, 'deep/added.txt': 'added' });
  const run = makeRun(repo.dir);
  assert.deepEqual(['kept.txt', 'changed.txt', 'deep/added.txt', 'deleted.txt'].map(f => read(run, f)), ['kept', 'new', 'added', null]);
});

test('S017-U9 the copy has no ignored files: no .env, no node_modules', () => {
  const repo = tree({ '.gitignore': '.env\nnode_modules/\n', 'a.txt': 'a' });
  writeFiles(repo, { '.env': 'SECRET=1', 'node_modules/p/index.js': 'x' });
  const run = makeRun(repo.dir);
  assert.deepEqual(['a.txt', '.env', 'node_modules/p/index.js'].map(f => read(run, f)), ['a', null, null]);
});
