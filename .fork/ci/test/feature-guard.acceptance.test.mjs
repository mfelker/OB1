// Spec 010: the parallel-sessions guard through its real entry point, with hook-shaped JSON on stdin.
import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { addRemoteRef, commit, git, hookSafeEnv, identityEnv, makeRepo, worktreeAdd, writeFiles } from './helpers/git-fixture.mjs';
import { landedReason, todaysMessage } from './helpers/guard-text.mjs';
import { createGrant, writeSnapshot } from '../lib/feature-state.mjs';

/** A path as one POSIX shell word: single-quoted, with embedded quotes escaped. */
const shQuote = path => `'${path.replace(/'/g, `'\\''`)}'`;

const GUARD = join(dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'feature-guard.mjs');


/** A commit grant lives 60 s (data-model.md Commit grant); a grant issued twice that long ago has expired. */
const GRANT_TTL_MS = 60_000;
/** A repo on main with specs 009 and 011; `held` (a specs/ dir) becomes its active feature. */
function heldRepo(held) {
  const repo = makeRepo();
  repo.dir = realpathSync(repo.dir);
  writeFiles(repo, { 'specs/009-f9/spec.md': '# f9\n', 'specs/011-foo/spec.md': '# foo\n', '.gitignore': '.specify/feature.json\n' });
  commit(repo, 'specs');
  if (held) writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: held }) });
  return repo;
}

/** Run the guard in `mode` with `input` as hook JSON; `env` adds to a clean environment. */
function guard(mode, input, env = {}, cwd = undefined) {
  const base = hookSafeEnv();
  return spawnSync('node', [GUARD, mode], { cwd, input: typeof input === 'string' ? input : JSON.stringify(input), encoding: 'utf8', env: { ...base, ...env } });
}

/** Run --staged as git's pre-commit would: in the checkout, with nothing on stdin. */
const staged = (repo, env = {}) => guard('--staged', '', env, repo.dir);

const write = (repo, rel, content = 'x\n') => ({
  hook_event_name: 'PreToolUse', tool_name: 'Write', cwd: repo.dir, session_id: 's1', tool_use_id: 't1',
  tool_input: { file_path: join(repo.dir, rel), content },
});

test('U95 --hook prints nothing for an allowed write', () => {
  const repo = heldRepo('specs/011-foo');
  const r = guard('--hook', write(repo, 'specs/011-foo/plan.md'));
  assert.equal(r.status, 0, r.stderr);
  assertAllowed(r);
});

test('U96 --hook prints PreToolUse deny JSON with the reason for a denied write', () => {
  const repo = heldRepo('specs/011-foo');
  const r = guard('--hook', write(repo, 'specs/009-f9/spec.md'));
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout).hookSpecificOutput;
  assert.equal(out.hookEventName, 'PreToolUse');
  assert.equal(out.permissionDecision, 'deny');
  assert.match(out.permissionDecisionReason, /specs\/009-f9 belongs to feature 009-f9/);
});

const edit = (repo, rel, oldString, newString) => ({
  hook_event_name: 'PreToolUse', tool_name: 'Edit', cwd: repo.dir, session_id: 's1', tool_use_id: 't2',
  tool_input: { file_path: join(repo.dir, rel), old_string: oldString, new_string: newString },
});

test('U97 --hook judges an Edit of feature.json by the file content after the edit', () => {
  const repo = heldRepo('specs/011-foo');
  const toOther = guard('--hook', edit(repo, '.specify/feature.json', '011-foo', '009-f9'));
  assert.match(JSON.parse(toOther.stdout).hookSpecificOutput.permissionDecisionReason, /to work on 009-f9/);
  const same = guard('--hook', edit(repo, '.specify/feature.json', '"feature_directory"', '"feature_directory"'));
  assertAllowed(same);
});

// Re-audit T139 Finding 3: MultiEdit is in the hook's matcher (contracts/guard.md:23).
const multiEdit = (repo, rel, edits) => ({
  hook_event_name: 'PreToolUse', tool_name: 'MultiEdit', cwd: repo.dir, session_id: 's1', tool_use_id: 't2',
  tool_input: { file_path: join(repo.dir, rel), edits },
});

test('U251 --hook judges a MultiEdit of feature.json by the file after all its edits', () => {
  const repo = heldRepo('specs/011-foo');
  const switches = guard('--hook', multiEdit(repo, '.specify/feature.json', [
    { old_string: '011', new_string: '009' }, { old_string: '009-foo', new_string: '009-f9' },
  ]));
  assert.match(JSON.parse(switches.stdout).hookSpecificOutput.permissionDecisionReason, /to work on 009-f9/);
  const keeps = guard('--hook', multiEdit(repo, '.specify/feature.json', [
    { old_string: '011-foo', new_string: '009-f9' }, { old_string: '009-f9', new_string: '011-foo' },
  ]));
  assertAllowed(keeps, 'a MultiEdit whose last edit puts the holder back');
});

test('U98 --hook with malformed stdin denies with feature-guard failed:', () => {
  const r = guard('--hook', '{not json');
  assert.equal(r.status, 0);
  assert.match(JSON.parse(r.stdout).hookSpecificOutput.permissionDecisionReason, /^feature-guard failed: .*run it by hand: node \.fork\/ci\/bin\/feature-guard\.mjs --hook/);
});

const bash = (repo, command, toolUseId = 't3') => ({
  hook_event_name: 'PreToolUse', tool_name: 'Bash', cwd: repo.dir, session_id: 's1', tool_use_id: toolUseId,
  tool_input: { command },
});

test('U99 --bash-pre denies an owner-only command in an unheld checkout too', () => {
  const repo = heldRepo(null);
  const r = guard('--bash-pre', bash(repo, 'node .fork/ci/bin/feature.mjs land 011-foo'));
  assert.match(JSON.parse(r.stdout).hookSpecificOutput.permissionDecisionReason,
    /only the owner may run feature\.mjs land; ask the owner to run it in their own terminal/);
});

test('U100 --bash-pre records a snapshot when it allows a command in a held checkout', () => {
  const repo = heldRepo('specs/011-foo');
  const r = guard('--bash-pre', bash(repo, 'ls', 'tu-snap'));
  assertAllowed(r);
  const snap = JSON.parse(readFileSync(join(repo.dir, '.git', 'fork-feature', 'snapshots', 's1', 'tu-snap.json'), 'utf8'));
  assert.equal(snap.holder, 'specs/011-foo');
  assert.equal(JSON.parse(snap.featureJson).feature_directory, 'specs/011-foo');
});

const post = (repo, command, toolUseId) => ({ ...bash(repo, command, toolUseId), hook_event_name: 'PostToolUse' });
const activeFile = repo => join(repo.dir, '.specify', 'feature.json');

test('U101 --bash-post restores a feature.json changed while held, and returns a message', () => {
  const repo = heldRepo('specs/011-foo');
  const before = readFileSync(activeFile(repo), 'utf8');
  guard('--bash-pre', bash(repo, './switch.sh', 'tu-4'));
  writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: 'specs/009-f9' }) });
  const r = guard('--bash-post', post(repo, './switch.sh', 'tu-4'));
  assert.equal(readFileSync(activeFile(repo), 'utf8'), before);
  assert.match(JSON.parse(r.stdout).reason, /changed the active feature of a checkout held by 011-foo; it was restored/);
});

test('U102 --bash-post restores a feature.json removed while held', () => {
  const repo = heldRepo('specs/011-foo');
  const before = readFileSync(activeFile(repo), 'utf8');
  guard('--bash-pre', bash(repo, 'rm -rf .specify', 'tu-5'));
  rmSync(join(repo.dir, '.specify'), { recursive: true });
  guard('--bash-post', post(repo, 'rm -rf .specify', 'tu-5'));
  assert.equal(readFileSync(activeFile(repo), 'utf8'), before);
});

// Re-audit T139 Finding 11: "added" (contracts/guard.md:34). Held by env, so no feature.json existed before.
test('U257 --bash-post removes a feature.json a command created in a session held through SPECIFY_FEATURE_DIRECTORY', () => {
  const repo = heldRepo(null);
  const env = { SPECIFY_FEATURE_DIRECTORY: 'specs/011-foo' };
  guard('--bash-pre', bash(repo, './switch.sh', 'tu-env'), env);
  writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: 'specs/009-f9' }) });
  const r = guard('--bash-post', post(repo, './switch.sh', 'tu-env'), env);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!existsSync(activeFile(repo)), 'the added feature.json is removed');
  assert.equal(JSON.parse(r.stdout).decision, 'block');
  assert.match(JSON.parse(r.stdout).reason, /^the command changed the active feature of a checkout held by 011-foo; it was restored\./);
});

test('U103 --bash-post leaves a change alone when the checkout was unheld before the command', () => {
  const repo = heldRepo(null);
  guard('--bash-pre', bash(repo, 'echo', 'tu-6'));
  writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: 'specs/011-foo' }) });
  const r = guard('--bash-post', post(repo, 'echo', 'tu-6'));
  // Silent and clean, not merely silent: a crash also leaves stdout empty (re-audit Finding 1).
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stderr, '');
  assert.equal(r.stdout, '');
  assert.equal(JSON.parse(readFileSync(activeFile(repo), 'utf8')).feature_directory, 'specs/011-foo');
});

test('U104 --bash-post with no snapshot returns a message saying it could not check', () => {
  const repo = heldRepo('specs/011-foo');
  const r = guard('--bash-post', post(repo, 'ls', 'tu-never-pre'));
  assert.match(JSON.parse(r.stdout).hookSpecificOutput.additionalContext, /feature-guard could not check whether this command changed the active feature/);
});

test('U105 --staged in a held checkout refuses a commit touching another feature spec folder, naming --no-verify', () => {
  const repo = heldRepo('specs/011-foo');
  writeFiles(repo, { 'specs/009-f9/tasks.md': '- [X] T001\n' });
  git(repo, ['add', 'specs/009-f9/tasks.md']);
  const r = staged(repo);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /feature-guard: commit refused/);
  assert.match(r.stderr, /specs\/009-f9\/tasks\.md: .*held by 011-foo/);
  assert.match(r.stderr, /git commit --no-verify/);
});

test('U106 --staged in an unheld checkout does not refuse', () => {
  const repo = heldRepo(null);
  writeFiles(repo, { 'specs/009-f9/tasks.md': '- [X] T001\n' });
  git(repo, ['add', 'specs/009-f9/tasks.md']);
  assert.equal(staged(repo).status, 0);
});

const state = repo => join(repo.dir, '.git', 'fork-feature');

test('U107 --staged with a valid grant allows a commit whose staged paths are all in the grant', () => {
  const repo = heldRepo('specs/009-f9');
  writeFiles(repo, { 'specs/012-new/reservation.json': '{}\n' });
  git(repo, ['add', 'specs/012-new/reservation.json']);
  const nonce = createGrant(state(repo), { checkout: repo.dir, paths: ['specs/012-new/reservation.json'], tool: 'new' });
  const r = staged(repo, { FORK_FEATURE_GRANT: nonce });
  assert.equal(r.status, 0, r.stderr);
});

test('U108 --staged with a valid grant refuses a commit with one staged path outside the grant', () => {
  const repo = heldRepo('specs/009-f9');
  writeFiles(repo, { 'specs/012-new/reservation.json': '{}\n', 'specs/009-f9/notes.md': 'stray\n' });
  git(repo, ['add', 'specs/012-new/reservation.json', 'specs/009-f9/notes.md']);
  const nonce = createGrant(state(repo), { checkout: repo.dir, paths: ['specs/012-new/reservation.json'], tool: 'new' });
  const r = staged(repo, { FORK_FEATURE_GRANT: nonce });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /specs\/009-f9\/notes\.md: not in the grant for this tool commit/);
});

test('U109 --staged refuses a commit with an expired grant', () => {
  const repo = heldRepo('specs/009-f9');
  writeFiles(repo, { 'specs/012-new/reservation.json': '{}\n' });
  git(repo, ['add', 'specs/012-new/reservation.json']);
  const nonce = createGrant(state(repo), { checkout: repo.dir, paths: ['specs/012-new/reservation.json'], tool: 'new', now: Date.now() - 2 * GRANT_TTL_MS });
  const r = staged(repo, { FORK_FEATURE_GRANT: nonce });
  assert.equal(r.status, 1);
  // The expired grant is ignored, so the normal rules refuse the path (not a guard failure, U111).
  assert.match(r.stderr, /^feature-guard: commit refused \(spec 010, parallel sessions\)$/m);
  assert.match(r.stderr, /^  specs\/012-new\/reservation\.json: specs\/012-new belongs to feature 012-new; this session is held by 009-f9; /m);
});

/** Point the repo's hooks at a pre-commit that runs only the feature guard (the real chaining is U112). */
function installFeatureHook(repo) {
  const hooks = join(repo.dir, '.hooks');
  mkdirSync(hooks);
  writeFileSync(join(hooks, 'pre-commit'), `#!/bin/sh\nexec node ${shQuote(GUARD)} --staged\n`);
  chmodSync(join(hooks, 'pre-commit'), 0o755);
  git(repo, ['config', 'core.hooksPath', hooks]);
}

