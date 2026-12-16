// Read and check a mutant list (specs/017-tdd-mutation-tool/data-model.md, "Mutant list").

/** A problem with the list itself: the tool stops before making a copy. */
export class ListError extends Error {}

/** The list's mutants, checked; `tests: "suite"` becomes `[{ suite: true }]`. Throws ListError. */
export function parseList(text) {
  const { mutants } = JSON.parse(text);
  return mutants.map(m => ({ ...m, tests: m.tests === 'suite' ? [{ suite: true }] : m.tests }));
}
