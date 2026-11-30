// Spec 010 outer loop: feature.mjs through its real entry point on throwaway git repos.
// Each acceptance test is written first as `todo` (its red recorded in tdd/cycle-log.md) and
// flipped to a plain test in the commit that makes it pass.
// Tests added by a later spec carry an `S<spec>-` id prefix (spec 012: `S012-A1`…), so their ids, which come from
// that spec's own test list, cannot clash with spec 010's `A<n>`/`U<n>` under the adapter's exact-name `single`.
import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeRegExp } from './helpers/text.mjs';
import { bareRemote, branch, checkout, commit, git, hookSafeEnv, identityEnv, makeRepo, merge, mergeRemotePr, pushPullHead, worktreeAdd, writeFiles } from './helpers/git-fixture.mjs';

/** A path as one POSIX shell word: single-quoted, with embedded quotes escaped. */
const shQuote = path => `'${path.replace(/'/g, `'\\''`)}'`;

/**
 * The calendar date in `timeZone` (default: the host's), from ICU's time-zone data rather than the
 * Date-getter arithmetic the code uses, so a formatting bug in feature.mjs `today()` is not copied here
 * (audit Finding 2). en-CA formats as YYYY-MM-DD.
 */
const calendarDate = timeZone => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

/** Run `act` and return the dates valid for it: the calendar date before and after, so midnight cannot race the check (Finding 10). */
function datesAround(act, timeZone) {
  const before = calendarDate(timeZone);
  act();
  return [...new Set([before, calendarDate(timeZone)])];
}
const escape = escapeRegExp;
const anyOf = dates => `(?:${dates.join('|')})`;

const FEATURE = join(dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'feature.mjs');
const IDENTITY = identityEnv();

/** The fork's committed .worktrees/.gitignore: everything in .worktrees/ is ignored but this file. */
const WORKTREES_IGNORE = '*\n!.gitignore\n';
// The fork's .specify/.gitignore keeps each checkout's feature.json out of git (spec-kit default).

/** A repo on `main` holding specs 001–010, like the fork when 010 was the newest spec. */
function forkRepo() {
  const repo = makeRepo();
  repo.dir = realpathSync(repo.dir);
  const specs = { '.worktrees/.gitignore': WORKTREES_IGNORE, '.specify/.gitignore': 'feature.json\n' };
  for (let n = 1; n <= 10; n++) specs[`specs/${String(n).padStart(3, '0')}-f${n}/spec.md`] = `# f${n}\n`;
  writeFiles(repo, specs);
  commit(repo, 'specs 001-010');
  return repo;
}

/** Run feature.mjs with `args` from `cwd`; returns { status, stdout, stderr }. */
function feature(repo, args, { cwd = repo.dir, env = {} } = {}) {
  const base = hookSafeEnv();
  return spawnSync('node', [FEATURE, ...args], {
    cwd, encoding: 'utf8',
    env: { ...base, ...IDENTITY, GIT_CONFIG_NOSYSTEM: '1', HOME: repo.dir, ...env },
  });
}

test('A1 new --lane fork reserves 011, creates the spec worktree with its active feature, and prints the start line', () => {
  const repo = forkRepo();
  const before = git(repo, ['rev-parse', 'main']);
  const r = feature(repo, ['new', 'foo-bar', '--lane', 'fork']);
  assert.equal(r.status, 0, r.stderr);

  // One reservation commit on main, containing only the record.
  assert.equal(git(repo, ['rev-parse', 'main~1']), before, 'one reservation commit on main');
  assert.equal(git(repo, ['diff-tree', '--no-commit-id', '--name-only', '-r', 'main']), 'specs/011-foo-bar/reservation.json', 'the commit holds only the record');

  // The spec worktree on its spec branch, cut from main at the reservation.
  const wt = join(repo.dir, '.worktrees', 'spec-011-foo-bar');
  assert.equal(git({ dir: wt }, ['symbolic-ref', '--short', 'HEAD']), 'fork/spec-011-foo-bar', 'spec worktree on the spec branch');
  assert.equal(git({ dir: wt }, ['rev-parse', 'HEAD']), git(repo, ['rev-parse', 'main']), 'spec branch cut from main at the reservation');
  assert.deepEqual(JSON.parse(readFileSync(join(wt, '.specify', 'feature.json'), 'utf8')),
    { feature_directory: 'specs/011-foo-bar' }, 'the spec worktree holds the new feature');

  // No code worktree for the fork lane: the repo's own checkout plus the spec worktree only.
  const worktrees = git(repo, ['worktree', 'list', '--porcelain']).split('\n').filter(l => l.startsWith('worktree '));
  assert.equal(worktrees.length, 2, 'only the main checkout and the spec worktree');
  assert.ok(!existsSync(join(repo.dir, '.worktrees', 'contrib-foo-bar')), 'no code worktree for the fork lane');

  assert.match(r.stdout, new RegExp(`cd '${escape(wt)}' && claude`), 'the start line');
});

/**
 * forkRepo() plus a local bare `upstream` remote: its main is the fork's first commit (so fork
 * main is synced), and refs/pull/600/head holds one PR commit by another author.
 */
function forkWithUpstream() {
  const repo = makeRepo();
  repo.dir = realpathSync(repo.dir);
  writeFiles(repo, { 'README.md': '# upstream\n' });
  const base = commit(repo, 'upstream base');
  const upstream = bareRemote(repo, 'upstream');
  branch(repo, 'pr');
  checkout(repo, 'pr');
  writeFiles(repo, { 'recipes/x/README.md': '# pr\n' });
  const prHead = commit(repo, 'PR 600 work', { author: { name: 'Contributor', email: 'c@example.test' } });
  pushPullHead(repo, 'upstream', 'pr', 600);
  checkout(repo, 'main');
  git(repo, ['branch', '-q', '-D', 'pr']);
  const specs = { '.worktrees/.gitignore': WORKTREES_IGNORE, '.specify/.gitignore': 'feature.json\n' };
  for (let n = 1; n <= 10; n++) specs[`specs/${String(n).padStart(3, '0')}-f${n}/spec.md`] = `# f${n}\n`;
  writeFiles(repo, specs);
  commit(repo, 'specs 001-010');
  return { repo, upstream, base, prHead };
}

/** Run feature.mjs for a setup step that must succeed; a failed setup fails here, not later (re-audit Finding 16). */
function mustRun(repo, args, opts) {
  const r = feature(repo, args, opts);
  assert.equal(r.status, 0, `feature.mjs ${args.join(' ')}: ${r.stderr}`);
  return r;
}

/** Start feature.mjs without waiting; resolves to { status, stdout, stderr }. */
function featureAsync(repo, args, { cwd = repo.dir } = {}) {
  const base = hookSafeEnv();
  return new Promise(resolve => {
    const child = spawn('node', [FEATURE, ...args], { cwd, env: { ...base, ...IDENTITY, GIT_CONFIG_NOSYSTEM: '1', HOME: repo.dir } });
    let stdout = '', stderr = '';
    child.stdout.on('data', d => { stdout += d; });
    child.stderr.on('data', d => { stderr += d; });
    child.on('close', status => resolve({ status, stdout, stderr }));
  });
}

const reservedNumbers = repo =>
  git(repo, ['ls-tree', '--name-only', 'main', 'specs/']).split('\n').map(p => p.slice('specs/'.length, 'specs/'.length + 3));

test('A2 new --lane upstream also creates contrib/mfelker/<name> from upstream/main with no upstream tracking', () => {
  const { repo, base } = forkWithUpstream();
  const r = feature(repo, ['new', 'foo-bar', '--lane', 'upstream']);
  assert.equal(r.status, 0, r.stderr);
  const code = { dir: join(repo.dir, '.worktrees', 'contrib-foo-bar') };
  assert.equal(git(code, ['symbolic-ref', '--short', 'HEAD']), 'contrib/mfelker/foo-bar');
  assert.equal(git(code, ['rev-parse', 'HEAD']), base);
  assert.throws(() => git(code, ['rev-parse', '--abbrev-ref', '@{u}']), /no upstream configured/);
  assert.ok(existsSync(join(repo.dir, '.worktrees', 'spec-011-foo-bar', '.specify', 'feature.json')));
});