test('U110 --staged reads the staged paths of a git commit --only commit (the temporary index)', () => {
  const repo = heldRepo('specs/009-f9');
  installFeatureHook(repo);
  writeFiles(repo, { 'specs/011-foo/stray.md': 'stray\n', 'specs/009-f9/plan.md': '# plan\n' });
  git(repo, ['add', 'specs/011-foo/stray.md', 'specs/009-f9/plan.md']);
  git(repo, ['commit', '-q', '--only', '-m', 'own plan', '--', 'specs/009-f9/plan.md']);
  assert.equal(git(repo, ['diff-tree', '--no-commit-id', '--name-only', '-r', 'HEAD']), 'specs/009-f9/plan.md');
  // The same hook does refuse an --only commit of the other feature's path (re-audit T094 Finding 11): it ran above.
  const head = git(repo, ['rev-parse', 'HEAD']);
  assert.throws(() => git(repo, ['commit', '-q', '--only', '-m', 'stray', '--', 'specs/011-foo/stray.md']), /specs\/011-foo\/stray\.md: specs\/011-foo belongs to feature 011-foo/);
  assert.equal(git(repo, ['rev-parse', 'HEAD']), head, 'the stray commit was refused');
});

test('U111 --staged refuses the commit when it cannot read git state', () => {
  const outside = realpathSync(mkdtempSync(join(tmpdir(), 'fork-nogit-')));
  const r = guard('--staged', '', {}, outside);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^feature-guard failed: .*; the commit was refused/m);
});

