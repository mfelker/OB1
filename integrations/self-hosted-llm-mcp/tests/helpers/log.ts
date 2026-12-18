/** A Deps.log that keeps its lines, with the fixed clock (spec 018 seams). */
import { FIXED_NOW } from "./clock.ts";

export function captureLog(): { log: (line: string) => void; lines: string[]; now: () => Date } {
  const lines: string[] = [];
  return { log: (line) => lines.push(line), lines, now: () => FIXED_NOW };
}
