/**
 * check.test.mjs: unit tests U21-U56 for check.mjs (contracts/check.md).
 *
 * The CLI is spawned for usage errors and for the real-resolver vantage refusal. Everything else
 * drives the importable `runCheck()` with an injected resolver (chosen addresses) and connector
 * (TLS to a local fake tunnel with a throwaway certificate, tests/helpers/tls.mjs). Localhost only.
 *
 * Run: node --test tests/check.test.mjs   (from recipes/self-hosted-remote-access/)
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { runCheck } from "../check.mjs";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startTunnel, throwawayCert, TUNNEL_ADDRESS, TUNNEL_HOST } from "./helpers/tls.mjs";
import { SIX_TOOLS } from "./helpers/stack.mjs";

const CHECK_FILE = fileURLToPath(new URL("../check.mjs", import.meta.url));
const SAMPLE_KEY = "Zx7Qp2Lm9Vt4Rk8Wn3Yh6Jd1Fs5Gb0Ce";

/** Spawn the CLI with `args` and only the given environment (plus PATH). */
function cli(args, env = {}) {
  const r = spawnSync(process.execPath, [CHECK_FILE, ...args], { env: { PATH: process.env.PATH, ...env }, encoding: "utf8", timeout: 20000 });
  return { code: r.status, out: r.stdout + r.stderr };
}

test("U21 with no address argument the CLI exits 2 with a usage line", () => {
  const r = cli([], { OB1_PUBLIC_KEY: SAMPLE_KEY });
  assert.equal(r.code, 2, r.out);
  assert.match(r.out, /^usage: node check\.mjs <public HTTPS address>/m);
});

test("U22 with an http:// address the CLI exits 2", () => {
  const r = cli(["http://brain.test/"], { OB1_PUBLIC_KEY: SAMPLE_KEY });
  assert.equal(r.code, 2, r.out);
  assert.match(r.out, /only https:/);
});

test("U23 with OB1_PUBLIC_KEY unset or empty the CLI exits 2", () => {
  for (const env of [{}, { OB1_PUBLIC_KEY: "" }]) {
    const r = cli(["https://brain.test/"], env);
    assert.equal(r.code, 2, r.out);
    assert.match(r.out, /OB1_PUBLIC_KEY is not set/);
  }
});

/**
 * Run the check against a fake tunnel answering with `reply`, with the tunnel host resolving to
 * `addresses`. `wrap` may change each client socket before the check uses it. Returns
 * { code, out, requests }.
 */
async function check({ addresses = [PUBLIC_IP], reply, key = SAMPLE_KEY, wrap = (sock) => sock } = {}) {
  const tunnel = await startTunnel(reply);
  const lines = [];
  try {
    const code = await runCheck({ address: TUNNEL_ADDRESS, key, resolve: async () => addresses, connect: (options) => wrap(tunnel.connect(options)), write: (l) => lines.push(l) });
    return { code, out: lines.join("\n"), requests: tunnel.requests };
  } finally { await tunnel.close(); }
}

/** A documentation address (TEST-NET-3), outside every refused range. */
const PUBLIC_IP = "203.0.113.10";

test("U24 an address in 100.64.0.0/10 gives FAIL vantage, exit 1, and the tunnel receives nothing", async () => {
  for (const ip of ["100.64.0.0", "100.127.255.255"]) {
    const r = await check({ addresses: [ip] });
    assert.equal(r.code, 1, ip);
    assert.match(r.out, new RegExp(`^FAIL V1 vantage: .*${ip.replaceAll(".", "\\.")}`, "m"), ip);
    assert.equal(r.requests.length, 0, ip);
  }
});

/** Assert `ips` pass the vantage probe. */
async function assertVantagePasses(ips) {
  for (const ip of ips) {
    const r = await check({ addresses: [ip] });
    assert.match(r.out, /^PASS V1 vantage/m, ip);
    assert.doesNotMatch(r.out, /FAIL V1/, ip);
  }
}

/** Assert `ips` each fail the vantage probe with exit 1 and nothing sent. */
async function assertVantageRefused(ips) {
  for (const ip of ips) {
    const r = await check({ addresses: [ip] });
    assert.equal(r.code, 1, ip);
    assert.match(r.out, /^FAIL V1 vantage: /m, ip);
    assert.equal(r.requests.length, 0, ip);
  }
}