const CI = join(dirname(fileURLToPath(import.meta.url)), '..');
const FORK = join(CI, '..');

/**
 * heldRepo plus `upstream/main` (an upstream-owned docs/guide.md) and a committed copy of this
 * worktree's .fork/ci tools and .fork/githooks, with core.hooksPath pointing at them.
 */
function hookedRepo(held) {
  const repo = heldRepo(null);
  writeFiles(repo, { 'docs/guide.md': '# guide\n' });
  addRemoteRef(repo, 'upstream/main', commit(repo, 'upstream content'));
  for (const sub of ['bin', 'lib']) cpSync(join(CI, sub), join(repo.dir, '.fork/ci', sub), { recursive: true });
  cpSync(join(FORK, 'githooks'), join(repo.dir, '.fork/githooks'), { recursive: true });
  chmodSync(join(repo.dir, '.fork/githooks/pre-commit'), 0o755);
  commit(repo, 'fork tooling');
  git(repo, ['config', 'core.hooksPath', '.fork/githooks']);
  if (held) writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: held }) });
  return repo;
}

/** Try a commit of everything staged; returns { status, stderr }. */
function tryCommit(repo) {
  const r = spawnSync('git', ['commit', '-q', '-m', 'try'], { cwd: repo.dir, encoding: 'utf8',
    env: { ...hookSafeEnv(), ...identityEnv(), GIT_CONFIG_NOSYSTEM: '1', HOME: repo.dir } });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

test('U112 pre-commit runs the Principle V guard before the feature guard', () => {
  const repo = hookedRepo('specs/011-foo');
  writeFiles(repo, { 'docs/guide.md': '# changed on main\n', 'specs/009-f9/tasks.md': 'cross\n' });
  git(repo, ['add', 'docs/guide.md', 'specs/009-f9/tasks.md']);
  const r = tryCommit(repo);
  assert.equal(r.status, 1);
  const pv = r.stderr.indexOf('principle-v-guard: commit refused');
  const fg = r.stderr.indexOf('feature-guard: commit refused');
  assert.ok(pv >= 0 && fg > pv, r.stderr);
});

test('U113 pre-commit fails when the feature guard fails and the Principle V guard passes', () => {
  const repo = hookedRepo('specs/011-foo');
  writeFiles(repo, { 'specs/009-f9/tasks.md': 'cross\n' });
  git(repo, ['add', 'specs/009-f9/tasks.md']);
  const r = tryCommit(repo);
  assert.equal(r.status, 1);
  assert.doesNotMatch(r.stderr, /principle-v-guard: commit refused/);
  assert.match(r.stderr, /feature-guard: commit refused/);
});

// ---- US2 outer loop (A10-A21), through the real guard CLI ----

/** An allowed hook call: exit 0 and nothing on stdout or stderr (re-audit Finding 6: a crash also leaves stdout empty). */
function assertAllowed(r, label = 'expected an allow') {
  assert.equal(r.status, 0, `${label}: exit ${r.status}: ${r.stderr}`);
  assert.equal(r.stderr, '', label);
  assert.equal(r.stdout, '', label);
}

/** The deny reason of a --hook call; a wrong allow fails as "expected a deny", not as a JSON SyntaxError (Finding 15). */
const reasonOf = r => {
  assert.notEqual(r.stdout, '', `expected a deny, got an allow (exit ${r.status}): ${r.stderr}`);
  const out = JSON.parse(r.stdout).hookSpecificOutput;
  assert.equal(out.permissionDecision, 'deny');
  return out.permissionDecisionReason;
};

test('A10 in a checkout held by X, the file hook denies starting feature Y, naming X and the bootstrap command', () => {
  const r = guard('--hook', write(heldRepo('specs/011-foo'), 'specs/012-new-thing/spec.md'));
  assert.match(reasonOf(r), /held by 011-foo; run feature\.mjs new <name> --lane/);
});

test('A11 in a checkout held by X, the file hook allows rewriting the active feature to X', () => {
  const repo = heldRepo('specs/011-foo');
  const r = guard('--hook', write(repo, '.specify/feature.json', JSON.stringify({ feature_directory: 'specs/011-foo' })));
  assertAllowed(r);
});

test('A12 in a checkout held by X, the file hook denies a write to another feature folder, naming it', () => {
  const r = guard('--hook', write(heldRepo('specs/011-foo'), 'specs/009-f9/spec.md'));
  assert.match(reasonOf(r), /specs\/009-f9 belongs to feature 009-f9/);
});

test('A13 in a checkout with no active feature, the file hook allows writes into any spec folder', () => {
  const repo = heldRepo(null);
  for (const rel of ['specs/009-f9/tasks.md', 'specs/011-foo/tasks.md']) assertAllowed(guard('--hook', write(repo, rel)), rel);
});

test('A15 when the guard cannot read its input, the file hook denies with feature-guard failed:', () => {
  assert.match(reasonOf(guard('--hook', 'not json')), /^feature-guard failed:/);
});

test('A42 when the guard cannot read the checkout\'s state, the commit hook refuses the commit with feature-guard failed:', () => {
  const repo = heldRepo(null);
  writeFiles(repo, { '.specify/feature.json': '{broken' });
  writeFiles(repo, { 'specs/009-f9/x.md': 'x\n' });
  git(repo, ['add', 'specs/009-f9/x.md']);
  const c = staged(repo);
  assert.equal(c.status, 1);
  assert.match(c.stderr, /^feature-guard failed: .*feature\.json is not valid/m);
});

test('A16 in the fork-main checkout held by 009 with Status Draft, starting a new feature is denied until 009 is released', () => {
  const repo = heldRepo('specs/009-f9');
  writeFiles(repo, { 'specs/009-f9/spec.md': '# f9\n\n**Status**: Draft\n' });
  assert.match(reasonOf(guard('--hook', write(repo, 'specs/012-new/spec.md'))), /held by 009-f9/);
  writeFiles(repo, { '.specify/feature.json': null });
  assertAllowed(guard('--hook', write(repo, 'specs/012-new/spec.md')));
});

test('A17 held by 009, switching the active feature to 007 is denied with release-then-set, and allowed after a release', () => {
  const repo = heldRepo('specs/009-f9');
  const to007 = write(repo, '.specify/feature.json', JSON.stringify({ feature_directory: 'specs/007-f7' }));
  assert.match(reasonOf(guard('--hook', to007)), /ask the owner to release 009-f9, then run feature\.mjs set 007-f7/);
  writeFiles(repo, { '.specify/feature.json': null });
  assertAllowed(guard('--hook', to007));
});

test('A18 the shell pre-hook denies release, land and abandon from an agent in every checkout', () => {
  for (const held of [null, 'specs/011-foo']) {
    const repo = heldRepo(held);
    for (const sub of ['release', 'land 011-foo', 'abandon 011-foo']) {
      assert.match(reasonOf(guard('--bash-pre', bash(repo, `node .fork/ci/bin/feature.mjs ${sub}`))), /only the owner may run/, `${held} ${sub}`);
    }
  }
});

test('A19 held by 011, the shell pre-hook denies a direct write of feature.json', () => {
  const repo = heldRepo('specs/011-foo');
  assert.match(reasonOf(guard('--bash-pre', bash(repo, `echo '{}' > .specify/feature.json`, 'tu-a19'))), /held by 011-foo/);
});

// Re-audit T139 Finding 12: the negative control for A19. The rule is for held checkouts only (contracts/guard.md:29).
test('U258 in an unheld checkout, the shell pre-hook allows a direct write of feature.json', () => {
  const repo = heldRepo(null);
  assertAllowed(guard('--bash-pre', bash(repo, `echo '{}' > .specify/feature.json`, 'tu-u258')), 'an unheld checkout may set its feature');
});

test('A43 held by 011, the shell post-hook restores an indirect change of feature.json and says so', () => {
  const repo = heldRepo('specs/011-foo');
  const before = readFileSync(activeFile(repo), 'utf8');
  guard('--bash-pre', bash(repo, './switch.sh', 'tu-a19b'));
  writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: 'specs/009-f9' }) });
  const r = guard('--bash-post', post(repo, './switch.sh', 'tu-a19b'));
  assert.equal(readFileSync(activeFile(repo), 'utf8'), before, 'feature.json restored');
  assert.match(JSON.parse(r.stdout).reason, /it was restored/);
});

