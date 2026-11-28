import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectPhase } from '../lib/feature-land.mjs';

const DRAFT = { kind: 'draft' };
const SPEC_LANDED = { kind: 'spec-landed' };

test('U115 fork lane, spec branch not merged: selects land (merge, Landed, release, cleanup)', () => {
  assert.equal(selectPhase({ lane: 'fork', status: DRAFT, specMerged: false }).action, 'land');
});

test('U116 PR lane, spec branch not merged: selects phase 1', () => {
  for (const lane of ['staged', 'upstream']) assert.equal(selectPhase({ lane, status: DRAFT, specMerged: false }).action, 'phase1', lane);
});
