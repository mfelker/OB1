import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { commit, makeRepo, writeFiles } from './helpers/git-fixture.mjs';
import { alive, testFile, until } from './helpers/mutate-fixture.mjs';
import { makeRun } from '../lib/mutate-copy.mjs';
import { pointAt, RunError, runTests, suiteFailure, timeLimit } from '../lib/mutate-run.mjs';

const DECOY = "console.log('DECOY'); console.log('[tdd] file node-test: tests=1 pass=1 fail=0 → pass');\n";
/** A run folder for a small repository whose recipes/x holds `body` as its only test file. */
async function testRun(body) {
  const repo = makeRepo();
  writeFiles(repo, { 'recipes/x/m.mjs': 'export const a = 1;\n', 'recipes/x/m.test.mjs': testFile(body), '.fork/ci/bin/tdd.mjs': DECOY });
  commit(repo, 'fixture');
  const run = makeRun(repo.dir);
  await pointAt(run, 'recipes/x');
  return run;
}
const FILE = { file: 'recipes/x/m.test.mjs' };
/** A test that records its process id and never ends. */
const HANGS = `import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
test('hangs', async () => {
  writeFileSync(tmpdir() + '/pid', String(process.pid));
  await new Promise(() => setInterval(() => {}, 1000));
});`;
/** Run the hanging test with a 3 s limit; whether it was stopped and its process is gone. */
async function stopped(target) {
  const run = await testRun(HANGS);
  const r = await runTests(run, target, { timeoutSec: 3 });
  const pid = Number(readFileSync(join(run.tmp, 'pid'), 'utf8'));
  const gone = await until(() => !alive(pid), 'the test process to end', 2000).catch(() => false);
  if (!gone) process.kill(pid, 'SIGKILL');
  return { timedOut: r.timedOut, timeoutSec: r.timeoutSec, gone };
}

test('S017-U32 the run stops when the adapter would not test the copy', async () => {
  const run = await testRun("test('ok', () => {});");
  const elsewhere = { ...run, copy: run.tree };
  await assert.rejects(() => pointAt({ ...run, tree: run.copy, copy: join(run.dir, 'nowhere') }, 'recipes/x'), err => err instanceof RunError && err.message === `worktree not found: ${join(run.dir, 'nowhere')}`);
  await assert.rejects(() => pointAt(elsewhere, 'recipes/x', { expected: run.copy }), err => err instanceof RunError && err.message === `the adapter would test ${run.tree}, not the copy`);
  await assert.rejects(() => pointAt(run, 'recipes/none'), err => err instanceof RunError && err.message === 'folder not found in tree: recipes/none');
});
