/**
 * filter.test.mjs: unit tests U1-U20 for filter/filter.mjs (contracts/filter.md).
 *
 * Each test starts the real filter in-process in front of a fake upstream (tests/helpers/upstream.mjs)
 * and sends literal request targets over a plain socket (tests/helpers/raw.mjs). Localhost only.
 *
 * Run: node --test tests/filter.test.mjs   (from recipes/self-hosted-remote-access/)
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createFilter } from "../filter/filter.mjs";
import { startUpstream } from "./helpers/upstream.mjs";
import { rawRequest } from "./helpers/raw.mjs";

const PUBLIC_PATH = "/functions/v1/self-hosted-llm-mcp/public";

/** The filter in front of a fresh fake upstream; `run(fn)` cleans both up. */
async function withFilter(fn, reply) {
  const upstream = await startUpstream(reply);
  const logs = [];
  const filter = createFilter({ upstream: upstream.url, log: (line) => logs.push(line) });
  await new Promise((r) => filter.listen(0, "127.0.0.1", r));
  try {
    return await fn({ port: filter.address().port, upstream, logs });
  } finally {
    filter.closeAllConnections();
    await new Promise((r) => filter.close(r));
    await upstream.close();
  }
}

test("U1 a request for exactly / is forwarded to the upstream as the public address path", async () => {
  await withFilter(async ({ port, upstream }) => {
    const res = await rawRequest(port, "/", { method: "POST", body: "{}" });
    assert.equal(res.status, 200);
    assert.deepEqual(upstream.requests.map((r) => r.target), [PUBLIC_PATH]);
  });
});

test("U2 a query on / is kept on the forwarded public address path", async () => {
  await withFilter(async ({ port, upstream }) => {
    await rawRequest(port, "/?a=1&b=2");
    assert.deepEqual(upstream.requests.map((r) => r.target), [`${PUBLIC_PATH}?a=1&b=2`]);
  });
});

/** Assert `target` gets 404 with an empty body and never reaches the upstream. */
async function assertRefused(port, upstream, target, opts) {
  const res = await rawRequest(port, target, opts);
  assert.equal(res.status, 404, target);
  assert.equal(res.body, "", target);
  assert.deepEqual(upstream.requests.map((r) => r.target), [], target);
}

test("U3 /x gets 404 with an empty body and the upstream records no request", async () => {
  await withFilter(({ port, upstream }) => assertRefused(port, upstream, "/x"));
});

test("U4 // gets 404 and is not forwarded", async () => {
  await withFilter(({ port, upstream }) => assertRefused(port, upstream, "//"));
});

test("U5 /.., /%2e%2e/setup-check and /%2E%2E/setup-check each get 404 and are not forwarded", async () => {
  for (const target of ["/..", "/%2e%2e/setup-check", "/%2E%2E/setup-check"]) {
    await withFilter(({ port, upstream }) => assertRefused(port, upstream, target));
  }
});

test("U6 /..%2fsetup-check, /..%5csetup-check and /\\setup-check each get 404 and are not forwarded", async () => {
  for (const target of ["/..%2fsetup-check", "/..%5csetup-check", "/\\setup-check"]) {
    await withFilter(({ port, upstream }) => assertRefused(port, upstream, target));
  }
});

test("U7 /.well-known/oauth-protected-resource gets 404 and is not forwarded", async () => {
  await withFilter(({ port, upstream }) => assertRefused(port, upstream, "/.well-known/oauth-protected-resource"));
});

test("U8 /public gets 404 and is not forwarded", async () => {
  await withFilter(({ port, upstream }) => assertRefused(port, upstream, "/public"));
});

test("U9 an absolute-form target and the asterisk target each get 404 and are not forwarded", async () => {
  await withFilter(({ port, upstream }) => assertRefused(port, upstream, "http://api-gw:8000/"));
  await withFilter(({ port, upstream }) => assertRefused(port, upstream, "*", { method: "OPTIONS" }));
});

test("U10 GET and DELETE on / are forwarded with their method unchanged", async () => {
  await withFilter(async ({ port, upstream }) => {
    await rawRequest(port, "/", { method: "GET" });
    await rawRequest(port, "/", { method: "DELETE" });
    assert.deepEqual(upstream.requests.map((r) => [r.method, r.target]), [["GET", PUBLIC_PATH], ["DELETE", PUBLIC_PATH]]);
  });
});
