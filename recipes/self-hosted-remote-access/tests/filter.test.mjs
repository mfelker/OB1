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
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { createFilter } from "../filter/filter.mjs";
import { startUpstream } from "./helpers/upstream.mjs";
import { rawRequest } from "./helpers/raw.mjs";
import { PUBLIC_PATH } from "./helpers/stack.mjs";

/** The filter in front of a fresh fake upstream, or of `url` instead; cleans both up after `fn`. */
async function withFilter(fn, reply, url) {
  const upstream = await startUpstream(reply);
  const logs = [];
  const filter = createFilter({ upstream: url ?? upstream.url, log: (line) => logs.push(line) });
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

/** Resolve true once `cond()` holds, false after `ms` (polled every 10 ms). */
async function waitFor(cond, ms = 2000) {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 10))) {
    if (cond()) return true;
  }
  return cond();
}

const FIRST_CHUNK = '{"jsonrpc":"2.0",';
const LAST_CHUNK = '"id":1}';

test("U11 the upstream receives the first request-body chunk before the client sends the last one", async () => {
  await withFilter(async ({ port, upstream }) => {
    const req = http.request({ port, host: "127.0.0.1", path: "/", method: "POST", headers: { "transfer-encoding": "chunked" } });
    const done = new Promise((r) => req.on("response", (res) => { res.resume(); res.on("end", r); }));
    req.write(FIRST_CHUNK);
    const seenEarly = await waitFor(() => upstream.requests[0]?.chunks.length > 0);
    req.end(LAST_CHUNK);
    await done;
    assert.equal(seenEarly, true, "the first chunk reached the upstream while the body was still open");
    assert.equal(upstream.requests[0].chunks.map((c) => c.data).join(""), FIRST_CHUNK + LAST_CHUNK);
  }, (req, res) => req.on("end", () => res.end("ok")));
});

test("U12 the client receives the first reply chunk before the upstream ends its reply", async () => {
  let release;
  const released = new Promise((r) => (release = r));
  let upstreamEnded = false;
  await withFilter(async ({ port }) => {
    await new Promise((resolve) => {
      http.get({ port, host: "127.0.0.1", path: "/" }, (res) => res.once("data", resolve));
    });
    const endedBeforeFirstChunk = upstreamEnded;
    release();
    assert.equal(endedBeforeFirstChunk, false, "the first chunk arrived while the upstream's reply was still open");
  }, async (_req, res) => {
    res.write(FIRST_CHUNK);
    await Promise.race([released, new Promise((r) => setTimeout(r, 2000))]);
    upstreamEnded = true;
    res.end(LAST_CHUNK);
  });
});

test("U13 the upstream sees its own host in Host, not the tunnel's ts.net host", async () => {
  await withFilter(async ({ port, upstream }) => {
    await rawRequest(port, "/");
    assert.equal(upstream.requests[0].headers.host, `127.0.0.1:${upstream.port}`);
  });
});

const SAMPLE_BEARER = "Bearer sample-public-key-for-tests";

test("U14 Authorization reaches the upstream unchanged", async () => {
  await withFilter(async ({ port, upstream }) => {
    await rawRequest(port, "/", { headers: { Authorization: SAMPLE_BEARER } });
    assert.equal(upstream.requests[0].headers.authorization, SAMPLE_BEARER);
  });
});

test("U15 hop-by-hop headers, and any header named in Connection, are not forwarded", async () => {
  await withFilter(async ({ port, upstream }) => {
    await rawRequest(port, "/", {
      headers: {
        Connection: "close, X-Hop", "Keep-Alive": "timeout=5", "Proxy-Connection": "keep-alive",
        TE: "trailers", Trailer: "X-T", Upgrade: "h2c", "Proxy-Authorization": "Basic c2FtcGxl", "X-Hop": "1", "X-End-To-End": "kept",
      },
    });
    const seen = upstream.requests[0].headers;
    for (const h of ["keep-alive", "proxy-connection", "te", "trailer", "upgrade", "proxy-authorization", "x-hop"]) assert.equal(seen[h], undefined, h);
    assert.doesNotMatch(seen.connection ?? "", /x-hop/i);
    assert.equal(seen["x-end-to-end"], "kept");
  });
});

test("U16 the upstream's status, headers and body are returned unchanged", async () => {
  const BODY = '{"error":"unauthorized"}';
  await withFilter(async ({ port }) => {
    const res = await rawRequest(port, "/");
    assert.equal(res.status, 401);
    assert.equal(res.headers["www-authenticate"], 'Bearer realm="public"');
    assert.equal(res.body, BODY);
  }, (_req, res) => { res.writeHead(401, { "WWW-Authenticate": 'Bearer realm="public"', "Content-Length": BODY.length }); res.end(BODY); });
});

/** Port 1 is reserved (tcpmux) and nothing listens on it, so connections to it are refused. */
const UNREACHABLE = "http://127.0.0.1:1";

test("U17 when the upstream can't be reached, the reply is 502 with an empty body", { timeout: 5000 }, async () => {
  await withFilter(async ({ port }) => {
    const res = await rawRequest(port, "/");
    assert.equal(res.status, 502);
    assert.equal(res.body, "");
  }, undefined, UNREACHABLE);
});

