import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, symlinkSync, writeFileSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { commit, git, makeRepo, writeFiles } from './helpers/git-fixture.mjs';
import { gitShim, withEnv } from './helpers/mutate-fixture.mjs';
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
/** A repository inside another one, as a test might leave behind. */
function makeRepoIn(dir) {
  mkdirSync(dir);
  git({ dir }, ['init', '-q']);
  return { dir };
}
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

test('S017-U10 a link inside the tree stays a link; one that leads outside is left out and listed', () => {
  const repo = tree({ 'docs/real.txt': 'real' });
  const link = (target, at) => symlinkSync(target, join(repo.dir, at));
  link('docs/real.txt', 'inside');
  link('../docs/real.txt', 'docs/inside-up');
  link('../../elsewhere', 'docs/outside');
  link(join(repo.dir, 'docs/real.txt'), 'absolute');
  const run = makeRun(repo.dir);
  assert.equal(readlinkSync(join(run.copy, 'inside')), 'docs/real.txt');
  assert.equal(read(run, 'docs/inside-up'), 'real');
  assert.deepEqual(run.skippedLinks, ['absolute', 'docs/outside'], 'an absolute link would lead back to the real worktree');
  for (const f of run.skippedLinks) assert.equal(lstatSync(join(run.copy, f), { throwIfNoEntry: false }), undefined, f);
});

test('S017-U11 the copy is its own repository: one commit, no remote, nothing uncommitted', () => {
  const repo = tree({ '.gitignore': 'out/\n', 'a.txt': 'a' });
  git(repo, ['remote', 'add', 'origin', repo.dir]);
  writeFiles(repo, { 'out/kept.txt': 'tracked although ignored', 'new.txt': 'new' });
  git(repo, ['add', '-f', 'out/kept.txt']);
  const copy = { dir: makeRun(repo.dir).copy };
  assert.equal(git(copy, ['rev-parse', '--show-toplevel']), copy.dir);
  assert.equal(git(copy, ['rev-list', '--count', '--all']), '1');
  assert.equal(git(copy, ['remote']), '');
  assert.equal(git(copy, ['status', '--porcelain', '--ignored']), '');
});

test('S017-U12 a temporary folder inside the real worktree is refused, and nothing is left in it', () => {
  const repo = tree({ 'tmp/keep.txt': 'x' });
  const inside = join(realpathSync(repo.dir), 'tmp');
  const { TMPDIR } = process.env;
  try {
    for (const temp of [inside, realpathSync(repo.dir)]) {
      process.env.TMPDIR = temp;
      assert.throws(() => makeRun(repo.dir), err => err instanceof CopyError && err.message === `the temporary folder is inside the worktree: ${temp}`);
    }
  } finally {
    process.env.TMPDIR = TMPDIR;
  }
  assert.deepEqual([readdirSync(inside), readdirSync(repo.dir).sort()], [['keep.txt'], ['.git', 'tmp']]);
});

test('S017-U13 an edit whose text occurs exactly once is applied, taking the replacement literally', () => {
  const run = codeRun();
  assert.deepEqual(applyMutant(run, [edit('a = 1', "a = '$&$1'")]), { files: ['src/m.mjs'] });
  assert.equal(read(run, 'src/m.mjs'), "const a = '$&$1';\nconst b = 2;\n");
});

test('S017-U14 text that occurs zero times or twice is refused with the count', () => {
  const run = codeRun({ 'src/aaa.txt': 'aaa' });
  assert.deepEqual(applyMutant(run, [edit('c = 3', 'x')]), { refused: 'text found 0 times in src/m.mjs' });
  assert.deepEqual(applyMutant(run, [edit('const', 'let')]), { refused: 'text found 2 times in src/m.mjs' });
  assert.deepEqual(applyMutant(run, [edit('aa', 'b', 'src/aaa.txt')]), { refused: 'text found 2 times in src/aaa.txt' }, 'overlapping matches count');
  assert.equal(read(run, 'src/m.mjs'), CODE);
});

test('S017-U15 an edit whose replacement is the same as its text is refused', () => {
  assert.deepEqual(applyMutant(codeRun(), [edit('a = 1', 'a = 1')]), { refused: 'the edit changes nothing in src/m.mjs' });
});

