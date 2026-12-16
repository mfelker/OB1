// Read and check a mutant list (specs/017-tdd-mutation-tool/data-model.md, "Mutant list").

/** A problem with the list itself: the tool stops before making a copy. */
export class ListError extends Error {}

const filled = v => typeof v === 'string' && v !== '';

/** The list's mutants, checked; `tests: "suite"` becomes `[{ suite: true }]`. Throws ListError. */
export function parseList(text) {
  const { mutants } = JSON.parse(text);
  const seen = new Set();
  for (const [i, m] of mutants.entries()) {
    if (!filled(m.id)) throw new ListError(`mutant ${i + 1}: id is missing`);
    if (seen.has(m.id)) throw new ListError(`mutant ${m.id}: id is used twice`);
    seen.add(m.id);
  }
  return mutants.map(m => ({ ...m, tests: m.tests === 'suite' ? [{ suite: true }] : m.tests }));
}
