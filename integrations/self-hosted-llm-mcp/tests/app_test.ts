import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@^1";
import { createApp, productionDeps } from "../lib/app.ts";
import { PUBLIC_TOOLS } from "../lib/tools.ts";
import type { Deps, GetEnv } from "../lib/types.ts";
import { axisVector, chatReply, embeddingReply, FakeFetch, modelsReply } from "./helpers/fake_fetch.ts";
import { FakeStore } from "./helpers/fake_store.ts";
import { FUNCTION_URL, mcpCall, parseMessage } from "./helpers/mcp.ts";
import { FIXED_NOW, quietClock } from "./helpers/clock.ts";
import { envWith, ORIGINAL_KEY, PUBLIC_KEY, SHORT_KEY, TEST_MODEL_BASE } from "./helpers/keys.ts";
import { captureLog } from "./helpers/log.ts";
import { originalRequest, publicRequest, rpc, sizedBody, tripwireBody } from "./helpers/requests.ts";

const KEY = ORIGINAL_KEY;

/** Core's CORS headers (server/index.ts). */
const CORE_CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-brain-key, accept, mcp-session-id, mcp-protocol-version, last-event-id",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS, DELETE",
};

function makeDeps(env: Record<string, string> = { MCP_ACCESS_KEY: KEY }, fake = new FakeFetch()): Deps {
  return { getEnv: (n) => env[n], modelFetch: fake.fetch, store: new FakeStore(), ...quietClock };
}

function assertCors(res: Response) {
  for (const [k, v] of Object.entries(CORE_CORS)) assertEquals(res.headers.get(k), v, k);
}

Deno.test("U180 OPTIONS on any path, with no key, answers 200 ok with core's CORS headers", async () => {
  const app = createApp(makeDeps());
  for (const path of ["", "/setup-check", "/anything/else"]) {
    const res = await app.fetch(new Request(FUNCTION_URL + path, { method: "OPTIONS" }));
    assertEquals(res.status, 200);
    assertEquals(await res.text(), "ok");
    assertCors(res);
  }
});

Deno.test("U185 a wrong x-brain-key and a wrong ?key= are each refused", async () => {
  const app = createApp(makeDeps());
  const viaHeader = await mcpCall(app.fetch, "tools/list", {}, { key: "wrong" });
  const viaQuery = await mcpCall(app.fetch, "tools/list", {}, { key: "wrong", via: "query" });
  for (const r of [viaHeader, viaQuery]) {
    assertEquals(r.status, 401);
    assertEquals(r.message, JSON.parse(PUBLIC_UNAUTHORIZED));
  }
});

function toolNames(message: Record<string, unknown> | null): string[] {
  return ((message as { result: { tools: { name: string }[] } }).result.tools).map((t) => t.name);
}

Deno.test("U186 a correct x-brain-key, and a correct ?key= alone, each reach the MCP route", async () => {
  const app = createApp(makeDeps());
  const viaHeader = await mcpCall(app.fetch, "tools/list", {}, { key: KEY });
  const viaQuery = await mcpCall(app.fetch, "tools/list", {}, { key: KEY, via: "query" });
  for (const r of [viaHeader, viaQuery]) {
    assertEquals(r.status, 200);
    assert(toolNames(r.message).includes("capture_thought"));
  }
});

function toolsList(url: string, headers: Record<string, string> = {}): Request {
  return new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...headers },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
  });
}

async function isRefused(res: Response): Promise<boolean> {
  return res.status === 401 && await res.text() === PUBLIC_UNAUTHORIZED;
}

Deno.test("U187 a non-empty header wins over the query; an empty header falls through to the query", async () => {
  const app = createApp(makeDeps());
  const q = (k: string) => `${FUNCTION_URL}?key=${k}`;
  assert(await isRefused(await app.fetch(toolsList(q(KEY), { "x-brain-key": "wrong" }))), "wrong header + right query");
  const CORE_TOOLS = ["search", "fetch", "search_thoughts", "list_thoughts", "thought_stats", "capture_thought"];
  for (const [label, req] of [
    ["right header + wrong query", toolsList(q("wrong"), { "x-brain-key": KEY })],
    ["empty header falls through", toolsList(q(KEY), { "x-brain-key": "" })],
  ] as const) {
    const res = await app.fetch(req);
    assertEquals(res.status, 200, label);
    const message = await parseMessage(res);
    assertEquals(toolNames(message).slice().sort(), CORE_TOOLS.slice().sort(), label);
  }
});

Deno.test("U188 with MCP_ACCESS_KEY unset or empty, every request is refused whatever key it presents", async () => {
  for (const env of [{} as Record<string, string>, { MCP_ACCESS_KEY: "" }]) {
    const app = createApp(makeDeps(env));
    for (const key of ["", "anything", "undefined"]) {
      assert(await isRefused(await app.fetch(toolsList(`${FUNCTION_URL}?key=${key}`, { "x-brain-key": key }))), `key "${key}"`);
    }
    assert(await isRefused(await app.fetch(toolsList(FUNCTION_URL))), "no key");
  }
});

Deno.test("U189 Supabase Authorization Bearer or apikey headers without the access key are refused", async () => {
  const app = createApp(makeDeps());
  assert(await isRefused(await app.fetch(toolsList(FUNCTION_URL, { authorization: `Bearer ${KEY}` }))));
  assert(await isRefused(await app.fetch(toolsList(FUNCTION_URL, { apikey: KEY }))));
  assert(await isRefused(await app.fetch(toolsList(FUNCTION_URL, { authorization: `Bearer ${KEY}`, apikey: KEY }))));
});

Deno.test("U190 an authorized tools/list succeeds with no Accept header, with application/json only, and with both types", async () => {
  const app = createApp(makeDeps());
  const accepts: (string | null)[] = [null, "application/json", "application/json, text/event-stream"];
  for (const accept of accepts) {
    const req = toolsList(FUNCTION_URL, { "x-brain-key": KEY });
    if (accept === null) req.headers.delete("accept");
    else req.headers.set("accept", accept);
    const res = await app.fetch(req);
    assertEquals(res.status, 200, `accept ${accept}`);
    const message = await parseMessage(res);
    assert(toolNames(message).includes("search_thoughts"), `accept ${accept}`);
  }
});

