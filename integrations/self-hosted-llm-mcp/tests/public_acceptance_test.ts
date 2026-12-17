/**
 * Outer loop for spec 018 (public access key): acceptance behaviors A25-A38
 * (specs/018-self-hosted-public-key/tdd/test-list.md). Every test drives the
 * real entry point, createApp(deps).fetch(Request), with the model server,
 * the database and the log faked. Each starts as todo(...); stream R flips it
 * to Deno.test in the commit that turns it green.
 */
import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@^1";
import { createApp } from "../lib/app.ts";
import type { Deps, GetEnv } from "../lib/types.ts";
import { axisVector, chatReply, embeddingReply, FakeFetch, modelsReply } from "./helpers/fake_fetch.ts";
import { FakeStore } from "./helpers/fake_store.ts";
import { FIXED_NOW } from "./helpers/clock.ts";
import {
  envWith,
  ORIGINAL_KEY,
  PUBLIC_KEY,
  SHORT_KEY,
  TEST_CHAT_MODEL,
  TEST_EMBEDDING_MODEL,
  TEST_MODEL_BASE,
} from "./helpers/keys.ts";
import { captureLog } from "./helpers/log.ts";
import { parseMessage } from "./helpers/mcp.ts";
import { originalRequest, publicRequest, rpc, sizedBody, tripwireBody } from "./helpers/requests.ts";

const LIMIT = 262_144;
const CHUNK = 16_384;
const UNAUTHORIZED = { error: "Unauthorized: missing or invalid authentication." };
const GOOD_META = '{"type":"idea","topics":["testing"],"people":[],"action_items":[],"dates_mentioned":[]}';
const SIX_TOOLS = ["search", "fetch", "search_thoughts", "list_thoughts", "thought_stats", "capture_thought"];
const OTHER_64 = "1".repeat(64);
const NEW_PUBLIC_KEY = "2c".repeat(32);

/** A healthy model server: every text embeds on axis 0, chat returns good metadata. */
function healthy(): FakeFetch {
  return new FakeFetch()
    .on("POST", `${TEST_MODEL_BASE}/embeddings`, () => embeddingReply(axisVector(0)))
    .on("POST", `${TEST_MODEL_BASE}/chat/completions`, chatReply(GOOD_META))
    .on("GET", `${TEST_MODEL_BASE}/models`, modelsReply([TEST_EMBEDDING_MODEL, TEST_CHAT_MODEL]));
}

function world(getEnv: GetEnv = envWith()) {
  const store = new FakeStore();
  const fake = healthy();
  const cap = captureLog();
  const deps: Deps = { getEnv, modelFetch: fake.fetch, store, log: cap.log, now: cap.now };
  return { app: createApp(deps), store, fake, cap };
}

type App = ReturnType<typeof createApp>;

async function send(app: App, request: Request) {
  const response = await app.fetch(request);
  const text = await response.clone().text();
  return { status: response.status, response, text };
}

async function publicTool(app: App, name: string, args: Record<string, unknown>) {
  const res = await app.fetch(publicRequest({ bearer: PUBLIC_KEY, json: rpc("tools/call", { name, arguments: args }) }));
  const message = await parseMessage(res);
  return { status: res.status, result: (message as { result: { content: { text: string }[]; isError?: boolean } }).result };
}

async function originalTool(app: App, name: string, args: Record<string, unknown>) {
  const res = await app.fetch(originalRequest({ key: ORIGINAL_KEY, json: rpc("tools/call", { name, arguments: args }) }));
  const message = await parseMessage(res);
  return { status: res.status, result: (message as { result: { content: { text: string }[]; isError?: boolean } }).result };
}

async function listTools(app: App, request: Request) {
  const res = await app.fetch(request);
  const message = await parseMessage(res);
  return { status: res.status, tools: (message as { result: { tools: { name: string }[] } }).result.tools };
}

function assertUnauthorized(res: { status: number; response: Response; text: string }, label: string) {
  assertEquals(res.status, 401, label);
  assertEquals(res.response.headers.get("www-authenticate"), "Bearer", label);
  assertEquals(JSON.parse(res.text), UNAUTHORIZED, label);
}

Deno.test("A25 with a public key set, Bearer-only access to F/public lists the same six tools and captures and searches", async () => {
  const { app } = world();
  const pub = await listTools(app, publicRequest({ bearer: PUBLIC_KEY, json: rpc("tools/list") }));
  const orig = await listTools(app, originalRequest({ key: ORIGINAL_KEY, json: rpc("tools/list") }));
  assertEquals(pub.status, 200);
  assertEquals(pub.tools.map((t) => t.name), SIX_TOOLS);
  assertEquals(pub.tools, orig.tools);
  const capture = await publicTool(app, "capture_thought", { content: "Phone note about the garden" });
  assertEquals(capture.result.isError, undefined);
  assertStringIncludes(capture.result.content[0].text, "Captured as idea");
  const search = await publicTool(app, "search_thoughts", { query: "Phone note about the garden" });
  assertEquals(search.result.isError, undefined);
  assertStringIncludes(search.result.content[0].text, "Phone note about the garden");
});