test('A3 new --lane staged --pr 600 reserves specs/011-stage-pr-600-foo-bar and creates stage/pr-600-foo-bar at the PR head', () => {
  const { repo, prHead } = forkWithUpstream();
  const r = feature(repo, ['new', 'foo-bar', '--lane', 'staged', '--pr', '600']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(git(repo, ['diff-tree', '--no-commit-id', '--name-only', '-r', 'main']), 'specs/011-stage-pr-600-foo-bar/reservation.json');
  const code = { dir: join(repo.dir, '.worktrees', 'stage-pr-600-foo-bar') };
  assert.equal(git(code, ['symbolic-ref', '--short', 'HEAD']), 'stage/pr-600-foo-bar');
  assert.equal(git(code, ['rev-parse', 'HEAD']), prHead);
  assert.equal(git(code, ['log', '-1', '--format=%an']), 'Contributor');
});

test('A4 two new runs started together from different checkouts end with two different numbers', async () => {
  const repo = forkRepo();
  const other = join(repo.dir, '.worktrees', 'side');
  worktreeAdd(repo, other, 'side', 'main');
  const [a, b] = await Promise.all([
    featureAsync(repo, ['new', 'aaa', '--lane', 'fork']),
    featureAsync(repo, ['new', 'bbb', '--lane', 'fork'], { cwd: other }),
  ]);
  assert.equal(a.status, 0, a.stderr);
  assert.equal(b.status, 0, b.stderr);
  const ls = git(repo, ['ls-tree', '--name-only', 'main', 'specs/']);
  assert.ok(/specs\/011-(aaa|bbb)\n?/.test(ls) && /specs\/012-(aaa|bbb)/.test(ls), ls);
  assert.notEqual(ls.includes('specs/011-aaa'), ls.includes('specs/011-bbb'));
});

test('A6 new leaves another worktree\'s active feature, staged changes and files unchanged', () => {
  const repo = forkRepo();
  const other = { dir: join(repo.dir, '.worktrees', 'spec-010-f10') };
  worktreeAdd(repo, other.dir, 'fork/spec-010-f10', 'main');
  writeFiles(other, { '.specify/feature.json': JSON.stringify({ feature_directory: 'specs/010-f10' }), 'specs/010-f10/plan.md': '# wip\n' });
  git(other, ['add', 'specs/010-f10/plan.md']);
  writeFiles(other, { 'specs/010-f10/spec.md': '# f10 edited\n' });
  const before = git(other, ['status', '--short']);
  const r = feature(repo, ['new', 'foo-bar', '--lane', 'fork']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(git(other, ['status', '--short']), before);
  assert.equal(readFileSync(join(other.dir, '.specify', 'feature.json'), 'utf8'), JSON.stringify({ feature_directory: 'specs/010-f10' }));
});

test('A7 with unrelated staged and unstaged changes in the fork-main checkout, new adds one commit with only the reservation', () => {
  const repo = forkRepo();
  writeFiles(repo, { 'stray.txt': 'junk\n', 'specs/001-f1/spec.md': '# f1 edited\n' });
  git(repo, ['add', 'stray.txt']);
  const before = git(repo, ['status', '--short']);
  const r = feature(repo, ['new', 'foo-bar', '--lane', 'fork']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(git(repo, ['diff-tree', '--no-commit-id', '--name-only', '-r', 'main']), 'specs/011-foo-bar/reservation.json');
  assert.equal(git(repo, ['status', '--short']), before);
});

test('A8 with the fork-main checkout mid-merge, new exits 1, says why, and reserves nothing', () => {
  const repo = forkRepo();
  branch(repo, 'side');
  checkout(repo, 'side');
  writeFiles(repo, { 'specs/001-f1/spec.md': '# side\n' });
  commit(repo, 'side');
  checkout(repo, 'main');
  writeFiles(repo, { 'specs/001-f1/spec.md': '# main\n' });
  commit(repo, 'main');
  try { merge(repo, 'side'); } catch { /* conflict expected */ }
  const head = git(repo, ['rev-parse', 'main']);
  const r = feature(repo, ['new', 'foo-bar', '--lane', 'fork']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /feature: refused: .*merge in progress/);
  assert.equal(git(repo, ['rev-parse', 'main']), head);
  assert.ok(!existsSync(join(repo.dir, '.worktrees', 'spec-011-foo-bar')));
});

test('A9 with upstream/main 3 commits ahead of main, new --lane upstream exits 1, reports 3 behind and the sync, and creates nothing', () => {
  const { repo, upstream } = forkWithUpstream();
  const work = { dir: realpathSync(mkdtempSync(join(tmpdir(), 'fork-upwork-'))) };
  git(work, ['clone', '-q', upstream.dir, '.']);
  for (const n of [1, 2, 3]) { writeFiles(work, { [`u${n}.txt`]: `${n}\n` }); commit(work, `upstream ${n}`); }
  git(work, ['push', '-q', 'origin', 'main']);
  const head = git(repo, ['rev-parse', 'main']);
  const r = feature(repo, ['new', 'foo-bar', '--lane', 'upstream']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /feature: refused: main is 3 commits behind upstream\/main/);
  assert.match(r.stderr, /git merge --no-ff upstream\/main/);
  assert.equal(git(repo, ['rev-parse', 'main']), head);
  assert.ok(!existsSync(join(repo.dir, '.worktrees', 'spec-011-foo-bar')));
});

// Re-audit T139 Finding 9: the boundary. One commit behind is already behind (FR-005).
test('U255 with upstream/main exactly 1 commit ahead of main, new --lane upstream is refused and creates nothing', () => {
  const { repo, upstream } = forkWithUpstream();
  const work = { dir: realpathSync(mkdtempSync(join(tmpdir(), 'fork-upwork-'))) };
  git(work, ['clone', '-q', upstream.dir, '.']);
  writeFiles(work, { 'u1.txt': '1\n' });
  commit(work, 'upstream 1');
  git(work, ['push', '-q', 'origin', 'main']);
  const head = git(repo, ['rev-parse', 'main']);
  const r = feature(repo, ['new', 'foo-bar', '--lane', 'upstream']);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /^feature: refused: main is 1 commit behind upstream\/main; sync first/m);
  assert.equal(git(repo, ['rev-parse', 'main']), head, 'nothing reserved');
  assert.ok(!existsSync(join(repo.dir, '.worktrees', 'spec-011-foo-bar')));
});

test('A40 20 new runs started together on one clone produce 20 distinct numbers', async () => {
  const repo = forkRepo();
  const runs = await Promise.all(Array.from({ length: 20 }, (_, i) => featureAsync(repo, ['new', `n${i}`, '--lane', 'fork'])));
  for (const r of runs) assert.equal(r.status, 0, r.stderr);
  const numbers = reservedNumbers(repo).filter(n => Number(n) > 10);
  assert.equal(numbers.length, 20);
  assert.equal(new Set(numbers).size, 20);
});

test('U153 an unknown subcommand exits 2 with usage', () => {
  const repo = forkRepo();
  const r = feature(repo, ['bogus']);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /unknown subcommand "bogus"/);
  assert.match(r.stderr, /usage: feature\.mjs /);
});

test('U154 new without --lane exits 2 with usage', () => {
  const r = feature(forkRepo(), ['new', 'foo-bar']);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /missing --lane/);
});

test('U155 new --lane fork --pr 5 exits 2', () => {
  const r = feature(forkRepo(), ['new', 'foo-bar', '--lane', 'fork', '--pr', '5']);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /--pr is only for the staged lane/);
});

test('U156 new --lane staged without --pr exits 2', () => {
  const r = feature(forkRepo(), ['new', 'foo-bar', '--lane', 'staged']);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /the staged lane needs --pr <N>/);
});

test('U163 new prints the reserved id, every worktree path, and the start line', () => {
  const repo = forkRepo();
  const r = feature(repo, ['new', 'foo-bar', '--lane', 'fork']);
  const wt = join(repo.dir, '.worktrees', 'spec-011-foo-bar');
  assert.match(r.stdout, /^reserved 011-foo-bar$/m);
  assert.match(r.stdout, new RegExp(`^spec worktree: ${escape(wt)}$`, 'm'));
  assert.ok(r.stdout.split('\n').includes(`cd '${wt}' && claude`), r.stdout);
});

test('U157 new refuses a name already used by a spec folder, and reserves nothing', () => {
  const repo = forkRepo();
  const head = git(repo, ['rev-parse', 'main']);
  const r = feature(repo, ['new', 'f3', '--lane', 'fork']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^feature: refused: name "f3" is already used by specs\/003-f3/m);
  assert.equal(git(repo, ['rev-parse', 'main']), head);
});

test('U158 new refuses a name already used by a branch', () => {
  const repo = forkRepo();
  branch(repo, 'contrib/mfelker/foo-bar');
  const r = feature(repo, ['new', 'foo-bar', '--lane', 'fork']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^feature: refused: name "foo-bar" is already used by branch contrib\/mfelker\/foo-bar/m);
  // A spec branch whose folder never reached main, named `<number>-<name>` (re-audit T125 Finding 5).
  branch(repo, 'fork/spec-012-baz');
  const head = git(repo, ['rev-parse', 'main']);
  const s = feature(repo, ['new', 'baz', '--lane', 'fork']);
  assert.equal(s.status, 1, 'a name used only by a fork/spec-<n>-<name> branch is refused');
  assert.match(s.stderr, /^feature: refused: name "baz" is already used by branch fork\/spec-012-baz$/m);
  assert.equal(git(repo, ['rev-parse', 'main']), head, 'nothing reserved');
});

// Negative control (T138 sweep, mutants B3-B5): "used" means the whole name, not a substring of another one.
test('U247 new accepts a name that is only part of a used name (folder, branch and worktree contain foo-bar; new foo is allowed)', () => {
  const repo = forkRepo();
  writeFiles(repo, { 'specs/010-foo-bar/spec.md': '# foo-bar\n\n**Status**: Draft\n' });
  commit(repo, 'a feature named foo-bar');
  branch(repo, 'contrib/mfelker/foo-bar');
  worktreeAdd(repo, join(repo.dir, '.worktrees', 'contrib-foo-bar'), null, 'main');
  const r = feature(repo, ['new', 'foo', '--lane', 'fork']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^reserved 011-foo$/m);
});

test('U159 new refuses a name already used by a worktree', () => {
  const repo = forkRepo();
  worktreeAdd(repo, join(repo.dir, '.worktrees', 'contrib-foo-bar'), null, 'main');
  const r = feature(repo, ['new', 'foo-bar', '--lane', 'fork']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^feature: refused: name "foo-bar" is already used by worktree .*\.worktrees\/contrib-foo-bar/m);
});

test('U160 new --lane staged refuses when the PR head cannot be fetched, and reserves nothing', () => {
  const { repo } = forkWithUpstream();
  const head = git(repo, ['rev-parse', 'main']);
  const r = feature(repo, ['new', 'foo-bar', '--lane', 'staged', '--pr', '999']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^feature: refused: cannot fetch upstream pull\/999\/head/m);
  assert.equal(git(repo, ['rev-parse', 'main']), head);
});

// Also carries spec 012 A3 (the `S012-A3` assertion): a code-worktree partial does not blame the spec worktree.
test('U161 new exits 3 when the code worktree fails after the reservation, and a rerun finishes with the same number', () => {
  const { repo } = forkWithUpstream();
  writeFiles(repo, { '.worktrees/contrib-foo-bar': 'in the way\n' });
  const first = feature(repo, ['new', 'foo-bar', '--lane', 'upstream']);
  assert.equal(first.status, 3, first.stderr);
  assert.match(first.stderr, /^feature: partial: reserved 011-foo-bar and created .*spec-011-foo-bar; code worktree failed/m);
  assert.doesNotMatch(first.stderr, /spec worktree failed/, 'S012-A3: only the code worktree failed (FR-002, FR-003)');
  assert.match(first.stderr, /run the same command again/);
  writeFiles(repo, { '.worktrees/contrib-foo-bar': null });
  const again = feature(repo, ['new', 'foo-bar', '--lane', 'upstream']);
  assert.equal(again.status, 0, again.stderr);
  assert.equal(git({ dir: join(repo.dir, '.worktrees', 'contrib-foo-bar') }, ['symbolic-ref', '--short', 'HEAD']), 'contrib/mfelker/foo-bar');
  assert.deepEqual(reservedNumbers(repo).filter(n => Number(n) > 10), ['011']);
});

test('U239 a rerun with a different --pr after a partial failure is refused as a used name and does not resume the other reservation', () => {
  // Re-audit T107 Finding 13: only the same name, lane and PR resume a reservation (FR-010 refuses a used name otherwise).
  const { repo } = forkWithUpstream();
  writeFiles(repo, { '.worktrees/stage-pr-600-foo-bar': 'in the way\n' });
  const first = feature(repo, ['new', 'foo-bar', '--lane', 'staged', '--pr', '600']);
  assert.equal(first.status, 3, first.stderr);
  const head = git(repo, ['rev-parse', 'main']);
  const again = feature(repo, ['new', 'foo-bar', '--lane', 'staged', '--pr', '601']);
  assert.equal(again.status, 1, `refused, not resumed: ${again.stderr}`);
  assert.match(again.stderr, /^feature: refused: name "foo-bar" is already used by specs\/011-stage-pr-600-foo-bar$/m);
  assert.equal(git(repo, ['rev-parse', 'main']), head, 'nothing reserved');
  assert.ok(!existsSync(join(repo.dir, '.worktrees', 'stage-pr-601-foo-bar')), 'no PR 601 worktree');
});

/**
 * Why a test that blocks a worktree with a read-only .worktrees/ cannot run here, or null when it can: root ignores
 * directory permissions and Windows chmod does not make a folder read-only, so `new` would succeed (spec 012 T010).
 */
const READ_ONLY_DIRS_IGNORED = process.getuid?.() === 0 ? 'running as root: directory permissions are not enforced'
  : process.platform === 'win32' ? 'Windows: chmod does not make a directory read-only' : null;

/** Run `fn` with .worktrees/ read-only, so no worktree can be created in it, and restore the mode afterwards. */
function withWorktreesReadOnly(repo, fn) {
  const worktrees = join(repo.dir, '.worktrees');
  chmodSync(worktrees, 0o555);
  try {
    return fn();
  } finally {
    chmodSync(worktrees, 0o755);
  }
}

