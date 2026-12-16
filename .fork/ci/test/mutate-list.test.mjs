import './helpers/temp-root.mjs'; // first: every temp folder of this process goes inside one, removed at exit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ListError, parseList } from '../lib/mutate-list.mjs';

const EDIT = { file: 'a.mjs', find: '<', replace: '<=' };
const VALID = { id: 'M1', edits: [EDIT], tests: [{ file: 'a.test.mjs' }] };
const list = (...mutants) => JSON.stringify({ mutants });
const refused = (text, message) => assert.throws(() => parseList(text), err => {
  assert.ok(err instanceof ListError, `a ListError, not ${err}`);
  assert.equal(err.message, message);
  return true;
});

test('S017-U1 a valid list keeps every edit and reads each form of tests', () => {
  const two = { id: 'M2', behavior: 'U7', note: 'both sides', edits: [EDIT, { ...EDIT, file: 'b.mjs' }], tests: [{ file: 'b.test.mjs', name: 'b works' }] };
  assert.deepEqual(parseList(list(VALID, two, { ...VALID, id: 'M3', tests: 'suite' })), [VALID, two, { ...VALID, id: 'M3', tests: [{ suite: true }] }]);
});

test('S017-U2 a missing or repeated id is refused, naming the mutant and the field', () => {
  const { id: _id, ...noId } = VALID;
  refused(list(VALID, noId), 'mutant 2: id is missing');
  refused(list({ ...VALID, id: '' }), 'mutant 1: id is missing');
  refused(list(VALID, VALID), 'mutant M1: id is used twice');
});