Deno.test("U191 an authorized response has no mcp-session-id header and carries the CORS headers", async () => {
  const app = createApp(makeDeps());
  const init = await mcpCall(app.fetch, "initialize", {
    protocolVersion: "2025-03-26",
    capabilities: {},
    clientInfo: { name: "t", version: "1" },
  }, { key: KEY });
  const list = await mcpCall(app.fetch, "tools/list", {}, { key: KEY });
  for (const r of [init, list]) {
    assertEquals(r.status, 200);
    assertEquals(r.response.headers.get("mcp-session-id"), null);
    assertCors(r.response);
  }
});

Deno.test("U192 the MCP route serves the tools built from the injected deps", async () => {
  const store = new FakeStore();
  store.seed({ content: "one" });
  store.seed({ content: "two" });
  const env = { MCP_ACCESS_KEY: KEY, EMBEDDING_API_BASE: "http://model.test/v1", EMBEDDING_MODEL: "e", CHAT_MODEL: "c" };
  const app = createApp({ ...makeDeps(env), store });
  const { message } = await mcpCall(app.fetch, "tools/call", { name: "thought_stats", arguments: {} }, { key: KEY });
  const text = (message as { result: { content: { text: string }[] } }).result.content[0].text;
  assertStringIncludes(text, "Total thoughts: 2");
  assertEquals(store.calls.some((c) => c.method === "stats"), true);
});

Deno.test("U193 productionDeps reads Deno.env, uses globalThis.fetch and builds the store from the Supabase settings", async () => {
  const saved = { fetch: globalThis.fetch, url: Deno.env.get("SUPABASE_URL"), key: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") };
  const seen: Request[] = [];
  const stub: typeof fetch = (input, init) => {
    seen.push(input instanceof Request ? input : new Request(input, init));
    return Promise.resolve(new Response("[]", { status: 200, headers: { "content-type": "application/json", "content-range": "*/7" } }));
  };
  try {
    globalThis.fetch = stub;
    Deno.env.set("SUPABASE_URL", "http://db.test");
    Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "service-role-secret");
    Deno.env.set("SHL_U193_PROBE", "probe-value");
    const deps = productionDeps();
    assertEquals(deps.getEnv("SHL_U193_PROBE"), "probe-value");
    assertEquals(deps.getEnv("SHL_U193_ABSENT"), undefined);
    assert(deps.modelFetch === stub, "modelFetch is globalThis.fetch");
    await deps.store.countAll();
    assertEquals(seen.length, 1, "countAll makes exactly one request through fetch");
    assertEquals(new URL(seen[0].url).origin, "http://db.test");
    assertEquals(new URL(seen[0].url).pathname, "/rest/v1/thoughts");
    assertEquals(seen[0].method, "HEAD");
    assertEquals(seen[0].headers.get("apikey"), "service-role-secret");
  } finally {
    globalThis.fetch = saved.fetch;
    Deno.env.delete("SHL_U193_PROBE");
    for (const [name, v] of [["SUPABASE_URL", saved.url], ["SUPABASE_SERVICE_ROLE_KEY", saved.key]] as const) {
      if (v === undefined) Deno.env.delete(name);
      else Deno.env.set(name, v);
    }
  }
});