test('S017-U16 several edits, in one file and in two, are all matched against the original text', () => {
  const run = codeRun({ 'src/n.mjs': 'n' });
  // The first replacement contains the second edit's text: matched one after the other, it would be found twice.
  const r = applyMutant(run, [edit('a = 1', 'a = 1, c = 2'), edit('= 2', '= 3'), edit('n', 'N', 'src/n.mjs')]);
  assert.deepEqual(r, { files: ['src/m.mjs', 'src/n.mjs'] });
  assert.equal(read(run, 'src/m.mjs'), 'const a = 1, c = 2;\nconst b = 3;\n');
  assert.equal(read(run, 'src/n.mjs'), 'N');
});

test('S017-U17 edits that overlap are refused; edits that only touch are applied', () => {
  const run = codeRun();
  assert.deepEqual(applyMutant(run, [edit('a = 1', 'x'), edit('1;\nconst b', 'y')]), { refused: 'two edits overlap in src/m.mjs' });
  assert.equal(read(run, 'src/m.mjs'), CODE);
  assert.deepEqual(applyMutant(run, [edit('a = ', 'z = '), edit('1;', '9;')]), { files: ['src/m.mjs'] });
  assert.equal(read(run, 'src/m.mjs'), 'const z = 9;\nconst b = 2;\n');
});

test('S017-U18 a file outside the tree, ignored, missing, not regular or behind a link is refused with its own reason', () => {
  const repo = tree({ '.gitignore': '.env\n', 'src/m.mjs': CODE });
  writeFiles(repo, { '.env': 'A=1' });
  symlinkSync('m.mjs', join(repo.dir, 'src/link.mjs'));
  symlinkSync('src', join(repo.dir, 'linked'));
  symlinkSync('../../elsewhere', join(repo.dir, 'src/out.mjs'));
  const run = makeRun(repo.dir);
  const cases = {
    '../m.mjs': "../m.mjs is outside the feature's tree",
    'src/../../m.mjs': "src/../../m.mjs is outside the feature's tree",
    [join(repo.dir, 'src/m.mjs')]: `${join(repo.dir, 'src/m.mjs')} is outside the feature's tree`,
    '.git/config': ".git/config is outside the feature's tree",
    'src/out.mjs': 'src/out.mjs is a link that leads outside the tree',
    '.env': '.env is ignored by git',
    'src/none.mjs': 'src/none.mjs does not exist',
    src: 'src is not a regular file',
    'src/link.mjs': 'src/link.mjs is reached through a link; edit the file it points to',
    'linked/m.mjs': 'linked/m.mjs is reached through a link; edit the file it points to',
  };
  for (const [file, refused] of Object.entries(cases)) assert.deepEqual(applyMutant(run, [edit('a = 1', 'a = 2', file)]), { refused }, file);
  assert.equal(read(run, 'src/m.mjs'), CODE);
});

test('S017-U19 a test file is refused; a similar name that is not a test is accepted', () => {
  const tests = ['a.test.mjs', 'b_test.ts', 'test-c.mjs', 'test_d.py', 'e_test.py', 'x/tests/verify.sql'];
  const code = ['latest.mjs', 'contest.py', 'testing.mjs', 'verify.sql', 'tests/helper.mjs'];
  const run = makeRun(tree(Object.fromEntries([...tests, ...code].map(f => [f, 'old']))).dir);
  for (const file of tests) assert.deepEqual(applyMutant(run, [edit('old', 'new', file)]), { refused: `${file} is a test file` }, file);
  for (const file of code) {
    assert.deepEqual(applyMutant(makeRun(run.copy), [edit('old', 'new', file)]), { files: [file] }, file); // a fresh copy each
  }
});

test('S017-U20 when one edit is refused, the valid ones are not left in the copy', () => {
  const run = codeRun({ 'src/n.mjs': 'n' });
  assert.deepEqual(applyMutant(run, [edit('a = 1', 'a = 2'), edit('missing', 'x', 'src/n.mjs')]), { refused: 'text found 0 times in src/n.mjs' });
  assert.equal(read(run, 'src/m.mjs'), CODE);
});

