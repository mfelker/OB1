import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
// Tests of the command that the audit of spec 017 asked for. They are in a file of their own so that they run beside
// mutate-cli.acceptance.test.mjs, not after it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, symlinkSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { commit, git, makeRepo, writeFiles } from './helpers/git-fixture.mjs';
import {
  CAUGHT, FILES, gitShim, interrupted, LIST, MISSED, mutate, mutateRepo, NO_TEXT, REPORT, repoState,
  startMutate, SUITE_ONLY, testFile,
} from './helpers/mutate-fixture.mjs';

const M = 'recipes/x/m.mjs';
const COULD_NOT = 'could not run';
const edit = (find, replace, file = M) => [{ file, find, replace }];
const assertNoLeftovers = repo => assert.deepEqual(readdirSync(repo.tmp), [], 'the run folder is removed');

test('S017-U87 a suite with more failing output than the adapter keeps still kills the mutant', () => {
  const many = ['a', 'b', 'c', 'd'].map(x => `test('${x}', () => assert.equal(m.label('${x}'), 'item ${x}'));`).join('\n');
  const long = "test('long', () => assert.deepEqual(Array.from({ length: 200 }, (_, i) => m.label(i)), Array.from({ length: 200 }, (_, i) => 'item ' + i)));";
  for (const body of [many, long]) {
    const repo = mutateRepo({ files: { 'recipes/x/other.test.mjs': testFile(body) }, mutants: [SUITE_ONLY, { ...SUITE_ONLY, id: 'DIRECT', tests: 'suite' }] });
    const r = mutate(repo);
    assert.deepEqual(r.verdicts, { SUITE: 'killed', DIRECT: 'killed' }, r.all);
    assert.equal(r.records.SUITE.suiteOnly, true);
  }
});

test('S017-U88 --report cannot reach a worktree file through a link or other letter case, and is never the list', () => {
  const repo = mutateRepo({ mutants: [CAUGHT] });
  const outside = makeRepo().dir;
  symlinkSync(join(repo.dir, M), join(outside, 'file-link.json'));
  symlinkSync(join(repo.dir, 'recipes/x'), join(outside, 'folder-link'));
  const before = repoState(repo);
  const refused = (args, message) => { const r = mutate(repo, args); assert.match(r.stderr, message, args.join(' ')); assert.equal(r.status, 2); };
  const paths = [join(outside, 'file-link.json'), join(outside, 'folder-link/new.json'), join(outside, 'folder-link/m.mjs')];
  if (existsSync(repo.dir.toUpperCase())) paths.push(join(repo.dir.toUpperCase(), M)); // a file system that ignores case
  for (const path of paths) refused(['--report', path], /^mutate: --report must be /);
  writeFiles(repo, { [REPORT]: readFileSync(join(repo.dir, LIST), 'utf8') });
  refused(['--list', REPORT], /^mutate: the list and the report are the same file: /);
  assert.deepEqual(repoState(repo, { except: [REPORT] }), before);
  assert.equal(readFileSync(join(repo.dir, REPORT), 'utf8'), readFileSync(join(repo.dir, LIST), 'utf8'));
});

test('S017-U90 a closed output pipe does not stop the run: the report is written and the run folder removed', async () => {
  const repo = mutateRepo({ mutants: [CAUGHT, MISSED, NO_TEXT] });
  const { child, done } = startMutate(repo);
  child.stdout.once('data', () => child.stdout.destroy());
  const { code, all } = await done;
  assert.equal(code, 4, all);
  assert.equal(JSON.parse(readFileSync(join(repo.dir, REPORT), 'utf8')).score, 'sampled 1/2');
  assertNoLeftovers(repo);
});

test('S017-U90 a closed standard error does not stop a run with --only', async () => {
  const repo = mutateRepo({ mutants: [CAUGHT, MISSED, NO_TEXT] });
  const { child, done } = startMutate(repo, ['--only', 'CAUGHT,MISSED,NOTEXT']);
  let out = '';
  child.stdout.on('data', d => { out += d; });
  child.stderr.once('data', () => child.stderr.destroy());
  const { code } = await done;
  assert.equal(code, 4);
  assert.equal(JSON.parse(out).score, 'sampled 1/2');
  assertNoLeftovers(repo);
});

test('S017-U91 closing the terminal exits 129, stops the tests, keeps the earlier report and cleans up', async () => {
  const { repo, before, code, gone } = await interrupted('SIGHUP');
  assert.equal(code, 129);
  assert.equal(gone, true, 'no test process is left');
  assert.deepEqual(repoState(repo), before);
  assertNoLeftovers(repo);
});