Deno.test("U194 index.ts holds one statement serving createApp(productionDeps()).fetch", async () => {
  const source = await Deno.readTextFile(new URL("../index.ts", import.meta.url));
  const stripped = source.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").map((l) => l.replace(/\/\/.*$/, "").trim()).filter(Boolean);
  const imports = stripped.filter((l) => l.startsWith("import "));
  const body = stripped.filter((l) => !l.startsWith("import ")).join(" ");
  assertEquals(imports.length, 1);
  assertStringIncludes(imports[0], "createApp");
  assertStringIncludes(imports[0], "productionDeps");
  assertStringIncludes(imports[0], "./lib/app.ts");
  const statements = body.split(";").map((x) => x.trim()).filter(Boolean);
  assertEquals(statements.length, 1, body);
  assert(/^Deno\.serve\(/.test(statements[0]), statements[0]);
  assert(/createApp\(/.test(statements[0]) && /productionDeps\(/.test(statements[0]), statements[0]);
});

const BASE = "http://model.test/v1";
const MODEL_ENV = { MCP_ACCESS_KEY: KEY, EMBEDDING_API_BASE: BASE, EMBEDDING_MODEL: "embed-1536", CHAT_MODEL: "chat-small" };
const GOOD_META = '{"type":"idea","topics":[],"people":[],"action_items":[],"dates_mentioned":[]}';

function healthyFake(): FakeFetch {
  return new FakeFetch()
    .on("POST", `${BASE}/embeddings`, () => embeddingReply(axisVector(0)))
    .on("POST", `${BASE}/chat/completions`, chatReply(GOOD_META))
    .on("GET", `${BASE}/models`, modelsReply(["embed-1536", "chat-small"]));
}

const checkRequest = (path = "/setup-check", headers: Record<string, string> = { "x-brain-key": KEY }) =>
  new Request(FUNCTION_URL + path, { headers });

Deno.test("U196 GET setup-check with the key answers 200 for an ok report and 503 otherwise, with the same JSON body, content type and CORS", async () => {
  const okStore = new FakeStore();
  okStore.seed({ content: "old one" });
  okStore.seed({ content: "old two" });
  okStore.seed({ content: "new one", metadata: { embedding_model: "embed-1536" } });
  const okDeps = { ...makeDeps(MODEL_ENV, healthyFake()), store: okStore };
  const ok = await createApp(okDeps).fetch(checkRequest());
  assertEquals(ok.status, 200);
  assertEquals(ok.headers.get("content-type"), "application/json");
  assertCors(ok);
  const okBody = await ok.json();
  assertEquals(okBody.ok, true);
  assertEquals(
    okBody.checks.map((c: { id: string }) => c.id),
    ["config", "embedding_reachable", "embedding_model", "embedding_dimension", "chat_reachable", "chat_model", "chat_metadata"],
  );
  assertEquals(okBody.checks.map((c: { ok: boolean }) => c.ok), [true, true, true, true, true, true, true]);
  assertEquals(okBody.thoughts, { other_model: 2 });
  assertEquals(okBody.config.embedding, { base: BASE, model: "embed-1536", key_set: false });
  assertEquals(okBody.config.timeout_ms, 60000);

  const bad = await createApp(makeDeps({ MCP_ACCESS_KEY: KEY })).fetch(checkRequest());
  assertEquals(bad.status, 503);
  assertEquals(bad.headers.get("content-type"), "application/json");
  assertCors(bad);
  const badBody = await bad.json();
  assertEquals(badBody.ok, false);
  assertEquals(badBody.checks.length, 7);
  assertEquals(badBody.checks[0].id, "config");
  assertEquals(badBody.checks[0].ok, false);
  assertStringIncludes(badBody.checks[0].reason, "EMBEDDING_API_BASE");
  assertEquals(badBody.thoughts, { other_model: null });
  assertEquals(badBody.config, null);
});

const SETUP_UNAUTHORIZED = '{"error":"Unauthorized: missing or invalid authentication."}';

Deno.test("U197 GET setup-check with no or a wrong key (header or query) answers 401 with the exact error body and CORS", async () => {
  const app = createApp(makeDeps(MODEL_ENV, healthyFake()));
  const requests = [
    checkRequest("/setup-check", {}),
    checkRequest("/setup-check", { "x-brain-key": "wrong" }),
    checkRequest("/setup-check?key=wrong", {}),
  ];
  for (const req of requests) {
    const res = await app.fetch(req);
    assertEquals(res.status, 401, req.url);
    assertEquals(await res.text(), SETUP_UNAUTHORIZED);
    assertCors(res);
  }
});

Deno.test("U198 GET setup-check accepts a correct ?key= and applies the same header precedence as the MCP route", async () => {
  const app = createApp(makeDeps(MODEL_ENV, healthyFake()));
  const status = async (path: string, headers: Record<string, string>) => (await app.fetch(checkRequest(path, headers))).status;
  assertEquals(await status(`/setup-check?key=${KEY}`, {}), 200);
  assertEquals(await status(`/setup-check?key=${KEY}`, { "x-brain-key": "wrong" }), 401);
  assertEquals(await status("/setup-check?key=wrong", { "x-brain-key": KEY }), 200);
  assertEquals(await status(`/setup-check?key=${KEY}`, { "x-brain-key": "" }), 200);
});

Deno.test("U199 with MCP_ACCESS_KEY unset, GET setup-check answers 401", async () => {
  const { MCP_ACCESS_KEY: _unset, ...unsetEnv } = MODEL_ENV;
  assert(!("MCP_ACCESS_KEY" in unsetEnv));
  for (const env of [unsetEnv, { ...MODEL_ENV, MCP_ACCESS_KEY: "" }]) {
    const app = createApp(makeDeps(env, healthyFake()));
    for (const key of ["", "anything", "undefined"]) {
      const res = await app.fetch(checkRequest(`/setup-check?key=${key}`, { "x-brain-key": key }));
      assertEquals(res.status, 401);
    }
    assertEquals((await app.fetch(checkRequest("/setup-check", {}))).status, 401);
  }
});

Deno.test("U200 an unauthorized setup-check request runs no check and sends no model request", async () => {
  const fake = healthyFake();
  const store = new FakeStore();
  const app = createApp({ ...makeDeps(MODEL_ENV, fake), store });
  await app.fetch(checkRequest("/setup-check", {}));
  await app.fetch(checkRequest("/setup-check", { "x-brain-key": "wrong" }));
  assertEquals(fake.requests.length, 0);
  assertEquals(store.calls.length, 0);
});

Deno.test("U201 /fn/setup-check, /setup-check, /other/setup-check, /fn/setup-check/ and /fn/setup-check?x=1 all reach the setup check", async () => {
  for (const path of ["/fn/setup-check", "/setup-check", "/other/setup-check", "/fn/setup-check/", "/fn/setup-check?x=1"]) {
    // Unauthorized first: a path that misses the route answers the 200 envelope instead of 401, and fails fast.
    assertEquals((await createApp(makeDeps(MODEL_ENV)).fetch(checkRequest(path, {}))).status, 401, path);
    const res = await createApp(makeDeps(MODEL_ENV, healthyFake())).fetch(checkRequest(path));
    assertEquals(res.status, 200, path);
    assertEquals(Array.isArray((await res.json()).checks), true, path);
  }
});

Deno.test("U202 /fn/setup-check/extra, /fn/setup-checker, /fn/xsetup-check and /setup-check/fn reach the MCP route", async () => {
  const app = createApp(makeDeps(MODEL_ENV, healthyFake()));
  for (const path of ["/fn/setup-check/extra", "/fn/setup-checker", "/fn/xsetup-check", "/setup-check/fn"]) {
    // No key: the contract's 401 (FR-020), the same body the setup check gives.
    const refused = await app.fetch(checkRequest(path, {}));
    assertEquals(refused.status, 401, path);
    assertEquals(await refused.text(), PUBLIC_UNAUTHORIZED, path);
    // With the key: the MCP tools list.
    const { message } = await mcpCall(app.fetch, "tools/list", {}, { key: KEY, url: FUNCTION_URL + path });
    assert(toolNames(message).includes("capture_thought"), path);
  }
});

Deno.test("U203 POST setup-check goes to the MCP route (no key gets the contract 401)", async () => {
  const app = createApp(makeDeps(MODEL_ENV, healthyFake()));
  const res = await app.fetch(new Request(FUNCTION_URL + "/setup-check", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: '{"jsonrpc":"2.0","id":5,"method":"tools/list"}',
  }));
  assertEquals(res.status, 401);
  assertEquals(await res.text(), PUBLIC_UNAUTHORIZED);
  const { message } = await mcpCall(app.fetch, "tools/list", {}, { key: KEY, url: FUNCTION_URL + "/setup-check" });
  assert(toolNames(message).includes("capture_thought"));
});

Deno.test("U205 a crashing setup check answers 500 with the fixed error body and CORS, with no stack trace or key", async () => {
  const getEnv = (name: string) => {
    if (name === "MCP_ACCESS_KEY") return KEY;
    throw new Error(`boom with ${KEY} inside`);
  };
  const app = createApp({ ...makeDeps(), getEnv });
  const res = await app.fetch(checkRequest());
  assertEquals(res.status, 500);
  const text = await res.text();
  assertEquals(text, '{"error":"Setup check failed unexpectedly."}');
  assertEquals(res.headers.get("content-type"), "application/json");
  assertCors(res);
  assertEquals(text.includes(KEY) || text.includes("boom") || text.includes("at "), false);
});

// ---- Spec 018: the public address and the original address -------------------------------------------------

const PUBLIC_UNAUTHORIZED = '{"error":"Unauthorized: missing or invalid authentication."}';
const LOOKALIKES = ["/Public", "/PUBLIC", "/public/setup-check", "/public/x", "/public%2f", "/%70ublic", "/publicity"];

function world(getEnv: GetEnv = envWith()) {
  const store = new FakeStore();
  const fake = healthyFake();
  const cap = captureLog();
  const deps: Deps = { getEnv, modelFetch: fake.fetch, store, log: cap.log, now: cap.now };
  return { app: createApp(deps), store, fake, cap, deps };
}

/** Status, every header and the body of a reply, for whole-reply comparison. */
async function snapshot(res: Response): Promise<{ status: number; headers: [string, string][]; body: string }> {
  return { status: res.status, headers: [...res.headers].sort(), body: await res.text() };
}

const UNAUTHORIZED_SNAPSHOT = {
  status: 401,
  headers: [["content-type", "application/json"], ["www-authenticate", "Bearer"]],
  body: PUBLIC_UNAUTHORIZED,
};

Deno.test("U286 the 401 at the public address is byte for byte the same in every refused case, at every look-alike too", async () => {
  const cases: [string, GetEnv, () => Request][] = [];
  for (const path of ["/public", ...LOOKALIKES]) {
    const at = (label: string) => `${label} at ${path}`;
    cases.push([at("missing key"), envWith(), () => publicRequest({ path, json: rpc("tools/list") })]);
    cases.push([at("wrong key"), envWith(), () => publicRequest({ path, bearer: "1".repeat(64), json: rpc("tools/list") })]);
    cases.push([at("off"), envWith({ MCP_PUBLIC_ACCESS_KEY: undefined }), () => publicRequest({ path, bearer: PUBLIC_KEY, json: rpc("tools/list") })]);
    cases.push([at("misconfigured"), envWith({ MCP_PUBLIC_ACCESS_KEY: SHORT_KEY }), () => publicRequest({ path, bearer: SHORT_KEY, json: rpc("tools/list") })]);
    cases.push([at("key in the URL"), envWith(), () => publicRequest({ path, bearer: PUBLIC_KEY, query: { key: PUBLIC_KEY }, json: rpc("tools/list") })]);
    cases.push([at("x-brain-key"), envWith(), () => publicRequest({ path, bearer: PUBLIC_KEY, headers: { "x-brain-key": PUBLIC_KEY }, json: rpc("tools/list") })]);
    cases.push([at("another scheme"), envWith(), () => publicRequest({ path, headers: { authorization: `Basic ${PUBLIC_KEY}` }, json: rpc("tools/list") })]);
  }
  for (const [label, env, make] of cases) {
    const { app } = world(env);
    assertEquals(await snapshot(await app.fetch(make())), UNAUTHORIZED_SNAPSHOT, label);
  }
});

const METHODS = ["POST", "GET", "DELETE", "PUT", "PATCH", "OPTIONS", "HEAD"];

Deno.test("U287 POST, GET, DELETE, PUT, PATCH, OPTIONS and HEAD without the key all get the 401, HEAD with no body", async () => {
  const { app } = world();
  for (const method of METHODS) {
    const res = await app.fetch(publicRequest({ method, json: method === "GET" || method === "HEAD" ? undefined : rpc("tools/list") }));
    assertEquals(await snapshot(res), { ...UNAUTHORIZED_SNAPSHOT, body: method === "HEAD" ? "" : PUBLIC_UNAUTHORIZED }, method);
  }
});

Deno.test("U288 on every 401 the tripwire body is never read and no store or model call is made", async () => {
  for (const path of ["/public", ...LOOKALIKES]) {
    for (const bearer of [undefined, "1".repeat(64)]) {
      for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
        const { app, store, fake } = world();
        const trip = tripwireBody();
        const res = await app.fetch(publicRequest({ method, path, bearer, body: trip.stream, headers: { "content-type": "application/json" } }));
        assertEquals(res.status, 401, `${method} ${path}`);
        await res.text();
        assertEquals(trip.bodyWasRead(), false, `${method} ${path}`);
        assertEquals(store.calls, [], `${method} ${path}`);
        assertEquals(fake.requests, [], `${method} ${path}`);
      }
    }
  }
});

function refusedLog(status: number): string {
  return `{"event":"public_refused","time":"${FIXED_NOW.toISOString()}","status":${status}}`;
}

// Written out, not built by refusedLog, so a wrong shape cannot hide in the expectation.
const REFUSED_LINES: Record<number, string> = {
  400: '{"event":"public_refused","time":"2026-01-01T00:00:00.000Z","status":400}',
  401: '{"event":"public_refused","time":"2026-01-01T00:00:00.000Z","status":401}',
  404: '{"event":"public_refused","time":"2026-01-01T00:00:00.000Z","status":404}',
  405: '{"event":"public_refused","time":"2026-01-01T00:00:00.000Z","status":405}',
  413: '{"event":"public_refused","time":"2026-01-01T00:00:00.000Z","status":413}',
};

Deno.test("U294 each refused request at the public address or a look-alike writes exactly one public_refused line with its status", async () => {
  const seen = new Set<number>();
  const check = async (label: string, status: number, request: Request) => {
    const { app, cap } = world();
    const res = await app.fetch(request);
    await res.text();
    assertEquals(res.status, status, label);
    assertEquals(cap.lines, [REFUSED_LINES[status]], label);
    seen.add(status);
  };
  for (const path of ["/public", "/public/", ...LOOKALIKES]) {
    const lookalike = LOOKALIKES.includes(path);
    for (const method of METHODS) {
      for (const bearer of [undefined, "1".repeat(64)]) {
        await check(`${method} ${path} bearer ${bearer?.length}`, 401, publicRequest({ method, path, bearer }));
      }
      await check(`${method} ${path} right key`, lookalike ? 404 : method === "POST" ? 400 : 405, publicRequest({
        method,
        path,
        bearer: PUBLIC_KEY,
        ...(method === "POST" ? { json: [rpc("tools/list")] } : {}),
      }));
    }
  }
  const big = sizedBody(300_000);
  await check("oversize body", 413, publicRequest({ bearer: PUBLIC_KEY, body: big.stream, headers: big.headers }));
  assertEquals([...seen].sort(), [400, 401, 404, 405, 413]);
});

const NOT_FOUND = '{"error":"Not found."}';

Deno.test("U290 each look-alike path gets 401 without the public key and 404 with it, for every method including OPTIONS and HEAD", async () => {
  for (const path of LOOKALIKES) {
    for (const method of METHODS) {
      const noKey = world();
      assertEquals((await noKey.app.fetch(publicRequest({ method, path }))).status, 401, `${method} ${path} no key`);
      const { app, cap, store, fake } = world();
      const res = await app.fetch(publicRequest({ method, path, bearer: PUBLIC_KEY }));
      assertEquals(res.status, 404, `${method} ${path}`);
      assertEquals(res.headers.get("content-type"), "application/json", `${method} ${path}`);
      assertEquals(await res.text(), method === "HEAD" ? "" : NOT_FOUND, `${method} ${path}`);
      assertEquals(cap.lines, [refusedLog(404)], `${method} ${path}`);
      assertEquals(store.calls, []);
      assertEquals(fake.requests, []);
    }
  }
});

Deno.test("U291 /public/setup-check with the key gets the 404, never a setup report", async () => {
  const { app, store, fake } = world();
  const res = await app.fetch(publicRequest({ path: "/public/setup-check", method: "GET", bearer: PUBLIC_KEY }));
  assertEquals(res.status, 404);
  assertEquals(await res.text(), NOT_FOUND);
  assertEquals(store.calls, []);
  assertEquals(fake.requests, []);
});

Deno.test("U292 GET, DELETE, PUT, PATCH, OPTIONS and HEAD with the key get exactly 405 with Allow: POST and no CORS headers", async () => {
  for (const method of METHODS.filter((m) => m !== "POST")) {
    const { app, cap, store, fake } = world();
    const res = await app.fetch(publicRequest({ method, bearer: PUBLIC_KEY }));
    assertEquals(await snapshot(res), {
      status: 405,
      headers: [["allow", "POST"], ["content-type", "application/json"]],
      body: method === "HEAD" ? "" : '{"error":"Method not allowed."}',
    }, method);
    assertEquals(cap.lines, [refusedLog(405)], method);
    assertEquals(store.calls, []);
    assertEquals(fake.requests, []);
  }
});

Deno.test("U293 with the key a body over the limit gets exactly 413, with a stated length, without one and with a false one", async () => {
  for (const [label, statedLength] of [["stated", undefined], ["none", "none" as const], ["false", 100]] as const) {
    const { app, cap, store, fake } = world();
    const big = sizedBody(300_000, { statedLength });
    const res = await app.fetch(publicRequest({ bearer: PUBLIC_KEY, body: big.stream, headers: big.headers }));
    assertEquals(await snapshot(res), {
      status: 413,
      headers: [["content-type", "application/json"]],
      body: '{"error":"Request body too large."}',
    }, label);
    assertEquals(cap.lines, [refusedLog(413)], label);
    assertEquals(store.calls, [], label);
    assertEquals(fake.requests, [], label);
  }
});

Deno.test("U289 a bad key with an oversized body gets 401, not 413, and the body is never read", async () => {
  for (const [bearer, statedLength] of [[undefined, undefined], ["1".repeat(64), undefined], [undefined, "none"], ["1".repeat(64), "none"]] as const) {
    const { app, cap } = world();
    const big = sizedBody(1_000_000, { statedLength });
    const res = await app.fetch(publicRequest({ bearer, body: big.stream, headers: big.headers }));
    assertEquals(res.status, 401);
    assertEquals(big.pulledBytes(), 0);
    assertEquals(cap.lines, [refusedLog(401)]);
  }
});

const FOUR_TOOLS_REQUEST = () => publicRequest({ bearer: PUBLIC_KEY, json: rpc("tools/list") });

async function listedNames(app: { fetch: (r: Request) => Response | Promise<Response> }, request: Request): Promise<string[]> {
  const message = await parseMessage(await app.fetch(request));
  return toolNames(message);
}

Deno.test("U283 an injected public tool list is applied at the public address only; the default is PUBLIC_TOOLS", async () => {
  const w = world();
  const twoApp = createApp(w.deps, { publicTools: ["search", "thought_stats"] });
  assertEquals(await listedNames(twoApp, FOUR_TOOLS_REQUEST()), ["search", "thought_stats"]);
  const init = await parseMessage(await twoApp.fetch(publicRequest({
    bearer: PUBLIC_KEY,
    json: rpc("initialize", { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "t", version: "1" } }),
  })));
  assertEquals(Object.keys((init as { result: { capabilities: object } }).result.capabilities), ["tools"]);
  assertEquals((await listedNames(twoApp, originalRequest({ key: ORIGINAL_KEY, json: rpc("tools/list") }))).length, 6);
  assertEquals(await listedNames(w.app, FOUR_TOOLS_REQUEST()), [...PUBLIC_TOOLS]);
});

