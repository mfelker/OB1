import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
// The documents that make an audit use bin/mutate.mjs (specs/017-tdd-mutation-tool/contracts/audit-documents.md).
// These pin what the documents say; whether an auditor follows them only an audit can show.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseList } from '../lib/mutate-list.mjs';
import { section } from './helpers/text.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const read = rel => readFileSync(join(ROOT, rel), 'utf8');
const flat = text => text.replace(/\s+/g, ' ').trim();
const OVERRIDES = '.specify/templates/overrides';
const PROFILE = '.specify/memory/tdd-profile.md';
const TDD = '.specify/extensions/tdd';
const VERIFY = [`${TDD}/commands/speckit.tdd.verify.md`, `${TDD}/.specify-dev/agent-commands/claude/speckit-tdd-verify/SKILL.md`];

/** The text of every fork block with this name in a file, whitespace collapsed. */
const forkBlocks = (rel, name) => read(rel).split(`<!-- fork: ${name} -->`).slice(1).map(t => flat(t.split('<!-- /fork -->')[0]));
const rubric = () => forkBlocks(`${OVERRIDES}/tdd-test-quality-rubric.md`, 'mutation tool (spec 017)')[0] ?? '';
const says = (text, ...sentences) => { for (const s of sentences) assert.ok(text.includes(s), `missing: ${s}`); };

test('S017-A9 the rubric has the auditor copy the score as a sample, with its counts, files, version and who chose the mutants', () => {
  says(rubric(), "**Score.** Copy `sampled K/N` from the report, with the killed, survived and could-not-run counts, the files, the tool's version, and the fact that the auditor chose the mutants.");
});

test('S017-A11 the rubric keeps an equivalent survivor listed and counted, with the judgment beside it', () => {
  says(rubric(), '**Survivors.** Judge each one. An equivalent mutant stays listed and counted, with the judgment beside it. One inside a `DONE` behavior is still a `HIGH` finding.');
});

test('S017-A12 the rubric makes a sampled score a gap, so the verdict is at best PASS_WITH_GAPS', () => {
  says(rubric(), '**Verdict.** A sampled score is always a gap: the verdict is at best `PASS_WITH_GAPS`, even when every mutant was killed.');
});

test('S017-U73 the rubric covers choosing mutants, suite-only and crash kills, could not run, SQL and comparing scores', () => {
  says(
    rubric(),
    "**Choosing mutants.** Aim at behaviors an acceptance criterion depends on, and at security, data-loss and failure paths. Make one small fault for each, and name the behavior's own tests.",
    "Don't compare scores between features: each is a different sample.",
    "**`suiteOnly` kills.** The behavior's own test missed the fault and another test caught it. Report it; it isn't a survivor.",
    '**`nonAssertion` kills.** Check that the mutant was a fair fault and not just broken code.',
    '**Could not run.** Never count these as killed. List each with its reason.',
    "**SQL.** The tool can't run SQL mutants. Use the by-hand procedure below on a throwaway copy and a throwaway database, and report them separately.",
  );
});

test('S017-A16 the rubric has a re-audit run the saved list first and add mutants only for code changed since the last audit', () => {
  says(rubric(), "**Re-audit.** Run the saved list first. Add mutants only for code that changed since the `verified_at` commit of the last `verification.md`; if nothing changed, add none. When a saved mutant's text is gone, rewrite it for the new code or remove it, and say which in the report.");
});

test('S017-A8 the audit can find the tool in the profile and Phase 4 sends the auditor to it instead of hand edits', () => {
  const command = /^ {4}mutation: (.*)$/m.exec(read(PROFILE))?.[1];
  assert.equal(command, 'node .fork/ci/bin/mutate.mjs');
  assert.ok(existsSync(join(ROOT, command.split(' ')[1])), 'the command exists');
  for (const rel of VERIFY) {
    const phase4 = flat(read(rel).split('### Phase 4: Test strength')[1].split('### Phase 5')[0]);
    says(phase4, "When the profile's mutation command is `node .fork/ci/bin/mutate.mjs`, use it for every mutant and never edit the code by hand: follow the rubric's fork section on the mutation tool.");
  }
});

