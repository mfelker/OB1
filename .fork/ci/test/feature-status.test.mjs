import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statusProblem } from '../lib/feature-status.mjs';

const spec = status => `# Feature\n\n**Feature Branch**: \`fork/spec-012-foo\`\n\n**Status**: ${status}\n`;

test('U133 a spec whose single Status line holds a valid value passes the format check', () => {
  assert.equal(statusProblem({ specText: spec('Draft'), hasSpecBranch: false, merged: false }), null);
});

test('U134 a spec with no Status line fails, naming the rule', () => {
  assert.equal(statusProblem({ specText: '# Feature\n', hasSpecBranch: false, merged: false }), 'no **Status** line');
});

test('U135 a spec with two Status lines fails', () => {
  assert.equal(statusProblem({ specText: spec('Draft') + '\n**Status**: Draft\n', hasSpecBranch: false, merged: false }), 'more than one **Status** line');
});