Deno.test("U284 /public/ behaves the same as /public", async () => {
  const { app } = world();
  const bare = await app.fetch(publicRequest({ path: "/public", bearer: PUBLIC_KEY, json: rpc("tools/list") }));
  const slashed = await app.fetch(publicRequest({ path: "/public/", bearer: PUBLIC_KEY, json: rpc("tools/list") }));
  assertEquals(slashed.status, 200);
  assertEquals(await parseMessage(slashed), await parseMessage(bare));
  assertEquals((await app.fetch(publicRequest({ path: "/public/", json: rpc("tools/list") }))).status, 401);
  assertEquals((await app.fetch(publicRequest({ path: "/public/", method: "GET", bearer: PUBLIC_KEY }))).status, 405);
});

Deno.test("U285 no reply from the public address or a look-alike carries an Access-Control header", async () => {
  const big = () => sizedBody(300_000);
  const requests: [string, number, () => Request][] = [
    ["accepted", 200, () => publicRequest({ bearer: PUBLIC_KEY, json: rpc("tools/list") })],
    ["401", 401, () => publicRequest({ json: rpc("tools/list") })],
    ["401 look-alike", 401, () => publicRequest({ path: "/Public", json: rpc("tools/list") })],
    ["404", 404, () => publicRequest({ path: "/Public", bearer: PUBLIC_KEY, json: rpc("tools/list") })],
    ["405", 405, () => publicRequest({ method: "GET", bearer: PUBLIC_KEY })],
    ["405 OPTIONS", 405, () => publicRequest({ method: "OPTIONS", bearer: PUBLIC_KEY })],
    ["413", 413, () => {
      const b = big();
      return publicRequest({ bearer: PUBLIC_KEY, body: b.stream, headers: b.headers });
    }],
  ];
  for (const [label, status, make] of requests) {
    const { app } = world();
    const res = await app.fetch(make());
    await res.text();
    assertEquals(res.status, status, label);
    assertEquals([...res.headers.keys()].filter((k) => k.startsWith("access-control-")), [], label);
  }
});