test('S017-U92 a report folder that does not exist is refused before the run', () => {
  const repo = mutateRepo({ mutants: [CAUGHT] });
  const path = join(realpathSync(makeRepo().dir), 'none/report.json');
  const r = mutate(repo, ['--report', path]);
  assert.equal(r.stderr, `mutate: no folder for the report: ${join(path, '..')}\n`);
  assert.deepEqual([r.status, r.stdout], [2, '']);
});

test('S017-U93 a --timeout-sec above one day is refused, and one day is accepted', () => {
  const repo = mutateRepo({ mutants: [CAUGHT] });
  const over = mutate(repo, ['--timeout-sec', '86401']);
  assert.equal(over.stderr, 'mutate: --timeout-sec must be a whole number of seconds, from 1 to 86400: 86401\n');
  assert.equal(over.status, 2);
  assert.equal(mutate(repo, ['--timeout-sec', '86400']).verdicts.CAUGHT, 'killed');
});

test('S017-U94 a null edit and an unreadable worktree file are each named in one line', () => {
  const nullEdit = mutate(mutateRepo({ mutants: [{ ...CAUGHT, edits: [null] }] }));
  assert.equal(nullEdit.stderr, `mutate: ${LIST}: mutant CAUGHT: edits[0].file is missing\n`);
  const repo = mutateRepo({ mutants: [CAUGHT] });
  chmodSync(join(repo.dir, 'recipes/x/other.test.mjs'), 0o000);
  const unreadable = mutate(repo);
  chmodSync(join(repo.dir, 'recipes/x/other.test.mjs'), 0o644);
  assert.equal(unreadable.stderr, 'mutate: could not read recipes/x/other.test.mjs in the worktree (EACCES)\n');
  assert.deepEqual([nullEdit.status, unreadable.status], [2, 2]);
});

test('S017-U98 each test in the report gives its time limit, and --timeout-sec also limits the unmodified run', () => {
  const hang = testFile("test('always hangs', () => new Promise(() => setInterval(() => {}, 1000)));");
  const repo = mutateRepo({ mutants: [CAUGHT] });
  assert.deepEqual(mutate(repo).records.CAUGHT.tests.map(t => t.limitSec), [20], 'the calculated limit');
  assert.deepEqual(mutate(repo, ['--timeout-sec', '30']).records.CAUGHT.tests.map(t => t.limitSec), [30]);
  writeFiles(repo, { 'recipes/x/hang.test.mjs': hang, [LIST]: JSON.stringify({ mutants: [{ ...CAUGHT, tests: [{ file: 'recipes/x/hang.test.mjs' }] }] }) });
  const r = mutate(repo, ['--timeout-sec', '3'], {}, { maxMs: 10_000 }); // bounded here too, or a missing limit would hang this test
  assert.equal(r.records.CAUGHT.reason, 'hang.test.mjs timed out after 3 s on the unmodified copy', r.all);
});

for (const { what, program, files, code } of [
  {
    what: 'Python', program: 'python3', code: 'recipes/x/p.py',
    files: { 'recipes/x/p.py': 'def below(n):\n    return n < 5\n', 'recipes/x/test_p.py': 'from p import below\n\ndef test_below():\n    assert not below(5)\n    assert below(4)\n' },
  },
  {
    what: 'Deno', program: 'deno', code: 'recipes/x/d.ts',
    files: {
      'recipes/x/deno.json': '{}\n', 'recipes/x/d.ts': 'export const below = (n: number) => n < 5;\n',
      'recipes/x/d_test.ts': "import { below } from './d.ts';\nclass AssertionError extends Error { override name = 'AssertionError'; }\nDeno.test('below', () => { if (below(5) || !below(4)) throw new AssertionError('below'); });\n",
    },
  },
]) {
  const missing = spawnSync(program, ['--version']).error && `${program} is not installed`;
  test(`S017-U99 ${what} mutants get correct verdicts through the command`, { skip: missing }, () => {
    const tests = [{ file: Object.keys(files).at(-1) }];
    const repo = mutateRepo({
      files: { ...files, 'recipes/x/m.test.mjs': null, 'recipes/x/other.test.mjs': null, 'recipes/x/m.mjs': null },
      mutants: [
        { id: 'SAME', edits: edit('n < 5', '5 > n', code), tests },
        { id: 'FLIP', edits: edit('n < 5', 'n > 5', code), tests }, // the same length: old bytecode would hide it
        { id: 'BROKEN', edits: edit('n < 5', 'n < < 5', code), tests },
      ],
    });
    const r = mutate(repo);
    assert.deepEqual(r.verdicts, { SAME: 'survived', FLIP: 'killed', BROKEN: COULD_NOT }, r.all);
    assert.equal(r.records.FLIP.nonAssertion, false);
    assert.match(r.records.BROKEN.reason, /fails its syntax check$/);
  });
}