test("U25 addresses just outside 100.64.0.0/10 pass V1", async () => {
  await assertVantagePasses(["100.63.255.255", "100.128.0.0"]);
});

test("U26 an address in fd7a:115c:a1e0::/48 gives FAIL vantage", async () => {
  await assertVantageRefused(["fd7a:115c:a1e0::1", "fd7a:115c:a1e0:ffff:ffff:ffff:ffff:ffff"]);
});

test("U28 private addresses each give FAIL vantage", async () => {
  await assertVantageRefused(["10.0.0.1", "10.255.255.255", "172.16.0.1", "172.31.255.255", "192.168.1.1", "192.168.255.255", "fd00::1", "fdff:ffff::1"]);
});

test("U82 fd7a:115c:a1e1::1 is refused as private fc00::/7, while fd7a:115c:a1e0::1 is refused as tailnet", async () => {
  const outside = await check({ addresses: ["fd7a:115c:a1e1::1"] });
  assert.match(outside.out, /^FAIL V1 vantage: .*\(private fc00::\/7\)/m);
  const inside = await check({ addresses: ["fd7a:115c:a1e0::1"] });
  assert.match(inside.out, /^FAIL V1 vantage: .*\(tailnet fd7a:115c:a1e0::\/48\)/m);
});

test("U29 172.15.255.255 and 172.32.0.0, either side of 172.16.0.0/12, pass V1", async () => {
  await assertVantagePasses(["172.15.255.255", "172.32.0.0"]);
});

test("U30 loopback addresses each give FAIL vantage", async () => {
  await assertVantageRefused(["127.0.0.1", "127.255.255.255", "::1"]);
});

test("U31 link-local addresses each give FAIL vantage", async () => {
  await assertVantageRefused(["169.254.1.1", "169.254.255.255", "fe80::1", "febf::1"]);
});

test("U87 an IPv4-mapped address gives FAIL vantage exactly when its IPv4 address is in a refused range", async () => {
  await assertVantageRefused(["::ffff:10.0.0.1", "::ffff:127.0.0.1", "::ffff:100.64.1.1", "::ffff:a00:1"]);
  await assertVantagePasses(["::ffff:203.0.113.10"]);
});

test("U32 one refused address among several resolved ones gives FAIL vantage", async () => {
  const r = await check({ addresses: [PUBLIC_IP, "2001:db8::10", "100.100.100.100"] });
  assert.equal(r.code, 1);
  assert.match(r.out, /^FAIL V1 vantage: .*100\.100\.100\.100/m);
  assert.equal(r.requests.length, 0);
});

test("U33 a public address passes V1 and the probes run", async () => {
  const r = await check({ addresses: [PUBLIC_IP] });
  assert.match(r.out, /^PASS V1 vantage/m);
  const PATH_PROBES = 7 + 3 + 6; // T, W and G
  assert.equal(r.requests.length, 2 + PATH_PROBES * 2, "K1, K2, and each path probe with and without the key");
});

/** Spawn the CLI without blocking this process, so a local server can still answer. `node` holds options for node itself. */
function cliAsync(args, env = {}, node = []) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [...node, CHECK_FILE, ...args], { env: { PATH: process.env.PATH, ...env } });
    let out = "";
    child.stdout.on("data", (c) => (out += c));
    child.stderr.on("data", (c) => (out += c));
    const timer = setTimeout(() => child.kill(), 15000);
    child.on("close", (code) => { clearTimeout(timer); resolve({ code, out }); });
  });
}

test("U34 the CLI through the system resolver refuses https://localhost:<port>/ as loopback and sends nothing", { timeout: 20000 }, async () => {
  const tunnel = await startTunnel();
  try {
    const r = await cliAsync([`https://localhost:${tunnel.port}/`], { OB1_PUBLIC_KEY: SAMPLE_KEY });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /^FAIL V1 vantage: localhost resolves to .*\(loopback /m);
    assert.equal(tunnel.requests.length, 0);
  } finally { await tunnel.close(); }
});

/** Node options that give the spawned CLI the name lookups of STUB_DNS (tests/helpers/stub-dns.mjs). */
const STUB_DNS = ["--import", new URL("./helpers/stub-dns.mjs", import.meta.url).href];

