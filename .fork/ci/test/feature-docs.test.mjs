// Spec 010 docs and wiring: the files agents read and the config that wires the tools.
import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FEATURE_COMMANDS } from '../lib/args.mjs';
import { decide } from '../lib/feature-guard.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const read = (...p) => readFileSync(join(ROOT, ...p), 'utf8');

/** Step 3 of the fork-owned specify skill, whitespace collapsed. */
function specifyStep3() {
  const text = read('.claude', 'skills', 'speckit-specify', 'SKILL.md');
  const start = text.indexOf('3. **Create the spec feature directory**');
  const end = text.indexOf('\n4. ', start);
  assert.ok(start >= 0 && end > start, 'step 3 not found in the specify skill');
  return text.slice(start, end).replace(/\s+/g, ' ');
}

test('A5 the specify skill writes into a reserved, still-empty active feature folder instead of taking a new number', () => {
  const step = specifyStep3();
  assert.match(step, /holds only `reservation\.json`/);
  assert.match(step, /use (it|that folder) as `SPECIFY_FEATURE_DIRECTORY`/);
  assert.match(step, /do not take a new number/i);
});

test('U182 for a PR-lane reservation, the specify skill fills Feature Branch with the record codeBranch', () => {
  assert.match(specifyStep3(), /`\*\*Feature Branch\*\*`[^.]*`codeBranch`/);
});

/** The steps of one job in .github/workflows/fork-ci.yml, as raw text blocks starting at `- name:` or `- uses:`. */
function jobSteps(job) {
  const text = read('.github', 'workflows', 'fork-ci.yml');
  const start = text.indexOf(`\n  ${job}:\n`);
  assert.ok(start >= 0, `job ${job} not found`);
  const rest = text.slice(start + 1);
  const end = rest.search(/\n {2}[a-z][\w-]*:\n/);
  const body = end < 0 ? rest : rest.slice(0, end);
  return body.split(/\n(?= {6}- )/).slice(1);
}

test('U194 the fork-ci self-test job runs feature.mjs check-status in an always-on Spec Status check step', () => {
  const step = jobSteps('self-test').find(s => s.includes('name: Spec Status check'));
  assert.ok(step, 'no "Spec Status check" step in the self-test job');
  assert.match(step, /run: node \.fork\/ci\/bin\/feature\.mjs check-status/);
  assert.doesNotMatch(step, /^\s+if:/m);
});

// ---- US4: constitution, runbook and templates ----

const constitution = () => read('.specify', 'memory', 'constitution.md');

test('U183 the constitution reads version 1.4.0, with a Sync Impact Report entry naming spec 010', () => {
  const text = constitution();
  assert.match(text, /^\*\*Version\*\*: 1\.4\.0 \|/m);
  assert.match(text, /Version: 1\.3\.0 → 1\.4\.0 \(MINOR: [^)]*spec 010/);
});

test('U184 the constitution no longer says spec-kit commands must run from the fork-main checkout', () => {
  assert.doesNotMatch(constitution().replace(/\s+/g, ' '), /Spec-kit commands \(`\/speckit-\*`\) MUST run from the fork-`main` checkout/);
});