test('A20 for sessions held through SPECIFY_FEATURE_DIRECTORY 011 and 012 in one checkout, a write to specs/012 is denied for 011 and allowed for 012', () => {
  const repo = heldRepo(null);
  writeFiles(repo, { 'specs/012-bar/spec.md': '# bar\n' });
  const target = write(repo, 'specs/012-bar/plan.md');
  assert.match(reasonOf(guard('--hook', target, { SPECIFY_FEATURE_DIRECTORY: 'specs/011-foo' })), /belongs to feature 012-bar/);
  assertAllowed(guard('--hook', target, { SPECIFY_FEATURE_DIRECTORY: 'specs/012-bar' }));
});

test('U205 pre-commit skips, with a one-line note, a checkout that has no .fork/ci (an upstream-cut code worktree)', () => {
  const code = makeRepo();
  code.dir = realpathSync(code.dir);
  writeFiles(code, { 'recipes/x/README.md': '# upstream code\n' });
  git(code, ['add', 'recipes/x/README.md']);
  git(code, ['config', 'core.hooksPath', join(FORK, 'githooks')]); // absolute, as the clone had it
  const r = tryCommit(code);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout + r.stderr, /fork guards: no \.fork\/ci in this checkout \(not a fork checkout\), skipped/);
});

test('U218 --bash-pre fails closed: on input it cannot read it denies the command with feature-guard failed: and how to run it by hand', () => {
  const r = guard('--bash-pre', '{not json');
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout).hookSpecificOutput;
  assert.equal(out.permissionDecision, 'deny');
  assert.match(out.permissionDecisionReason, /^feature-guard failed: .*The command was refused; fix the guard or run it by hand: node \.fork\/ci\/bin\/feature-guard\.mjs --bash-pre/);
});

test('U219 --bash-post fails closed: on input it cannot read it returns a block reason saying it could not check', () => {
  const r = guard('--bash-post', '{not json');
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.equal(out.decision, 'block');
  assert.match(out.reason, /^feature-guard failed: .*could not check whether the command changed the active feature; run node \.fork\/ci\/bin\/feature\.mjs where, and fix the guard or run it by hand: node \.fork\/ci\/bin\/feature-guard\.mjs --bash-post/);
});

test('U227 --bash-pre fails closed on an unreadable feature.json: any command is denied with feature-guard failed:', () => {
  // Re-audit T107 Finding 5: fail closed beyond unparseable stdin.
  const repo = heldRepo('specs/011-foo');
  writeFileSync(activeFile(repo), '{broken');
  const r = guard('--bash-pre', bash(repo, 'ls', 'tu-broken'));
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout || '{}').hookSpecificOutput;
  assert.equal(out?.permissionDecision, 'deny', 'a command in a checkout with an unreadable feature.json is denied');
  assert.match(out.permissionDecisionReason, /^feature-guard failed: \.specify\/feature\.json is not valid JSON: .*The command was refused; fix the guard or run it by hand: node \.fork\/ci\/bin\/feature-guard\.mjs --bash-pre/);
});

