import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
// Written first as `todo` against a stub command; the reds are in specs/017-tdd-mutation-tool/tdd/cycle-log.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, readdirSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { commit, git, makeRepo, writeFiles } from './helpers/git-fixture.mjs';
import {
  alive, BELOW, CAUGHT, CODE, FEATURE, FILES, gitShim, LIST, MISSED, mutate, mutateRepo, NO_TEXT, REPORT, repoState,
  startMutate, SUITE_ONLY, testFile, until,
} from './helpers/mutate-fixture.mjs';

const M = 'recipes/x/m.mjs';
const COULD_NOT = 'could not run';
const edit = (find, replace, file = M) => [{ file, find, replace }];
const assertNoLeftovers = repo => assert.deepEqual(readdirSync(repo.tmp), [], 'the run folder is removed');

test('S017-A1 a mutant a relevant test catches is killed, with the tests that ran and the failure', () => {
  const r = mutate(mutateRepo({ mutants: [CAUGHT] }));
  assert.equal(r.verdicts.CAUGHT, 'killed', r.all);
  assert.deepEqual(r.records.CAUGHT.tests.map(t => [t.file, t.name, t.failed]), [['recipes/x/m.test.mjs', 'the limit is exclusive', 1]]);
  assert.match(r.records.CAUGHT.failure, /AssertionError/);
  assert.equal(r.status, 0, 'all killed');
});

test('S017-A2 a mutant nothing catches survived, and the report says the full suite passed too', () => {
  const r = mutate(mutateRepo({ mutants: [MISSED] }));
  assert.equal(r.verdicts.MISSED, 'survived', r.all);
  assert.deepEqual(r.records.MISSED.tests.map(t => [t.name, t.passed]), [['the limit is exclusive', 1]]);
  assert.equal(r.records.MISSED.suiteCheck, 'passed');
  assert.equal(r.status, 1);
});

test('S017-A3 a mutant whose text is missing, or there twice, could not run, and no test ran for it', () => {
  const r = mutate(mutateRepo({ mutants: [NO_TEXT, { ...NO_TEXT, id: 'TWICE', edits: edit('LIMIT', 'MAX') }] }));
  assert.deepEqual(r.verdicts, { NOTEXT: COULD_NOT, TWICE: COULD_NOT }, r.all);
  assert.match(r.records.NOTEXT.reason, /found 0 times in recipes\/x\/m\.mjs/);
  assert.match(r.records.TWICE.reason, /found 2 times in recipes\/x\/m\.mjs/);
  assert.deepEqual([r.records.NOTEXT.tests, r.records.TWICE.tests], [[], []]);
});

test('S017-A4 each mutant is tested against unmodified code, and one that could not run does not stop the rest', () => {
  const leaves = testFile(`import { existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
test('starts clean', () => {
  const marks = [new URL('./left.txt', import.meta.url), join(tmpdir(), 'left.txt')];
  assert.deepEqual(marks.map(f => existsSync(f)), [false, false]);
  for (const f of marks) writeFileSync(f, 'left behind');
  assert.equal(m.LIMIT, 5);
});`);
  const CLEAN = [{ file: 'recipes/x/clean.test.mjs' }];
  const repo = mutateRepo({
    files: { 'recipes/x/clean.test.mjs': leaves },
    mutants: [
      { id: 'FIRST', edits: edit('LIMIT = 5', 'LIMIT = 50'), tests: CLEAN },
      NO_TEXT,
      { ...MISSED, tests: [...CLEAN, ...BELOW] },
    ],
  });
  const r = mutate(repo);
  assert.deepEqual(r.verdicts, { FIRST: 'killed', NOTEXT: COULD_NOT, MISSED: 'survived' }, r.all);
});

test('S017-A5 a run leaves the real worktree and its repository as they were, apart from the report', () => {
  const repo = mutateRepo({ mutants: [CAUGHT, MISSED, NO_TEXT] });
  writeFiles(repo, { 'recipes/x/stashed.txt': 'x' });
  git(repo, ['stash', 'push', '-q', '-u']);
  writeFiles(repo, { 'recipes/x/README.md': 'new file', [M]: `${CODE}// edited\n`, '.env': 'SECRET=1\n' });
  const before = repoState(repo, { except: [REPORT] });
  const r = mutate(repo);
  assert.deepEqual(r.verdicts, { CAUGHT: 'killed', MISSED: 'survived', NOTEXT: COULD_NOT }, r.all);
  assert.deepEqual(repoState(repo, { except: [REPORT] }), before);
  assert.equal(r.report.uncommitted, true);
  assertNoLeftovers(repo);
});