// Re-audit T139 Finding 8: the lane is part of the match too, not only the PR.
test('U254 a rerun with a different --lane after a partial failure is refused as a used name and does not resume the other reservation', t => {
  if (READ_ONLY_DIRS_IGNORED) return t.skip(READ_ONLY_DIRS_IGNORED);
  const { repo } = forkWithUpstream();
  const { first, head, again } = withWorktreesReadOnly(repo, () => {
    const first = feature(repo, ['new', 'foo', '--lane', 'fork']);
    const head = git(repo, ['rev-parse', 'main']);
    return { first, head, again: feature(repo, ['new', 'foo', '--lane', 'upstream']) };
  });
  assert.equal(first.status, 3, first.stderr);
  assert.match(first.stderr, /^feature: partial: reserved 011-foo and created no worktree/m);
  assert.equal(again.status, 1, `refused, not resumed: ${again.stderr}`);
  assert.match(again.stderr, /^feature: refused: name "foo" is already used by specs\/011-foo$/m);
  assert.equal(git(repo, ['rev-parse', 'main']), head, 'nothing reserved');
  assert.ok(!existsSync(join(repo.dir, '.worktrees', 'contrib-foo')), 'no code worktree');
  assert.equal(git(repo, ['branch', '--list', 'contrib/*']), '', 'no code branch');
});

/**
 * The partial line for a blocked spec worktree, with git's own error text between the label and the rerun advice
 * (spec 012 FR-004): a message that dropped git's text would leave `failed: . Fix the cause`, which this rejects.
 */
const GIT_SPEC_FAILURE = /^feature: partial: reserved 011-foo and created no worktree; spec worktree failed: fatal: .*Permission denied\. Fix the cause/m;

/** git's messages and strerror in English whatever the host locale, so GIT_SPEC_FAILURE can match them (spec 012 T012). */
const C_LOCALE = { LC_ALL: 'C', LANGUAGE: '' };

/** Run `new` with .worktrees/ read-only, so the spec worktree (the first one) cannot be created. */
const newWithSpecWorktreeBlocked = (repo, args) => withWorktreesReadOnly(repo, () => feature(repo, ['new', ...args], { env: C_LOCALE }));

test('S012-A1 a fork-lane new whose spec worktree cannot be created says the spec worktree failed and never mentions a code worktree', t => {
  if (READ_ONLY_DIRS_IGNORED) return t.skip(READ_ONLY_DIRS_IGNORED);
  const { repo } = forkWithUpstream();
  const r = newWithSpecWorktreeBlocked(repo, ['foo', '--lane', 'fork']);
  assert.equal(r.status, 3, r.stderr);
  assert.match(r.stderr, GIT_SPEC_FAILURE, 'the failed step and git\'s error text (FR-004)');
  assert.doesNotMatch(r.stderr, /code worktree/, 'FR-003 a fork-lane feature has no code worktree');
  assert.match(r.stderr, /Fix the cause, then run the same command again \(it keeps number 011\)/, 'FR-004 the rerun advice is unchanged');
});

test('S012-A2 an upstream-lane new whose spec worktree cannot be created says the spec worktree failed, not the code worktree', t => {
  if (READ_ONLY_DIRS_IGNORED) return t.skip(READ_ONLY_DIRS_IGNORED);
  const { repo } = forkWithUpstream();
  const r = newWithSpecWorktreeBlocked(repo, ['foo', '--lane', 'upstream']);
  assert.equal(r.status, 3, r.stderr);
  assert.match(r.stderr, GIT_SPEC_FAILURE, 'FR-001 names the spec step, with git\'s error text (FR-004)');
  assert.doesNotMatch(r.stderr, /code worktree/, 'FR-003 names no worktree that did not fail');
});

test('S012-A5 after a spec-worktree partial, the same command run again creates the spec worktree with the same number', t => {
  if (READ_ONLY_DIRS_IGNORED) return t.skip(READ_ONLY_DIRS_IGNORED);
  const repo = forkRepo();
  const first = newWithSpecWorktreeBlocked(repo, ['foo', '--lane', 'fork']);
  assert.equal(first.status, 3, first.stderr);
  const again = feature(repo, ['new', 'foo', '--lane', 'fork']);
  assert.equal(again.status, 0, again.stderr);
  assert.match(again.stdout, /^reserved 011-foo$/m, 'US1-AS4 the rerun keeps number 011');
  const spec = join(repo.dir, '.worktrees', 'spec-011-foo');
  assert.equal(git({ dir: spec }, ['symbolic-ref', '--short', 'HEAD']), 'fork/spec-011-foo', 'the spec worktree the first run could not create');
  assert.deepEqual(JSON.parse(readFileSync(join(spec, '.specify', 'feature.json'), 'utf8')), { feature_directory: 'specs/011-foo' }, 'its active feature is set');
  assert.deepEqual(reservedNumbers(repo).filter(n => Number(n) > 10), ['011'], 'no second number taken');
});

test('U180 where prints the holder and its source (env, feature.json or none), the checkout and the lane', () => {
  // Re-audit T107 Finding 10 (owner: print the lane, 2026-11-29): the whole output, line for line.
  const repo = forkRepo();
  const where = (env = {}) => feature(repo, ['where'], { env }).stdout;
  assert.equal(where(), `holder: none\ncheckout: ${repo.dir}\nlane: -\n`);
  writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: 'specs/009-f9' }) });
  assert.equal(where(), `holder: specs/009-f9 (feature.json)\ncheckout: ${repo.dir}\nlane: -\n`, 'no reservation record: lane -');
  mustRun(repo, ['new', 'foo-bar', '--lane', 'fork']);
  assert.equal(where({ SPECIFY_FEATURE_DIRECTORY: 'specs/011-foo-bar' }), `holder: specs/011-foo-bar (env)\ncheckout: ${repo.dir}\nlane: fork\n`, 'the lane from the reservation record on main');
});

test('U181 list prints each feature on main with its Status, lane and the checkouts holding it', () => {
  const repo = forkRepo();
  writeFiles(repo, { 'specs/009-f9/spec.md': '# f9\n\n**Status**: Draft\n' });
  commit(repo, 'status');
  const r = feature(repo, ['new', 'foo-bar', '--lane', 'fork']);
  assert.equal(r.status, 0, r.stderr);
  // Re-audit T107 Finding 8: two checkouts hold 011, and list names both.
  writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: 'specs/011-foo-bar' }) });
  const out = feature(repo, ['list']).stdout;
  // End-anchored (re-audit T125 Finding 4): 009 is held nowhere, so its line ends at the lane.
  assert.match(out, /^009-f9\s+Draft\s+-$/m, 'an unheld feature lists no holders');
  const spec = join(repo.dir, '.worktrees', 'spec-011-foo-bar');
  assert.match(out, new RegExp(`^011-foo-bar\\s+\\(reserved\\)\\s+fork\\s+held in ${escape(repo.dir)}, ${escape(spec)}$`, 'm'), 'both holders, fork-main first');
});

/** A worktree `.worktrees/<name>` on a new branch `<name>` from main, holding feature `id` when given. Returns { dir }. */
function heldCheckout(repo, name, id = null) {
  const wt = { dir: join(repo.dir, '.worktrees', name) };
  worktreeAdd(repo, wt.dir, name, 'main');
  if (id) writeFiles(wt, { '.specify/feature.json': JSON.stringify({ feature_directory: `specs/${id}` }) });
  return wt;
}

test('U165 release removes the checkout feature.json and prints released <id> in <path>', () => {
  const repo = forkRepo();
  writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: 'specs/009-f9' }) });
  // Negative control (T112): release is per checkout; another checkout holding the same feature keeps its hold.
  const side = heldCheckout(repo, 'side', '009-f9');
  const r = feature(repo, ['release']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, new RegExp(`^released 009-f9 in ${escape(repo.dir)}$`, 'm'));
  assert.ok(!existsSync(join(repo.dir, '.specify', 'feature.json')));
  assert.ok(existsSync(join(side.dir, '.specify', 'feature.json')), 'another checkout holding the same feature keeps its hold');
});

test('U166 release in an unheld checkout says it is not held and changes nothing', () => {
  const repo = forkRepo();
  const head = git(repo, ['rev-parse', 'HEAD']);
  const r = feature(repo, ['release']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^not held: .* has no active feature$/m);
  assert.ok(!existsSync(join(repo.dir, '.specify', 'feature.json')), 'no feature.json created');
  assert.equal(git(repo, ['rev-parse', 'HEAD']), head, 'no commit');
  assert.equal(git(repo, ['status', '--short']), '', 'nothing changed in the checkout');
});

test('U167 release refuses for a session held through SPECIFY_FEATURE_DIRECTORY', () => {
  const r = feature(forkRepo(), ['release'], { env: { SPECIFY_FEATURE_DIRECTORY: 'specs/010-f10' } });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^feature: refused: this session is held by 010-f10 through SPECIFY_FEATURE_DIRECTORY/m);
});

test('U168 set <id> writes the active feature of an unheld checkout', () => {
  const repo = forkRepo();
  const r = feature(repo, ['set', '009-f9']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(readFileSync(join(repo.dir, '.specify', 'feature.json'), 'utf8')).feature_directory, 'specs/009-f9');
});

test('U169 set <id> in a checkout held by another feature exits 1', () => {
  const repo = forkRepo();
  writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: 'specs/009-f9' }) });
  const r = feature(repo, ['set', '007-f7']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^feature: refused: this checkout is held by 009-f9; .*release 009-f9/m);
  assert.equal(JSON.parse(readFileSync(join(repo.dir, '.specify', 'feature.json'), 'utf8')).feature_directory, 'specs/009-f9');
});

test('U234 set <id> --checkout <path> writes that checkout only', () => {
  // Re-audit T107 Finding 11.
  const repo = forkRepo();
  const side = heldCheckout(repo, 'side');
  const r = feature(repo, ['set', '009-f9', '--checkout', side.dir]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, new RegExp(`^set 009-f9 in ${escape(side.dir)}$`, 'm'));
  assert.equal(JSON.parse(readFileSync(join(side.dir, '.specify', 'feature.json'), 'utf8')).feature_directory, 'specs/009-f9', 'the named checkout is set');
  assert.ok(!existsSync(join(repo.dir, '.specify', 'feature.json')), 'the current checkout is left unheld');
});

test('U235 set <id> in a session held through SPECIFY_FEATURE_DIRECTORY exits 1 and writes nothing', () => {
  // FR-014: a session held through the env var keeps that feature for its whole life.
  const repo = forkRepo();
  const r = feature(repo, ['set', '009-f9'], { env: { SPECIFY_FEATURE_DIRECTORY: 'specs/010-f10' } });
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stderr, /^feature: refused: this session is held by 010-f10 through SPECIFY_FEATURE_DIRECTORY for its whole life; start a session without it to change features$/m);
  assert.ok(!existsSync(join(repo.dir, '.specify', 'feature.json')), 'nothing written');
});

const CI = join(dirname(fileURLToPath(import.meta.url)), '..');

/** forkRepo with this worktree's .fork/ci tools and commit hooks committed and enabled. */
function guardedForkRepo() {
  const repo = forkRepo();
  for (const sub of ['bin', 'lib']) cpSync(join(CI, sub), join(repo.dir, '.fork/ci', sub), { recursive: true });
  cpSync(join(CI, '..', 'githooks'), join(repo.dir, '.fork/githooks'), { recursive: true });
  chmodSync(join(repo.dir, '.fork/githooks/pre-commit'), 0o755);
  writeFiles(repo, { '.gitignore': '.specify/feature.json\n' });
  commit(repo, 'fork tooling');
  git(repo, ['config', 'core.hooksPath', '.fork/githooks']);
  // upstream/main: an empty commit, so every fork path (specs/, .fork/) is fork-only, as on the real fork.
  const emptyTree = git(repo, ['hash-object', '-t', 'tree', '/dev/null']);
  git(repo, ['update-ref', 'refs/remotes/upstream/main', git(repo, ['commit-tree', emptyTree, '-m', 'upstream'], IDENTITY)]);
  return repo;
}

