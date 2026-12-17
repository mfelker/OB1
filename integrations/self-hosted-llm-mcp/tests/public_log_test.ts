// Spec 018 stream B: the public address's log lines (contracts/log-lines.md).
import { assertEquals } from "jsr:@std/assert@1";
import { refusedLine } from "../lib/public_log.ts";

const NOW = new Date("2026-12-17T05:00:00.000Z");

Deno.test("U252 refusedLine gives exactly the public_refused shape for 400, 401, 404, 405 and 413", () => {
  for (const status of [400, 401, 404, 405, 413] as const) {
    assertEquals(
      refusedLine(status, NOW),
      `{"event":"public_refused","time":"2026-12-17T05:00:00.000Z","status":${status}}`,
    );
  }
});

Deno.test("U253 every refused line has the same length, whatever the status", () => {
  const lengths = ([400, 401, 404, 405, 413] as const).map((status) => refusedLine(status, NOW).length);
  assertEquals(new Set(lengths).size, 1);
});