test('S017-U57 a run that fails part-way exits 2, leaves the real worktree alone and removes its folder', () => {
  const wrecks = testFile(`import { rmSync } from 'node:fs';
test('wrecks the copy', () => { if (m.twice(2) !== 4) rmSync(new URL('../../.git', import.meta.url), { recursive: true }); });`);
  const repo = mutateRepo({
    files: { 'recipes/x/wreck.test.mjs': wrecks },
    mutants: [{ ...MISSED, id: 'WRECK', tests: [{ file: 'recipes/x/wreck.test.mjs' }] }, CAUGHT],
  });
  const before = repoState(repo, { except: [REPORT] });
  const r = mutate(repo);
  assert.equal(r.status, 2, r.all);
  assert.match(r.stderr, /^mutate: .*could not reset the copy/m);
  assert.equal(r.verdicts.CAUGHT, COULD_NOT, 'the mutants after the failure are not tested');
  assert.equal(r.report.result, 'tool-failed');
  assert.deepEqual(repoState(repo, { except: [REPORT] }), before);
  assertNoLeftovers(repo);
});

/** Interrupt a run while its mutated test hangs; returns what the two signal tests check. */
async function interrupted(signal) {
  const repo = mutateRepo({ mutants: [{ ...MISSED, tests: [{ file: 'recipes/x/hang.test.mjs' }] }] });
  const marks = makeRepo().dir;
  writeFiles(repo, {
    'recipes/x/hang.test.mjs': testFile(`import { writeFileSync } from 'node:fs';
test('hangs when mutated', async () => {
  if (m.twice(2) === 4) return;
  writeFileSync(${JSON.stringify(join(marks, 'pid'))}, String(process.pid));
  await new Promise(() => setInterval(() => {}, 1000));
});`),
    [REPORT]: '{"earlier":true}\n',
  });
  const before = repoState(repo);
  const { child, done } = startMutate(repo);
  const ended = done.then(r => { throw new Error(`ended before the interrupt: ${r.code} ${r.all}`); });
  ended.catch(() => {});
  const pid = Number(await Promise.race([until(() => existsSync(join(marks, 'pid')) && readFileSync(join(marks, 'pid'), 'utf8'), 'the mutated test'), ended]));
  try {
    child.kill(signal);
    const { code } = await done;
    const gone = await until(() => !alive(pid), 'the test process to end', 3000).catch(() => false);
    return { repo, before, code, gone };
  } finally {
    if (alive(pid)) process.kill(pid, 'SIGKILL');
  }
}

for (const [id, signal, what, exit] of [['S017-U58', 'SIGINT', 'Ctrl-C', 130], ['S017-U59', 'SIGTERM', 'a termination request', 143]]) {
  test(`${id} ${what} exits ${exit}, stops the tests, keeps the earlier report and cleans up`, async () => {
    const { repo, before, code, gone } = await interrupted(signal);
    assert.equal(code, exit);
    assert.equal(gone, true, 'no test process is left');
    assert.deepEqual(repoState(repo), before);
    assertNoLeftovers(repo);
  });
}

test('S017-A6 a plan that names the worktree by absolute path still tests the copy', () => {
  const r = mutate(mutateRepo({ mutants: [CAUGHT], plan: dir => ({ worktree: `\`${dir}\` (done in place)` }) }));
  assert.equal(r.verdicts.CAUGHT, 'killed', r.all);
});

