// Read and check a mutant list (specs/017-tdd-mutation-tool/data-model.md, "Mutant list").

/** A problem with the list itself: the tool stops before making a copy. */
export class ListError extends Error {}

const filled = v => typeof v === 'string' && v !== '';

function checkEdits({ id, edits }) {
  if (!Array.isArray(edits) || edits.length === 0) throw new ListError(`mutant ${id}: edits must list at least one edit`);
  for (const [i, e] of edits.entries()) {
    for (const field of ['file', 'find']) if (!filled(e[field])) throw new ListError(`mutant ${id}: edits[${i}].${field} is missing`);
    if (typeof e.replace !== 'string') throw new ListError(`mutant ${id}: edits[${i}].replace is missing`);
  }
}

function checkTests({ id, tests }) {
  const named = t => filled(t?.file) && (t.name === undefined || filled(t.name));
  if (tests === 'suite' || (Array.isArray(tests) && tests.length > 0 && tests.every(named))) return;
  throw new ListError(`mutant ${id}: tests must be "suite" or a list of { file } or { file, name }`);
}

/** The list's mutants, checked; `tests: "suite"` becomes `[{ suite: true }]`. Throws ListError. */
export function parseList(text) {
  const { mutants } = JSON.parse(text);
  const seen = new Set();
  for (const [i, m] of mutants.entries()) {
    if (!filled(m.id)) throw new ListError(`mutant ${i + 1}: id is missing`);
    if (seen.has(m.id)) throw new ListError(`mutant ${m.id}: id is used twice`);
    seen.add(m.id);
    checkEdits(m);
    checkTests(m);
  }
  return mutants.map(m => ({ ...m, tests: m.tests === 'suite' ? [{ suite: true }] : m.tests }));
}