test('S017-U72 both copies of the audit command have the same fork blocks, which allow the two mutation files', () => {
  const [source, rendered] = VERIFY.map(rel => forkBlocks(rel, 'mutation tool (spec 017)'));
  assert.deepEqual(rendered, source, 'the copies agree');
  assert.equal(source.length, 2);
  assert.equal(source[0], 'You may also write `FEATURE_DIR/tdd/mutants.json`, the mutant list, and have the mutation tool write `FEATURE_DIR/tdd/mutation-report.json`.');
  for (const rel of VERIFY) says(flat(read(rel).split('## Hard Rules')[1].split('2. **Read cold.**')[0]), source[0]);
  assert.equal(realpathSync(join(ROOT, '.claude/skills/speckit-tdd-verify/SKILL.md')), realpathSync(join(ROOT, VERIFY[1])), 'the project skill is the rendered copy');
});

test('S017-U71 the profile describes the mutation tool and no longer says there is none', () => {
  const profile = read(PROFILE);
  const text = flat(profile);
  assert.ok(!/no mutation tool/i.test(text), 'the old notes are gone');
  assert.ok(!/- \*\*mutation\*\*/.test(flat(profile.split('## Null capabilities')[1].split('## Lane note')[0])), 'mutation is not a null capability');
  says(text, "**Mutation**: `node .fork/ci/bin/mutate.mjs` runs the mutants in the active feature's `tdd/mutants.json`, one at a time in a throwaway copy. The auditor writes them, so a score is a sample. It can't run SQL mutants.");
});

test('S017-U74 the fork-ci README explains the list, the command, the verdicts and the exit codes, with an example that is a valid list', () => {
  const text = read('.fork/ci/README.md');
  const part = section(text, '## Mutation tool (`bin/mutate.mjs`)');
  assert.ok(part, 'the section exists');
  const raw = text.split('## Mutation tool (`bin/mutate.mjs`)')[1].split('\n## ')[0];
  const [example] = parseList(/```json\n([\s\S]*?)```/.exec(raw)[1]);
  assert.ok(example.behavior && example.tests[0].name, 'the example shows the optional fields');
  says(part, 'node .fork/ci/bin/mutate.mjs', '--only', '--report', '--timeout-sec', 'tdd/mutants.json', 'tdd/mutation-report.json');
  says(part, '| *killed* | a relevant test failed |', '| *survived* | every relevant test passed, and the full suite caught nothing either |', '| *could not run* | anything else; the reason says what |');
  for (const row of ['| 0 | every mutant was killed |', '| 1 | at least one survived |', '| 2 | the tool failed: a usage, list or target error, a copy that could not be reset, or a changed real worktree |', '| 3 | at least one could not run, none survived |', '| 4 | some survived and some could not run |']) says(part, row);
  says(part, 'SQL', '`node_modules`', 'connect to a database themselves');
});

test('S017-U75 the runbook names the tool in the TDD workflow and allows pinned fork blocks in the vendored extension', () => {
  const workflow = section(read('.fork/README.md'), '## TDD workflow');
  says(workflow, '**Mutants**: the audit checks test strength with `node .fork/ci/bin/mutate.mjs`');
  says(workflow, "Don't edit `.specify/extensions/tdd/` except in marked fork blocks that a `.fork/ci` test pins: specs 014 (`speckit.tdd.run`) and 017 (`speckit.tdd.verify`).");
  assert.ok(!workflow.includes('Never edit `.specify/extensions/tdd/`'), 'the old rule is gone');
});

test('S017-U81 the playbook says how --only gives the recorded mutant, and that staged PRs keep the base-red procedure', () => {
  const [block] = forkBlocks(`${OVERRIDES}/tdd-loop-playbook.md`, 'recorded mutant with the tool (spec 017)');
  says(
    block,
    "Add the mutant to the feature's `tdd/mutants.json` with the new test as its relevant test, and run `node .fork/ci/bin/mutate.mjs --only <id>`; uncommitted changes are included.",
    'When the verdict is *killed*, copy the edit, the failure and `restored: true` into the cycle log.',
    "When it *survived*, or was killed by the full suite only, the new test doesn't check the behavior: rewrite it.",
    "This doesn't replace the base-red procedure for a staged upstream PR.",
  );
});