Deno.test("A26 a thought captured through F/public is found at the original address with the original key", async () => {
  const { app, store } = world();
  await publicTool(app, "capture_thought", { content: "Captured from the phone" });
  assertEquals(store.rows.length, 1);
  const found = await originalTool(app, "search_thoughts", { query: "Captured from the phone" });
  assertEquals(found.result.isError, undefined);
  assertStringIncludes(found.result.content[0].text, "Captured from the phone");
});

Deno.test("A27 with only today's settings the original address works as before and F/public always gets 401", async () => {
  const { app, cap } = world(envWith({ MCP_PUBLIC_ACCESS_KEY: undefined }));
  const viaHeader = await listTools(app, originalRequest({ key: ORIGINAL_KEY, json: rpc("tools/list") }));
  assertEquals(viaHeader.tools.map((t) => t.name), SIX_TOOLS);
  const viaQuery = await listTools(app, originalRequest({ key: ORIGINAL_KEY, via: "query", json: rpc("tools/list") }));
  assertEquals(viaQuery.tools.map((t) => t.name), SIX_TOOLS);
  const check = await send(app, originalRequest({ key: ORIGINAL_KEY, path: "/setup-check", method: "GET" }));
  assertEquals(check.status, 200);
  assertEquals(JSON.parse(check.text).public_access, { state: "off" });
  for (const bearer of [undefined, PUBLIC_KEY, ORIGINAL_KEY]) {
    assertUnauthorized(await send(app, publicRequest({ bearer, json: rpc("tools/list") })), `bearer ${bearer?.slice(0, 4)}`);
  }
  assertEquals(cap.lines.every((l) => JSON.parse(l).event === "public_refused"), true);
  assertEquals(cap.lines, [
    '{"event":"public_refused","time":"2026-01-01T00:00:00.000Z","status":401}',
    '{"event":"public_refused","time":"2026-01-01T00:00:00.000Z","status":401}',
    '{"event":"public_refused","time":"2026-01-01T00:00:00.000Z","status":401}',
  ]);
});

Deno.test("A28 at F/public no key, a wrong key and a key of another length get 401 with the body unread and no calls", async () => {
  for (const bearer of [undefined, OTHER_64, PUBLIC_KEY + "0"]) {
    const { app, store, fake } = world();
    const trip = tripwireBody();
    const res = await send(app, publicRequest({ bearer, body: trip.stream, headers: { "content-type": "application/json" } }));
    assertUnauthorized(res, `bearer ${bearer?.length}`);
    assertEquals(trip.bodyWasRead(), false);
    assertEquals(store.calls, []);
    assertEquals(fake.requests, []);
  }
});

Deno.test("A29 at F/public the original key as Bearer, as x-brain-key and as ?key= each get 401", async () => {
  const { app } = world();
  const body = rpc("tools/list");
  assertUnauthorized(await send(app, publicRequest({ bearer: ORIGINAL_KEY, json: body })), "bearer");
  assertUnauthorized(await send(app, publicRequest({ headers: { "x-brain-key": ORIGINAL_KEY }, json: body })), "x-brain-key");
  assertUnauthorized(await send(app, publicRequest({ query: { key: ORIGINAL_KEY }, json: body })), "?key=");
});

Deno.test("A30 at F/public the right public key as ?key= or as x-brain-key gets 401", async () => {
  const { app } = world();
  const body = rpc("tools/list");
  assertUnauthorized(await send(app, publicRequest({ query: { key: PUBLIC_KEY }, json: body })), "?key=");
  assertUnauthorized(await send(app, publicRequest({ headers: { "x-brain-key": PUBLIC_KEY }, json: body })), "x-brain-key");
});

Deno.test("A31 at F/public with the right key a body over 256 KiB gets 413, read no further than the limit plus one chunk", async () => {
  for (const statedLength of [undefined, "none" as const]) {
    const { app, store, fake } = world();
    const big = sizedBody(1_000_000, { statedLength, chunk: CHUNK });
    const res = await send(app, publicRequest({ bearer: PUBLIC_KEY, body: big.stream, headers: big.headers }));
    assertEquals(res.status, 413, `stated ${statedLength}`);
    assertEquals(JSON.parse(res.text), { error: "Request body too large." });
    assert(big.pulledBytes() <= LIMIT + CHUNK, `pulled ${big.pulledBytes()}`);
    assertEquals(store.calls, []);
    assertEquals(fake.requests, []);
  }
});

