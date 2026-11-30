// Text helpers shared by the tests.

/** `text` with every regular-expression metacharacter escaped, to match it literally. */
export const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
