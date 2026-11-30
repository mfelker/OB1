import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, realpathSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Spec 014: the vendored spec-kit-tdd 2.0.1 `/speckit-tdd-run` command is amended in place (research R1), so the
// amendment is pinned here: a reinstall or upgrade that drops it, or an edit to one copy only, goes red.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const TDD = join('.specify', 'extensions', 'tdd');
const COPIES = {
  source: join(TDD, 'commands', 'speckit.tdd.run.md'),
  rendered: join(TDD, '.specify-dev', 'agent-commands', 'claude', 'speckit-tdd-run', 'SKILL.md'),
};
const BLOCK = /<!-- fork: baseline tick \(spec 014\) -->\n[\s\S]*?\n<!-- \/fork -->/g;

/** The raw text from the line starting with `heading` up to the next `### ` heading. */
function phase(text, heading) {
  const start = text.indexOf(`\n${heading}`);
  assert.ok(start >= 0, `heading not found: ${heading}`);
  const end = text.indexOf('\n### ', start + 1);
  return end < 0 ? text.slice(start) : text.slice(start, end);
}

/** For each copy, the fork blocks inside the given phase, asserting there is exactly one; returns the blocks. */
function oneBlockPerCopy(heading) {
  return Object.entries(COPIES).map(([name, rel]) => {
    const blocks = phase(readFileSync(join(ROOT, rel), 'utf8'), heading).match(BLOCK) ?? [];
    assert.equal(blocks.length, 1, `${name} copy: expected one baseline-tick fork block in "${heading}"`);
    return blocks[0];
  });
}

const flat = s => s.replace(/\s+/g, ' ');

// The amended blocks as contracts/tick-rule.md defines them, whitespace-flattened. The phrase checks in each test name
// the rule that broke; this whole-block comparison also catches a flipped verb or an inserted clause (audit round 2,
// mutants M8 and M10).
const EXPECTED_PHASE1 = [
  '<!-- fork: baseline tick (spec 014) -->',
  "- For a `characterization` behavior, follow the playbook's brownfield section instead of the red-green steps:",
  'the test captures what the code does today and is expected to pass immediately.',
  "Verify it with a deliberate mutant, and record the mutant, the test's failure output under it, and the exact restore",
  "in the behavior's cycle-log entry; then set the state to `BASELINE`.",
  '<!-- /fork -->',
].join(' ');
const EXPECTED_PHASE6 = [
  '<!-- fork: baseline tick (spec 014) -->',
  '- Mark `[X]` every open task whose text references this behavior id, once each behavior it names is `DONE`,',
  'or `BASELINE` with a recorded killed mutant (the characterization entry in the cycle log records the mutant,',
  "the test's failure under it, and the exact restore).",
  'A task that names several behaviors is ticked only when all of them qualify.',
  '- Touch nothing else. Never tick a task with no behavior marker, never tick one whose behavior is',
  '`RED`, `GREEN`, or `BLOCKED`, or `BASELINE` without a recorded killed mutant, and never renumber or reword a task.',
  '<!-- /fork -->',
].join(' ');

test('S014-A1 both copies of /speckit-tdd-run tick a task whose behaviors are DONE or BASELINE with a recorded killed mutant, and keep the rest open', () => {
  const [source, rendered] = oneBlockPerCopy('### Phase 6');
  assert.equal(rendered, source, 'the Phase 6 fork block must be identical in both copies');

  const block = flat(source);
  assert.match(block, /`DONE`, or `BASELINE` with a recorded killed mutant/, 'ticks DONE or BASELINE with a recorded killed mutant');
  assert.match(block, /`BASELINE` without a recorded killed mutant/, 'BASELINE without a killed mutant stays open');
  assert.match(block, /`RED`, `GREEN`, or `BLOCKED`/, 'RED, GREEN and BLOCKED stay open');
  assert.match(block, /no behavior marker/, 'unmarked tasks stay open');
  assert.match(block, /Never tick a task with no behavior marker, never tick one whose behavior is `RED`, `GREEN`, or `BLOCKED`, or `BASELINE` without a recorded killed mutant/,
    'the stay-open states are forbidden, not permitted');
  assert.match(block, /A task that names several behaviors is ticked only when all of them qualify/,
    'a task naming several behaviors needs every one of them to qualify');
  assert.equal(block, EXPECTED_PHASE6, 'the Phase 6 block ticks exactly as contracts/tick-rule.md says, nothing flipped or added');

  for (const [name, rel] of Object.entries(COPIES)) {
    const phase6 = flat(phase(readFileSync(join(ROOT, rel), 'utf8'), '### Phase 6'));
    assert.doesNotMatch(phase6, /never tick one whose behavior is `RED`, `GREEN`, `BLOCKED`, or `BASELINE`/,
      `${name} copy still forbids ticking BASELINE outright`);
  }
});

test('S014-A2 both copies of /speckit-tdd-run make a characterization cycle record its killed mutant before setting BASELINE', () => {
  const [source, rendered] = oneBlockPerCopy('### Phase 1');
  assert.equal(rendered, source, 'the Phase 1 fork block must be identical in both copies');

  const block = flat(source);
  assert.match(block, /`characterization` behavior/, 'the block is the characterization bullet');
  assert.match(block, /Verify it with a deliberate mutant, and record/, 'the deliberate mutant is still required');
  assert.match(block, /record[^.]*the mutant, the test's failure output under it, and the exact restore[^.]*cycle-log entry/,
    'the mutant, its failure output and the restore are recorded in the cycle log');
  assert.match(block, /then set the state to `BASELINE`/, 'BASELINE is set after the mutant is recorded');
  assert.equal(block, EXPECTED_PHASE1, 'the Phase 1 block reads exactly as contracts/tick-rule.md says, nothing flipped or added');
});

test('S014-A3 the project skill .claude/skills/speckit-tdd-run/SKILL.md resolves to the rendered copy', () => {
  const skill = realpathSync(join(ROOT, '.claude', 'skills', 'speckit-tdd-run', 'SKILL.md'));
  assert.equal(skill, realpathSync(join(ROOT, COPIES.rendered)), 'the project skill must be the rendered copy the test pins');
});