test('S017-U83 a file that is not UTF-8 text is refused', () => {
  const repo = tree({ 'ok.txt': 'déjà' });
  writeFileSync(join(repo.dir, 'latin1.txt'), Buffer.from([0x64, 0xe9, 0x6a, 0xe0]));
  const run = makeRun(repo.dir);
  assert.deepEqual(applyMutant(run, [edit('d', 'D', 'latin1.txt')]), { refused: 'latin1.txt is not UTF-8 text' });
  assert.deepEqual(applyMutant(run, [edit('d', 'D', 'ok.txt')]), { files: ['ok.txt'] });
});

test('S017-U21 the confirmation fails when a file is not as expected or another file changed too', () => {
  const run = codeRun({ 'src/n.mjs': 'n' });
  applyMutant(run, [edit('a = 1', 'a = 2')]);
  const expected = new Map([['src/m.mjs', CODE.replace('a = 1', 'a = 2')]]);
  assert.equal(confirmEdits(run, expected), null);
  writeFileSync(join(run.copy, 'extra.txt'), 'x');
  assert.equal(confirmEdits(run, expected), 'the edit could not be confirmed: extra.txt changed too');
  rmSync(join(run.copy, 'extra.txt'));
  writeFileSync(join(run.copy, 'src/m.mjs'), CODE.replace('a = 1', 'a = 3'));
  assert.equal(confirmEdits(run, expected), 'the edit could not be confirmed: src/m.mjs is not as expected');
  writeFileSync(join(run.copy, 'src/m.mjs'), CODE);
  assert.equal(confirmEdits(run, new Map([['src/m.mjs', CODE]])), 'the edit could not be confirmed: git sees no change in src/m.mjs');
});

test('S017-U21 applying a mutant to a copy that is not clean is refused by the confirmation', () => {
  const run = codeRun();
  writeFileSync(join(run.copy, 'extra.txt'), 'x');
  assert.deepEqual(applyMutant(run, [edit('a = 1', 'a = 2')]), { refused: 'the edit could not be confirmed: extra.txt changed too' });
});

test('S017-U22 a reset undoes edits, new files, ignored files and a commit a test made', () => {
  const run = codeRun({ '.gitignore': 'out/\n' });
  const copy = { dir: run.copy };
  writeFiles(copy, { 'src/m.mjs': 'changed', 'new/file.txt': 'x', 'out/ignored.txt': 'x' });
  commit(copy, 'made by a test');
  writeFiles(copy, { 'src/m.mjs': null, 'again.txt': 'x' });
  git(makeRepoIn(join(run.copy, 'nested')), ['status']);
  resetCopy(run);
  assert.equal(read(run, 'src/m.mjs'), CODE);
  assert.deepEqual(readdirSync(run.copy).sort(), ['.git', '.gitignore', 'src']);
  assert.equal(git(copy, ['rev-list', '--count', 'HEAD']), '1');
});

test('S017-U23 a reset empties the temporary folder, read-only folders included', () => {
  const run = codeRun();
  writeFiles({ dir: run.tmp }, { 'left.txt': 'x', 'deep/locked/left.txt': 'x' });
  chmodSync(join(run.tmp, 'deep/locked'), 0o500);
  resetCopy(run);
  assert.deepEqual(readdirSync(run.tmp), []);
});

test('S017-U22 a reset brings back a file that a test told git to ignore changes in', () => {
  const run = codeRun();
  git({ dir: run.copy }, ['update-index', '--skip-worktree', 'src/m.mjs']);
  writeFileSync(join(run.copy, 'src/m.mjs'), 'changed');
  resetCopy(run);
  assert.equal(read(run, 'src/m.mjs'), CODE);
});

test('S017-U84 a reset works although a stopped test left the git lock file behind', () => {
  const run = codeRun();
  writeFileSync(join(run.copy, 'src/m.mjs'), 'changed');
  writeFileSync(join(run.copy, '.git/index.lock'), '');
  resetCopy(run);
  assert.equal(read(run, 'src/m.mjs'), CODE);
});

test('S017-U24 a reset that cannot be confirmed is an error', () => {
  const failed = err => err instanceof CopyError && err.message.startsWith('could not reset the copy: ');
  const noGit = codeRun();
  rmSync(join(noGit.copy, '.git'), { recursive: true });
  assert.throws(() => resetCopy(noGit), failed);
  const uncleaned = codeRun();
  writeFileSync(join(uncleaned.copy, 'left.txt'), 'x');
  const PATH = `${gitShim('case "$*" in *" clean "*) exit 0 ;; esac')}:${process.env.PATH}`; // a git clean that quietly does nothing
  assert.throws(() => withEnv({ PATH }, () => resetCopy(uncleaned)), err => failed(err) && err.message.endsWith('still changed: ?? left.txt'));
});