test('A36 the constitution Lanes & Branching runs spec-kit in the spec worktree, or fork-main for at most one feature, and keeps the code-worktree path rule', () => {
  const lanes = constitution().split('## Lanes & Branching')[1].split('\n## ')[0].replace(/\s+/g, ' ');
  assert.match(lanes, /spec-kit commands \(`\/speckit-\*`\) run in that spec worktree, or in the fork-`main` checkout for at most one feature at a time/);
  assert.match(lanes, /the plan MUST record the code worktree's absolute path and every task path MUST be rooted at it/);
});

/** The runbook's Parallel sessions section, with its line breaks. */
function parallelSessionsText() {
  const text = read('.fork', 'README.md');
  const start = text.indexOf('\n## Parallel sessions\n');
  assert.ok(start >= 0, 'no "## Parallel sessions" section in .fork/README.md');
  const rest = text.slice(start + 1);
  const end = rest.indexOf('\n## ', 3);
  return end < 0 ? rest : rest.slice(0, end);
}

/** The runbook's Parallel sessions section, whitespace collapsed. */
const parallelSessions = () => parallelSessionsText().replace(/\s+/g, ' ');

test('A37 the runbook start-up recipe goes from feature.mjs new to a running session in the new spec worktree', () => {
  const s = parallelSessions();
  assert.match(s, /node \.fork\/ci\/bin\/feature\.mjs new <name> --lane fork\|upstream\|staged/);
  assert.match(s, /cd '<spec worktree>' && claude/);
});

test('U185 the runbook names release-then-set in place of switch-and-switch-back', () => {
  const s = parallelSessions();
  assert.match(s, /release, then set/i);
  assert.match(s, /node \.fork\/ci\/bin\/feature\.mjs release/);
  assert.match(s, /node \.fork\/ci\/bin\/feature\.mjs set <id>/);
  assert.doesNotMatch(read('.fork', 'README.md').replace(/\s+/g, ' '), /Switch back afterwards/);
});

test('U186 the runbook describes land and its two phases for PR lanes', () => {
  const s = parallelSessions();
  assert.match(s, /node \.fork\/ci\/bin\/feature\.mjs land <id>/);
  assert.match(s, /phase 1/i);
  assert.match(s, /push `main`, merge the fork PR, then run land again/);
  assert.match(s, /phase 2/i);
});

test('U187 the runbook describes abandon', () => {
  const s = parallelSessions();
  assert.match(s, /node \.fork\/ci\/bin\/feature\.mjs abandon <id>/);
  assert.match(s, /number stays taken/);
});

test('U188 the runbook gives tracker guidance: pin per worktree, or auto', () => {
  const s = parallelSessions();
  assert.match(s, /tracker/i);
  assert.match(s, /pin it per worktree/);
  assert.match(s, /`auto`/);
});

test('U189 the runbook says owner-only commands run in the owner own terminal', () => {
  assert.match(parallelSessions(), /`release`, `land`, `abandon` and a real `backfill-status` are owner-only: run them in your own terminal, outside Claude Code/);
});

test('A38 the runbook fallback says it fixes the active feature, not the shared staging area, numbering or the tracker pin', () => {
  const s = parallelSessions();
  assert.match(s, /SPECIFY_FEATURE_DIRECTORY=specs\/<id> SPECIFY_FEATURE_NO_PERSIST=1 claude/);
  assert.match(s, /fixes the active feature only/);
  assert.match(s, /not the shared staging area, spec numbering or the tracker's saved pin/);
});

test('A39 the runbook keeps the old fork-main procedure, marked as applying only to 006, 007 and 009', () => {
  const text = read('.fork', 'README.md').replace(/\s+/g, ' ');
  const where = text.split('## Where spec-kit runs')[1].split(' ## ')[0];
  assert.match(where, /In a feature's own spec worktree/);
  assert.match(where, /Features started before spec 010 \(006, 007 and 009\) finish under the old procedure: run their `\/speckit-\*` commands from the fork-`main` checkout/);
  assert.match(text, /### 1\. Specify \(fork-`main` checkout; 006, 007 and 009 only\)/);
});

const DOCS = [['.fork', 'README.md'], ['.fork', 'ci', 'README.md'], ['.specify', 'memory', 'constitution.md']];
const prose = () => DOCS.flatMap(p => [...read(...p).matchAll(/feature\.mjs (?!<)([a-z][\w-]*)([^\n`]*)/g)].map(m => ({ doc: p.join('/'), sub: m[1], rest: m[2] })));
/** The subcommand table rows of the CI README's `bin/feature.mjs` section (`| \`release [--checkout <path>]\` | …`). */
const table = () => {
  const section = read('.fork', 'ci', 'README.md').split(/^### `bin\/feature\.mjs`$/m)[1]?.split(/^#{2,3} /m)[0] ?? '';
  return [...section.matchAll(/^\| `([a-z][\w-]*)([^`]*)` \|/gm)].map(m => ({ doc: '.fork/ci/README.md (table)', sub: m[1], rest: m[2] }));
};
const mentions = () => [...prose(), ...table()];

test('U190 every feature.mjs <subcommand> named in the runbook, the CI README or the constitution is one the CLI accepts', () => {
  const found = mentions();
  assert.ok(found.length > 5, 'expected the docs to name feature.mjs subcommands');
  for (const { doc, sub } of found) assert.ok(Object.hasOwn(FEATURE_COMMANDS, sub), `${doc} names feature.mjs ${sub}`);
});

test('U191 every --option named next to feature.mjs in those docs is one the CLI accepts for that subcommand', () => {
  const found = mentions();
  // Audit Finding 3: the loops below must have something to check.
  const named = new Set(found.flatMap(({ sub, rest }) => [...rest.matchAll(/--([a-z][\w-]*)/g)].map(([, o]) => `${sub} --${o}`)));
  for (const pair of ['new --lane', 'new --pr', 'release --checkout', 'set --checkout', 'check-status --repo', 'backfill-status --dry-run', 'backfill-status --repo']) {
    assert.ok(named.has(pair), `expected the docs to name feature.mjs ${pair}`);
  }
  for (const { doc, sub, rest } of found) {
    const allowed = Object.keys(FEATURE_COMMANDS[sub]?.options ?? {});
    for (const [, option] of rest.matchAll(/--([a-z][\w-]*)/g)) assert.ok(allowed.includes(option), `${doc}: feature.mjs ${sub} --${option}`);
  }
});

test('U192 neither template says spec-kit commands run from the fork-main checkout', () => {
  for (const name of ['plan-template.md', 'tasks-template.md']) {
    const text = read('.specify', 'templates', name).replace(/\s+/g, ' ');
    assert.doesNotMatch(text, /spec-kit commands still run from the fork-`main` checkout/, name);
    assert.doesNotMatch(text, /or the fork-`main` checkout for fork features/, name);
  }
});

test('U193 the tasks template has a Post-merge recording phase heading', () => {
  assert.match(read('.specify', 'templates', 'tasks-template.md'), /^## Phase N\+1: Post-merge recording/m);
});

test('U195 .claude/settings.json registers the file hook with both guards, Bash PreToolUse --bash-pre and Bash PostToolUse --bash-post, each with a 30 s timeout', () => {
  const { hooks } = JSON.parse(read('.claude', 'settings.json'));
  const entry = (event, matcher) => hooks[event]?.find(e => e.matcher === matcher)?.hooks ?? [];
  const cmd = mode => `node "$CLAUDE_PROJECT_DIR/.fork/ci/bin/feature-guard.mjs" ${mode}`;
  const file = entry('PreToolUse', 'Write|Edit|MultiEdit|NotebookEdit');
  assert.deepEqual(file.map(h => h.command), ['node "$CLAUDE_PROJECT_DIR/.fork/ci/bin/principle-v-guard.mjs" --hook', cmd('--hook')]);
  assert.deepEqual(entry('PreToolUse', 'Bash').map(h => h.command), [cmd('--bash-pre')]);
  assert.deepEqual(entry('PostToolUse', 'Bash').map(h => h.command), [cmd('--bash-post')]);
  for (const h of [...file, ...entry('PreToolUse', 'Bash'), ...entry('PostToolUse', 'Bash')]) assert.equal(h.timeout, 30, h.command);
});

// ---- Spec 016: the two routes for a landed spec's folder ----

/** The runbook's "Change a landed spec's folder" section, inside Parallel sessions, with its line breaks. */
function landedSpecSection() {
  const section = parallelSessionsText().split("\n### Change a landed spec's folder\n")[1];
  assert.ok(section, 'no "### Change a landed spec\'s folder" section under Parallel sessions');
  return section.split('\n### ')[0];
}

/** The two routes of landedSpecSection(): each one's commands, without comments, and its text, whitespace collapsed. */
function landedSpecRoutes() {
  const routes = landedSpecSection().split(/^\*\*Route \d/m).slice(1);
  assert.equal(routes.length, 2, 'expected a paragraph starting "**Route 1" and one starting "**Route 2"');
  return routes.map(route => ({
    commands: (/```bash\n([\s\S]*?)```/.exec(route)?.[1] ?? '').split('\n').map(line => line.replace(/\s*#.*$/, '')).filter(Boolean),
    text: route.replace(/\s+/g, ' '),
  }));
}

// Readers copy these commands, so each list is compared whole: a lost step or argument is a wrong instruction.
test('S016-A8 the runbook gives both routes for a landed spec: who runs each, the steps in order, and when each fits', () => {
  const [route1, route2] = landedSpecRoutes();
  assert.deepEqual(route1.commands, [
    'cd ~/Projects/ob1',
    'node .fork/ci/bin/feature.mjs where',
    'node .fork/ci/bin/feature.mjs release',
    'node .fork/ci/bin/feature.mjs set <landed id>',
    'git add specs/<landed id>',
    'git commit -m "[fork] Spec NNN: <what you recorded>" -- specs/<landed id>',
    'node .fork/ci/bin/feature.mjs release',
    'node .fork/ci/bin/feature.mjs set <previous id>',
  ]);
  assert.match(route1.text, /owner only, in your own terminal/);
  assert.match(route1.text, /Fits one small change to one spec\./);
  assert.deepEqual(route2.commands, [
    'cd ~/Projects/ob1',
    'git worktree add .worktrees/fork-<desc> -b fork/<desc> main',
    'cd .worktrees/fork-<desc>',
    'git add specs/<landed id>',
    'git commit -m "[fork] <what you recorded>"',
    'git push -u origin fork/<desc>',
    'gh pr create -R mfelker/OB1 --base main',
  ]);
  assert.match(route2.text, /holds no feature/);
  assert.match(route2.text, /owner or an agent/);
  assert.match(route2.text, /Fits a change to several specs at once, or one that should go through CI\./);
});

test('S016-U13 the runbook section the landed refusal names is a real heading', () => {
  const { reason } = decide({ relPath: 'specs/009-f9/x.md', holder: 'specs/011-foo', folders: new Set(['009-f9']), landed: new Set(['009-f9']) });
  const title = /Steps: \.fork\/README\.md, "([^"]+)"$/.exec(reason)?.[1];
  assert.ok(title, `the refusal names no runbook section: ${reason}`);
  assert.ok(read('.fork', 'README.md').split('\n').includes(`### ${title}`), `no "### ${title}" heading in .fork/README.md`);
});

test('S016-U14 the runbook says a session held through SPECIFY_FEATURE_DIRECTORY can use neither route for a landed spec', () => {
  assert.match(landedSpecSection().replace(/\s+/g, ' '), /held through `SPECIFY_FEATURE_DIRECTORY` can use neither route/);
});

test('S016-U17 route 1 says which id set takes, and when to skip the last set', () => {
  const [{ text: route1 }] = landedSpecRoutes();
  assert.match(route1, /`where` prints the holder as `specs\/<id>`, but `set` takes the id without `specs\/`/);
  assert.match(route1, /If it prints `holder: none`, skip the last `set`/);
});