test('S017-U60 code in a separate worktree without .fork/ is tested on a copy of that worktree', () => {
  const code = makeRepo();
  writeFiles(code, { ...FILES, [M]: `${CODE}export const only = 'in the code worktree';\n` });
  commit(code, 'code');
  const repo = mutateRepo({
    mutants: [CAUGHT, { id: 'ONLY', edits: edit("'in the code worktree'", "'changed'"), tests: BELOW }],
    plan: () => ({ lane: 'upstream-bound feature', worktree: `\`${code.dir}\`` }),
  });
  const before = repoState(code);
  const r = mutate(repo);
  assert.deepEqual(r.verdicts, { CAUGHT: 'killed', ONLY: 'survived' }, r.all);
  assert.equal(r.report.commit, git(code, ['rev-parse', '--short', 'HEAD']));
  assert.deepEqual(repoState(code), before);
});

test('S017-U61 a mutant that breaks the adapter in the copy gets a correct verdict, and so does the next one', () => {
  const target = '.fork/ci/lib/tdd-target.mjs';
  const adapterTest = `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveTarget } from '../lib/tdd-target.mjs';
test('needs a feature', () => assert.throws(() => resolveTarget({ repoRoot: '/nowhere', env: {} }), /no active feature/));
`;
  const tests = [{ file: '.fork/ci/test/target.test.mjs' }];
  const repo = mutateRepo({
    files: { '.fork/ci/test/target.test.mjs': adapterTest },
    plan: () => ({ folder: '.fork/ci' }),
    mutants: [
      { id: 'BREAKS', edits: edit('const dir = env.SPECIFY_FEATURE_DIRECTORY || featureJsonDir(repoRoot);', "throw new Error('adapter broken');", target), tests },
      { id: 'NEXT', edits: edit('`worktree not found: ', '`no worktree: ', target), tests },
    ],
  });
  const r = mutate(repo);
  assert.deepEqual(r.verdicts, { BREAKS: 'killed', NEXT: 'survived' }, r.all);
});