test('S017-U25 removal deletes the run folder, and gives its path when it cannot', () => {
  const run = codeRun();
  mkdirSync(join(run.copy, 'locked'));
  writeFileSync(join(run.copy, 'locked/x'), '');
  chmodSync(join(run.copy, 'locked'), 0o500);
  removeRun(run);
  assert.equal(existsSync(run.dir), false);
  const parent = mkdtempSync(join(tmpdir(), 'stuck-'));
  const stuck = { dir: join(parent, 'run') };
  mkdirSync(stuck.dir);
  chmodSync(parent, 0o500);
  try {
    assert.throws(() => removeRun(stuck), err => err instanceof CopyError && err.message === `could not remove ${stuck.dir}; it is safe to delete`);
  } finally {
    chmodSync(parent, 0o700);
  }
});

test('S017-U26 the syntax check fails broken .mjs, .py, .sh and .json files and passes valid ones', () => {
  const cases = {
    'a.mjs': ['export const a = 1;', 'export const a = ;'],
    'a.py': ['def f(a):\n    return a', 'def f(:'],
    'a.sh': ['if true; then echo; fi', 'if then'],
    'a.json': ['{"a":1}', '{"a":}'],
  };
  const dir = mkdtempSync(join(tmpdir(), 'syntax-'));
  for (const [file, texts] of Object.entries(cases)) {
    const path = join(dir, file);
    assert.deepEqual(texts.map(text => { writeFileSync(path, text); return checkSyntax(path); }), ['passed', 'failed'], file);
  }
  assert.deepEqual(readdirSync(dir).sort(), Object.keys(cases).sort(), 'the check leaves nothing behind');
});

test('S017-U27 for TypeScript only a SyntaxError from Deno fails the check', () => {
  const dir = mkdtempSync(join(tmpdir(), 'deno-'));
  // Stands in for `deno fmt --check`, which exits 1 for a formatting complaint as well as for broken code.
  writeFileSync(join(dir, 'deno'), '#!/bin/sh\nif grep -q BROKEN; then echo "error: SyntaxError: Expression expected" >&2; else echo "Not formatted stdin" >&2; fi\nexit 1\n', { mode: 0o755 });
  const env = { PATH: `${dir}:${process.env.PATH}` };
  for (const ext of ['ts', 'tsx', 'jsx']) {
    const path = join(dir, `a.${ext}`);
    assert.deepEqual(['enum E { A }', 'BROKEN'].map(text => { writeFileSync(path, text); return checkSyntax(path, { env }); }), ['passed', 'failed'], ext);
  }
});

test('S017-U28 with an unknown file type or no checking program the check is not available', () => {
  const dir = mkdtempSync(join(tmpdir(), 'nocheck-'));
  const none = { env: { PATH: dir } };
  for (const file of ['a.css', 'README', 'a.ts', 'a.py', 'a.sh']) {
    writeFileSync(join(dir, file), 'x');
    assert.equal(checkSyntax(join(dir, file), none), 'not available', file);
  }
});

test('S017-U29 when the original file fails the same check, the check is skipped', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'orig-')), 'a.json');
  writeFileSync(path, '{ /* a comment */ }');
  assert.equal(checkSyntax(path, { original: 'failed' }), 'skipped');
  assert.equal(checkSyntax(path, { original: 'passed' }), 'failed');
});

test('S017-U30 the real-worktree check names changed, added and deleted files, sorted', () => {
  const repo = tree({ '.gitignore': 'out/\n', 'a.txt': 'a', 'b.txt': 'b', 'c.txt': 'c' });
  symlinkSync('a.txt', join(repo.dir, 'link'));
  const before = snapshot(repo.dir);
  assert.deepEqual(changesSince(before, repo.dir), []);
  writeFiles(repo, { 'a.txt': 'A', 'b.txt': null, 'new.txt': 'n', 'out/ignored.txt': 'x' });
  rmSync(join(repo.dir, 'link'));
  symlinkSync('c.txt', join(repo.dir, 'link'));
  chmodSync(join(repo.dir, 'c.txt'), 0o755);
  assert.deepEqual(changesSince(before, repo.dir), ['added new.txt', 'changed a.txt', 'changed c.txt', 'changed link', 'deleted b.txt']);
});