Deno.test("A32 F/public/setup-check gets 401 without the public key and 404 with it, with no configuration detail", async () => {
  const { app, store, fake } = world();
  assertUnauthorized(await send(app, publicRequest({ path: "/public/setup-check", method: "GET" })), "no key");
  const withKey = await send(app, publicRequest({ path: "/public/setup-check", method: "GET", bearer: PUBLIC_KEY }));
  assertEquals(withKey.status, 404);
  assertEquals(JSON.parse(withKey.text), { error: "Not found." });
  assertEquals(store.calls, []);
  assertEquals(fake.requests, []);
});

Deno.test("A33 the original address refuses a missing key with 401 and the body unread, and caps a keyed body with 413", async () => {
  const { app, store, fake } = world();
  const trip = tripwireBody();
  const refused = await send(app, originalRequest({ body: trip.stream, headers: { "content-type": "application/json" } }));
  assertUnauthorized(refused, "no key");
  assertEquals(refused.response.headers.get("access-control-allow-origin"), "*");
  assertEquals(trip.bodyWasRead(), false);
  assertEquals(store.calls, []);
  assertEquals(fake.requests, []);
  const big = sizedBody(1_000_000, { chunk: CHUNK });
  const tooLarge = await send(app, originalRequest({ key: ORIGINAL_KEY, body: big.stream, headers: big.headers }));
  assertEquals(tooLarge.status, 413);
  assertEquals(JSON.parse(tooLarge.text), { error: "Request body too large." });
});

Deno.test("A34 a public key replaced between two requests: the old key gets 401, the new key works, the original is unaffected", async () => {
  let current = envWith();
  const { app } = world((name) => current(name));
  assertEquals((await listTools(app, publicRequest({ bearer: PUBLIC_KEY, json: rpc("tools/list") }))).status, 200);
  current = envWith({ MCP_PUBLIC_ACCESS_KEY: NEW_PUBLIC_KEY });
  assertUnauthorized(await send(app, publicRequest({ bearer: PUBLIC_KEY, json: rpc("tools/list") })), "old key");
  const fresh = await listTools(app, publicRequest({ bearer: NEW_PUBLIC_KEY, json: rpc("tools/list") }));
  assertEquals(fresh.tools.map((t) => t.name), SIX_TOOLS);
  const orig = await listTools(app, originalRequest({ key: ORIGINAL_KEY, json: rpc("tools/list") }));
  assertEquals(orig.tools.map((t) => t.name), SIX_TOOLS);
});

Deno.test("A35 with the public key unset, empty or blank every request to F/public gets 401", async () => {
  for (const value of [undefined, "", "   "]) {
    const { app } = world(envWith({ MCP_PUBLIC_ACCESS_KEY: value }));
    for (const bearer of [undefined, PUBLIC_KEY, ORIGINAL_KEY, ""]) {
      assertUnauthorized(
        await send(app, publicRequest({ bearer, json: rpc("tools/list") })),
        `setting ${JSON.stringify(value)}, bearer ${bearer?.length}`,
      );
    }
    const blank = await send(app, publicRequest({ headers: { authorization: "Bearer    " }, json: rpc("tools/list") }));
    assertUnauthorized(blank, `setting ${JSON.stringify(value)}, blank bearer`);
  }
});

Deno.test("A36 a misconfigured public key refuses every public request and the setup check answers 503 with its reason", async () => {
  const cases = [
    { env: { MCP_PUBLIC_ACCESS_KEY: ORIGINAL_KEY }, bearer: ORIGINAL_KEY, reason: "MCP_PUBLIC_ACCESS_KEY is the same as MCP_ACCESS_KEY." },
    { env: { MCP_PUBLIC_ACCESS_KEY: SHORT_KEY }, bearer: SHORT_KEY, reason: "MCP_PUBLIC_ACCESS_KEY is shorter than 32 characters." },
    {
      env: { MCP_ACCESS_KEY: SHORT_KEY },
      bearer: PUBLIC_KEY,
      originalKey: SHORT_KEY,
      reason: "MCP_ACCESS_KEY is shorter than 32 characters; public access needs a longer one.",
    },
  ];
  for (const c of cases) {
    const { app } = world(envWith(c.env));
    assertUnauthorized(await send(app, publicRequest({ bearer: c.bearer, json: rpc("tools/list") })), c.reason);
    const check = await send(app, originalRequest({ key: c.originalKey ?? ORIGINAL_KEY, path: "/setup-check", method: "GET" }));
    assertEquals(check.status, 503, c.reason);
    assertEquals(JSON.parse(check.text).public_access, { state: "misconfigured", reason: c.reason });
    for (const key of [ORIGINAL_KEY, PUBLIC_KEY, SHORT_KEY]) assert(!check.text.includes(key), c.reason);
  }
});