test('U164 new reservation commit passes the commit guard through a single-use grant', () => {
  const repo = guardedForkRepo();
  writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: 'specs/009-f9' }) });
  const r = feature(repo, ['new', 'foo-bar', '--lane', 'fork']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(git(repo, ['diff-tree', '--no-commit-id', '--name-only', '-r', 'main']), 'specs/011-foo-bar/reservation.json');
  assert.deepEqual(readdirSync(join(repo.dir, '.git', 'fork-feature', 'grants')), []);
});

test('U221 new on a stale clone-wide lock refuses at once, names it stale and how to remove it by hand, and leaves it in place', () => {
  const repo = forkRepo();
  // A pid that has exited, and a start time well past the 10-minute staleness bound.
  const dead = spawnSync('node', ['-e', 'process.stdout.write(String(process.pid))'], { encoding: 'utf8' }).stdout;
  assert.throws(() => process.kill(Number(dead), 0), { code: 'ESRCH' }, `pid ${dead} has exited (the OS has not reused it)`);
  const lock = join(repo.dir, '.git', 'fork-feature', 'lock');
  writeFiles({ dir: lock }, { 'owner.json': JSON.stringify({ pid: Number(dead), host: 'h', started: new Date(Date.now() - 60 * 60_000).toISOString() }) });
  const started = Date.now();
  const r = feature(repo, ['new', 'foo-bar', '--lane', 'fork']);
  assert.ok(Date.now() - started < 10_000, 'refused without waiting out the 30 s lock timeout');
  assert.equal(r.status, 1, r.stderr);
  // Re-audit T107 Finding 7: a refusal like any other (contracts/feature-cli.md Common rules), not a stack trace.
  assert.match(r.stderr, /^feature: refused: lock is held by /m, 'reported as feature: refused:');
  assert.doesNotMatch(r.stderr, /^\s+at /m, 'no stack trace');
  assert.match(r.stderr, new RegExp(`lock is held by pid ${dead} since .*: ${escape(lock)}; it looks stale \\(older than 10 minutes and pid ${dead} is gone\\)\\. It is never removed automatically: check that no feature\\.mjs command is running, then remove it by hand: rm -r '${escape(lock)}'`));
  assert.ok(existsSync(join(lock, 'owner.json')), 'the stale lock is left in place');
  assert.equal(git(repo, ['rev-list', '--count', 'main']), '1', 'nothing was reserved');
});

test('U217 a tool commit runs the commit hooks: both guards check the reservation commit with --staged', () => {
  // Observed, not assumed (re-audit T094 Finding 2): a preload logs every guard process the commit hook starts.
  const repo = guardedForkRepo();
  const traceDir = realpathSync(mkdtempSync(join(tmpdir(), 'fork-hook-trace-')));
  const log = join(traceDir, 'guards.log');
  const preload = join(traceDir, 'trace.cjs');
  writeFileSync(preload, `if (/(principle-v|feature)-guard\\.mjs$/.test(process.argv[1] ?? '')) require('node:fs').appendFileSync(${JSON.stringify(log)}, process.argv.slice(1).join(' ') + '\\n');\n`);
  const r = feature(repo, ['new', 'foo-bar', '--lane', 'fork'], { env: { NODE_OPTIONS: `--require ${preload}` } });
  assert.equal(r.status, 0, r.stderr);
  const calls = existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : [];
  assert.deepEqual(calls.map(c => c.replace(/^.*\/\.fork\/ci\/bin\//, '')), ['principle-v-guard.mjs --staged', 'feature-guard.mjs --staged'], 'the pre-commit hook ran both guards, in order');
});

const GUARD = join(CI, 'bin', 'feature-guard.mjs');

/** The file hook's decision for an agent Write of `rel` in `repo` (stdout, empty when allowed). */
function fileHook(repo, rel) {
  const base = hookSafeEnv();
  const input = { hook_event_name: 'PreToolUse', tool_name: 'Write', cwd: repo.dir, tool_input: { file_path: join(repo.dir, rel), content: 'x\n' } };
  return spawnSync('node', [GUARD, '--hook'], { input: JSON.stringify(input), encoding: 'utf8', env: base });
}

test('A14 after release, starting a new feature in that checkout is allowed', () => {
  const repo = forkRepo();
  writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: 'specs/009-f9' }) });
  assert.match(fileHook(repo, 'specs/012-next/spec.md').stdout, /held by 009-f9/);
  assert.equal(feature(repo, ['release']).status, 0);
  const after = fileHook(repo, 'specs/012-next/spec.md');
  assert.equal(after.status, 0, after.stderr);
  assert.equal(after.stderr, '');
  assert.equal(after.stdout, '');
});

test('A21 in the fork-main checkout held by 009 with a 007 file staged, new commits only its reservation and a plain commit of the 007 file is refused', () => {
  const repo = guardedForkRepo();
  writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: 'specs/009-f9' }), 'specs/007-f7/tasks.md': '- [X] T001\n' });
  git(repo, ['add', 'specs/007-f7/tasks.md']);
  const r = feature(repo, ['new', 'foo-bar', '--lane', 'fork']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(git(repo, ['diff-tree', '--no-commit-id', '--name-only', '-r', 'main']), 'specs/011-foo-bar/reservation.json');
  assert.equal(git(repo, ['status', '--short', '--', 'specs/007-f7/tasks.md']), 'A  specs/007-f7/tasks.md');
  const plain = spawnSync('git', ['commit', '-q', '-m', 'agent commit'], { cwd: repo.dir, encoding: 'utf8', env: { ...hookSafeEnv(), ...IDENTITY, GIT_CONFIG_NOSYSTEM: '1', HOME: repo.dir } });
  assert.equal(plain.status, 1);
  assert.match(plain.stderr, /feature-guard: commit refused/);
});

// ---- US3: Status check and backfill ----

/** A fork whose spec 012 has a reservation and a merged spec branch, and whose 004 reads a legacy value. */
function statusRepo({ status012 = 'Draft', status004 = 'Implemented', merge012 = true } = {}) {
  const repo = forkRepo();
  writeFiles(repo, {
    'specs/004-f4/spec.md': `# f4\n\n**Feature Branch**: \`contrib/mfelker/f4\`\n\n**Status**: ${status004}\n`,
    'specs/012-foo/reservation.json': JSON.stringify({ number: '012', name: 'foo', lane: 'staged', pr: 5 }),
  });
  for (let n = 1; n <= 10; n++) if (n !== 4) writeFiles(repo, { [`specs/${String(n).padStart(3, '0')}-f${n}/spec.md`]: `# f${n}\n\n**Status**: Draft\n` });
  commit(repo, 'statuses');
  branch(repo, 'fork/spec-012-foo');
  checkout(repo, 'fork/spec-012-foo');
  writeFiles(repo, { 'specs/012-foo/spec.md': `# foo\n\n**Status**: ${status012}\n` });
  commit(repo, 'spec 012');
  checkout(repo, 'main');
  if (merge012) merge(repo, 'fork/spec-012-foo', { noFf: true, message: '[fork] Merge fork/spec-012-foo (land spec 012)' });
  else writeFiles(repo, { 'specs/012-foo/spec.md': `# foo\n\n**Status**: ${status012}\n` }), commit(repo, 'spec on main');
  return repo;
}

test('A32 check-status exits 1 naming a Draft spec whose fork/spec branch is merged, and a legacy Implemented value', () => {
  const r = feature(statusRepo(), ['check-status']);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /^specs\/012-foo: Status "Draft" — Status is Draft but the spec branch is merged into main$/m);
  assert.match(r.stdout, /^specs\/004-f4: Status "Implemented" — Status "Implemented" is not one of/m);
});

test('A34 after phase 1, check-status passes Spec landed with the branch merged and fails it unmerged', () => {
  const good = { status012: 'Spec landed — awaiting fork PR', status004: 'Landed 2026-11-26 via fork PR #20' };
  assert.equal(feature(statusRepo(good), ['check-status']).status, 0);
  const r = feature(statusRepo({ ...good, merge012: false }), ['check-status']);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /^specs\/012-foo: .*not merged into main$/m);
});

/** The day fork PR #9 merged in `backfillRepo()`: a fixed past date, so the backfill's evidence date is told apart from today (re-audit T094 Finding 3). */
const PR9_DATE = '2026-11-24T12:00:00+00:00';
// U207 and U208's merges: a stream merge on the feature branch, then the fork PRs that land it (re-audit T107 Finding 16).
const STREAM_DATE = '2026-11-24T12:00:00+00:00';
const PR16_DATE = '2026-11-25T12:00:00+00:00';
const PR33_DATE = '2026-11-27T12:00:00+00:00';

/** A fork shaped like 001–009 on 2026-11-28: 001 landed through fork PR #9, 002 reads Implemented with no merge, 009 Draft. */
function backfillRepo() {
  const repo = forkRepo();
  // Every real spec 001-010 has a Status line; give the untouched fixture specs one too.
  for (let n = 3; n <= 10; n++) if (n !== 9) writeFiles(repo, { [`specs/${String(n).padStart(3, '0')}-f${n}/spec.md`]: `# f${n}\n\n**Status**: Draft\n` });
  writeFiles(repo, {
    'specs/001-f1/spec.md': '# f1\n\n**Feature Branch**: `fork/fork-ci`\n\n**Status**: Draft\n',
    'specs/002-f2/spec.md': '# f2\n\n**Feature Branch**: `stage/pr-532-x`\n\n**Status**: Implemented\n',
    'specs/009-f9/spec.md': '# f9\n\n**Feature Branch**: `stage/pr-513-y`\n\n**Status**: Draft\n',
  });
  commit(repo, 'statuses');
  branch(repo, 'fork/fork-ci');
  checkout(repo, 'fork/fork-ci');
  writeFiles(repo, { '.fork/ci/x.mjs': '//\n' });
  commit(repo, 'fork-ci work');
  checkout(repo, 'main');
  merge(repo, 'fork/fork-ci', { noFf: true, message: 'Merge pull request #9 from mfelker/fork/fork-ci', date: PR9_DATE });
  return repo;
}

