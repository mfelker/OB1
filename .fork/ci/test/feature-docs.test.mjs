// Spec 010 docs and wiring: the files agents read and the config that wires the tools.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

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