test('U228 --bash-post restores and blocks when a command leaves the feature.json of a held checkout unreadable', () => {
  const repo = heldRepo('specs/011-foo');
  const before = readFileSync(activeFile(repo), 'utf8');
  // A command whose text does not show the write (the case --bash-post exists for, like U102).
  assert.equal(guard('--bash-pre', bash(repo, 'node ./tool.mjs', 'tu-corrupt')).stdout, '', 'the pre-hook took its snapshot');
  writeFileSync(activeFile(repo), '{broken');
  const r = guard('--bash-post', post(repo, 'node ./tool.mjs', 'tu-corrupt'));
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout || '{}').decision, 'block', 'the post-hook blocks');
  assert.equal(readFileSync(activeFile(repo), 'utf8'), before, 'feature.json is restored');
});

test('U222 --bash-pre removes snapshots older than 24 hours and keeps younger ones (data-model Shell snapshot)', () => {
  const repo = heldRepo('specs/011-foo');
  const HOUR = 60 * 60_000;
  const old = { sessionId: 's-old', toolUseId: 'tu-old', checkout: repo.dir, holder: 'specs/011-foo', featureJson: null, now: Date.now() - 25 * HOUR };
  const young = { ...old, sessionId: 's-young', toolUseId: 'tu-young', now: Date.now() - 23 * HOUR };
  writeSnapshot(state(repo), old);
  writeSnapshot(state(repo), young);
  assertAllowed(guard('--bash-pre', bash(repo, 'ls', 'tu-now')));
  const snapshots = join(state(repo), 'snapshots');
  assert.ok(!existsSync(join(snapshots, 's-old', 'tu-old.json')), 'the 25 h old snapshot is removed');
  assert.ok(existsSync(join(snapshots, 's-young', 'tu-young.json')), 'the 23 h old snapshot is kept');
  assert.ok(existsSync(join(snapshots, 's1', 'tu-now.json')), "this call's own snapshot is written");
});

/** Run the guard asynchronously, so several can run at once. */
function guardAsync(mode, input) {
  return new Promise(resolve => {
    const child = spawn('node', [GUARD, mode], { env: hookSafeEnv() });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', d => (stdout += d));
    child.stderr.on('data', d => (stderr += d));
    child.on('close', status => resolve({ status, stdout, stderr }));
    child.stdin.end(JSON.stringify(input));
  });
}

test('U231 several --bash-pre processes at once over old snapshots all allow', async () => {
  // Re-audit T107 Finding 6: parallel sessions prune the same old snapshots; none of them may be refused for it.
  const repo = heldRepo('specs/011-foo');
  const old = Date.now() - 25 * 60 * 60_000;
  for (let s = 0; s < 200; s++) {
    for (let k = 0; k < 10; k++) writeSnapshot(state(repo), { sessionId: `old-${s}`, toolUseId: `tu-${k}`, checkout: repo.dir, holder: 'specs/011-foo', featureJson: null, now: old });
  }
  const runs = await Promise.all(Array.from({ length: 6 }, (_, n) => guardAsync('--bash-pre', { ...bash(repo, 'ls', `tu-par-${n}`), session_id: `par-${n}` })));
  runs.forEach((r, n) => assertAllowed(r, `parallel --bash-pre ${n}`));
  for (let n = 0; n < 6; n++) assert.ok(existsSync(join(state(repo), 'snapshots', `par-${n}`, `tu-par-${n}.json`)), `parallel --bash-pre ${n} wrote its snapshot`);
  const left = readdirSync(join(state(repo), 'snapshots')).filter(d => d.startsWith('old-')).flatMap(d => readdirSync(join(state(repo), 'snapshots', d)));
  assert.deepEqual(left, [], 'every old snapshot is removed');
});

// Re-audit T125 Finding 8: snapshots in a checkout that holds no feature must not pile up until pruning.
test('U244 --bash-post in an unheld checkout deletes its snapshot too', () => {
  const repo = heldRepo(null);
  const snap = join(state(repo), 'snapshots', 's1', 'tu-free.json');
  guard('--bash-pre', bash(repo, 'ls', 'tu-free'));
  assert.ok(existsSync(snap), 'the pre-hook wrote a snapshot in an unheld checkout');
  assert.equal(guard('--bash-post', post(repo, 'ls', 'tu-free')).stdout, '', 'nothing to check');
  assert.ok(!existsSync(snap), 'the snapshot is deleted');
});

const snapshotFile = (repo, id) => join(state(repo), 'snapshots', 's1', `${id}.json`);

test('U232 --bash-post deletes the snapshot of its tool call once it has checked', () => {
  // Re-audit T107 Finding 6, data-model Shell snapshot: read and deleted by --bash-post.
  const repo = heldRepo('specs/011-foo');
  const snap = id => snapshotFile(repo, id);
  guard('--bash-pre', bash(repo, 'ls', 'tu-same'));
  assert.ok(existsSync(snap('tu-same')), 'the pre-hook wrote a snapshot');
  assert.equal(guard('--bash-post', post(repo, 'ls', 'tu-same')).stdout, '', 'nothing changed');
  assert.ok(!existsSync(snap('tu-same')), 'deleted after an unchanged command');
  guard('--bash-pre', bash(repo, './switch.sh', 'tu-changed'));
  writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: 'specs/009-f9' }) });
  assert.equal(JSON.parse(guard('--bash-post', post(repo, './switch.sh', 'tu-changed')).stdout).decision, 'block');
  assert.ok(!existsSync(snap('tu-changed')), 'deleted after a restore');
});

// Re-audit T125 Finding 2 and T139 Finding 14: Claude Code runs Bash calls in parallel within one session.
test('U259 --bash-post keeps the snapshot of a parallel Bash call in the same session', () => {
  const repo = heldRepo('specs/011-foo');
  guard('--bash-pre', bash(repo, 'sleep 5', 'tu-other'));
  guard('--bash-pre', bash(repo, 'ls', 'tu-same'));
  assert.equal(guard('--bash-post', post(repo, 'ls', 'tu-same')).stdout, '', 'nothing changed');
  assert.ok(existsSync(snapshotFile(repo, 'tu-other')), 'the still-running call keeps its snapshot');
});