test('S017-U31 the real-worktree check ignores the run report', () => {
  const repo = tree({ 'a.txt': 'a', 'specs/1/tdd/mutation-report.json': '{}' });
  const before = snapshot(repo.dir);
  writeFiles(repo, { 'specs/1/tdd/mutation-report.json': '{"new":1}', 'a.txt': 'A' });
  assert.deepEqual(changesSince(before, repo.dir, { except: 'specs/1/tdd/mutation-report.json' }), ['changed a.txt']);
});

test('S017-U86 when copying fails part-way the run folder is removed and the error says why', () => {
  const repo = tree({ 'a.txt': 'a', 'b.txt': 'b' });
  chmodSync(join(repo.dir, 'b.txt'), 0o000);
  const runs = () => readdirSync(tmpdir()).filter(f => f.startsWith('fork-mutate-')).length;
  const before = runs();
  try {
    assert.throws(() => makeRun(repo.dir), err => err instanceof CopyError && /^could not make the copy: EACCES.*b\.txt/.test(err.message));
  } finally {
    chmodSync(join(repo.dir, 'b.txt'), 0o600);
  }
  assert.equal(runs(), before);
});

test('S017-U89 a reset restores the copy\'s git state and empties the cache, apart from the adapter\'s environments', () => {
  const run = codeRun();
  const copy = { dir: run.copy };
  const state = () => ['for-each-ref', 'symbolic-ref HEAD', 'config --local --list', 'stash list'].map(c => git(copy, c.split(' ')));
  const clean = state();
  writeFiles(copy, { 'src/m.mjs': 'changed' });
  for (const c of ['stash', 'tag left', 'checkout -q -b other', 'config user.left x']) git(copy, c.split(' '));
  writeFiles(copy, { '.git/hooks/pre-commit': 'exit 1', '.git/info/attributes': '* filter=left' });
  writeFiles({ dir: run.cache }, { 'left/x': 'x', 'fork-tdd/venv-1/x': 'kept' });
  resetCopy(run);
  assert.deepEqual(state(), clean);
  assert.equal(existsSync(join(run.copy, '.git/hooks/pre-commit')), false);
  assert.equal(read(run, 'src/m.mjs'), CODE);
  assert.deepEqual(readdirSync(run.cache), ['fork-tdd']);
});

test('S017-U95 files keep their exact bytes through copy and reset, whatever .gitattributes says', () => {
  const CRLF = 'one\r\ntwo\r\n';
  const repo = tree({ '.gitattributes': '* text=auto\n*.id ident\n' });
  writeFiles(repo, { 'win.txt': CRLF, 'a.id': '$Id$\n' });
  const run = makeRun(repo.dir);
  assert.deepEqual(applyMutant(run, [edit('one', 'ONE', 'win.txt'), edit('$Id$', 'x', 'a.id')]), { files: ['win.txt', 'a.id'] });
  resetCopy(run);
  assert.deepEqual([read(run, 'win.txt'), read(run, 'a.id')], [CRLF, '$Id$\n']);
});

test('S017-U96 a changed ignored file is named; what is inside ignored folders is not checked', () => {
  const repo = tree({ '.gitignore': '.env\nnode_modules/\n.DS_Store\n', 'a.txt': 'a' });
  writeFiles(repo, { '.env': 'A=1', 'node_modules/p.js': 'x', '.DS_Store': 'x' });
  const before = snapshot(repo.dir);
  writeFiles(repo, { '.env': 'A=2', 'node_modules/p.js': 'y', '.DS_Store': 'y' });
  assert.deepEqual(changesSince(before, repo.dir), ['changed .env']);
});