test('U177 backfill-status --dry-run prints old → new with the evidence and changes nothing', () => {
  const repo = backfillRepo();
  const head = git(repo, ['rev-parse', 'main']);
  const r = feature(repo, ['backfill-status', '--dry-run']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^specs\/002-f2: "Implemented" → "Draft"  \(evidence: none\)$/m);
  assert.match(r.stdout, /^specs\/001-f1: "Draft" → "Landed 2026-11-24 via fork PR #9"  \(evidence: [0-9a-f]{7,} Merge pull request #9 from mfelker\/fork\/fork-ci\)$/m);
  assert.doesNotMatch(r.stdout, /specs\/009-f9/);
  assert.equal(git(repo, ['rev-parse', 'main']), head);
  assert.equal(git(repo, ['status', '--short']), '');
});

test('U178 backfill-status makes exactly one commit containing only the changed spec files', () => {
  const repo = backfillRepo();
  const head = git(repo, ['rev-parse', 'main']);
  const r = feature(repo, ['backfill-status']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(git(repo, ['rev-parse', 'main~1']), head);
  assert.equal(git(repo, ['log', '-1', '--format=%s', 'main']), '[fork] Spec status backfill');
  assert.deepEqual(git(repo, ['diff-tree', '--no-commit-id', '--name-only', '-r', 'main']).split('\n').sort(), ['specs/001-f1/spec.md', 'specs/002-f2/spec.md']);
  assert.match(git(repo, ['show', 'main:specs/001-f1/spec.md']), /^\*\*Status\*\*: Landed 2026-11-24 via fork PR #9$/m, 'the merge date, not today');
});

test('U179 backfill-status refuses when a target spec folder is held in the fork-main checkout', () => {
  const repo = backfillRepo();
  writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: 'specs/002-f2' }) });
  const head = git(repo, ['rev-parse', 'main']);
  const r = feature(repo, ['backfill-status']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^feature: refused: the fork-main checkout is held by 002-f2, which the backfill would change; release it first/m);
  assert.equal(git(repo, ['rev-parse', 'main']), head);
});

test('A33 after backfill-status, check-status exits 0 on a fixture shaped like specs 001-009', () => {
  const repo = backfillRepo();
  // A reserved feature whose spec.md is still on its spec branch, as spec 010 is on main (re-audit T125 Finding 3).
  writeFiles(repo, { 'specs/010-reserved/reservation.json': JSON.stringify({ number: '010', name: 'reserved', lane: 'fork' }) });
  commit(repo, '[fork] Reserve spec 010');
  assert.equal(feature(repo, ['check-status']).status, 1);
  assert.equal(feature(repo, ['backfill-status']).status, 0);
  const r = feature(repo, ['check-status']);
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
});

// ---- US3: land ----

const PASS_REPORT = '---\nfeature: x\nverdict: PASS\n---\n\n# Verification\n';

/** Negative control (T112): another feature's clean worktree, all of whose commits are on main. Returns a check that it is kept. */
function bystanderWorktree(repo) {
  const dir = join(repo.dir, '.worktrees', 'spec-012-other');
  worktreeAdd(repo, dir, 'fork/spec-012-other', 'main');
  return () => {
    assert.ok(existsSync(dir), "another feature's clean worktree is kept");
    assert.notEqual(git(repo, ['branch', '--list', 'fork/spec-012-other']), '', "another feature's branch is kept");
  };
}

/**
 * A fork with feature `name` bootstrapped by `new` and finished on its spec branch: spec.md
 * (Status Draft), every task ticked, and a PASS verification. Returns { repo, wt, id }.
 */
function finishedFeature({ name = 'foo-bar', tasks = '## Phase 1\n\n- [X] T001 done\n', verification = PASS_REPORT } = {}) {
  const repo = forkRepo();
  const r = feature(repo, ['new', name, '--lane', 'fork']);
  assert.equal(r.status, 0, r.stderr);
  const id = `011-${name}`;
  const wt = { dir: join(repo.dir, '.worktrees', `spec-${id}`) };
  const files = { [`specs/${id}/spec.md`]: `# ${name}\n\n**Feature Branch**: \`fork/spec-${id}\`\n\n**Status**: Draft\n`, [`specs/${id}/tasks.md`]: tasks };
  if (verification !== null) files[`specs/${id}/tdd/verification.md`] = verification;
  writeFiles(wt, files);
  commit(wt, `[fork] Spec 011: ${name}`);
  return { repo, wt, id };
}

test('A22 land of a finished fork-lane feature merges its spec branch with a merge commit and removes its clean worktree and branch', () => {
  const { repo, wt, id } = finishedFeature();
  const bystanderKept = bystanderWorktree(repo);
  const r = feature(repo, ['land', id]);
  assert.equal(r.status, 0, r.stderr);
  const merge = git(repo, ['log', '--merges', '-1', '--format=%P', 'main']).split(' ');
  assert.equal(merge.length, 2);
  assert.ok(!existsSync(wt.dir));
  assert.equal(git(repo, ['branch', '--list', `fork/spec-${id}`]), '');
  bystanderKept();
});

test('U171 land merge commit subject is [fork] Merge fork/spec-<id> (land spec NNN)', () => {
  const { repo, id } = finishedFeature();
  mustRun(repo, ['land', id]);
  assert.equal(git(repo, ['log', '--merges', '-1', '--format=%s', 'main']), `[fork] Merge fork/spec-${id} (land spec 011)`);
});

test('U203 a fork-lane land writes Status Landed <local calendar date> via <merge sha>, not the UTC date', () => {
  // Re-audit T107 Finding 9: as U204 does for abandon, at any instant one of these zones is on a different date than UTC.
  for (const tz of ['Pacific/Kiritimati', 'Pacific/Pago_Pago']) {
    const { repo, id } = finishedFeature();
    const dates = datesAround(() => mustRun(repo, ['land', id], { env: { TZ: tz } }), tz);
    const merge = git(repo, ['log', '--merges', '-1', '--format=%h', 'main']);
    assert.match(git(repo, ['show', `main:specs/${id}/spec.md`]), new RegExp(`^\\*\\*Status\\*\\*: Landed ${anyOf(dates)} via ${merge}$`, 'm'), tz);
  }
});

test('U233 a staged phase-2 land writes the local calendar date, not UTC, in the Status and the ledger row', () => {
  for (const tz of ['Pacific/Kiritimati', 'Pacific/Pago_Pago']) {
    const { repo, origin, id } = finishedStaged();
    mustRun(repo, ['land', id], { env: { TZ: tz } });
    git(repo, ['push', '-q', 'origin', 'main']);
    mergeRemotePr(origin, 'stage/pr-600-foo-bar', 41);
    const dates = datesAround(() => mustRun(repo, ['land', id], { env: { TZ: tz } }), tz);
    assert.match(git(repo, ['show', `main:specs/${id}/spec.md`]), new RegExp(`^\\*\\*Status\\*\\*: Landed ${anyOf(dates)} via fork PR #41$`, 'm'), `${tz}: Status`);
    assert.match(git(repo, ['show', 'main:.fork/staged-prs.md']), new RegExp(`\\| ${anyOf(dates)} via \\[fork #41\\]`), `${tz}: ledger row`);
  }
});

test('U170 land removes feature.json in every checkout whose holder is the landed feature', () => {
  const { repo, id } = finishedFeature();
  const other = heldCheckout(repo, 'side', id);
  writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: `specs/${id}` }) });
  // Negative control (re-audit T107 Finding 1): a checkout holding another feature keeps its hold, byte for byte.
  const bystander = heldCheckout(repo, 'bystander', '009-f9');
  const bystanderJson = readFileSync(join(bystander.dir, '.specify', 'feature.json'), 'utf8');
  const r0 = feature(repo, ['land', id]);
  assert.equal(r0.status, 0, r0.stderr);
  for (const r of [repo, other]) assert.ok(!existsSync(join(r.dir, '.specify', 'feature.json')), r.dir);
  const bystanderPath = join(bystander.dir, '.specify', 'feature.json');
  assert.ok(existsSync(bystanderPath), 'a checkout holding another feature keeps its feature.json');
  assert.equal(readFileSync(bystanderPath, 'utf8'), bystanderJson, 'a checkout holding another feature is left alone');
});

test('A25 land keeps a worktree with uncommitted work and lists it', () => {
  const { repo, wt, id } = finishedFeature();
  writeFiles(wt, { 'notes.txt': 'wip, not committed\n' });
  const r = feature(repo, ['land', id]);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync(join(wt.dir, 'notes.txt')));
  assert.match(r.stdout, new RegExp(`^kept ${escape(wt.dir)}: uncommitted changes$`, 'm'));
});