/** A tools/list JSON-RPC message padded with a "pad" param to exactly `bytes` UTF-8 bytes. */
function paddedToolsList(bytes: number): string {
  const base = JSON.stringify(rpc("tools/list", { pad: "" }));
  const text = JSON.stringify(rpc("tools/list", { pad: "a".repeat(bytes - new TextEncoder().encode(base).length) }));
  assertEquals(new TextEncoder().encode(text).length, bytes);
  return text;
}

async function assertToolsListReply(res: Response, label: string): Promise<void> {
  assertEquals(res.status, 200, label);
  const message = await parseMessage(res);
  assertEquals((message as { id: unknown }).id, 1, label);
  assert(toolNames(message).length > 0, label);
}

Deno.test("U293b a body of exactly 262,144 bytes at the public address is not refused as too large", async () => {
  const { app, cap } = world();
  const res = await app.fetch(publicRequest({ bearer: PUBLIC_KEY, body: paddedToolsList(262_144), headers: { "content-type": "application/json" } }));
  await assertToolsListReply(res, "at the limit");
  assertEquals(cap.lines, []);
});

Deno.test("U300 OPTIONS still gets 200 ok with CORS headers, and no request at the original address writes a log line", async () => {
  const { app, cap } = world();
  for (const path of ["", "/setup-check", "/anything/else", "/other"]) {
    const res = await app.fetch(originalRequest({ method: "OPTIONS", path }));
    assertEquals(res.status, 200, path);
    assertEquals(await res.text(), "ok", path);
    assertCors(res);
  }
  const bad = [
    originalRequest({ json: rpc("tools/list") }),
    originalRequest({ key: "wrong", json: rpc("tools/list") }),
    originalRequest({ key: PUBLIC_KEY, json: rpc("tools/list") }),
    originalRequest({ key: ORIGINAL_KEY, json: rpc("tools/list") }),
    originalRequest({ key: ORIGINAL_KEY, path: "/setup-check", method: "GET" }),
    originalRequest({ key: ORIGINAL_KEY, body: sizedBody(300_000).stream }),
    originalRequest({ key: ORIGINAL_KEY, json: rpc("tools/call", { name: "capture_thought", arguments: { content: "no log line" } }) }),
  ];
  for (const request of bad) await (await app.fetch(request)).text();
  assertEquals(cap.lines, []);
});

