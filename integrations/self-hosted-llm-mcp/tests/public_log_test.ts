// Spec 018 stream B: the public address's log lines (contracts/log-lines.md).
import { assertEquals } from "jsr:@std/assert@1";
import { refusedLine, savedLine, toolCallEvents, toolCallLine } from "../lib/public_log.ts";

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

Deno.test("U254 toolCallLine gives exactly the public_tool_call shape, with ok true and false, and no other field", () => {
  assertEquals(
    toolCallLine({ tool: "capture_thought", ok: true }, NOW),
    '{"event":"public_tool_call","time":"2026-12-17T05:00:00.000Z","tool":"capture_thought","ok":true}',
  );
  assertEquals(
    toolCallLine({ tool: "capture_thought", ok: false }, NOW),
    '{"event":"public_tool_call","time":"2026-12-17T05:00:00.000Z","tool":"capture_thought","ok":false}',
  );
  const extra = { tool: "unknown", ok: false, args: { text: "secret" }, thought_id: "x" } as const;
  assertEquals(
    toolCallLine(extra, NOW),
    '{"event":"public_tool_call","time":"2026-12-17T05:00:00.000Z","tool":"unknown","ok":false}',
  );
});

Deno.test("U255 savedLine gives exactly the public_thought_saved shape", () => {
  assertEquals(
    savedLine("6f0c0c5e-0000-4000-8000-000000000000", NOW),
    '{"event":"public_thought_saved","time":"2026-12-17T05:00:00.000Z","thought_id":"6f0c0c5e-0000-4000-8000-000000000000"}',
  );
});

const call = (name: unknown, id: number | string = 1) =>
  JSON.stringify({ jsonrpc: "2.0", id, method: "tools/call", params: { name, arguments: {} } });
const okReply = (id: number | string = 1) =>
  JSON.stringify({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: "done" }] } });

Deno.test("U256 one tools/call with a successful JSON reply gives one event, ok true, with its tool name", () => {
  assertEquals(toolCallEvents(call("search_thoughts"), okReply(), "application/json"), [
    { tool: "search_thoughts", ok: true },
  ]);
});

const sse = (message: unknown) => `event: message\ndata: ${JSON.stringify(message)}\n\n`;

Deno.test("U257 the same call answered as an SSE stream gives the same event", () => {
  assertEquals(toolCallEvents(call("search_thoughts"), sse(JSON.parse(okReply())), "text/event-stream"), [
    { tool: "search_thoughts", ok: true },
  ]);
  assertEquals(
    toolCallEvents(call("fetch"), sse({ jsonrpc: "2.0", id: 1, result: { isError: true, content: [] } }), "text/event-stream; charset=utf-8"),
    [{ tool: "fetch", ok: false }],
  );
});

Deno.test("U258 a reply with isError true gives ok false", () => {
  const reply = JSON.stringify({ jsonrpc: "2.0", id: 1, result: { isError: true, content: [{ type: "text", text: "no" }] } });
  assertEquals(toolCallEvents(call("capture_thought"), reply, "application/json"), [{ tool: "capture_thought", ok: false }]);
});

Deno.test("U259 a JSON-RPC error reply (bad arguments) gives ok false", () => {
  const reply = JSON.stringify({ jsonrpc: "2.0", id: 1, error: { code: -32602, message: "Invalid arguments" } });
  assertEquals(toolCallEvents(call("search"), reply, "application/json"), [{ tool: "search", ok: false }]);
  assertEquals(toolCallEvents(call("search"), sse(JSON.parse(reply)), "text/event-stream"), [{ tool: "search", ok: false }]);
});

Deno.test("U260 a tool name that isn't one of the six, isn't a string, or is constructor or __proto__ becomes unknown", () => {
  for (const name of ["nope", "constructor", "__proto__", "toString", "", 7, null, ["search"], { a: 1 }, undefined]) {
    assertEquals(toolCallEvents(call(name), okReply(), "application/json"), [{ tool: "unknown", ok: true }]);
  }
  const raw = '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"__proto__","arguments":{}}}';
  assertEquals(toolCallEvents(raw, okReply(), "application/json"), [{ tool: "unknown", ok: true }]);
  for (const name of ["search", "fetch", "search_thoughts", "list_thoughts", "thought_stats", "capture_thought"]) {
    assertEquals(toolCallEvents(call(name), okReply(), "application/json"), [{ tool: name as "search", ok: true }]);
  }
});

Deno.test("U262 tools/list, initialize and notifications give no event", () => {
  const msg = (m: Record<string, unknown>) => JSON.stringify({ jsonrpc: "2.0", ...m });
  const reply = okReply();
  assertEquals(toolCallEvents(msg({ id: 1, method: "tools/list" }), reply, "application/json"), []);
  assertEquals(toolCallEvents(msg({ id: 1, method: "initialize", params: {} }), reply, "application/json"), []);
  assertEquals(toolCallEvents(msg({ method: "notifications/initialized" }), null, null), []);
  assertEquals(toolCallEvents(msg({ method: "tools/call", params: { name: "search" } }), null, null), []);
});

Deno.test("U264 a tools/call whose reply is missing, empty or unparseable gives one failed event; an unparseable request gives none; nothing throws", () => {
  const failed = [{ tool: "search", ok: false }];
  assertEquals(toolCallEvents(call("search"), null, null), failed);
  assertEquals(toolCallEvents(call("search"), "", "application/json"), failed);
  assertEquals(toolCallEvents(call("search"), "{not json", "application/json"), failed);
  assertEquals(toolCallEvents(call("search"), "garbage", "text/event-stream"), failed);
  assertEquals(toolCallEvents(call("search"), "data: {oops\n\n", "text/event-stream"), failed);
  assertEquals(toolCallEvents(call("search"), "null", "application/json"), failed);
  assertEquals(toolCallEvents(call("search"), "[1,2]", "application/json"), failed);
  assertEquals(toolCallEvents(call("search"), "7", null), failed);
  for (const bad of ["", "{nope", "null", "7", '"text"', "[]", "[1]", JSON.stringify([JSON.parse(call("search"))])]) {
    assertEquals(toolCallEvents(bad, okReply(), "application/json"), []);
  }
});