test('S017-U57 a mutant whose final reset failed is not claimed as restored', () => {
  const wrecks = testFile(`import { rmSync } from 'node:fs';
test('wrecks the copy and fails', () => {
  if (m.twice(2) === 4) return;
  rmSync(new URL('../../.git', import.meta.url), { recursive: true });
  assert.fail('mutated');
});`);
  const repo = mutateRepo({ files: { 'recipes/x/wreck.test.mjs': wrecks }, mutants: [{ ...MISSED, tests: [{ file: 'recipes/x/wreck.test.mjs' }] }] });
  const r = mutate(repo);
  assert.deepEqual([r.verdicts.MISSED, r.records.MISSED.restored, r.status], [COULD_NOT, false, 2], r.all);
  assert.match(r.records.MISSED.reason, /^the tool stopped: could not reset the copy/);
});

test('S017-U25 a run folder that cannot be removed is named and exits 2', () => {
  // The mutated test takes away write access to the folder that holds the run folder.
  const locks = testFile(`import { chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
test('locks', () => { if (m.twice(2) !== 4) chmodSync(join(tmpdir(), '..', '..'), 0o500); });`);
  const repo = mutateRepo({ files: { 'recipes/x/lock.test.mjs': locks }, mutants: [{ ...MISSED, tests: [{ file: 'recipes/x/lock.test.mjs' }] }] });
  const r = mutate(repo);
  const [left] = readdirSync(repo.tmp);
  chmodSync(repo.tmp, 0o700);
  assert.equal(r.stderr, `mutate: could not remove ${join(repo.tmp, left)}; it is safe to delete\n`);
  assert.deepEqual([r.status, r.report.result], [2, 'tool-failed']);
});

test('S017-U52 with the suite as the relevant test a survivor is not rechecked', () => {
  const repo = mutateRepo({ mutants: [{ ...MISSED, tests: 'suite' }, { ...CAUGHT, tests: 'suite' }] });
  const r = mutate(repo);
  assert.deepEqual(r.verdicts, { MISSED: 'survived', CAUGHT: 'killed' }, r.all);
  assert.equal(r.records.MISSED.suiteCheck, 'not rechecked: the full suite was already the relevant test');
  assert.equal(r.records.CAUGHT.suiteOnly, false);
  assert.match(r.stdout, /^\[mutate\] CAUGHT killed: full suite$/m);
});

test('S017-U29 a file whose original fails the syntax check is still tested, with the check skipped', () => {
  const repo = mutateRepo({
    files: {
      'recipes/x/settings.json': '{ "limit": 5 } // a comment\n',
      'recipes/x/settings.test.mjs': testFile("import { readFileSync } from 'node:fs';\ntest('limit', () => assert.match(readFileSync(new URL('./settings.json', import.meta.url), 'utf8'), /5/));"),
    },
    mutants: [{ id: 'JSONC', edits: edit('5', '6', 'recipes/x/settings.json'), tests: [{ file: 'recipes/x/settings.test.mjs' }] }],
  });
  const r = mutate(repo);
  assert.deepEqual([r.verdicts.JSONC, r.records.JSONC.syntaxCheck], ['killed', 'skipped'], r.all);
});

test('S017-U67 links left out of the copy are listed in the report', () => {
  const repo = mutateRepo({ mutants: [CAUGHT] });
  symlinkSync('../../../elsewhere', join(repo.dir, 'recipes/x/outside'));
  assert.deepEqual(mutate(repo).report.skippedLinks, ['recipes/x/outside']);
});

test('S017-U68 --report is refused inside a separate code worktree too', () => {
  const code = makeRepo();
  writeFiles(code, FILES);
  commit(code, 'code');
  const repo = mutateRepo({ mutants: [CAUGHT], plan: () => ({ lane: 'upstream-bound feature', worktree: `\`${code.dir}\`` }) });
  const path = join(code.dir, 'recipes/x/report.json');
  const r = mutate(repo, ['--report', path]);
  assert.match(r.stderr, /^mutate: --report must be /);
  assert.deepEqual([r.status, existsSync(path)], [2, false]);
});

