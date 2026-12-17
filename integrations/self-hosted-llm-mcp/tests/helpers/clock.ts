/** The log and clock every test's Deps gets unless a test captures the log itself (spec 018 seams). */
export const FIXED_NOW = new Date("2026-01-01T00:00:00.000Z");

export const quietClock = { log: (_line: string) => {}, now: () => FIXED_NOW };