Deno.test("U319 productionDeps passes a log that writes to console.log and a now that returns the current time", () => {
  const saved = { log: console.log, url: Deno.env.get("SUPABASE_URL"), key: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") };
  const written: unknown[][] = [];
  try {
    Deno.env.set("SUPABASE_URL", "http://db.test");
    Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "service-role-secret");
    const deps = productionDeps();
    console.log = (...args: unknown[]) => void written.push(args);
    deps.log("a line");
    assertEquals(written, [["a line"]]);
    const before = Date.now();
    const now = deps.now();
    assert(now instanceof Date);
    assert(now.getTime() >= before && now.getTime() <= Date.now());
  } finally {
    console.log = saved.log;
    for (const [name, v] of [["SUPABASE_URL", saved.url], ["SUPABASE_SERVICE_ROLE_KEY", saved.key]] as const) {
      if (v === undefined) Deno.env.delete(name);
      else Deno.env.set(name, v);
    }
  }
});

const ORIGINAL_PATHS = ["", "/", "/fn", "/fn/tools", "/setup-check/fn", "/fn/setup-check"];

Deno.test("U295 no key or a wrong key at the original address gets 401 with Bearer, today's CORS headers and the contract body", async () => {
  for (const path of ORIGINAL_PATHS) {
    for (const method of ["POST", "GET", "DELETE"]) {
      for (const key of [undefined, "wrong", PUBLIC_KEY]) {
        const { app } = world();
        const res = await app.fetch(originalRequest({ method, path, key, json: method === "POST" ? rpc("tools/list") : undefined }));
        assertEquals(res.status, 401, `${method} ${path}`);
        assertEquals(res.headers.get("www-authenticate"), "Bearer", `${method} ${path}`);
        assertEquals(res.headers.get("content-type"), "application/json", `${method} ${path}`);
        assertCors(res);
        assertEquals(await res.text(), PUBLIC_UNAUTHORIZED, `${method} ${path}`);
      }
    }
  }
});

