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

test('S017-U3 missing or empty edits, files and find texts are refused, naming the field', () => {
  const withEdits = edits => list({ ...VALID, edits });
  refused(withEdits(undefined), 'mutant M1: edits must list at least one edit');
  refused(withEdits([]), 'mutant M1: edits must list at least one edit');
  refused(withEdits([EDIT, { ...EDIT, file: undefined }]), 'mutant M1: edits[1].file is missing');
  refused(withEdits([{ ...EDIT, find: undefined }]), 'mutant M1: edits[0].find is missing');
  refused(withEdits([{ ...EDIT, find: '' }]), 'mutant M1: edits[0].find is missing');
  refused(withEdits([{ ...EDIT, replace: undefined }]), 'mutant M1: edits[0].replace is missing');
});

test('S017-U4 an empty replace is accepted: it deletes the text', () => {
  assert.equal(parseList(list({ ...VALID, edits: [{ ...EDIT, replace: '' }] }))[0].edits[0].replace, '');
});

test('S017-U5 missing or empty tests, and any other form, are refused', () => {
  const message = 'mutant M1: tests must be "suite" or a list of { file } or { file, name }';
  for (const tests of [undefined, [], 'all', ['suite'], [{ name: 'x' }], [{ file: '' }], [{ file: 'a.test.mjs', name: '' }]]) {
    refused(list({ ...VALID, tests }), message);
  }
});

test('S017-U6 an unknown field is refused where it stands', () => {
  refused(list({ ...VALID, test: 'x' }), 'mutant M1: unknown field test');
  refused(list({ ...VALID, edits: [{ ...EDIT, line: 3 }] }), 'mutant M1: edits[0]: unknown field line');
  refused(list({ ...VALID, tests: [{ file: 'a.test.mjs', title: 'x' }] }), 'mutant M1: tests[0]: unknown field title');
});

test('S017-U7 text that is not JSON, a missing mutants field and an empty list are refused', () => {
  assert.throws(() => parseList('{'), err => err instanceof ListError && /^not valid JSON: /.test(err.message));
  for (const text of ['{}', '[]', 'null', '{"mutants":{}}']) refused(text, 'no mutants field with a list of mutants');
  refused(list(), 'the list is empty');
  refused(list(null), 'mutant 1: id is missing');
});