test('U260 a parallel Bash call checks its --bash-post against its own snapshot, not the newest in the session', () => {
  const repo = heldRepo('specs/011-foo');
  const before = readFileSync(activeFile(repo), 'utf8');
  guard('--bash-pre', bash(repo, './switch.sh', 'tu-other'));
  // While tu-other runs, feature.json changes, so the session's next snapshot (tu-same) holds different bytes.
  writeFiles(repo, { '.specify/feature.json': `${JSON.stringify({ feature_directory: 'specs/011-foo' }, null, 2)}\n` });
  guard('--bash-pre', bash(repo, 'ls', 'tu-same'));
  const r = guard('--bash-post', post(repo, './switch.sh', 'tu-other'));
  assert.equal(JSON.parse(r.stdout).decision, 'block', 'tu-other compares with its own snapshot, from before the change');
  assert.equal(readFileSync(activeFile(repo), 'utf8'), before, 'restored to the bytes tu-other saw');
  assert.ok(existsSync(snapshotFile(repo, 'tu-same')), 'tu-same, still running, keeps its snapshot');
});

// Spec 013 (guard cwd fixes). Test ids S013-A<n> = specs/013-guard-cwd-fixes/tdd/test-list.md A<n>.

/** A checkout held by 011-foo (X) plus a worktree of the same clone held by 009-f9 (Y), as dogfood step 4 had them. */
function twoHeldCheckouts() {
  const x = heldRepo('specs/011-foo');
  const y = worktreeAdd(x, join(realpathSync(mkdtempSync(join(tmpdir(), 's013-'))), 'spec-009'), 'fork/spec-009');
  writeFiles(y, { '.specify/feature.json': JSON.stringify({ feature_directory: 'specs/009-f9' }) });
  return { x, y };
}

test('S013-A1 a command that cds from a checkout held by X into a worktree held by Y leaves both active features alone and says nothing', () => {
  const { x, y } = twoHeldCheckouts();
  const xBefore = readFileSync(activeFile(x), 'utf8');
  const yBefore = readFileSync(activeFile(y), 'utf8');
  const command = `cd ${shQuote(y.dir)}; git status`;
  guard('--bash-pre', bash(x, command, 'tu-cd'));
  const r = guard('--bash-post', post(y, command, 'tu-cd')); // the harness reports the cwd after the command
  assert.equal(r.status, 0, r.stderr);
  assert.equal(readFileSync(activeFile(y), 'utf8'), yBefore, 'FR-002: Y keeps its own active feature');
  assert.equal(readFileSync(activeFile(x), 'utf8'), xBefore, 'FR-002: X is unchanged');
  assert.equal(r.stdout, '', 'FR-002: no restored message');
});

test('S013-A2 a command that changes X then cds into a worktree held by Y restores X, leaves Y alone, and names X', () => {
  const { x, y } = twoHeldCheckouts();
  const xBefore = readFileSync(activeFile(x), 'utf8');
  const yBefore = readFileSync(activeFile(y), 'utf8');
  const command = `./switch.sh; cd ${shQuote(y.dir)}`;
  guard('--bash-pre', bash(x, command, 'tu-cd-switch'));
  writeFiles(x, { '.specify/feature.json': JSON.stringify({ feature_directory: 'specs/009-f9' }) });
  const r = guard('--bash-post', post(y, command, 'tu-cd-switch'));
  assert.equal(r.status, 0, r.stderr);
  assert.equal(readFileSync(activeFile(x), 'utf8'), xBefore, 'FR-001: the snapshotted checkout X is restored');
  assert.equal(readFileSync(activeFile(y), 'utf8'), yBefore, 'FR-001: Y, where the command ended, is untouched');
  assert.match(JSON.parse(r.stdout).reason, /^the command changed the active feature of a checkout held by 011-foo; it was restored\./);
});

test('S013-A4 a command that removes the held worktree it ran in does not have that worktree recreated, and says nothing', () => {
  const { x, y } = twoHeldCheckouts();
  const command = `git worktree remove --force ${shQuote(y.dir)}`;
  guard('--bash-pre', bash(y, command, 'tu-rm-wt'));
  git(x, ['worktree', 'remove', '--force', y.dir]);
  const r = guard('--bash-post', post(x, command, 'tu-rm-wt'));
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!existsSync(y.dir), 'FR-003: the removed worktree is not recreated');
  assert.equal(r.stdout, '', 'FR-003: no restore is reported');
});

/** Dogfood step 6: a held worktree that land removed while a session's cwd was still inside it. */
function removedCwd() {
  const { x, y } = twoHeldCheckouts();
  git(x, ['worktree', 'remove', '--force', y.dir]);
  return { x, gone: y };
}

const additionalContextOf = (r, event) => {
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout).hookSpecificOutput;
  assert.equal(out.hookEventName, event);
  assert.equal(out.permissionDecision, undefined, 'not a deny');
  return out.additionalContext;
};

test('S013-A5 --bash-pre in a cwd that no longer exists allows the command with a warning naming it and writes no snapshot', () => {
  const { x, gone } = removedCwd();
  const r = guard('--bash-pre', bash(gone, 'git status', 'tu-gone'));
  const note = additionalContextOf(r, 'PreToolUse');
  assert.ok(note.includes(gone.dir), `FR-004: names the missing directory: ${note}`);
  assert.match(note, /no longer exists.*the active feature was not checked/, 'FR-004');
  assert.ok(!existsSync(snapshotFile(x, 'tu-gone')), 'FR-004: no snapshot written');
});

test('S013-A6 --bash-pre in a cwd that no longer exists still refuses an owner-only subcommand', () => {
  const { gone } = removedCwd();
  assert.match(reasonOf(guard('--bash-pre', bash(gone, 'node .fork/ci/bin/feature.mjs land 011-foo', 'tu-gone-owner'))),
    /^only the owner may run feature\.mjs land; ask the owner to run it in their own terminal$/, 'FR-004: the owner-only check still applies');
});

test('S013-A7 --bash-post in a cwd that no longer exists returns a warning naming it, not a feature-guard failed block', () => {
  const { gone } = removedCwd();
  const r = guard('--bash-post', post(gone, 'git status', 'tu-gone-post'));
  assert.equal(JSON.parse(r.stdout).decision, undefined, 'FR-005: no block');
  const note = additionalContextOf(r, 'PostToolUse');
  assert.ok(note.includes(gone.dir), `FR-005: names the missing directory: ${note}`);
  assert.match(note, /no longer exists.*the active feature was not checked/, 'FR-005');
});