Deno.test("U296 the original address's 401 leaves the tripwire body unread and makes no store or model call", async () => {
  for (const path of ORIGINAL_PATHS) {
    for (const key of [undefined, "wrong"]) {
      const { app, store, fake } = world();
      const trip = tripwireBody();
      const res = await app.fetch(originalRequest({ path, key, body: trip.stream, headers: { "content-type": "application/json" } }));
      assertEquals(res.status, 401, path);
      await res.text();
      assertEquals(trip.bodyWasRead(), false, path);
      assertEquals(store.calls, [], path);
      assertEquals(fake.requests, [], path);
    }
  }
});

Deno.test("U297 the public key in any form at the original address gets 401", async () => {
  const { app } = world();
  const forms = [
    originalRequest({ key: PUBLIC_KEY, json: rpc("tools/list") }),
    originalRequest({ key: PUBLIC_KEY, via: "query", json: rpc("tools/list") }),
    originalRequest({ headers: { authorization: `Bearer ${PUBLIC_KEY}` }, json: rpc("tools/list") }),
    originalRequest({ key: PUBLIC_KEY, path: "/setup-check", method: "GET" }),
    originalRequest({ headers: { authorization: `Bearer ${PUBLIC_KEY}` }, path: "/setup-check", method: "GET" }),
  ];
  for (const request of forms) {
    const res = await app.fetch(request);
    assertEquals(res.status, 401, request.url);
    assertEquals(await res.text(), PUBLIC_UNAUTHORIZED);
  }
});

Deno.test("U298 a request arriving as /setup-check (what /public/../setup-check becomes behind the gateway) with only the public key gets 401", async () => {
  const { app, store, fake } = world();
  const res = await app.fetch(publicRequest({ path: "/public/../setup-check", method: "GET", bearer: PUBLIC_KEY }));
  assertEquals(res.status, 401);
  assertEquals(await res.text(), PUBLIC_UNAUTHORIZED);
  assertEquals(store.calls, []);
  assertEquals(fake.requests, []);
});

Deno.test("U299 with the right key a body over the limit gets 413 with CORS headers, and a body at the limit is served", async () => {
  const { app } = world();
  const over = sizedBody(262_145);
  const refused = await app.fetch(originalRequest({ key: ORIGINAL_KEY, body: over.stream, headers: over.headers }));
  assertEquals(refused.status, 413);
  assertCors(refused);
  assertEquals(await refused.text(), '{"error":"Request body too large."}');
  const served = await app.fetch(originalRequest({ key: ORIGINAL_KEY, body: paddedToolsList(262_144), headers: { "content-type": "application/json" } }));
  await assertToolsListReply(served, "at the limit");
  const small = await app.fetch(originalRequest({ key: ORIGINAL_KEY, json: rpc("tools/list") }));
  assertEquals(small.status, 200);
});

Deno.test("U302 a right request followed by a keyless one: the second gets 401, at both addresses", async () => {
  const { app } = world();
  assertEquals((await app.fetch(publicRequest({ bearer: PUBLIC_KEY, json: rpc("tools/list") }))).status, 200);
  assertEquals((await app.fetch(publicRequest({ json: rpc("tools/list") }))).status, 401);
  assertEquals((await app.fetch(originalRequest({ key: ORIGINAL_KEY, json: rpc("tools/list") }))).status, 200);
  assertEquals((await app.fetch(originalRequest({ json: rpc("tools/list") }))).status, 401);
  assertEquals((await app.fetch(publicRequest({ bearer: PUBLIC_KEY, json: rpc("tools/list") }))).status, 200);
});

const messageText = (message: Record<string, unknown> | null): string =>
  (message as { result: { content: { text: string }[] } }).result.content[0].text;

Deno.test("U307 with the model server failing, a public tool call's error equals the original's with the address replaced, and holds neither key", async () => {
  const fake = new FakeFetch()
    .on("POST", `${TEST_MODEL_BASE}/embeddings`, { status: 500, body: "boom" });
  const store = new FakeStore();
  const cap = captureLog();
  const app = createApp({ getEnv: envWith(), modelFetch: fake.fetch, store, log: cap.log, now: cap.now });
  const call = rpc("tools/call", { name: "search_thoughts", arguments: { query: "anything" } });
  const original = messageText(await parseMessage(await app.fetch(originalRequest({ key: ORIGINAL_KEY, json: call }))));
  const publicReply = await app.fetch(publicRequest({ bearer: PUBLIC_KEY, json: call }));
  const pub = messageText(await parseMessage(publicReply));
  assertStringIncludes(original, TEST_MODEL_BASE);
  assertEquals(pub, "Error: The embedding model server at [model server] answered HTTP 500: boom");
  for (const key of [ORIGINAL_KEY, PUBLIC_KEY]) assert(!pub.includes(key));
});

Deno.test("U312 with the key a JSON array body gets exactly 400, stores nothing, calls no model and logs one 400 line", async () => {
  const batches = [
    [],
    [rpc("tools/list")],
    [rpc("tools/call", { name: "capture_thought", arguments: { content: "batched" } }), { jsonrpc: "2.0", method: "notifications/cancelled", params: { requestId: 1 } }],
  ];
  for (const batch of batches) {
    const { app, store, fake, cap } = world();
    const res = await app.fetch(publicRequest({ bearer: PUBLIC_KEY, json: batch }));
    assertEquals(await snapshot(res), {
      status: 400,
      headers: [["content-type", "application/json"]],
      body: '{"error":"Batch requests are not accepted."}',
    }, JSON.stringify(batch).slice(0, 40));
    assertEquals(store.rows, []);
    assertEquals(store.calls, []);
    assertEquals(fake.requests, []);
    assertEquals(cap.lines, [refusedLog(400)]);
  }
});