test('S017-U97 the copy\'s git commands ignore the caller\'s GIT_* variables and the user\'s own hooks', () => {
  const other = tree({ 'other.txt': 'other' });
  const state = () => ['rev-parse HEAD', 'status --porcelain', 'for-each-ref'].map(c => git(other, c.split(' ')));
  const before = state();
  const home = mkdtempSync(join(tmpdir(), 'home-'));
  const marker = join(home, 'hook-ran');
  mkdirSync(join(home, 'hooks'));
  for (const hook of ['pre-commit', 'post-commit', 'post-checkout']) writeFileSync(join(home, 'hooks', hook), `#!/bin/sh\ntouch '${marker}'\n`, { mode: 0o755 });
  writeFileSync(join(home, '.gitconfig'), `[core]\n\thooksPath = ${join(home, 'hooks')}\n`);
  const real = tree({ 'src/m.mjs': CODE });
  const run = withEnv({ HOME: home, GIT_DIR: join(other.dir, '.git'), GIT_WORK_TREE: other.dir, GIT_INDEX_FILE: join(other.dir, '.git/index') }, () => {
    const made = makeRun(real.dir);
    assert.deepEqual(applyMutant(made, [edit('a = 1', 'a = 2')]), { files: ['src/m.mjs'] });
    resetCopy(made);
    return made;
  });
  assert.deepEqual(state(), before, 'the repository those variables name is untouched');
  assert.equal(read(run, 'src/m.mjs'), CODE);
  assert.equal(existsSync(marker), false, 'no hook ran');
});

test('S017-U100 the copy can be made and reset for a user with core.fsmonitor turned on', () => {
  const home = mkdtempSync(join(tmpdir(), 'home-'));
  writeFileSync(join(home, '.gitconfig'), '[core]\n\tfsmonitor = true\n');
  const repo = tree({ 'src/m.mjs': CODE });
  withEnv({ HOME: home }, () => {
    const run = makeRun(repo.dir);
    writeFileSync(join(run.copy, 'src/m.mjs'), 'changed');
    resetCopy(run);
    assert.equal(read(run, 'src/m.mjs'), CODE);
    assert.equal(existsSync(join(run.copy, '.git/fsmonitor--daemon.ipc')), false, 'no monitor was started on the copy');
  });
});

test('S017-U103 an ignored file that cannot be read does not stop the run, and its change is still named', () => {
  const repo = tree({ '.gitignore': '.env\nsecret\nother\n', 'a.txt': 'a' });
  writeFiles(repo, { '.env': 'A=1', secret: 'x', other: 'x' });
  for (const f of ['.env', 'secret', 'other']) chmodSync(join(repo.dir, f), 0o200); // write only
  const before = snapshot(repo.dir);
  writeFileSync(join(repo.dir, '.env'), 'A=1&B=2');
  writeFileSync(join(repo.dir, 'other'), 'y'); // same size: only its time tells
  assert.deepEqual(changesSince(before, repo.dir), ['changed .env', 'changed other']);
});

test('S017-U95 a git filter or a text encoding that .gitattributes names does not touch the copy', () => {
  const home = mkdtempSync(join(tmpdir(), 'home-'));
  writeFileSync(join(home, '.gitconfig'), '[filter "shout"]\n\tclean = cat\n\tsmudge = tr a-z A-Z\n');
  const repo = tree({ 'a.f': 'filtered', 'a.u': 'encoded', 'src/m.mjs': CODE });
  writeFiles(repo, { '.gitattributes': '*.f filter=shout\n*.u working-tree-encoding=UTF-16\n' });
  withEnv({ HOME: home }, () => {
    const run = makeRun(repo.dir);
    for (const f of ['a.f', 'a.u']) writeFileSync(join(run.copy, f), 'changed');
    resetCopy(run);
    assert.deepEqual([read(run, 'a.f'), read(run, 'a.u')], ['filtered', 'encoded']);
  });
});

test('S017-U105 an ignored file that is only touched is not a change; new content is, even at the same size and time', () => {
  const repo = tree({ '.gitignore': '.env\nsecret\n', 'a.txt': 'a' });
  writeFiles(repo, { '.env': 'A=1', secret: 'x' });
  const [env, secret] = ['.env', 'secret'].map(f => join(repo.dir, f));
  const past = new Date('2026-01-01T00:00:00Z');
  utimesSync(secret, past, past);
  const before = snapshot(repo.dir);
  utimesSync(env, past, past);
  assert.deepEqual(changesSince(before, repo.dir), []);
  writeFileSync(secret, 'y');
  utimesSync(secret, past, past);
  assert.deepEqual(changesSince(before, repo.dir), ['changed secret']);
});
