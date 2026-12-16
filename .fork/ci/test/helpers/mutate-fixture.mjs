// A git repository with the real .fork/ci tools, one active feature and a small contribution folder,
// for running bin/mutate.mjs end to end (spec 017).
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, lstatSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { commit, git, hookSafeEnv, makeRepo, writeFiles } from './git-fixture.mjs';

const CI_SRC = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const FEATURE = 'specs/001-a';
export const LIST = `${FEATURE}/tdd/mutants.json`;
export const REPORT = `${FEATURE}/tdd/mutation-report.json`;

export const CODE = `export const LIMIT = 5;
export const below = n => n < LIMIT;
export const label = n => \`item \${n}\`;
export const twice = n => n + n;
`;
const testFile = body => `import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport * as m from './m.mjs';\n${body}\n`;
export { testFile };

/** The contribution folder: `below` is pinned by m.test.mjs, `label` only by other.test.mjs, `twice` by nothing. */
export const FILES = {
  '.gitignore': '.specify/feature.json\n.env\nnode_modules/\n',
  'recipes/x/m.mjs': CODE,
  'recipes/x/m.test.mjs': testFile("test('the limit is exclusive', () => { assert.equal(m.below(4), true); assert.equal(m.below(5), false); });"),
  'recipes/x/other.test.mjs': testFile("test('label names the item', () => assert.equal(m.label(1), 'item 1'));"),
};

const M = 'recipes/x/m.mjs';
export const BELOW = [{ file: 'recipes/x/m.test.mjs', name: 'the limit is exclusive' }];
/** Ready-made mutants; spread one to change its id or tests. */
export const CAUGHT = { id: 'CAUGHT', edits: [{ file: M, find: 'n < LIMIT', replace: 'n <= LIMIT' }], tests: BELOW };
export const MISSED = { id: 'MISSED', edits: [{ file: M, find: 'n + n', replace: 'n * 3' }], tests: BELOW };
export const SUITE_ONLY = { id: 'SUITE', edits: [{ file: M, find: 'item ', replace: 'thing ' }], tests: BELOW };
export const NO_TEXT = { id: 'NOTEXT', edits: [{ file: M, find: 'no such text', replace: '' }], tests: BELOW };

export const planText = ({ lane = 'fork feature', worktree = 'none (done in place)', folder = 'recipes/x' } = {}) =>
  `# Plan\n\n**Lane**: ${lane}\n**Contribution folder**: \`${folder}\`\n**Worktree**: ${worktree}\n`;

/** A committed repository; `files` are merged over FILES, `mutants` become the feature's list, `plan` gets the repo's path. */
export function mutateRepo({ files = {}, mutants, plan = () => ({}) } = {}) {
  const repo = makeRepo();
  repo.dir = realpathSync(repo.dir);
  for (const sub of ['bin', 'lib', 'sql']) cpSync(join(CI_SRC, sub), join(repo.dir, '.fork/ci', sub), { recursive: true });
  writeFiles(repo, {
    ...FILES,
    '.specify/feature.json': `${JSON.stringify({ feature_directory: FEATURE })}\n`,
    [`${FEATURE}/plan.md`]: planText(plan(repo.dir)),
    ...files,
  });
  if (mutants) writeFiles(repo, { [LIST]: JSON.stringify({ mutants }, null, 2) });
  commit(repo, 'fixture');
  repo.tmp = realpathSync(mkdtempSync(join(tmpdir(), 'mutate-tmp-')));
  return repo;
}

const invocation = (repo, args, env) => [
  process.execPath, [join(repo.dir, '.fork/ci/bin/mutate.mjs'), ...args],
  { cwd: repo.dir, env: { ...hookSafeEnv(), TMPDIR: repo.tmp, ...env } },
];
const readReport = repo => (existsSync(join(repo.dir, REPORT)) ? JSON.parse(readFileSync(join(repo.dir, REPORT), 'utf8')) : null);

/** Run the repository's own mutate.mjs; `verdicts` maps each id in the report to its verdict. */
export function mutate(repo, args = [], env = {}, { maxMs = 120_000 } = {}) {
  const [cmd, argv, opts] = invocation(repo, args, env);
  const r = spawnSync(cmd, argv, { ...opts, encoding: 'utf8', timeout: maxMs });
  const report = readReport(repo);
  const records = Object.fromEntries((report?.mutants ?? []).map(m => [m.id, m]));
  const verdicts = Object.fromEntries((report?.mutants ?? []).map(m => [m.id, m.verdict]));
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, report, records, verdicts, all: `${r.stdout}${r.stderr}` };
}

/** Start mutate.mjs without waiting; `done` resolves to { code, all }. */
export function startMutate(repo, args = [], env = {}) {
  const [cmd, argv, opts] = invocation(repo, args, env);
  const child = spawn(cmd, argv, { ...opts, stdio: ['ignore', 'pipe', 'pipe'] });
  let all = '';
  child.stdout.on('data', d => { all += d; });
  child.stderr.on('data', d => { all += d; });
  return { child, done: new Promise(res => child.on('close', code => res({ code, all }))) };
}

/** Every file (ignored ones too, never .git) by content, and what git records about the repository. */
export function repoState(repo, { except = [] } = {}) {
  const files = {};
  const walk = rel => {
    for (const name of readdirSync(join(repo.dir, rel)).sort()) {
      const r = rel ? `${rel}/${name}` : name;
      if (r === '.git' || except.includes(r)) continue;
      const st = lstatSync(join(repo.dir, r));
      if (st.isDirectory()) walk(r);
      else files[r] = st.isSymbolicLink() ? `-> ${readlinkSync(join(repo.dir, r))}` : `${st.mode} ${createHash('sha1').update(readFileSync(join(repo.dir, r))).digest('hex')}`;
    }
  };
  walk('');
  const ask = (...args) => git(repo, args);
  return {
    files, refs: ask('for-each-ref'), head: ask('rev-parse', 'HEAD'), branch: ask('symbolic-ref', 'HEAD'),
    stash: ask('stash', 'list'), worktrees: ask('worktree', 'list', '--porcelain'), config: ask('config', '--local', '--list'),
  };
}

/** True while a process with this id exists. */
export function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/** Wait until `check()` is truthy and return it; throws after `ms`. */
export async function until(check, what, ms = 30_000) {
  const end = Date.now() + ms;
  for (;;) {
    const v = check();
    if (v) return v;
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await new Promise(r => setTimeout(r, 25));
  }
}

/**
 * A folder with a `git` that runs `script` (sh, with the arguments in "$*") before the real one, for PATH.
 * `exit` in the script replaces the real command.
 */
export function gitShim(script) {
  const dir = mkdtempSync(join(tmpdir(), 'git-shim-'));
  const real = spawnSync('which', ['git'], { encoding: 'utf8' }).stdout.trim();
  writeFileSync(join(dir, 'git'), `#!/bin/sh\n${script}\nexec ${real} "$@"\n`, { mode: 0o755 });
  return dir;
}

/** Run `body` with these environment variables set, then put the old ones back. */
export function withEnv(vars, body) {
  const old = Object.fromEntries(Object.keys(vars).map(k => [k, process.env[k]]));
  Object.assign(process.env, vars);
  try {
    return body();
  } finally {
    for (const [k, v] of Object.entries(old)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

/** Interrupt a run while its mutated test hangs; returns what the signal tests check. */
export async function interrupted(signal) {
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