test('A26 after land the bare origin is unchanged and the report gives how many commits main is ahead', () => {
  const { repo, id } = finishedFeature();
  const origin = bareRemote(repo, 'origin');
  const before = git(origin, ['rev-parse', 'main']);
  const r = feature(repo, ['land', id]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(git(origin, ['rev-parse', 'main']), before);
  const ahead = git(repo, ['rev-list', '--count', 'origin/main..main']);
  assert.match(r.stdout, new RegExp(`^main is ${ahead} commits ahead of origin/main; nothing was pushed$`, 'm'));
});

test('A29 land with a missing, FAIL or BLOCKED verdict, or an open pre-merge task, merges nothing and names each missing item', () => {
  const cases = [
    [{ verification: null }, /tdd\/verification\.md is missing/],
    [{ verification: PASS_REPORT.replace('PASS', 'FAIL') }, /verdict is FAIL/],
    [{ verification: PASS_REPORT.replace('PASS', 'BLOCKED') }, /verdict is BLOCKED/],
    [{ tasks: '## Phase 1\n\n- [ ] T001 open\n\n## Phase 8: Post-merge recording\n\n- [ ] T009 later\n' }, /open pre-merge task T001/],
  ];
  for (const [options, reason] of cases) {
    const { repo, id } = finishedFeature(options);
    const head = git(repo, ['rev-parse', 'main']);
    const r = feature(repo, ['land', id]);
    assert.equal(r.status, 1, JSON.stringify(options));
    assert.match(r.stderr, reason);
    assert.doesNotMatch(r.stderr, /T009/);
    assert.equal(git(repo, ['rev-parse', 'main']), head);
  }
});

// Re-audit T139 Finding 10: end to end, after land has removed the spec branch (FR-017).
test('U256 land rerun on a fork-lane feature that has fully landed reports it and changes nothing', () => {
  const { repo, id } = finishedFeature();
  mustRun(repo, ['land', id]);
  assert.equal(git(repo, ['branch', '--list', `fork/spec-${id}`]), '', 'the first land removed the spec branch');
  const head = git(repo, ['rev-parse', 'main']);
  const status = git(repo, ['status', '--short']);
  const r = feature(repo, ['land', id]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, new RegExp(`^${id} has already landed: Landed \\d{4}-\\d{2}-\\d{2} via [0-9a-f]{7,}$`, 'm'));
  assert.equal(git(repo, ['rev-parse', 'main']), head, 'main unchanged');
  assert.equal(git(repo, ['status', '--short']), status, 'working tree unchanged');
});

// Re-audit T139 Finding 16 (X10): the count's singular, through the real report.
test('U261 a land report counts a single unpushed commit as 1 commit', () => {
  const { repo, id } = finishedFeature();
  bareRemote(repo, 'origin');
  mustRun(repo, ['land', id]);
  git(repo, ['push', '-q', 'origin', 'main']);
  writeFiles(repo, { 'notes.md': 'one more\n' });
  commit(repo, 'one unpushed commit');
  const r = feature(repo, ['land', id]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^main is 1 commit ahead of origin\/main; nothing was pushed$/m);
});

test('A35 land refuses while the fork-main checkout has a staged file, listing it and changing nothing', () => {
  const staged = finishedFeature();
  writeFiles(staged.repo, { 'specs/009-f9/spec.md': '# other session\n' });
  git(staged.repo, ['add', 'specs/009-f9/spec.md']);
  const head = git(staged.repo, ['rev-parse', 'main']);
  const r = feature(staged.repo, ['land', staged.id]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /staged in the fork-main checkout: specs\/009-f9\/spec\.md/);
  assert.equal(git(staged.repo, ['rev-parse', 'main']), head, 'main unchanged');
  assert.equal(git(staged.repo, ['status', '--short']), 'M  specs/009-f9/spec.md', 'the staged file is left staged');
});

test('A44 land is not blocked by an unrelated unstaged edit in the fork-main checkout, and leaves it in place', () => {
  const unstaged = finishedFeature();
  writeFiles(unstaged.repo, { 'specs/009-f9/spec.md': '# other session, unstaged\n' });
  const ok = feature(unstaged.repo, ['land', unstaged.id]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(git(unstaged.repo, ['status', '--short']), 'M specs/009-f9/spec.md', 'the unstaged edit is left in place');
});

const LEDGER_HEAD = '# Staged Upstream PRs\n\n| PR | Kind | Title | Spec | Head SHA | Fork test commit(s) | Merged into fork | Status | Notes |\n|----|------|-------|------|----------|---------------------|------------------|--------|-------|\n';

/**
 * A staged feature for upstream PR 600, bootstrapped by `new` and finished on its spec branch, with
 * a ledger and a bare origin holding main and the code branch. Returns { repo, origin, wt, code, id }.
 */
function finishedStaged() {
  const { repo } = forkWithUpstream();
  writeFiles(repo, { '.fork/staged-prs.md': LEDGER_HEAD });
  commit(repo, 'ledger');
  const r = feature(repo, ['new', 'foo-bar', '--lane', 'staged', '--pr', '600']);
  assert.equal(r.status, 0, r.stderr);
  const id = '011-stage-pr-600-foo-bar';
  const wt = { dir: join(repo.dir, '.worktrees', `spec-${id}`) };
  const code = { dir: join(repo.dir, '.worktrees', 'stage-pr-600-foo-bar') };
  writeFiles(wt, {
    [`specs/${id}/spec.md`]: `# foo-bar\n\n**Feature Branch**: \`stage/pr-600-foo-bar\`\n\n**Status**: Draft\n`,
    [`specs/${id}/tasks.md`]: '## Phase 1\n\n- [X] T001 tests\n\n## Phase 8: Post-merge recording\n\n- [ ] T009 ledger row\n',
    [`specs/${id}/tdd/verification.md`]: PASS_REPORT,
  });
  commit(wt, '[fork] Spec 011: staged PR 600');
  const origin = bareRemote(repo, 'origin');
  git(repo, ['push', '-q', 'origin', 'stage/pr-600-foo-bar']);
  return { repo, origin, wt, code, id };
}

test('A23 land phase 1 of a PR-lane feature merges the spec branch, stops with instructions, and leaves the code worktree and ledger alone', () => {
  const { repo, code, id } = finishedStaged();
  const ledger = readFileSync(join(repo.dir, '.fork', 'staged-prs.md'), 'utf8');
  const r = feature(repo, ['land', id]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(git(repo, ['log', '--merges', '-1', '--format=%s', 'main']), `[fork] Merge fork/spec-${id} (land spec 011)`);
  assert.match(git(repo, ['show', `main:specs/${id}/spec.md`]), /^\*\*Status\*\*: Spec landed — awaiting fork PR$/m);
  assert.match(r.stdout, /push main, then merge the fork PR, then run land again/);
  assert.ok(existsSync(code.dir));
  assert.equal(readFileSync(join(repo.dir, '.fork', 'staged-prs.md'), 'utf8'), ledger);
});

test('A27 a land rerun after phase 1 with main still ahead of origin stops, reports the unpushed count, and says to push', () => {
  const { repo, id } = finishedStaged();
  assert.equal(feature(repo, ['land', id]).status, 0);
  const head = git(repo, ['rev-parse', 'main']);
  const ahead = git(repo, ['rev-list', '--count', 'origin/main..main']);
  const r = feature(repo, ['land', id]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, new RegExp(`^main is ${ahead} commits ahead of origin/main; push main before merging the fork PR$`, 'm'));
  assert.equal(git(repo, ['rev-parse', 'main']), head);
});

test('A28 after a simulated fork PR merge, land phase 2 fast-forwards main, adds the ledger row last, releases and cleans up', () => {
  const { repo, origin, wt, code, id } = finishedStaged();
  assert.equal(feature(repo, ['land', id]).status, 0);
  git(repo, ['push', '-q', 'origin', 'main']);
  mergeRemotePr(origin, 'stage/pr-600-foo-bar', 41);
  writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: `specs/${id}` }) });
  const r = feature(repo, ['land', id]);
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotThrow(() => git(repo, ['merge-base', '--is-ancestor', 'origin/main', 'main']), 'main contains origin/main (fast-forward)');
  // A fast-forward, not a merge (re-audit T094 Finding 4): main is origin/main plus the Status and ledger commits only.
  assert.equal(git(repo, ['rev-list', '--merges', 'origin/main..main']), '', 'phase 2 adds no merge commit');
  assert.equal(git(repo, ['rev-parse', 'main~2']), git(repo, ['rev-parse', 'origin/main']), 'main is origin/main plus two commits');
  assert.match(git(repo, ['show', `main:specs/${id}/spec.md`]), /^\*\*Status\*\*: Landed \d{4}-\d{2}-\d{2} via fork PR #41$/m, 'Status Landed via the fork PR');
  assert.equal(git(repo, ['diff-tree', '--no-commit-id', '--name-only', '-r', 'main']), '.fork/staged-prs.md', 'the ledger row is the last commit');
  assert.ok(!existsSync(join(repo.dir, '.specify', 'feature.json')), 'released');
  assert.ok(!existsSync(wt.dir), 'spec worktree removed');
  assert.ok(!existsSync(code.dir), 'code worktree removed');
});