Deno.test("U313 with the right key a batch at the original address is still served as before", async () => {
  const { app, cap } = world();
  const res = await app.fetch(originalRequest({ key: ORIGINAL_KEY, json: [rpc("tools/list", {}, 1), rpc("tools/list", {}, 2)] }));
  assertEquals(res.status, 200);
  const replies = (await res.text()).split("\n").filter((l) => l.startsWith("data:")).map((l) => JSON.parse(l.slice(5)));
  assertEquals(replies.map((r) => r.id).sort(), [1, 2]);
  assertEquals(replies.map((r) => r.result.tools.length), [6, 6]);
  assertEquals(cap.lines, []);
});

Deno.test("U315 a tools/call sent as a notification at the public address stores nothing and logs no saved line", async () => {
  const { app, store, cap } = world();
  const notification = { jsonrpc: "2.0", method: "tools/call", params: { name: "capture_thought", arguments: { content: "no id" } } };
  const res = await app.fetch(publicRequest({ bearer: PUBLIC_KEY, json: notification }));
  await res.text();
  assertEquals(res.status, 202);
  assertEquals(store.rows, []);
  assertEquals(cap.lines, []);
});

Deno.test("U301 with a misconfigured public key the setup check with the original key answers 503 and its public_access block equals the contract's", async () => {
  const { app } = world(envWith({ MCP_PUBLIC_ACCESS_KEY: ORIGINAL_KEY }));
  const res = await app.fetch(originalRequest({ key: ORIGINAL_KEY, path: "/setup-check", method: "GET" }));
  assertEquals(res.status, 503);
  assertEquals((await res.json()).public_access, { state: "misconfigured", reason: "MCP_PUBLIC_ACCESS_KEY is the same as MCP_ACCESS_KEY." });
});

function toolCallLog(tool: string, ok: boolean): string {
  return `{"event":"public_tool_call","time":"${FIXED_NOW.toISOString()}","tool":"${tool}","ok":${ok}}`;
}
function savedLog(id: string): string {
  return `{"event":"public_thought_saved","time":"${FIXED_NOW.toISOString()}","thought_id":"${id}"}`;
}
const publicCall = (name: string, args: Record<string, unknown>) =>
  publicRequest({ bearer: PUBLIC_KEY, json: rpc("tools/call", { name, arguments: args }) });

Deno.test("U303 a getEnv changed between two requests takes effect on the second, for the public key's value and its state", async () => {
  let current = envWith();
  const { app } = world((name) => current(name));
  const status = async (bearer: string) => (await app.fetch(publicRequest({ bearer, json: rpc("tools/list") }))).status;
  assertEquals(await status(PUBLIC_KEY), 200);
  current = envWith({ MCP_PUBLIC_ACCESS_KEY: "3d".repeat(32) });
  assertEquals(await status(PUBLIC_KEY), 401);
  assertEquals(await status("3d".repeat(32)), 200);
  current = envWith({ MCP_PUBLIC_ACCESS_KEY: SHORT_KEY });
  assertEquals(await status(SHORT_KEY), 401);
  current = envWith({ MCP_PUBLIC_ACCESS_KEY: undefined });
  assertEquals(await status(PUBLIC_KEY), 401);
  current = envWith();
  assertEquals(await status(PUBLIC_KEY), 200);
});

Deno.test("U304 a public capture logs a saved line then a tool-call line, a search one tool-call line, tools/list none, and the reply is unchanged", async () => {
  const { app, store, cap } = world();
  const captured = await app.fetch(publicCall("capture_thought", { content: "A thought for the log" }));
  const capturedText = messageText(await parseMessage(captured));
  assertEquals(cap.lines, [savedLog(store.rows[0].id), toolCallLog("capture_thought", true)]);
  cap.lines.length = 0;
  await (await app.fetch(publicCall("search_thoughts", { query: "A thought for the log" }))).text();
  assertEquals(cap.lines, [toolCallLog("search_thoughts", true)]);
  cap.lines.length = 0;
  await (await app.fetch(publicRequest({ bearer: PUBLIC_KEY, json: rpc("tools/list") }))).text();
  assertEquals(cap.lines, []);
  // The same capture on a world whose log is silent gives the same reply.
  const quiet = world();
  quiet.deps.log = () => {};
  const quietApp = createApp(quiet.deps);
  assertEquals(messageText(await parseMessage(await quietApp.fetch(publicCall("capture_thought", { content: "A thought for the log" })))), capturedText);
});

Deno.test("U305 an unknown tool and a call with bad arguments are each logged as one tool-call line with ok:false", async () => {
  const { app, cap } = world();
  await (await app.fetch(publicCall("no_such_tool", {}))).text();
  assertEquals(cap.lines, [toolCallLog("unknown", false)]);
  cap.lines.length = 0;
  await (await app.fetch(publicCall("search_thoughts", { query: 5 }))).text();
  assertEquals(cap.lines, [toolCallLog("search_thoughts", false)]);
  cap.lines.length = 0;
  await (await app.fetch(publicCall("capture_thought", {}))).text();
  assertEquals(cap.lines, [toolCallLog("capture_thought", false)]);
});

Deno.test("U306 a public capture whose embedding fails after storing, with the row kept, logs the saved line and an ok:false call line", async () => {
  const { app, store, cap } = world();
  store.fail.setEmbedding = "embedding write failed";
  store.fail.deleteIfInsertedByCall = "delete exploded";
  const res = await app.fetch(publicCall("capture_thought", { content: "Stored without an embedding" }));
  assertStringIncludes(messageText(await parseMessage(res)), "may be saved");
  assertEquals(store.rows.length, 1);
  assertEquals(cap.lines, [savedLog(store.rows[0].id), toolCallLog("capture_thought", false)]);
});

Deno.test("U314 a public capture whose reply the client cancels unread still logs its saved line and its tool-call line", async () => {
  const { app, store, cap } = world();
  const res = await app.fetch(publicCall("capture_thought", { content: "Reply never read" }));
  await res.body?.cancel();
  // Wait on the condition, not a fixed time: both lines logged, within a bound of 2 seconds.
  for (let waited = 0; cap.lines.length < 2 && waited < 2000; waited += 5) {
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  assertEquals(store.rows.length, 1);
  assertEquals(cap.lines, [savedLog(store.rows[0].id), toolCallLog("capture_thought", true)]);
});