test('S013-A8 --bash-pre still fails closed when cwd is absent, relative, or an existing directory outside any checkout', () => {
  const x = heldRepo('specs/011-foo');
  const notACheckout = realpathSync(mkdtempSync(join(tmpdir(), 's013-plain-')));
  const cases = {
    'absent cwd': (({ cwd, ...rest }) => rest)(bash(x, 'git status', 'tu-a8-absent')),
    'relative cwd': { ...bash(x, 'git status', 'tu-a8-relative'), cwd: 's013-no-such-dir' },
    'not a checkout': { ...bash(x, 'git status', 'tu-a8-plain'), cwd: notACheckout },
  };
  for (const [label, input] of Object.entries(cases)) {
    assert.match(reasonOf(guard('--bash-pre', input)), /^feature-guard failed: .*The command was refused/s, `FR-006: ${label}`); // s: git's stderr in the reason spans lines
  }
});

// Audit T013 (Finding 1, mutant M10): the post-check's removed-cwd branch is as narrow as the pre-check's.
test('S013-A9 --bash-post still blocks with feature-guard failed when cwd is absent or relative', () => {
  const x = heldRepo('specs/011-foo');
  const cases = {
    'absent cwd': (({ cwd, ...rest }) => rest)(post(x, 'git status', 'tu-a9-absent')),
    'relative cwd': { ...post(x, 'git status', 'tu-a9-relative'), cwd: 's013-no-such-dir' },
  };
  for (const [label, input] of Object.entries(cases)) {
    const r = guard('--bash-post', input);
    assert.equal(r.status, 0, r.stderr);
    const out = JSON.parse(r.stdout);
    assert.equal(out.decision, 'block', `FR-005: ${label} is not a removed cwd`);
    assert.match(out.reason, /^feature-guard failed: .*could not check whether the command changed the active feature/s, `FR-005: ${label}`);
  }
});

// ---- Spec 016: refusals for a landed spec (contracts/guard-landed.md) ----

const LANDED = 'Landed 2026-11-24 via abc1234';
const LANDED_BY_PR = 'Landed 2026-11-24 via fork PR #9';
const CLOSING_LINE = /^Bypass deliberately with git commit --no-verify\.$/m;

/** Commit specs/<id>/spec.md with this Status line (null: a spec without one) in the checkout. */
function commitStatus(repo, id, status) {
  writeFiles(repo, { [`specs/${id}/spec.md`]: status === null ? `# ${id}\n` : `# ${id}\n\n**Status**: ${status}\n` });
  commit(repo, `${id}: ${status}`);
}

/** A checkout on main held by 011-foo, with these Statuses ({ id: status }) committed. */
function repoWithStatuses(statuses) {
  const repo = heldRepo('specs/011-foo');
  for (const [id, status] of Object.entries(statuses)) commitStatus(repo, id, status);
  return repo;
}

/** Stage a tasks.md change in each spec folder. */
function stageTasks(repo, ...ids) {
  for (const id of ids) {
    writeFiles(repo, { [`specs/${id}/tasks.md`]: '- [X] T001\n' });
    git(repo, ['add', `specs/${id}/tasks.md`]);
  }
}

/** Stage a tasks.md change in each spec folder and run the commit guard. */
function stageBookkeeping(repo, ...ids) {
  stageTasks(repo, ...ids);
  return staged(repo);
}

/** The commit was refused, and the line for specs/<id>/tasks.md gives exactly `reason`. */
function assertRefusedWith(r, id, reason, label = id) {
  assert.equal(r.status, 1, `${label}: ${r.stderr}`);
  const prefix = `  specs/${id}/tasks.md: `;
  assert.equal(r.stderr.split('\n').find(l => l.startsWith(prefix)), prefix + reason, `${label}: ${r.stderr}`);
}

/** A linked worktree on `branch` cut from main now, held by `held` (a specs/ dir) or by nothing. */
function linkedWorktree(repo, branchName, held = null) {
  const wt = worktreeAdd(repo, join(realpathSync(mkdtempSync(join(tmpdir(), 's016-wt-'))), 'wt'), branchName, 'main');
  if (held) writeFiles(wt, { '.specify/feature.json': JSON.stringify({ feature_directory: held }) });
  return wt;
}

test('S016-A1 a commit to a spec landed via a sha is refused with the two routes, not its own worktree', () => {
  const r = stageBookkeeping(repoWithStatuses({ '009-f9': LANDED }), '009-f9');
  assertRefusedWith(r, '009-f9', landedReason('009-f9', '011-foo'));
  assert.doesNotMatch(r.stderr, /from its own worktree/);
});

test('S016-A2 a commit to a spec landed via a fork PR is refused with the two routes', () => {
  const r = stageBookkeeping(repoWithStatuses({ '009-f9': LANDED_BY_PR }), '009-f9');
  assertRefusedWith(r, '009-f9', landedReason('009-f9', '011-foo'));
});

/**
 * hookedRepo with 012-bar landed on main, then held by 011-foo, and a refused bookkeeping commit to 012-bar staged.
 * 012-bar, not 009-f9: hookedRepo's upstream/main has 009-f9, and real specs exist only on the fork.
 */
function refusedBookkeeping() {
  const repo = hookedRepo(null);
  commitStatus(repo, '012-bar', LANDED);
  writeFiles(repo, { '.specify/feature.json': JSON.stringify({ feature_directory: 'specs/011-foo' }), 'specs/012-bar/tasks.md': '- [X] T001\n' });
  git(repo, ['add', 'specs/012-bar/tasks.md']);
  assert.equal(tryCommit(repo).status, 1, 'precondition: the held checkout refuses the commit');
  return repo;
}

const committedPaths = repo => git(repo, ['diff-tree', '--no-commit-id', '--name-only', '-r', 'HEAD']);

test('S016-A3 route 1: release, set the landed spec, commit, switch back commits without a bypass', () => {
  const repo = refusedBookkeeping();
  const owner = (...args) => {
    const r = spawnSync('node', ['.fork/ci/bin/feature.mjs', ...args], { cwd: repo.dir, encoding: 'utf8', env: hookSafeEnv() });
    assert.equal(r.status, 0, `${args.join(' ')}: ${r.stderr}`);
  };
  owner('release');
  owner('set', '012-bar');
  const c = tryCommit(repo);
  assert.equal(c.status, 0, c.stderr);
  owner('release');
  owner('set', '011-foo');
  assert.equal(committedPaths(repo), 'specs/012-bar/tasks.md');
  assert.equal(JSON.parse(readFileSync(join(repo.dir, '.specify/feature.json'), 'utf8')).feature_directory, 'specs/011-foo');
});

