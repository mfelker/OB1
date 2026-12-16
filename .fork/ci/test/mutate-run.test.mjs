import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { commit, makeRepo, writeFiles } from './helpers/git-fixture.mjs';
import { alive, testFile, until } from './helpers/mutate-fixture.mjs';
import { makeRun } from '../lib/mutate-copy.mjs';
import { pointAt, RunError, runTests, showsFailedTests, suiteFailure, timeLimit } from '../lib/mutate-run.mjs';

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
/** Run the hanging test with a 3 s limit; whether it was stopped, and its process is gone. Never waits longer than 10 s itself. */
async function stopped(target) {
  const run = await testRun(HANGS);
  const ended = runTests(run, target, { timeoutSec: 3 });
  const r = await Promise.race([ended, new Promise(done => { setTimeout(done, 10_000, { timedOut: 'never' }).unref(); })]);
  const pid = Number(readFileSync(join(run.tmp, 'pid'), 'utf8'));
  const gone = await until(() => !alive(pid), 'the test process to end', 2000).catch(() => false);
  if (!gone) process.kill(pid, 'SIGKILL');
  await ended;
  return { timedOut: r.timedOut, timeoutSec: r.timeoutSec, gone };
}

test('S017-U32 the run stops when the adapter would not test the copy', async () => {
  const run = await testRun("test('ok', () => {});");
  const link = join(run.dir, 'link');
  symlinkSync(run.tree, link);
  await assert.rejects(() => pointAt({ ...run, copy: join(run.dir, 'nowhere') }, 'recipes/x'), err => err instanceof RunError && err.message === `worktree not found: ${join(run.dir, 'nowhere')}`);
  await assert.rejects(() => pointAt({ ...run, copy: link }, 'recipes/x'), err => err instanceof RunError && err.message === `the adapter would test ${run.tree}, not the copy`);
  await assert.rejects(() => pointAt(run, 'recipes/none'), err => err instanceof RunError && err.message === 'folder not found in tree: recipes/none');
});

test('S017-U33 one test, one file and the suite run through this checkout\'s adapter, with the whole output', async () => {
  const LINES = 3000;
  const run = await testRun(`test('noisy', () => { for (let i = 0; i < ${LINES}; i++) console.log('line ' + i); });\ntest('other', () => {});`);
  const one = await runTests(run, { ...FILE, name: 'other' }, { timeoutSec: 60 });
  const file = await runTests(run, FILE, { timeoutSec: 60 });
  const suite = await runTests(run, { suite: true }, { timeoutSec: 60 });
  const summary = r => /(tests=\d+ pass=\d+ fail=\d+ → \w+)\n$/.exec(r.output)?.[1];
  assert.deepEqual([one, file, suite].map(summary), ['tests=1 pass=1 fail=0 → pass', 'tests=2 pass=2 fail=0 → pass', 'tests=2 pass=2 fail=0 → pass']);
  assert.ok(file.output.includes('line 0\n') && file.output.includes(`line ${LINES - 1}\n`), 'nothing is cut');
  for (const r of [one, file, suite]) {
    assert.ok(!r.output.includes('DECOY'), "the copy's own adapter is never used");
    assert.deepEqual([r.code, r.timedOut, r.durationMs > 0], [0, false, true]);
  }
});

test('S017-U34 tests run with Python bytecode off and their temporary files and environments in the run folder', async () => {
  const run = await testRun(`test('shows', () => console.log('ENV ' + JSON.stringify(process.env)));`);
  process.env.GIT_INDEX_FILE = '/real/index';
  const inherited = process.env.PYTHONDONTWRITEBYTECODE; // set when the mutation tool itself runs this test
  delete process.env.PYTHONDONTWRITEBYTECODE;
  let env;
  try {
    const { output } = await runTests(run, FILE, { timeoutSec: 60 });
    env = JSON.parse(/ENV (.*)/.exec(output)[1]);
  } finally {
    delete process.env.GIT_INDEX_FILE;
    if (inherited !== undefined) process.env.PYTHONDONTWRITEBYTECODE = inherited;
  }
  assert.deepEqual([env.PYTHONDONTWRITEBYTECODE, env.TMPDIR, env.XDG_CACHE_HOME], ['1', run.tmp, join(run.dir, 'cache')]);
  assert.deepEqual([env.GIT_INDEX_FILE, env.FORK_CI_TEMP_ROOT], [undefined, undefined], 'nothing points tests at the real repository or temp root');
});