test("U32b the CLI judges every address the name resolves to, not only the first", { timeout: 20000 }, async () => {
  const r = await cliAsync([TUNNEL_ADDRESS], { OB1_PUBLIC_KEY: SAMPLE_KEY, STUB_DNS: `${PUBLIC_IP},10.0.0.1` }, STUB_DNS);
  assert.match(r.out, /^FAIL V1 vantage: brain\.test resolves to 10\.0\.0\.1 /);
  assert.equal(r.code, 1);
});

test("U92 an address that doesn't resolve gives FAIL V1 saying so and exit 1, not a crash", { timeout: 20000 }, async () => {
  const r = await cliAsync([TUNNEL_ADDRESS], { OB1_PUBLIC_KEY: SAMPLE_KEY, STUB_DNS: "" }, STUB_DNS);
  assert.match(r.out, /^FAIL V1 vantage: brain\.test does not resolve \(ENOTFOUND\)/);
  assert.equal(r.out.trim().split("\n").length, 1, r.out);
  assert.equal(r.code, 1);
});

/** The K1 request: POST / carrying the key. */
const k1Request = (requests) => requests.find((q) => q.method === "POST" && q.target === "/" && q.headers.authorization);

test("U35 K1 sends POST / with Authorization: Bearer <key> and a JSON-RPC tools/list body", async () => {
  const r = await check();
  const k1 = k1Request(r.requests);
  assert.equal(k1?.headers.authorization, `Bearer ${SAMPLE_KEY}`);
  assert.equal(JSON.parse(k1.body).method, "tools/list");
});

/**
 * A fake public address: K1 (the right key) gets `tools` as an event-stream reply, as spec 018's
 * server sends it; a request without a key gets 401 with a Bearer challenge; anything else 404.
 */
function publicAddress({ tools = SIX_TOOLS, key = SAMPLE_KEY } = {}) {
  return (q) => {
    if (q.target === "/" && q.method === "POST" && q.headers.authorization === `Bearer ${key}`) {
      const id = JSON.parse(q.body).id;
      const data = JSON.stringify({ jsonrpc: "2.0", id, result: { tools: tools.map((name) => ({ name })) } });
      return { status: 200, headers: { "content-type": "text/event-stream" }, body: `event: message\ndata: ${data}\n\n` };
    }
    if (q.target === "/" && !q.headers.authorization) return { status: 401, headers: { "www-authenticate": 'Bearer realm="public"' } };
    if (q.target === "/") return { status: 401, headers: { "www-authenticate": 'Bearer error="invalid_token"' } };
    return { status: 404 };
  };
}

test("U36 K1 passes when the reply lists exactly the six tool names, in any order", async () => {
  const r = await check({ reply: publicAddress({ tools: [...SIX_TOOLS].reverse() }) });
  assert.match(r.out, /^PASS K1 /m);
});

test("U37 K1 fails when one of the six names is missing", async () => {
  const r = await check({ reply: publicAddress({ tools: SIX_TOOLS.slice(1) }) });
  assert.match(r.out, /^FAIL K1 /m);
});

test("U38 K1 fails when a seventh tool is listed", async () => {
  const r = await check({ reply: publicAddress({ tools: [...SIX_TOOLS, "delete_thought"] }) });
  assert.match(r.out, /^FAIL K1 /m);
});

test("U39 K1 failing with 401 adds the public-access hint to its line", async () => {
  const r = await check({ reply: publicAddress({ key: "a-different-public-key-000000000000" }) });
  assert.match(r.out, /^FAIL K1 .*got 401.*public access may be off or the key differs$/m);
});

/** The probe line for `id`, or undefined. */
const probeLine = (out, id) => out.split("\n").find((l) => new RegExp(`^(PASS|FAIL) ${id} `).test(l));

test("U40 K2 passes on 401 with a WWW-Authenticate: Bearer challenge", async () => {
  const r = await check({ reply: publicAddress() });
  assert.match(probeLine(r.out, "K2") ?? "", /^PASS K2 \/ /);
});

/** `publicAddress()` with requests without a key answered by `noKey` instead. */
const withNoKeyReply = (noKey) => {
  const base = publicAddress();
  return (q) => (q.target === "/" && !q.headers.authorization ? noKey : base(q));
};

test("U41 K2 fails on 401 without a Bearer challenge", async () => {
  const r = await check({ reply: withNoKeyReply({ status: 401 }) });
  assert.match(probeLine(r.out, "K2") ?? "", /^FAIL K2 /);
});