Deno.test("A37 a public capture and a public search log exactly one saved line and two tool-call lines", async () => {
  const { app, store, cap } = world();
  await publicTool(app, "capture_thought", { content: "Logged from the phone" });
  await publicTool(app, "search_thoughts", { query: "Logged from the phone" });
  const time = FIXED_NOW.toISOString();
  assertEquals(cap.lines, [
    `{"event":"public_thought_saved","time":"${time}","thought_id":"${store.rows[0].id}"}`,
    `{"event":"public_tool_call","time":"${time}","tool":"capture_thought","ok":true}`,
    `{"event":"public_tool_call","time":"${time}","tool":"search_thoughts","ok":true}`,
  ]);
});

Deno.test("A38 no key, or its first 8 characters, appears in any reply or log line, and nothing bypasses deps.log", async () => {
  const { app, cap, store } = world();
  const secrets = [ORIGINAL_KEY, PUBLIC_KEY, ORIGINAL_KEY.slice(0, 8), PUBLIC_KEY.slice(0, 8)];
  const big = () => sizedBody(1_000_000, { chunk: CHUNK });
  const requests: [string, number, () => Request][] = [
    ["list", 200, () => publicRequest({ bearer: PUBLIC_KEY, json: rpc("tools/list") })],
    ["capture", 200, () => publicRequest({ bearer: PUBLIC_KEY, json: rpc("tools/call", { name: "capture_thought", arguments: { content: "sweep" } }) })],
    ["search", 200, () => publicRequest({ bearer: PUBLIC_KEY, json: rpc("tools/call", { name: "search_thoughts", arguments: { query: "sweep" } }) })],
    ["no key", 401, () => publicRequest({ json: rpc("tools/list") })],
    ["wrong key", 401, () => publicRequest({ bearer: OTHER_64, json: rpc("tools/list") })],
    ["original as bearer", 401, () => publicRequest({ bearer: ORIGINAL_KEY, json: rpc("tools/list") })],
    ["key in url", 401, () => publicRequest({ bearer: PUBLIC_KEY, query: { key: PUBLIC_KEY }, json: rpc("tools/list") })],
    ["x-brain-key", 401, () => publicRequest({ bearer: PUBLIC_KEY, headers: { "x-brain-key": ORIGINAL_KEY }, json: rpc("tools/list") })],
    ["look-alike", 404, () => publicRequest({ path: "/PUBLIC", bearer: PUBLIC_KEY, json: rpc("tools/list") })],
    ["setup-check look-alike", 404, () => publicRequest({ path: "/public/setup-check", method: "GET", bearer: PUBLIC_KEY })],
    ["GET", 405, () => publicRequest({ method: "GET", bearer: PUBLIC_KEY })],
    ["too large", 413, () => {
      const b = big();
      return publicRequest({ bearer: PUBLIC_KEY, body: b.stream, headers: b.headers });
    }],
    ["batch", 400, () => publicRequest({ bearer: PUBLIC_KEY, json: [rpc("tools/list")] })],
  ];
  const consoleCalls: string[] = [];
  const methods = ["log", "error", "warn", "info", "debug"] as const;
  const saved = methods.map((m) => console[m]);
  try {
    for (const m of methods) console[m] = (...args: unknown[]) => void consoleCalls.push(`${m}: ${args.join(" ")}`);
    for (const [label, status, make] of requests) {
      const res = await send(app, make());
      assertEquals(res.status, status, label);
      const seen = [res.response.statusText, ...[...res.response.headers].map(([k, v]) => `${k}: ${v}`), res.text];
      for (const s of secrets) for (const part of seen) assert(!part.includes(s), `${label}: reply holds a key`);
    }
  } finally {
    methods.forEach((m, i) => (console[m] = saved[i]));
  }
  assertEquals(consoleCalls, []);
  assert(cap.lines.length > 0, "the sweep logged its refusals and calls");
  const time = "2026-01-01T00:00:00.000Z";
  const refused = (status: number) => `{"event":"public_refused","time":"${time}","status":${status}}`;
  assertEquals(cap.lines, [
    `{"event":"public_thought_saved","time":"${time}","thought_id":"${store.rows[0].id}"}`,
    `{"event":"public_tool_call","time":"${time}","tool":"capture_thought","ok":true}`,
    `{"event":"public_tool_call","time":"${time}","tool":"search_thoughts","ok":true}`,
    ...[401, 401, 401, 401, 401, 404, 404, 405, 413, 400].map(refused),
  ]);
  for (const s of secrets) for (const line of cap.lines) assert(!line.includes(s), "a log line holds a key");
});