test('S017-U58 Ctrl-C during the last reset keeps the earlier report', async () => {
  const marks = makeRepo().dir;
  const last = join(marks, 'last');
  // The mutated test is the last thing the run waits for. Then the next `git clean`, which the tool runs without
  // returning to its event loop, sends it the signal.
  const PATH = `${gitShim(`case "$*" in *" clean "*) [ -e '${last}' ] && kill -INT $PPID ;; esac`)}:${process.env.PATH}`;
  const repo = mutateRepo({
    files: { 'recipes/x/last.test.mjs': testFile(`import { writeFileSync } from 'node:fs';
test('last', () => { if (m.twice(2) !== 4) { writeFileSync(${JSON.stringify(last)}, ''); assert.fail('mutated'); } });`) },
    mutants: [{ ...MISSED, tests: [{ file: 'recipes/x/last.test.mjs' }] }],
  });
  writeFiles(repo, { [REPORT]: '{"earlier":true}\n' });
  const { done } = startMutate(repo, [], { PATH });
  const { code, all } = await done;
  assert.equal(code, 130, all);
  assert.equal(readFileSync(join(repo.dir, REPORT), 'utf8'), '{"earlier":true}\n');
  assertNoLeftovers(repo);
});

test('S017-U101 a TypeScript type error in a suite run could not run, as it does with the test file', { skip: spawnSync('deno', ['--version']).error && 'deno is not installed' }, () => {
  const deno = {
    'recipes/x/deno.json': '{}\n', 'recipes/x/d.ts': 'export const below = (n: number): boolean => n < 5;\n',
    'recipes/x/d_test.ts': "import { below } from './d.ts';\nDeno.test('below', () => { if (below(5)) throw new Error('below'); });\n",
  };
  const TYPE_ERROR = { edits: edit('n < 5', "'text'", 'recipes/x/d.ts') };
  const repo = mutateRepo({
    files: { ...deno, 'recipes/x/m.test.mjs': null, 'recipes/x/other.test.mjs': null, 'recipes/x/m.mjs': null },
    mutants: [{ id: 'FILE', ...TYPE_ERROR, tests: [{ file: 'recipes/x/d_test.ts' }] }, { id: 'SUITE', ...TYPE_ERROR, tests: 'suite' }],
  });
  const r = mutate(repo);
  assert.deepEqual(r.verdicts, { FILE: COULD_NOT, SUITE: COULD_NOT }, r.all);
  for (const id of ['FILE', 'SUITE']) assert.equal(r.records[id].reason, 'the test counts could not be read');
});

test('S017-U102 --report through a link to a missing file, or to a folder, is refused before the run', () => {
  const repo = mutateRepo({ mutants: [CAUGHT] });
  const outside = realpathSync(makeRepo().dir);
  const link = join(outside, 'link.json');
  symlinkSync(join(repo.dir, 'recipes/x/new.mjs'), link);
  const through = mutate(repo, ['--report', link]);
  assert.match(through.stderr, /^mutate: --report must be /);
  const nested = join(outside, 'sub/nested.json'); // its target is relative to its own folder, not to the current one
  mkdirSync(dirname(nested));
  symlinkSync(relative(dirname(nested), join(repo.dir, 'recipes/x/new.mjs')), nested);
  assert.match(mutate(repo, ['--report', nested]).stderr, /^mutate: --report must be /);
  assert.equal(existsSync(join(repo.dir, 'recipes/x/new.mjs')), false);
  const folder = mutate(repo, ['--report', outside]);
  assert.equal(folder.stderr, `mutate: the report path is a folder: ${outside}\n`);
  assert.deepEqual([through.status, folder.status, folder.stdout], [2, 2, '']);
});

test('S017-U104 a default report path that links to another file of the worktree is refused, and that file is kept', () => {
  const target = 'recipes/x/data.json';
  const repo = mutateRepo({ files: { [target]: '{"kept":true}\n' }, mutants: [CAUGHT] });
  symlinkSync(relative(dirname(REPORT), target), join(repo.dir, REPORT));
  const r = mutate(repo);
  assert.equal(readFileSync(join(repo.dir, target), 'utf8'), '{"kept":true}\n');
  assert.match(r.stderr, /^mutate: the report must be outside the worktree, or a \.json file in a feature's tdd\/ folder/);
  assert.deepEqual([r.status, r.stdout], [2, '']);
});

test('S017-U106 a report path that cannot be followed is refused with its reason', () => {
  const repo = mutateRepo({ mutants: [CAUGHT] });
  const outside = realpathSync(makeRepo().dir);
  const at = name => join(outside, name);
  symlinkSync('loop.json', at('loop.json'));
  symlinkSync('missing/../self.json', at('self.json')); // a loop that the system reports as a missing folder
  writeFiles({ dir: outside }, { file: 'x' });
  const reasons = { 'loop.json': 'its links form a loop', 'self.json': 'its links form a loop', 'file/r.json': 'part of it is a file, not a folder' };
  for (const [name, reason] of Object.entries(reasons)) {
    const r = mutate(repo, ['--report', at(name)]);
    assert.deepEqual([r.stderr, r.status, r.stdout], [`mutate: cannot follow the path ${at(name)}: ${reason}\n`, 2, '']);
  }
});