// Re-audit T125 Finding 1: every other staged fixture's origin holds one PR merge, the feature's own, so
// nothing checked that land picks the merge of its code branch. Here origin/main also holds #52 for another branch.
test('U242 land ignores another fork PR merge on origin/main: it waits for the feature PR, then records #41, not the other number', () => {
  const { repo, origin, wt, code, id } = finishedStaged();
  assert.equal(feature(repo, ['land', id]).status, 0);
  git(repo, ['push', '-q', 'origin', 'main']);
  const other = git(repo, ['commit-tree', 'main^{tree}', '-p', 'main', '-m', 'other staged PR']);
  git(repo, ['push', '-q', 'origin', `${other}:refs/heads/stage/pr-700-other`]);
  mergeRemotePr(origin, 'stage/pr-700-other', 52);
  const head = git(repo, ['rev-parse', 'main']);
  const ledger = readFileSync(join(repo.dir, '.fork', 'staged-prs.md'), 'utf8');
  const waiting = feature(repo, ['land', id]);
  assert.equal(waiting.status, 0, waiting.stderr);
  assert.match(waiting.stdout, /^merge the fork PR, then run land again$/m, 'another PR merge does not count as the feature PR');
  assert.equal(git(repo, ['rev-parse', 'main']), head, 'main unchanged while the feature PR is open');
  assert.equal(readFileSync(join(repo.dir, '.fork', 'staged-prs.md'), 'utf8'), ledger, 'ledger unchanged');
  assert.ok(existsSync(wt.dir) && existsSync(code.dir), 'worktrees kept');
  mergeRemotePr(origin, 'stage/pr-600-foo-bar', 41);
  assert.equal(feature(repo, ['land', id]).status, 0);
  assert.match(git(repo, ['show', `main:specs/${id}/spec.md`]), /^\*\*Status\*\*: Landed \d{4}-\d{2}-\d{2} via fork PR #41$/m, 'Status names the feature PR');
  const row = readFileSync(join(repo.dir, '.fork', 'staged-prs.md'), 'utf8').split('\n').filter(l => l.includes(`[specs/${id}/]`));
  assert.equal(row.length, 1);
  assert.match(row[0], /\[fork #41\]\(https:\/\/github\.com\/mfelker\/OB1\/pull\/41\)/, 'ledger row names the feature PR');
  assert.doesNotMatch(row[0], /#52/, 'ledger row does not name the other PR');
});

// Re-audit T139 Finding 1: the cell is the feature PR's merge commit (research R15), not origin/main's tip.
test('U249 the ledger names the feature PR merge commit even when another fork PR merged after it', () => {
  const { repo, origin, id } = finishedStaged();
  assert.equal(feature(repo, ['land', id]).status, 0);
  git(repo, ['push', '-q', 'origin', 'main']);
  const merged = mergeRemotePr(origin, 'stage/pr-600-foo-bar', 41);
  const other = git(repo, ['commit-tree', 'main^{tree}', '-p', 'main', '-m', 'other staged PR']);
  git(repo, ['push', '-q', 'origin', `${other}:refs/heads/stage/pr-700-other`]);
  const later = mergeRemotePr(origin, 'stage/pr-700-other', 52);
  const r = feature(repo, ['land', id]);
  assert.equal(r.status, 0, r.stderr);
  const row = readFileSync(join(repo.dir, '.fork', 'staged-prs.md'), 'utf8').split('\n').filter(l => l.includes(`[specs/${id}/]`));
  assert.equal(row.length, 1);
  assert.match(row[0], new RegExp(`via \\[fork #41\\]\\(https://github\\.com/mfelker/OB1/pull/41\\) \\(\`${merged.slice(0, 8)}\`\\) \\|`), 'the feature PR merge commit');
  assert.doesNotMatch(row[0], new RegExp(later.slice(0, 8)), 'not the later merge on origin/main');
});

// Re-audit T139 Finding 6: phase 2 fast-forwards main, so it too must stop for a staged file (FR-021).
test('U253 land phase 2 refuses while the fork-main checkout has a staged file, listing it and changing nothing', () => {
  const { repo, origin, wt, code, id } = finishedStaged();
  assert.equal(feature(repo, ['land', id]).status, 0);
  git(repo, ['push', '-q', 'origin', 'main']);
  mergeRemotePr(origin, 'stage/pr-600-foo-bar', 41);
  writeFiles(repo, { 'notes.md': '# another session\n' });
  git(repo, ['add', 'notes.md']);
  const head = git(repo, ['rev-parse', 'main']);
  const ledger = readFileSync(join(repo.dir, '.fork', 'staged-prs.md'), 'utf8');
  const r = feature(repo, ['land', id]);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /^feature: refused: the fork-main checkout has work in the way; nothing was changed:$/m);
  assert.match(r.stderr, /^  staged in the fork-main checkout: notes\.md$/m);
  assert.equal(git(repo, ['rev-parse', 'main']), head, 'main not fast-forwarded');
  assert.match(git(repo, ['show', `main:specs/${id}/spec.md`]), /^\*\*Status\*\*: Spec landed — awaiting fork PR$/m, 'Status unchanged');
  assert.equal(readFileSync(join(repo.dir, '.fork', 'staged-prs.md'), 'utf8'), ledger, 'ledger unchanged');
  assert.equal(git(repo, ['status', '--short']), 'A  notes.md', 'the staged file is left staged');
  assert.ok(existsSync(wt.dir) && existsSync(code.dir), 'worktrees kept');
});

// Re-audit T125 Finding 9: when the fetch fails, land must not treat the fork PR as merged.
test('U245 a PR-lane land rerun with origin unreachable stops and changes nothing', () => {
  const { repo, origin, wt, code, id } = finishedStaged();
  assert.equal(feature(repo, ['land', id]).status, 0);
  git(repo, ['push', '-q', 'origin', 'main']);
  // Re-audit T139 Finding 7: the PR merge is already in the local origin/main, so only the failed fetch can stop phase 2.
  mergeRemotePr(origin, 'stage/pr-600-foo-bar', 41);
  git(repo, ['fetch', '-q', 'origin']);
  git(repo, ['remote', 'set-url', 'origin', join(repo.dir, 'no-such-remote.git')]);
  const head = git(repo, ['rev-parse', 'main']);
  const ledger = readFileSync(join(repo.dir, '.fork', 'staged-prs.md'), 'utf8');
  const heldPath = join(wt.dir, '.specify', 'feature.json');
  const hold = () => (existsSync(heldPath) ? JSON.parse(readFileSync(heldPath, 'utf8')) : null);
  assert.deepEqual(hold(), { feature_directory: `specs/${id}` }, 'precondition: the spec worktree holds the feature');
  const r = feature(repo, ['land', id]);
  assert.equal(r.status, 0, r.stderr);
  // Spec 011 A47 (FR-004): the stop releases nothing.
  assert.deepEqual(hold(), { feature_directory: `specs/${id}` }, 'hold kept');
  // Spec 011 A45: the stop names the failed fetch and carries git's error, not "merge the fork PR".
  assert.match(r.stdout, /^cannot fetch origin: .*no-such-remote\.git.*; fix access to origin, then run land again$/m, 'the stop line');
  assert.doesNotMatch(r.stdout, /merge the fork PR|push main/, 'no advice that needs origin');
  assert.doesNotMatch(`${r.stdout}${r.stderr}`, /^\s+at /m, 'no stack trace');
  assert.equal(git(repo, ['rev-parse', 'main']), head, 'main unchanged');
  assert.match(git(repo, ['show', `main:specs/${id}/spec.md`]), /^\*\*Status\*\*: Spec landed — awaiting fork PR$/m, 'Status unchanged');
  assert.equal(readFileSync(join(repo.dir, '.fork', 'staged-prs.md'), 'utf8'), ledger, 'ledger unchanged');
  assert.ok(existsSync(wt.dir) && existsSync(code.dir), 'worktrees kept');
});

test('U172 land writes ledger cells PR, Kind, Title, Spec, Head SHA and Merged into fork, and leaves test commits and Notes as —', () => {
  const { repo, origin, id } = finishedStaged();
  mustRun(repo, ['land', id]);
  git(repo, ['push', '-q', 'origin', 'main']);
  // Title is the fork PR title, from the merge commit's body (research R15).
  const merged = mergeRemotePr(origin, 'stage/pr-600-foo-bar', 41, { title: '[recipes] Foo bar (staged #600)' });
  let r;
  const dates = datesAround(() => { r = feature(repo, ['land', id]); });
  assert.equal(r.status, 0, r.stderr);
  const row = readFileSync(join(repo.dir, '.fork', 'staged-prs.md'), 'utf8').trim().split('\n').at(-1).split('|').map(c => c.trim());
  // The real values, not placeholders (re-audit Finding 9): the PR head, and the fork PR's own merge commit (T139 Finding 1).
  const head = git(repo, ['rev-parse', '--short=12', 'origin/stage/pr-600-foo-bar']);
  const mergeSha = merged.slice(0, 8);
  const expected = date => [
    '[#600](https://github.com/NateBJones-Projects/OB1/pull/600)', 'staged', '[recipes] Foo bar (staged #600)', `[specs/${id}/](../specs/${id}/)`,
    `\`${head}\``, '—', `${date} via [fork #41](https://github.com/mfelker/OB1/pull/41) (\`${mergeSha}\`)`, 'staged', '—',
  ];
  assert.ok(dates.some(d => JSON.stringify(row.slice(1, 10)) === JSON.stringify(expected(d))), `${JSON.stringify(row.slice(1, 10))}\nexpected ${JSON.stringify(expected(dates[0]))}`);
});

test('U173 land replaces the cells of an existing ledger row with the same Spec link instead of adding a second row', () => {
  const { repo, origin, id } = finishedStaged();
  const old = `| [#600](https://github.com/NateBJones-Projects/OB1/pull/600) | staged | old title | [specs/${id}/](../specs/${id}/) | \`000000000000\` | — | — | staged | — |`;
  writeFiles(repo, { '.fork/staged-prs.md': `${LEDGER_HEAD}${old}\n` });
  commit(repo, 'pre-existing ledger row');
  git(repo, ['push', '-q', 'origin', 'main']);
  mustRun(repo, ['land', id]);
  git(repo, ['push', '-q', 'origin', 'main']);
  const merged = mergeRemotePr(origin, 'stage/pr-600-foo-bar', 41);
  assert.equal(feature(repo, ['land', id]).status, 0);
  const rows = readFileSync(join(repo.dir, '.fork', 'staged-prs.md'), 'utf8').split('\n').filter(l => l.includes(`[specs/${id}/]`));
  assert.equal(rows.length, 1);
  assert.doesNotMatch(rows[0], /000000000000/);
  // The replaced cells carry the new values (re-audit Finding 9).
  const cells = rows[0].split('|').map(c => c.trim());
  assert.equal(cells[3], 'foo-bar', 'Title replaced');
  assert.equal(cells[5], `\`${git(repo, ['rev-parse', '--short=12', 'origin/stage/pr-600-foo-bar'])}\``, 'Head SHA replaced');
  assert.match(cells[7], new RegExp(`via \\[fork #41\\]\\(https://github\\.com/mfelker/OB1/pull/41\\) \\(\`${merged.slice(0, 8)}\`\\)$`), 'Merged into fork replaced');
});

test('A24 when a PR-lane feature lands, the ledger row is the last commit, after the code is on main', () => {
  const { repo, origin, id } = finishedStaged();
  mustRun(repo, ['land', id]);
  git(repo, ['push', '-q', 'origin', 'main']);
  mergeRemotePr(origin, 'stage/pr-600-foo-bar', 41);
  mustRun(repo, ['land', id]);
  assert.equal(git(repo, ['diff-tree', '--no-commit-id', '--name-only', '-r', 'main']), '.fork/staged-prs.md');
  assert.doesNotThrow(() => git(repo, ['merge-base', '--is-ancestor', 'origin/stage/pr-600-foo-bar', 'main~1']), 'the code is on main before the ledger commit');
  // Re-audit T107 Finding 14: the commit holds the row itself, once, as the table's last line.
  const ledger = git(repo, ['show', 'main:.fork/staged-prs.md']).split('\n');
  const rows = ledger.filter(l => l.includes(`[specs/${id}/]`));
  assert.equal(rows.length, 1, 'one ledger row for the spec');
  assert.match(rows[0], /^\| .*#600.* \| staged \| .* via \[fork #41\]\(.*\) \(`[0-9a-f]{8}`\) \| staged \| — \|$/, 'the landed row');
  assert.equal(ledger.at(-1), rows[0], 'appended as the last line of the table');
});

test('A30 Status reads Landed via sha after a fork-lane land; Spec landed after phase 1 and Landed via fork PR after phase 2 for a staged feature', () => {
  // US3-AS9 end to end, both lanes, with every land call's exit and the exact Status values (re-audit Finding 8, T090).
  const status = (repo, id) => git(repo, ['show', `main:specs/${id}/spec.md`]).match(/^\*\*Status\*\*: (.*)$/m)?.[1];
  const landed = (repo, id) => {
    let r;
    const dates = datesAround(() => { r = feature(repo, ['land', id]); });
    assert.equal(r.status, 0, `land ${id}: ${r.stderr}`);
    return dates;
  };

  const fork = finishedFeature();
  const forkDates = landed(fork.repo, fork.id);
  const merge = git(fork.repo, ['log', '--merges', '-1', '--format=%h', 'main']);
  assert.ok(forkDates.map(d => `Landed ${d} via ${merge}`).includes(status(fork.repo, fork.id)), `fork lane: ${status(fork.repo, fork.id)}`);

  const staged = finishedStaged();
  landed(staged.repo, staged.id);
  assert.equal(status(staged.repo, staged.id), 'Spec landed — awaiting fork PR', 'staged phase 1');
  git(staged.repo, ['push', '-q', 'origin', 'main']);
  mergeRemotePr(staged.origin, 'stage/pr-600-foo-bar', 41);
  const phase2Dates = landed(staged.repo, staged.id);
  assert.ok(phase2Dates.map(d => `Landed ${d} via fork PR #41`).includes(status(staged.repo, staged.id)), `staged phase 2: ${status(staged.repo, staged.id)}`);
});

// ---- US3: abandon ----

test('U174 abandon refuses a feature whose Status reads Landed', () => {
  const { repo, id } = finishedFeature();
  mustRun(repo, ['land', id]);
  const head = git(repo, ['rev-parse', 'main']);
  const r = feature(repo, ['abandon', id]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^feature: refused: .* has landed \(Landed /m);
  assert.equal(git(repo, ['rev-parse', 'main']), head);
});

test('U175 abandon writes a minimal spec.md with the title and the Status when the folder holds only the reservation record', () => {
  const repo = forkRepo();
  mustRun(repo, ['new', 'dropped', '--lane', 'fork']);
  let r;
  const dates = datesAround(() => { r = feature(repo, ['abandon', '011-dropped']); });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(dates.map(d => `# 011-dropped\n\n**Status**: Abandoned ${d}`).includes(git(repo, ['show', 'main:specs/011-dropped/spec.md'])), dates.join(' or '));
  assert.equal(git(repo, ['diff-tree', '--no-commit-id', '--name-only', '-r', 'main']), 'specs/011-dropped/spec.md');
});

test('U176 abandon removes a clean worktree and branch whose commits are all on main', () => {
  const repo = forkRepo();
  mustRun(repo, ['new', 'dropped', '--lane', 'fork']);
  const wt = join(repo.dir, '.worktrees', 'spec-011-dropped');
  const bystanderKept = bystanderWorktree(repo);
  assert.equal(feature(repo, ['abandon', '011-dropped']).status, 0);
  assert.ok(!existsSync(wt));
  assert.equal(git(repo, ['branch', '--list', 'fork/spec-011-dropped']), '');
  bystanderKept();
});

test('A31 abandon of a feature with a dirty worktree and an unmerged branch commits Abandoned, releases it, keeps and lists both, and merges nothing', () => {
  // US3-AS10: a dirty spec worktree and a code branch holding 2 unmerged commits (a PR lane has both).
  const { repo, wt, code, id } = finishedStaged();
  writeFiles(code, { 'integrations/x.ts': '// 1\n' });
  commit(code, 'unmerged 1');
  writeFiles(code, { 'integrations/x.ts': '// 2\n' });
  commit(code, 'unmerged 2');
  writeFiles(wt, { 'scratch.txt': 'dirty\n' });
  writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: `specs/${id}` }) });
  const before = git(repo, ['rev-parse', 'main']);
  const r = feature(repo, ['abandon', id]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(git(repo, ['rev-parse', 'main~1']), before, 'one commit on main');
  assert.match(git(repo, ['show', `main:specs/${id}/spec.md`]), /^\*\*Status\*\*: Abandoned \d{4}-\d{2}-\d{2}$/m);
  assert.equal(git(repo, ['log', '--merges', `${before}..main`, '--format=%h']), '', 'nothing merged');
  assert.ok(!existsSync(join(repo.dir, '.specify', 'feature.json')), 'released');
  // Both kept ...
  assert.ok(existsSync(wt.dir) && existsSync(code.dir), 'both worktrees kept');
  assert.notEqual(git(repo, ['branch', '--list', `fork/spec-${id}`]), '', 'spec branch kept');
  assert.notEqual(git(repo, ['branch', '--list', 'stage/pr-600-foo-bar']), '', 'code branch kept');
  // ... and both listed, each with its reason.
  assert.match(r.stdout, new RegExp(`^kept ${escape(wt.dir)}: uncommitted changes$`, 'm'));
  assert.match(r.stdout, new RegExp(`^kept ${escape(code.dir)}: stage/pr-600-foo-bar has commits that are not on main$`, 'm'));
});

test('U223 abandon releases every checkout holding the feature and leaves fork-main, held by another feature, alone', () => {
  // Re-audit T107 Finding 2: the hold is released wherever it is, and only there.
  const repo = forkRepo();
  mustRun(repo, ['new', 'dropped', '--lane', 'fork']);
  const side = heldCheckout(repo, 'side', '011-dropped');
  const otherHold = JSON.stringify({ feature_directory: 'specs/009-f9' });
  writeFiles(repo, { '.specify/feature.json': otherHold });
  mustRun(repo, ['abandon', '011-dropped']);
  assert.ok(!existsSync(join(side.dir, '.specify', 'feature.json')), 'the worktree holding the abandoned feature is released');
  const mainHold = join(repo.dir, '.specify', 'feature.json');
  assert.ok(existsSync(mainHold), 'fork-main, held by another feature, keeps its feature.json');
  assert.equal(readFileSync(mainHold, 'utf8'), otherHold, 'fork-main, held by another feature, is left alone');
});

test('U224 abandon of a feature whose spec.md is on main changes only its Status line', () => {
  // Re-audit T107 Finding 3. A31's spec.md is only on the spec branch, so abandon writes a stub there;
  // here spec.md is on main (its spec PR merged), and everything but the Status line must be kept.
  const repo = forkRepo();
  mustRun(repo, ['new', 'dropped', '--lane', 'fork']);
  const path = 'specs/011-dropped/spec.md';
  writeFiles(repo, { [path]: '# dropped\n\n**Feature Branch**: `fork/spec-011-dropped`\n\n**Status**: Draft\n\n## Requirements\n\n- FR-001 keep this line\n' });
  const before = commit(repo, 'spec merged to main');
  mustRun(repo, ['abandon', '011-dropped']);
  assert.match(git(repo, ['show', `main:${path}`]), /^\*\*Status\*\*: Abandoned \d{4}-\d{2}-\d{2}$/m);
  assert.equal(git(repo, ['diff', '--numstat', before, 'main', '--', path]), `1\t1\t${path}`, 'only the Status line of spec.md changed');
});

test('A41 with another feature\'s file staged throughout, no tool commit carries a path beyond what that tool needs', () => {
  const repo = guardedForkRepo();
  // Like every real spec 001-010, each fixture spec has a Status line; only 002 needs the backfill.
  for (let n = 1; n <= 10; n++) writeFiles(repo, { [`specs/${String(n).padStart(3, '0')}-f${n}/spec.md`]: `# f${n}\n\n**Status**: Draft\n` });
  writeFiles(repo, { 'specs/007-f7/tasks.md': 'stray\n', 'specs/002-f2/spec.md': '# f2\n\n**Feature Branch**: `stage/pr-532-x`\n\n**Status**: Implemented\n' });
  commit(repo, 'legacy status');
  writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: 'specs/009-f9' }) });
  writeFiles(repo, { 'specs/007-f7/tasks.md': 'stray, staged\n' });
  git(repo, ['add', 'specs/007-f7/tasks.md']);
  const files = () => git(repo, ['diff-tree', '--no-commit-id', '--name-only', '-r', 'main']).split('\n');
  assert.equal(feature(repo, ['new', 'dropped', '--lane', 'fork']).status, 0);
  assert.deepEqual(files(), ['specs/011-dropped/reservation.json']);
  const ab = feature(repo, ['abandon', '011-dropped']);
  assert.equal(ab.status, 0, ab.stderr);
  assert.deepEqual(files(), ['specs/011-dropped/spec.md']);
  const bf = feature(repo, ['backfill-status']);
  assert.equal(bf.status, 0, bf.stderr);
  assert.deepEqual(files(), ['specs/002-f2/spec.md']);
  assert.equal(git(repo, ['status', '--short', '--', 'specs/007-f7/tasks.md']), 'M  specs/007-f7/tasks.md');
});