test('S016-A4 route 2: a worktree that holds no feature, on a fork/ branch, commits without a bypass', () => {
  const repo = refusedBookkeeping();
  const wt = linkedWorktree(repo, 'fork/bar-bookkeeping');
  writeFiles(wt, { 'specs/012-bar/tasks.md': '- [X] T001\n' });
  git(wt, ['add', 'specs/012-bar/tasks.md']);
  const c = tryCommit(wt);
  assert.equal(c.status, 0, c.stderr);
  assert.equal(committedPaths(wt), 'specs/012-bar/tasks.md');
});

test('S016-A5 a commit whose refused paths are all in landed specs does not suggest --no-verify', () => {
  const r = stageBookkeeping(repoWithStatuses({ '009-f9': LANDED, '012-bar': LANDED_BY_PR }), '009-f9', '012-bar');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^feature-guard: commit refused/);
  assert.doesNotMatch(r.stderr, /--no-verify/);
});

test('S016-U6 a spec landed on main counts as landed though the held worktree still has it as Draft', () => {
  const repo = heldRepo(null);
  commitStatus(repo, '009-f9', 'Draft');
  const wt = linkedWorktree(repo, 'fork/spec-011-foo', 'specs/011-foo');
  commitStatus(repo, '009-f9', LANDED);
  assertRefusedWith(stageBookkeeping(wt, '009-f9'), '009-f9', landedReason('009-f9', '011-foo'));
});

test('S016-U7 a spec that only the held checkout calls landed keeps the message for a spec that has not landed', () => {
  const repo = heldRepo(null);
  commitStatus(repo, '009-f9', 'Draft');
  const wt = linkedWorktree(repo, 'fork/spec-011-foo', 'specs/011-foo');
  commitStatus(wt, '009-f9', LANDED);
  assertRefusedWith(stageBookkeeping(wt, '009-f9'), '009-f9', todaysMessage('009-f9', '011-foo'));
});

test('S016-U8 a commit to a Draft, spec-landed or Abandoned spec keeps its message and the --no-verify line', () => {
  for (const status of ['Draft', 'Spec landed — awaiting fork PR', 'Abandoned 2026-12-01']) {
    const r = stageBookkeeping(repoWithStatuses({ '009-f9': status }), '009-f9');
    assert.equal(r.status, 1, status);
    assert.equal(r.stderr, [ // the whole output, word for word (SC-004)
      'feature-guard: commit refused (spec 010, parallel sessions)',
      `  specs/009-f9/tasks.md: ${todaysMessage('009-f9', '011-foo')}`,
      'Bypass deliberately with git commit --no-verify.\n',
    ].join('\n'), status);
  }
});

test('S016-U9 a commit to a spec whose Status cannot be read from main is still refused, with the message for a spec that has not landed', () => {
  const reservedOnly = heldRepo('specs/011-foo');
  writeFiles(reservedOnly, { 'specs/009-f9/spec.md': null, 'specs/009-f9/reservation.json': '{}\n' });
  commit(reservedOnly, 'reserved, no spec.md');
  const cases = {
    'unrecognized Status': repoWithStatuses({ '009-f9': 'Landed, see the PR' }),
    'no Status line': repoWithStatuses({ '009-f9': null }),
    'no spec.md on main': reservedOnly,
  };
  for (const [label, repo] of Object.entries(cases)) {
    const r = stageBookkeeping(repo, '009-f9');
    assertRefusedWith(r, '009-f9', todaysMessage('009-f9', '011-foo'), label);
    assert.match(r.stderr, CLOSING_LINE, label);
  }
});

test('S016-U10 a commit to a landed and a not-landed spec gives each its own message and keeps the --no-verify line', () => {
  const r = stageBookkeeping(repoWithStatuses({ '009-f9': LANDED, '012-bar': 'Draft' }), '009-f9', '012-bar');
  assertRefusedWith(r, '009-f9', landedReason('009-f9', '011-foo'));
  assertRefusedWith(r, '012-bar', todaysMessage('012-bar', '011-foo'));
  assert.match(r.stderr, CLOSING_LINE);
});

test('S016-U11 a path outside a commit grant keeps the --no-verify line even in a landed spec', () => {
  const repo = repoWithStatuses({ '009-f9': LANDED });
  stageTasks(repo, '009-f9');
  const nonce = createGrant(state(repo), { checkout: repo.dir, paths: ['specs/012-new/reservation.json'], tool: 'new' });
  const r = staged(repo, { FORK_FEATURE_GRANT: nonce });
  assertRefusedWith(r, '009-f9', 'not in the grant for this tool commit (new)');
  assert.match(r.stderr, CLOSING_LINE);
});

test('S016-A6 an agent write to a landed spec is denied with the same text the commit guard prints', () => {
  const repo = repoWithStatuses({ '009-f9': LANDED });
  const reason = reasonOf(guard('--hook', write(repo, 'specs/009-f9/tasks.md')));
  assert.equal(reason, landedReason('009-f9', '011-foo'));
  assertRefusedWith(stageBookkeeping(repo, '009-f9'), '009-f9', reason);
});

// US2-AS2 through the real hook. U80 applies the same rule to every refusal decide() gives.
test('S016-A7 the denial of an agent write to a landed spec gives the release to the owner, not the agent', () => {
  const reason = reasonOf(guard('--hook', write(repoWithStatuses({ '009-f9': LANDED }), 'specs/009-f9/tasks.md')));
  assert.match(reason, /\(1\) the owner, in their own terminal, releases 011-foo/);
  assert.doesNotMatch(reason, /feature\.mjs release|\brun release\b/); // as U80 requires of the other refusals
});

test('S016-U12 an agent write to a spec that awaits its fork PR keeps the message for a spec that has not landed', () => {
  const repo = repoWithStatuses({ '009-f9': 'Spec landed — awaiting fork PR' });
  assert.equal(reasonOf(guard('--hook', write(repo, 'specs/009-f9/tasks.md'))), todaysMessage('009-f9', '011-foo'));
});

test('S016-U15 route 2 for an agent: a session in the held checkout may edit a landed spec in a worktree that holds no feature', () => {
  const repo = repoWithStatuses({ '009-f9': LANDED });
  const wt = linkedWorktree(repo, 'fork/f9-bookkeeping');
  assertAllowed(guard('--hook', { ...write(wt, 'specs/009-f9/tasks.md'), cwd: repo.dir }));
});