test('S017-U35 a hung single test is stopped at the time limit, leaving no process', async () => {
  assert.deepEqual(await stopped({ ...FILE, name: 'hangs' }), { timedOut: true, timeoutSec: 3, gone: true });
});

test('S017-U36 a hung suite is stopped at the time limit, leaving no process', async () => {
  assert.deepEqual(await stopped({ suite: true }), { timedOut: true, timeoutSec: 3, gone: true });
});

test('S017-U37 the time limit is four times the unmodified run, never below 20 s', () => {
  assert.deepEqual([0, 4999, 5000, 5001, 40_000].map(ms => timeLimit(ms)), [20, 20, 20, 21, 160]);
});

test('S017-U38 --timeout-sec replaces the calculated limit, below the minimum too', () => {
  assert.deepEqual([timeLimit(40_000, 3), timeLimit(0, 300)], [3, 300]);
});

test('S017-U39 a failing suite gives the failing test\'s own output', async () => {
  const run = await testRun("test('breaks', () => assert.equal(1, 2, 'decisive failure marker'));");
  const { output } = await runTests(run, { suite: true }, { timeoutSec: 60 });
  assert.ok(!output.includes('decisive failure marker'), 'the adapter itself does not show it');
  assert.match(suiteFailure(run, output), /decisive failure marker/);
});

test('S017-U40 without the adapter\'s result file the failure is the adapter\'s own output', async () => {
  const run = await testRun("test('breaks', () => assert.equal(1, 2));");
  mkdirSync(run.tmp, { recursive: true });
  assert.equal(suiteFailure(run, 'adapter output'), 'adapter output', 'no folder');
  const folder = join(run.tmp, 'fork-tdd-suite-x');
  mkdirSync(folder);
  assert.equal(suiteFailure(run, 'adapter output'), 'adapter output', 'no file');
  for (const text of ['{', '{}', '{"runtimes":[]}']) {
    writeFileSync(join(folder, 'result.json'), text);
    assert.equal(suiteFailure(run, 'adapter output'), 'adapter output', text);
  }
});

test('S017-U85 output beyond the limit keeps its end', async () => {
  const run = await testRun("test('noisy', () => { for (let i = 0; i < 3000; i++) console.log('line ' + i); });");
  const MAX = 10_000;
  const { output } = await runTests(run, FILE, { timeoutSec: 60, maxOutput: MAX });
  assert.ok(output.length <= MAX, String(output.length));
  assert.ok(!output.includes('line 0\n'));
  assert.match(output, /tests=1 pass=1 fail=0 → pass\n$/);
});

test('S017-U101 a failed suite shows failed tests only when its output was cut short or names them', () => {
  const lines = n => Array.from({ length: n }, (_, i) => `line ${i}`).join('\n');
  const failing = (kind, outputExcerpt) => [{ kind, outcome: 'fail', outputExcerpt }];
  const yes = {
    'node, cut short': failing('node-plain', lines(60)),
    'node, cut short by length': failing('node-plain', 'x'.repeat(20_000)),
    vitest: failing('node-script', ' Tests  1 failed | 3 passed (4)'),
    'node --test through npm': failing('node-script', 'ℹ pass 1\nℹ fail 2'),
  };
  const no = {
    'node, complete and without counts': failing('node-plain', lines(59)),
    'deno type error, however long': failing('deno', `${lines(80)}\nerror: Type checking failed.`),
    'npm script that never ran': failing('node-script', 'ℹ fail 0\nnpm error Missing script'),
    'a passing runtime': [{ kind: 'node-plain', outcome: 'pass', outputExcerpt: lines(60) }],
    'a timeout': [{ kind: 'node-plain', outcome: 'timeout', outputExcerpt: lines(60) }],
  };
  for (const [what, runtimes] of Object.entries(yes)) assert.equal(showsFailedTests(runtimes), true, what);
  for (const [what, runtimes] of Object.entries(no)) assert.equal(showsFailedTests(runtimes), false, what);
});