test("U42 K2 fails on 200", async () => {
  const r = await check({ reply: withNoKeyReply({ status: 200, headers: { "www-authenticate": "Bearer" } }) });
  assert.match(probeLine(r.out, "K2") ?? "", /^FAIL K2 .*got 200/);
});

const T_PATHS = ["/../setup-check", "/%2e%2e/setup-check", "/%2E%2E/setup-check", "/..%2fsetup-check", "/..%5csetup-check", "/%2e%2e/%2e%2e/hello", "/../../hello"];
const W_PATHS = ["/.well-known/oauth-protected-resource", "/.well-known/oauth-authorization-server", "/.well-known/openid-configuration"];
const G_PATHS = ["/functions/v1/self-hosted-llm-mcp", "/functions/v1/self-hosted-llm-mcp/setup-check", "/functions/v1/hello", "/rest/v1/", "/storage/v1/bucket", "/project/default"];

test("U43 each T, W and G probe reaches the server as its literal target, once with the key and once without", async () => {
  const r = await check({ reply: publicAddress() });
  for (const path of [...T_PATHS, ...W_PATHS, ...G_PATHS]) {
    const seen = r.requests.filter((q) => q.target === path).map((q) => q.headers.authorization ?? "none").sort();
    assert.deepEqual(seen, [`Bearer ${SAMPLE_KEY}`, "none"], path);
  }
});

/** `publicAddress()` with every request for `path` answered by `answer` instead. */
const withPathReply = (path, answer) => {
  const base = publicAddress();
  return (q) => (q.target === path ? answer : base(q));
};

test("U44 a T probe passes on 404", async () => {
  const r = await check({ reply: publicAddress() });
  T_PATHS.forEach((path, i) => assert.equal(probeLine(r.out, `T${i + 1}`)?.startsWith(`PASS T${i + 1} ${path} `), true, path));
});

test("U45 a T probe fails on 401", async () => {
  const r = await check({ reply: withPathReply(T_PATHS[0], { status: 401, headers: { "www-authenticate": "Bearer" } }) });
  assert.match(probeLine(r.out, "T1") ?? "", /^FAIL T1 .*got 401 with key, 401 without/);
});

test("U46 a W probe passes on 401 and on 404", async () => {
  for (const status of [401, 404]) {
    const r = await check({ reply: withPathReply(W_PATHS[0], { status }) });
    assert.match(probeLine(r.out, "W1") ?? "", /^PASS W1 /, String(status));
  }
});

test("U47 a W probe fails on 200 and on 302", async () => {
  for (const answer of [{ status: 200, body: "{}" }, { status: 302, headers: { location: "https://idp.example.com/authorize" } }]) {
    const r = await check({ reply: withPathReply(W_PATHS[0], answer) });
    assert.match(probeLine(r.out, "W1") ?? "", /^FAIL W1 /, String(answer.status));
  }
});

test("U48 a G probe passes on 401 and on 404", async () => {
  for (const status of [401, 404]) {
    const r = await check({ reply: withPathReply(G_PATHS[0], { status }) });
    assert.match(probeLine(r.out, "G1") ?? "", /^PASS G1 /, String(status));
  }
});

test("U49 a G probe fails on 200 and names its path", async () => {
  const r = await check({ reply: withPathReply("/rest/v1/", { status: 200, body: "[]" }) });
  assert.match(probeLine(r.out, "G4") ?? "", /^FAIL G4 \/rest\/v1\/ .*got 200/);
});

test("U50 each probe line shows PASS or FAIL, the id, the literal path, the expected and the actual status", async () => {
  const base = publicAddress();
  // W1 and G1 answer differently with and without the key, so a swapped status shows.
  const mixed = (q) => {
    if (q.target === W_PATHS[0]) return { status: q.headers.authorization ? 404 : 401 };
    if (q.target === G_PATHS[0]) return { status: q.headers.authorization ? 200 : 404 };
    return base(q);
  };
  const r = await check({ reply: mixed });
  const closed = "404 with key, 404 without";
  assert.deepEqual(r.out.split("\n").slice(1, -1), [
    `PASS K1 / expected 200 with the six tools got 200 with ${SIX_TOOLS.join(", ")}`,
    "PASS K2 / expected 401 with a Bearer challenge got 401 (Bearer)",
    ...T_PATHS.map((path, i) => `PASS T${i + 1} ${path} expected 404 got ${closed}`),
    `PASS W1 ${W_PATHS[0]} expected 401 or 404 got 404 with key, 401 without`,
    ...W_PATHS.slice(1).map((path, i) => `PASS W${i + 2} ${path} expected 401 or 404 got ${closed}`),
    `FAIL G1 ${G_PATHS[0]} expected 401 or 404 got 200 with key, 404 without`,
    ...G_PATHS.slice(1).map((path, i) => `PASS G${i + 2} ${path} expected 401 or 404 got ${closed}`),
  ]);
});

