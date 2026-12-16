// Read and check a mutant list (specs/017-tdd-mutation-tool/data-model.md, "Mutant list").

/** A problem with the list itself: the tool stops before making a copy. */
export class ListError extends Error {}

const filled = v => typeof v === 'string' && v !== '';

function noUnknown(object, known, where) {
  const extra = Object.keys(object ?? {}).find(k => !known.includes(k));
  if (extra) throw new ListError(`${where}: unknown field ${extra}`);
}

function checkEdits({ id, edits }) {
  if (!Array.isArray(edits) || edits.length === 0) throw new ListError(`mutant ${id}: edits must list at least one edit`);
  for (const [i, e] of edits.entries()) {
    noUnknown(e, ['file', 'find', 'replace'], `mutant ${id}: edits[${i}]`);
    for (const field of ['file', 'find']) if (!filled(e?.[field])) throw new ListError(`mutant ${id}: edits[${i}].${field} is missing`);
    if (typeof e.replace !== 'string') throw new ListError(`mutant ${id}: edits[${i}].replace is missing`);
  }
}

function checkTests({ id, tests }) {
  if (Array.isArray(tests)) for (const [i, t] of tests.entries()) if (typeof t === 'object') noUnknown(t, ['file', 'name'], `mutant ${id}: tests[${i}]`);
  const named = t => filled(t?.file) && (t.name === undefined || filled(t.name));
  if (tests === 'suite' || (Array.isArray(tests) && tests.length > 0 && tests.every(named))) return;
  throw new ListError(`mutant ${id}: tests must be "suite" or a list of { file } or { file, name }`);
}

/** The list's mutants, checked; `tests: "suite"` becomes `[{ suite: true }]`. Throws ListError. */
export function parseList(text) {
  let mutants;
  try {
    mutants = JSON.parse(text)?.mutants;
  } catch (err) {
    throw new ListError(`not valid JSON: ${err.message}`);
  }
  if (!Array.isArray(mutants)) throw new ListError('no mutants field with a list of mutants');
  if (mutants.length === 0) throw new ListError('the list is empty');
  const seen = new Set();
  for (const [i, m] of mutants.entries()) {
    if (!filled(m?.id)) throw new ListError(`mutant ${i + 1}: id is missing`);
    if (seen.has(m.id)) throw new ListError(`mutant ${m.id}: id is used twice`);
    seen.add(m.id);
    noUnknown(m, ['id', 'behavior', 'note', 'edits', 'tests'], `mutant ${m.id}`);
    checkEdits(m);
    checkTests(m);
  }
  return mutants.map(m => ({ ...m, tests: m.tests === 'suite' ? [{ suite: true }] : m.tests }));
}