test('S017-U62 the reference list: every could-not-run case has its own reason, and valid mutants around them are judged', () => {
  const files = {
    'recipes/x/red.test.mjs': testFile("test('always red', () => assert.equal(1, 2));"),
    'recipes/x/package.test.mjs': testFile("import 'not-installed-package';\ntest('needs a package', () => {});"),
    'recipes/x/twice.test.mjs': testFile("test('twice', () => { m.twice(2); });"),
    'recipes/x/tests/verify.sql': 'select 1;\n',
  };
  const tests = name => [{ file: `recipes/x/${name}` }];
  const cases = {
    red: [{ ...CAUGHT, tests: tests('red.test.mjs') }, /fails on the unmodified copy/],
    package: [{ ...CAUGHT, tests: tests('package.test.mjs') }, /fails on the unmodified copy/],
    nomatch: [{ ...CAUGHT, tests: [{ ...BELOW[0], name: 'no such test' }] }, /matches no test/],
    syntax: [{ ...CAUGHT, edits: edit('n < LIMIT', 'n < < LIMIT') }, /syntax check/],
    unreadable: [{ ...CAUGHT, edits: edit('n + n', 'process.exit(0)'), tests: tests('twice.test.mjs') }, /counts could not be read/],
    hang: [{ ...CAUGHT, edits: edit('n => n + n', '() => { for (;;); }'), tests: tests('twice.test.mjs') }, /timed out/],
    same: [{ ...CAUGHT, edits: edit('n < LIMIT', 'n < LIMIT') }, /changes nothing/],
    outside: [{ ...CAUGHT, edits: edit('a', 'b', '../outside.mjs') }, /outside the feature's tree/],
    ignored: [{ ...CAUGHT, edits: edit('a', 'b', '.env') }, /ignored by git/],
    testfile: [{ ...CAUGHT, edits: edit('4', '3', 'recipes/x/m.test.mjs') }, /is a test file/],
    database: [{ ...CAUGHT, tests: tests('tests/verify.sql') }, /needs a database/],
  };
  const mutants = [CAUGHT, ...Object.entries(cases).map(([id, [m]]) => ({ ...m, id })), MISSED];
  const repo = mutateRepo({ files, mutants });
  writeFiles(repo, { '.env': 'a=1\n' });
  const r = mutate(repo, ['--timeout-sec', '8']); // long enough for the valid mutants on a busy machine
  assert.ok(r.report, r.all);
  assert.deepEqual(r.verdicts, { CAUGHT: 'killed', ...Object.fromEntries(Object.keys(cases).map(id => [id, COULD_NOT])), MISSED: 'survived' });
  for (const [id, [, reason]] of Object.entries(cases)) assert.match(r.records[id].reason, reason, id);
  assert.match(r.records.MISSED.suiteCheck, /needs a database/);
});

test('S017-A10 when every mutant could not run the score is unmeasured and the exit code 3', () => {
  const r = mutate(mutateRepo({ mutants: [NO_TEXT] }));
  assert.equal(r.report?.score, 'unmeasured', r.all);
  assert.deepEqual(r.report.counts, { killed: 0, survived: 0, couldNotRun: 1, total: 1 });
  assert.equal(r.status, 3);
});

test('S017-A7 a mutant only another test catches is killed, marked as caught by the full suite', () => {
  const r = mutate(mutateRepo({ mutants: [SUITE_ONLY] }));
  assert.equal(r.verdicts.SUITE, 'killed', r.all);
  assert.equal(r.records.SUITE.suiteOnly, true);
  assert.match(r.records.SUITE.failure, /label names the item/);
});

test('S017-U63 when the suite fails on the unmodified copy a survivor is not rechecked, and the report says so', () => {
  const red = { 'recipes/x/red.test.mjs': testFile("test('always red', () => assert.equal(1, 2));") };
  const r = mutate(mutateRepo({ files: red, mutants: [SUITE_ONLY] }));
  assert.equal(r.verdicts.SUITE, 'survived', r.all);
  assert.match(r.records.SUITE.suiteCheck, /not rechecked: the full suite fails on the unmodified copy/);
});

test('S017-U64 list and option errors exit 2 with one line, and make no copy', () => {
  const cases = [
    [mutateRepo(), [], /^mutate: mutant list not found: specs\/001-a\/tdd\/mutants\.json\n$/],
    [mutateRepo({ mutants: [] }), [], /^mutate: .*mutants\.json: the list is empty\n$/],
    [mutateRepo({ files: { [LIST]: '{' } }), [], /^mutate: .*mutants\.json: not valid JSON[^\n]*\n$/],
    [mutateRepo({ mutants: [CAUGHT] }), ['--bogus'], /^mutate: [^\n]*--bogus[^\n]*\n$/],
    [mutateRepo({ mutants: [CAUGHT] }), ['--timeout-sec', '0'], /^mutate: --timeout-sec [^\n]*\n$/],
  ];
  for (const [repo, args, message] of cases) {
    const r = mutate(repo, args);
    assert.match(r.stderr, message);
    assert.equal(r.status, 2);
    assert.equal(r.report, null);
    assertNoLeftovers(repo);
  }
});

test("S017-U65 an unknown feature and a removed worktree exit 2 with the adapter's own message", () => {
  const unknown = mutate(mutateRepo({ mutants: [CAUGHT] }), [], { SPECIFY_FEATURE_DIRECTORY: 'specs/999-none' });
  assert.equal(unknown.stderr, 'mutate: plan not found: specs/999-none/plan.md\n');
  const gone = join(tmpdir(), 'no-such-worktree');
  const removed = mutate(mutateRepo({ mutants: [CAUGHT], plan: () => ({ worktree: `\`${gone}\`` }) }));
  assert.equal(removed.stderr, `mutate: worktree not found: ${gone}\n`);
  assert.deepEqual([unknown.status, removed.status], [2, 2]);
});

test('S017-U66 a real file that changes during the run is named, exits 2, and the report is still written', () => {
  const repo = mutateRepo({ mutants: [{ ...MISSED, tests: [{ file: 'recipes/x/meddle.test.mjs' }] }] });
  writeFiles(repo, {
    'recipes/x/meddle.test.mjs': testFile(`import { writeFileSync } from 'node:fs';
test('meddles', () => writeFileSync(${JSON.stringify(join(repo.dir, 'recipes/x/meddled.txt'))}, 'x'));`),
  });
  const r = mutate(repo);
  assert.equal(r.status, 2, r.all);
  assert.match(r.stderr, /^mutate: .*recipes\/x\/meddled\.txt/m);
  assert.deepEqual(r.report.changedInRealWorktree, ['added recipes/x/meddled.txt']);
  assert.equal(r.verdicts.MISSED, 'survived', 'the verdicts still stand');
});

test('S017-U67 the report has every field of the data model and hides the run folder', () => {
  const repo = mutateRepo({ mutants: [{ ...CAUGHT, behavior: 'U1', note: 'boundary' }, MISSED, NO_TEXT] });
  const r = mutate(repo);
  assert.ok(r.report, r.all);
  const { startedAt, durationMs, tool, mutants, ...rest } = r.report;
  assert.deepEqual(rest, {
    feature: FEATURE, commit: git(repo, ['rev-parse', '--short', 'HEAD']), uncommitted: false,
    score: 'sampled 1/2', counts: { killed: 1, survived: 1, couldNotRun: 1, total: 3 }, files: [M],
    result: 'survived-and-could-not-run', changedInRealWorktree: [], skippedLinks: [],
  });
  assert.equal(tool.name, 'mutate.mjs');
  assert.match(tool.version, /^\d+\.\d+\.\d+$/);
  assert.ok(!Number.isNaN(Date.parse(startedAt)) && durationMs > 0);
  const [killed, survived, couldNot] = mutants;
  assert.deepEqual(
    { ...killed, failure: typeof killed.failure, tests: killed.tests.map(({ durationMs: ms, ...t }) => ({ ...t, timed: ms > 0 })) },
    {
      id: 'CAUGHT', behavior: 'U1', note: 'boundary', edits: CAUGHT.edits, verdict: 'killed',
      tests: [{ ...BELOW[0], tests: 1, passed: 0, failed: 1, limitSec: 20, timed: true }],
      failure: 'string', nonAssertion: false, suiteOnly: false, syntaxCheck: 'passed', restored: true,
    },
  );
  assert.deepEqual([survived.suiteCheck, survived.restored], ['passed', true]);
  assert.deepEqual([couldNot.verdict, couldNot.restored, typeof couldNot.reason], [COULD_NOT, true, 'string']);
  const text = JSON.stringify(r.report);
  assert.ok(!text.includes(repo.tmp), 'no run folder path');
  assert.ok(text.includes('<run>/copy/recipes/x/'), 'shown as <run>');
});

test("S017-U68 --report is refused inside the worktree unless it is a JSON file in a feature's tdd folder", () => {
  const repo = mutateRepo({ mutants: [CAUGHT] });
  for (const path of ['recipes/x/report.json', `${FEATURE}/report.json`, `${FEATURE}/tdd/cycle-log.md`, LIST]) {
    const r = mutate(repo, ['--report', path]);
    assert.match(r.stderr, /^mutate: --report [^\n]*\n$/, path);
    assert.equal(r.status, 2, path);
  }
  const outside = join(makeRepo().dir, 'report.json');
  for (const path of [outside, `${FEATURE}/tdd/other.json`]) {
    const r = mutate(repo, ['--report', path]);
    assert.equal(r.status, 0, r.all);
    assert.equal(JSON.parse(readFileSync(path === outside ? path : join(repo.dir, path), 'utf8')).score, 'sampled 1/1');
  }
  assert.equal(existsSync(join(repo.dir, REPORT)), false, 'the default report is not written as well');
});

test('S017-U69 the output has one line per mutant and the summary', () => {
  const crash = { ...CAUGHT, id: 'CRASH', edits: edit('export const below', 'export const under') };
  const repo = mutateRepo({ mutants: [CAUGHT, SUITE_ONLY, MISSED, NO_TEXT, crash] });
  const r = mutate(repo);
  const sha = git(repo, ['rev-parse', '--short', 'HEAD']);
  assert.deepEqual(r.stdout.trimEnd().split('\n'), [
    '[mutate] CAUGHT killed: the limit is exclusive',
    '[mutate] SUITE killed: full suite only',
    '[mutate] MISSED survived: the limit is exclusive; full suite: passed',
    '[mutate] NOTEXT could not run: text found 0 times in recipes/x/m.mjs',
    '[mutate] CRASH killed: the limit is exclusive (not an assertion)',
    `[mutate] feature=${FEATURE} commit=${sha}`,
    '[mutate] sampled 3/4: killed=3 survived=1 could-not-run=1 → survived-and-could-not-run',
  ], r.all);
  assert.equal(r.status, 4);
});

test('S017-U70 uncommitted ignores only the list and the report', () => {
  const repo = mutateRepo({ mutants: [CAUGHT] });
  writeFiles(repo, { [LIST]: JSON.stringify({ mutants: [MISSED] }), [REPORT]: '{}\n' });
  assert.equal(mutate(repo).report.uncommitted, false);
  writeFiles(repo, { 'recipes/x/new.txt': 'x' });
  const r = mutate(repo);
  assert.equal(r.report.uncommitted, true);
  assert.match(r.stdout, /commit=\w+ \(with uncommitted changes\)/);
});

test('S017-A13 two runs of one list on unchanged code give the same result', () => {
  const repo = mutateRepo({ mutants: [CAUGHT, SUITE_ONLY, MISSED, NO_TEXT] });
  const outcome = ({ verdicts, report }) => ({ verdicts, score: report?.score, counts: report?.counts });
  const first = outcome(mutate(repo));
  assert.equal(first.score, 'sampled 2/3');
  assert.deepEqual(outcome(mutate(repo)), first);
});

test('S017-A14 a saved mutant whose text is gone could not run', () => {
  const repo = mutateRepo({ mutants: [CAUGHT] });
  assert.equal(mutate(repo).verdicts.CAUGHT, 'killed');
  writeFiles(repo, { [M]: CODE.replace('n < LIMIT', 'LIMIT > n') });
  const r = mutate(repo);
  assert.equal(r.verdicts.CAUGHT, COULD_NOT);
  assert.match(r.records.CAUGHT.reason, /found 0 times/);
});

test('S017-U78 after the test is strengthened the same list reports the survivor as killed', () => {
  const repo = mutateRepo({ mutants: [{ ...MISSED, tests: [{ file: 'recipes/x/m.test.mjs' }] }] });
  assert.equal(mutate(repo).verdicts.MISSED, 'survived');
  writeFiles(repo, { 'recipes/x/m.test.mjs': `${FILES['recipes/x/m.test.mjs']}test('twice', () => assert.equal(m.twice(2), 4));\n` });
  assert.equal(mutate(repo).verdicts.MISSED, 'killed');
});

test('S017-A15 --only with a new uncommitted test gives the record a first-run pass needs', () => {
  const repo = mutateRepo({ mutants: [CAUGHT, { ...MISSED, tests: [{ file: 'recipes/x/new.test.mjs' }] }] });
  writeFiles(repo, { 'recipes/x/new.test.mjs': testFile("test('twice', () => assert.equal(m.twice(2), 4));") });
  const r = mutate(repo, ['--only', 'MISSED']);
  assert.equal(r.status, 0, r.all);
  const out = JSON.parse(r.stdout);
  assert.equal(out.uncommitted, true);
  const [record] = out.mutants;
  assert.deepEqual([record.verdict, record.edits, record.restored], ['killed', MISSED.edits, true]);
  assert.match(record.failure, /AssertionError/);
});

test('S017-U79 --only runs just the named mutants, keeps stdout to JSON and leaves the report alone', () => {
  const repo = mutateRepo({ mutants: [CAUGHT, SUITE_ONLY, NO_TEXT] });
  writeFileSync(join(repo.dir, REPORT), '{"earlier":true}\n');
  const r = mutate(repo, ['--only', 'CAUGHT,NOTEXT']);
  assert.deepEqual(JSON.parse(r.stdout || 'null')?.mutants.map(m => m.id), ['CAUGHT', 'NOTEXT'], r.all);
  assert.match(r.stderr, /^\[mutate\] CAUGHT killed/m);
  assert.deepEqual(r.report, { earlier: true });
});

test('S017-U80 --only with an unknown id exits 2 and names it', () => {
  const r = mutate(mutateRepo({ mutants: [CAUGHT] }), ['--only', 'CAUGHT,NOPE']);
  assert.equal(r.stderr, 'mutate: --only: no mutant NOPE in specs/001-a/tdd/mutants.json\n');
  assert.equal(r.status, 2);
});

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
  const r = mutate(repo, ['--timeout-sec', '3']);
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