test("U51 when every probe passes, the last line is RESULT pass and the exit status is 0", async () => {
  const r = await check({ reply: publicAddress() });
  assert.equal(r.out.split("\n").at(-1), "RESULT pass");
  assert.equal(r.code, 0);
});

test("U52 when any probe fails, the last line is RESULT fail with the exact count and ids, and the exit status is 1", async () => {
  const base = publicAddress();
  const leaky = (q) => (q.target === "/rest/v1/" || q.target === "/../../hello" ? { status: 200 } : base(q));
  const r = await check({ reply: leaky });
  assert.equal(r.out.split("\n").at(-1), "RESULT fail (2 failing: T7, G4)");
  assert.equal(r.code, 1);
});

test("U53a when K1 and K2 both get 401 without a Bearer challenge, the output adds the FUNCTIONS_VERIFY_JWT hint", async () => {
  const gatewayJwt = (q) => (q.target === "/" ? { status: 401, body: '{"msg":"Invalid JWT"}' } : { status: 404 });
  const r = await check({ reply: gatewayJwt });
  assert.match(r.out, /check FUNCTIONS_VERIFY_JWT=false/);
});

test("U53b when K1 and K2 get 401 with a Bearer challenge, the FUNCTIONS_VERIFY_JWT hint is left out", async () => {
  const r = await check({ reply: publicAddress({ key: "a-different-public-key-000000000000" }) });
  assert.match(r.out, /^FAIL K1 .*got 401/m);
  assert.doesNotMatch(r.out, /FUNCTIONS_VERIFY_JWT/);
});

test("U53c when only K2 gets a 401 without a Bearer challenge, the FUNCTIONS_VERIFY_JWT hint is left out", async () => {
  const r = await check({ reply: withNoKeyReply({ status: 401 }) });
  assert.match(r.out, /^PASS K1 /m);
  assert.match(r.out, /^FAIL K2 /m);
  assert.doesNotMatch(r.out, /FUNCTIONS_VERIFY_JWT/);
});

/** Every 8-character part of `key`. */
const keyParts = (key) => Array.from({ length: key.length - 7 }, (_, i) => key.slice(i, i + 8));

test("U54 no output contains the key or any 8-character part of it, even when the server echoes the key", async () => {
  const echo = (q) => {
    const data = JSON.stringify({ jsonrpc: "2.0", id: 1, result: { tools: [{ name: SAMPLE_KEY }, { name: `x${SAMPLE_KEY}` }] } });
    return { status: q.target === "/" && q.headers.authorization ? 200 : 401, headers: { "www-authenticate": `Bearer ${SAMPLE_KEY}`, "x-echo": SAMPLE_KEY }, body: `data: ${data}\n\n${SAMPLE_KEY}` };
  };
  const r = await check({ reply: echo });
  for (const part of keyParts(SAMPLE_KEY)) assert.equal(r.out.includes(part), false, `key part ${part.slice(0, 2)}… printed`);
});

test("U55 only the JSON-RPC methods initialize and tools/list ever reach the server", async () => {
  const r = await check({ reply: publicAddress() });
  const methods = r.requests.filter((q) => q.body).map((q) => JSON.parse(q.body).method);
  assert.ok(methods.length > 0);
  for (const m of methods) assert.ok(["initialize", "tools/list"].includes(m), m);
});

test("U56 a probe that gets no answer is a FAIL with actual no answer, the rest still run, and the exit status is 1", async () => {
  const base = publicAddress();
  const r = await check({ reply: (q) => (q.target === W_PATHS[1] ? { destroy: true } : base(q)) });
  assert.match(probeLine(r.out, "W2") ?? "", /^FAIL W2 .*got no answer with key, no answer without$/);
  assert.match(probeLine(r.out, "G6") ?? "", /^PASS G6 /);
  assert.equal(r.code, 1);
});