test("U80 hop-by-hop headers in the upstream's reply are not returned to the client", async () => {
  await withFilter(async ({ port }) => {
    const res = await rawRequest(port, "/");
    assert.equal(res.headers["keep-alive"], undefined);
    assert.notEqual(res.headers.connection, "keep-alive");
  }, (_req, res) => { res.writeHead(200, { Connection: "keep-alive", "Keep-Alive": "timeout=5" }); res.end("ok"); });
});

const ISO_TIME = "\\d{4}-\\d\\d-\\d\\dT\\d\\d:\\d\\d:\\d\\d\\.\\d{3}Z";

test("U18 each request writes one log line with time, method, forwarded or refused, and the status", async () => {
  await withFilter(async ({ port, logs }) => {
    await rawRequest(port, "/", { method: "POST", body: "{}" });
    await rawRequest(port, "/x");
    assert.equal(logs.length, 2);
    assert.match(logs[0], new RegExp(`^${ISO_TIME} POST forwarded 200$`));
    assert.match(logs[1], new RegExp(`^${ISO_TIME} GET refused 404$`));
  });
});

test("U19 the log line holds no path, query, header value or body text", async () => {
  const SECRET_QUERY = "q=private-question-text";
  const SECRET_BODY = "private-thought-text";
  await withFilter(async ({ port, logs }) => {
    await rawRequest(port, `/?${SECRET_QUERY}`, { method: "POST", headers: { Authorization: SAMPLE_BEARER }, body: SECRET_BODY });
    await rawRequest(port, "/setup-check");
    assert.equal(logs.length, 2, "one line per request");
    const all = logs.join("\n");
    for (const s of [SECRET_QUERY, SECRET_BODY, SAMPLE_BEARER, "sample-public-key", "setup-check", "ts.net"]) assert.doesNotMatch(all, new RegExp(s), s);
  });
});

const FILTER_FILE = fileURLToPath(new URL("../filter/filter.mjs", import.meta.url));

const OBSERVER = new URL("./helpers/observe-child.mjs", import.meta.url).href;

/**
 * Run the filter as a program with `env`. Once it listens, `fn` gets { port, requestedPort, requestedHost,
 * envReads(), stdout() }; see tests/helpers/observe-child.mjs.
 */
async function withProgram(env, fn) {
  const child = spawn(process.execPath, ["--import", OBSERVER, FILTER_FILE], { env: { PATH: process.env.PATH, ...env }, stdio: ["ignore", "pipe", "inherit", "ipc"] });
  let stdout = "";
  child.stdout.on("data", (c) => (stdout += c));
  try {
    const started = await new Promise((resolve, reject) => {
      child.once("message", resolve);
      child.once("exit", (code) => reject(new Error(`the filter exited with ${code} before listening`)));
    });
    const envReads = () => new Promise((resolve) => { child.once("message", (m) => resolve(m.envReads)); child.send("reads"); });
    await fn({ ...started, envReads, stdout: () => stdout });
  } finally { child.kill(); }
}

test("U81 run as a program, the filter listens on PORT, forwards / to UPSTREAM and logs to stdout", { timeout: 10000 }, async () => {
  const upstream = await startUpstream();
  try {
    await withProgram({ PORT: "18473", UPSTREAM: upstream.url }, async ({ port, requestedPort, requestedHost, stdout }) => {
      assert.equal(requestedPort, 18473);
      assert.equal(requestedHost, "every interface", "the tunnel container must reach it");
      const res = await rawRequest(port, "/");
      assert.equal(res.status, 200);
      assert.deepEqual(upstream.requests.map((r) => r.target), [PUBLIC_PATH]);
      assert.ok(await waitFor(() => / GET forwarded 200\n/.test(stdout())), stdout());
    });
  } finally { await upstream.close(); }
});

test("U20 the filter reads only PORT and UPSTREAM from its environment, even when key settings are there", { timeout: 10000 }, async () => {
  const KEY = "a-key-the-filter-must-not-read";
  const env = { PORT: "18473", UPSTREAM: UNREACHABLE, MCP_PUBLIC_ACCESS_KEY: KEY, MCP_ACCESS_KEY: KEY, OB1_PUBLIC_KEY: KEY, TS_AUTHKEY: KEY, TUNNEL_TOKEN: KEY };
  await withProgram(env, async ({ port, envReads }) => {
    assert.equal((await rawRequest(port, "/")).status, 502, "a forwarded request");
    assert.equal((await rawRequest(port, "/x")).status, 404, "a refused request");
    assert.deepEqual(await envReads(), ["PORT", "UPSTREAM"]);
  });
});

test("U20b the filter's source names no key setting and reads only UPSTREAM and PORT from its environment", () => {
  const source = readFileSync(FILTER_FILE, "utf8");
  const read = [...source.matchAll(/process\.env\.([A-Za-z_][A-Za-z0-9_]*)|process\.env\[/g)].map((m) => m[1] ?? "<computed>");
  assert.deepEqual([...new Set(read)].sort(), ["PORT", "UPSTREAM"]);
  assert.doesNotMatch(source, /KEY|SECRET|TOKEN/i);
});