test('U204 Status dates written by abandon are the local calendar date, not UTC', () => {
  // At any instant one of these zones (UTC+14, UTC-11) is on a different calendar date than UTC.
  for (const tz of ['Pacific/Kiritimati', 'Pacific/Pago_Pago']) {
    const repo = forkRepo();
    mustRun(repo, ['new', 'dropped', '--lane', 'fork'], { env: { TZ: tz } });
    let status;
    const dates = datesAround(() => { status = feature(repo, ['abandon', '011-dropped'], { env: { TZ: tz } }).status; }, tz);
    assert.equal(status, 0);
    assert.match(git(repo, ['show', 'main:specs/011-dropped/spec.md']), new RegExp(`^\\*\\*Status\\*\\*: Abandoned ${anyOf(dates)}$`, 'm'), tz);
  }
});

const AGENT = { CLAUDECODE: '1' };
const AGENT_REFUSAL = sub => new RegExp(`^feature: refused: only the owner may run feature.mjs ${sub}; this is an agent shell \\(CLAUDECODE is set\\)\\. Ask the owner to run it in their own terminal$`, 'm');

test('U206 owner-only subcommands refuse in an agent shell (CLAUDECODE set)', () => {
  const repo = forkRepo();
  assert.equal(feature(repo, ['set', '009-f9']).status, 0);
  for (const args of [['release'], ['land', '009-f9'], ['abandon', '009-f9'], ['backfill-status']]) {
    const r = feature(repo, args, { env: AGENT });
    assert.equal(r.status, 1, `${args[0]}: ${r.stderr}`);
    assert.match(r.stderr, AGENT_REFUSAL(args[0]), args[0]);
  }
  assert.ok(existsSync(join(repo.dir, '.specify', 'feature.json')), 'the hold survives');
});

test('U212 an owner-only subcommand run through a shell function in an agent shell is refused too', () => {
  const repo = forkRepo();
  assert.equal(feature(repo, ['set', '009-f9']).status, 0);
  const base = hookSafeEnv();
  const wrapped = spawnSync('sh', ['-c', `f() { node ${shQuote(FEATURE)} "$@"; }; f release`],
    { cwd: repo.dir, encoding: 'utf8', env: { ...base, ...IDENTITY, GIT_CONFIG_NOSYSTEM: '1', HOME: repo.dir, ...AGENT } });
  assert.equal(wrapped.status, 1, wrapped.stderr);
  assert.match(wrapped.stderr, AGENT_REFUSAL('release'));
  assert.ok(existsSync(join(repo.dir, '.specify', 'feature.json')), 'the hold survives');
});

test('U213 backfill-status --dry-run still runs in an agent shell and prints its proposals', () => {
  const r = feature(backfillRepo(), ['backfill-status', '--dry-run'], { env: AGENT });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^specs\/001-f1: "Draft" → "Landed \d{4}-\d{2}-\d{2} via fork PR #9"/m);
});

test('U207 backfill-status takes its evidence from merges on main\'s first-parent line, not a stream merge into the feature branch', () => {
  const repo = backfillRepo();
  writeFiles(repo, { 'specs/003-f3/spec.md': '# f3\n\n**Feature Branch**: `fork/tdd-extension`\n\n**Status**: Draft\n' });
  commit(repo, 'spec 003 branch');
  branch(repo, 'fork/tdd-extension');
  checkout(repo, 'fork/tdd-extension');
  writeFiles(repo, { '.fork/ci/tdd.mjs': '//\n' });
  commit(repo, 'tdd work');
  branch(repo, 'stream-adapter');
  checkout(repo, 'stream-adapter');
  writeFiles(repo, { '.fork/ci/adapter.mjs': '//\n' });
  commit(repo, 'adapter work');
  checkout(repo, 'fork/tdd-extension');
  merge(repo, 'stream-adapter', { noFf: true, message: '[fork] Merge stream adapter into fork/tdd-extension (T022)', date: STREAM_DATE });
  checkout(repo, 'main');
  merge(repo, 'fork/tdd-extension', { noFf: true, message: 'Merge pull request #16 from mfelker/fork/tdd-extension', date: PR16_DATE });
  const r = feature(repo, ['backfill-status', '--dry-run']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, new RegExp(`^specs/003-f3: "Draft" → "Landed ${PR16_DATE.slice(0, 10)} via fork PR #16"  \\(evidence: [0-9a-f]{7,} Merge pull request #16 from mfelker/fork/tdd-extension\\)$`, 'm'));
});

test('U208 backfill-status falls back to any merge naming the branch when none is on main\'s first-parent line (a PR merged on GitHub while local main was ahead)', () => {
  const repo = backfillRepo();
  writeFiles(repo, { 'specs/008-f8/spec.md': '# f8\n\n**Feature Branch**: `stage/pr-521-x`\n\n**Status**: Draft\n' });
  commit(repo, 'spec 008 branch');
  branch(repo, 'remote-main');
  branch(repo, 'stage/pr-521-x');
  checkout(repo, 'stage/pr-521-x');
  writeFiles(repo, { 'integrations/x.ts': '//\n' });
  commit(repo, 'staged work');
  checkout(repo, 'remote-main');
  merge(repo, 'stage/pr-521-x', { noFf: true, message: 'Merge pull request #33 from mfelker/stage/pr-521-x', date: PR33_DATE });
  checkout(repo, 'main');
  writeFiles(repo, { 'specs/007-f7/notes.md': 'local work\n' });
  commit(repo, 'local main ahead');
  merge(repo, 'remote-main', { noFf: true, message: "Merge remote-tracking branch 'origin/main'" });
  const r = feature(repo, ['backfill-status', '--dry-run']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, new RegExp(`^specs/008-f8: "Draft" → "Landed ${PR33_DATE.slice(0, 10)} via fork PR #33"  \\(evidence: [0-9a-f]{7,} Merge pull request #33 from mfelker/stage/pr-521-x\\)$`, 'm'));
});

test('U209 the reservation record\'s reserved date is the local calendar date, not UTC', () => {
  // At any instant one of these zones (UTC+14, UTC-11) is on a different calendar date than UTC.
  for (const tz of ['Pacific/Kiritimati', 'Pacific/Pago_Pago']) {
    const repo = forkRepo();
    let status;
    const dates = datesAround(() => { status = feature(repo, ['new', 'dated', '--lane', 'fork'], { env: { TZ: tz } }).status; }, tz);
    assert.equal(status, 0);
    assert.ok(dates.includes(JSON.parse(git(repo, ['show', 'main:specs/011-dated/reservation.json'])).reserved), `${tz}: ${dates.join(' or ')}`);
  }
});

test('U210 one land refusal lists every problem: the gates and the fork-main checkout together', () => {
  const { repo, id } = finishedFeature({ verification: null });
  writeFiles(repo, { 'specs/009-f9/spec.md': '# other session\n' });
  git(repo, ['add', 'specs/009-f9/spec.md']);
  const head = git(repo, ['rev-parse', 'main']);
  const r = feature(repo, ['land', id]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /tdd\/verification\.md is missing/);
  assert.match(r.stderr, /staged in the fork-main checkout: specs\/009-f9\/spec\.md/);
  assert.equal(git(repo, ['rev-parse', 'main']), head);
});