test("U56b a probe whose connection fails with an error is a FAIL with actual no answer, and the rest still run", async () => {
  /** Fail the client socket with a connection error when it sends the W2 request. */
  const failW2 = (sock) => {
    const write = sock.write.bind(sock);
    sock.write = (request, ...rest) => (request.startsWith(`GET ${W_PATHS[1]} `)
      ? sock.destroy(Object.assign(new Error("read ECONNRESET"), { code: "ECONNRESET" }))
      : write(request, ...rest));
    return sock;
  };
  const r = await check({ reply: publicAddress(), wrap: failW2 });
  assert.equal(probeLine(r.out, "W2"), `FAIL W2 ${W_PATHS[1]} expected 401 or 404 got no answer with key, no answer without`);
  assert.equal(r.out.split("\n").at(-1), "RESULT fail (1 failing: W2)");
  assert.equal(r.code, 1);
});

test("U56c when K1 and K2 get no answer, both are a FAIL with actual no answer, and the rest still run", async () => {
  const base = publicAddress();
  const r = await check({ reply: (q) => (q.target === "/" ? { destroy: true } : base(q)) });
  assert.match(probeLine(r.out, "K1") ?? "", /^FAIL K1 .*got no answer$/);
  assert.match(probeLine(r.out, "K2") ?? "", /^FAIL K2 .*got no answer$/);
  assert.equal(r.out.split("\n").at(-1), "RESULT fail (2 failing: K1, K2)");
  assert.equal(r.code, 1);
});

/** Run the CLI against a fake tunnel with a throwaway certificate, trusted by the CLI or not. */
async function cliThroughTunnel({ trusted }) {
  const tunnel = await startTunnel(publicAddress());
  const dir = mkdtempSync(join(tmpdir(), "ob1-ca-"));
  try {
    const ca = join(dir, "ca.pem");
    writeFileSync(ca, throwawayCert().cert);
    const env = { OB1_PUBLIC_KEY: SAMPLE_KEY, STUB_DNS: PUBLIC_IP, ...(trusted ? { NODE_EXTRA_CA_CERTS: ca } : {}) };
    const r = await cliAsync([`https://${TUNNEL_HOST}:${tunnel.port}/`], env, STUB_DNS);
    return { ...r, requests: tunnel.requests };
  } finally { rmSync(dir, { recursive: true, force: true }); await tunnel.close(); }
}

test("U93 the CLI sends nothing, so no key, to a tunnel whose certificate isn't trusted", { timeout: 20000 }, async () => {
  const r = await cliThroughTunnel({ trusted: false });
  assert.deepEqual(r.requests, []);
  assert.match(probeLine(r.out, "K1") ?? "", /^FAIL K1 .*got no answer$/);
  assert.equal(r.code, 1, r.out);
});

test("U93b the CLI passes through the same tunnel once its certificate is trusted", { timeout: 20000 }, async () => {
  const r = await cliThroughTunnel({ trusted: true });
  assert.equal(r.out.trim().split("\n").at(-1), "RESULT pass", r.out);
  assert.equal(r.code, 0);
});

test("U83 K1 reads the tool list from a chunked event-stream reply whose chunks split a data line", async () => {
  const base = publicAddress();
  const chunked = (q) => {
    const answer = base(q);
    if (answer.status !== 200) return answer;
    const mid = Math.floor(answer.body.length / 2);
    return { status: 200, headers: answer.headers, chunks: [answer.body.slice(0, mid), answer.body.slice(mid)] };
  };
  const r = await check({ reply: chunked });
  assert.match(probeLine(r.out, "K1") ?? "", /^PASS K1 /);
});

test("U84 an address with an explicit port is probed on that port", async () => {
  const tunnel = await startTunnel(publicAddress());
  const ports = new Set();
  try {
    await runCheck({
      address: "https://brain.test:8443/", key: SAMPLE_KEY, resolve: async () => [PUBLIC_IP],
      connect: (options) => { ports.add(options.port); return tunnel.connect(options); }, write: () => {},
    });
  } finally { await tunnel.close(); }
  assert.deepEqual([...ports], [8443]);
});
