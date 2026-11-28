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

test('U201 a spec whose single Status line is not one of the four values fails the format check, quoting the value', () => {
  assert.equal(statusProblem({ specText: spec('Implemented'), hasSpecBranch: false, merged: false }),
    'Status "Implemented" is not one of Draft, Spec landed — awaiting fork PR, Landed <date> via …, Abandoned <date>');
});

test('U136 Draft with its spec branch merged fails', () => {
  assert.equal(statusProblem({ specText: spec('Draft'), hasSpecBranch: true, merged: true }), 'Status is Draft but the spec branch is merged into main');
});

test('U137 Draft with its spec branch unmerged passes', () => {
  assert.equal(statusProblem({ specText: spec('Draft'), hasSpecBranch: true, merged: false }), null);
});

test('U138 Spec landed — awaiting fork PR with the spec branch unmerged fails', () => {
  assert.equal(statusProblem({ specText: spec('Spec landed — awaiting fork PR'), hasSpecBranch: true, merged: false }),
    'Status says the spec landed but the spec branch is not merged into main');
});

test('U139 Spec landed — awaiting fork PR with the spec branch merged passes', () => {
  assert.equal(statusProblem({ specText: spec('Spec landed — awaiting fork PR'), hasSpecBranch: true, merged: true }), null);
});

test('U140 Landed with the spec branch unmerged fails', () => {
  assert.equal(statusProblem({ specText: spec('Landed 2027-01-05 via abc1234'), hasSpecBranch: true, merged: false }),
    'Status says Landed but the spec branch is not merged into main');
});
