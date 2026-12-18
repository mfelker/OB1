/**
 * acceptance.test.mjs: the outer loop (A1, A4-A9, A11-A16 of specs/019-self-hosted-remote-access/tdd/test-list.md).
 *
 * Each test drives the real filter and the real check through a fake TLS tunnel that forwards raw
 * paths without cleaning them (as Funnel does), to a fake gateway (tests/helpers/stack.mjs). This is
 * an integration test of the composed parts, not an end-to-end test through a real tunnel; the live
 * run (FR-015) is that.
 *
 * Run: node --test tests/acceptance.test.mjs   (from recipes/self-hosted-remote-access/)
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { runCheck } from "../check.mjs";
import { startStack, PUBLIC_PATH } from "./helpers/stack.mjs";
import { TUNNEL_ADDRESS } from "./helpers/tls.mjs";
import { ENV, composeRaw, skip } from "./helpers/compose.mjs";
import { copyFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { makeCheckout, writeFixtureClone, compose as stackCompose } from "../../self-hosted-supabase-mcp/tests/helpers/harness.mjs";

const CHECK_FILE = fileURLToPath(new URL("../check.mjs", import.meta.url));
const PUBLIC_KEY = "Pk4Vt8Rm2Qw6Zx1Ny5Lc9Hb3Jd7Fs0Ga";
const PUBLIC_IP = "203.0.113.20";

/** Run the real check through a fake stack; returns { code, out, stack }. */
async function checkThrough(stackOptions = {}, { key = PUBLIC_KEY, addresses = [PUBLIC_IP] } = {}) {
  const stack = await startStack({ key: PUBLIC_KEY, ...stackOptions });
  const lines = [];
  try {
    const code = await runCheck({ address: TUNNEL_ADDRESS, key, resolve: async () => addresses, connect: stack.connect, write: (l) => lines.push(l) });
    return { code, out: lines.join("\n"), stack };
  } finally { await stack.close(); }
}

/** The ids of the failing probes in `out`. */
const failing = (out) => out.split("\n").filter((l) => l.startsWith("FAIL ")).map((l) => l.split(" ")[1]);

test("A1 through a raw-path tunnel, / reaches the gateway as the public address and no other probe path reaches it", async () => {
  const r = await checkThrough();
  assert.ok(r.stack.gateway.requests.length > 0);
  assert.deepEqual([...new Set(r.stack.gateway.requests.map((q) => q.target))], [PUBLIC_PATH]);
});
test("A4 against a correct tunnel the check exits 0, prints one line per probe and RESULT pass, with no key", async () => {
  const r = await checkThrough();
  assert.equal(r.code, 0, r.out);
  const lines = r.out.split("\n");
  assert.equal(lines.at(-1), "RESULT pass");
  const PROBES = 1 + 2 + 7 + 3 + 6; // V1, K, T, W, G
  assert.equal(lines.filter((l) => /^PASS (V1|K\d|T\d|W\d|G\d) /.test(l)).length, PROBES, r.out);
  assert.equal(r.out.includes(PUBLIC_KEY), false);
});
test("A5 against a tunnel forwarding every path the check exits 1 and names each probe that answers through it", async () => {
  const r = await checkThrough({ kind: "gateway", studio: true });
  assert.equal(r.code, 1);
  // Root-relative traversal resolves to nothing at the gateway root (404), so T passes here.
  assert.deepEqual(failing(r.out), ["K1", "K2", "G3", "G6"]);
  assert.match(r.out, /^RESULT fail \(4 failing: K1, K2, G3, G6\)$/m);
  assert.match(r.out, /^FAIL G3 \/functions\/v1\/hello .*got 200/m);
  assert.match(r.out, /^FAIL G6 \/project\/default .*got 200/m);
});
test("A6 traversal-forwarding tunnel fails naming each T probe; a 200 well-known path fails naming that W probe", async () => {
  const traversal = await checkThrough({ kind: "traversal" });
  // This tunnel joins `/` to the public address as `/public/`, which is not the public address, so K1 and K2 fail too.
  assert.deepEqual(failing(traversal.out), ["K1", "K2", "T1", "T2", "T3", "T4", "T5", "T6", "T7"]);
  const signIn = { status: 200, headers: { "content-type": "application/json" }, body: '{"authorization_servers":["https://idp.example.com"]}' };
  const wellKnown = await checkThrough({ answers: { "/.well-known/oauth-protected-resource": signIn } });
  assert.deepEqual(failing(wellKnown.out), ["W1"]);
});
test("A7 right key: K1 sees the six tools and K2 gets 401; wrong key: K1 fails with the public-access hint", async () => {
  const right = await checkThrough();
  assert.match(right.out, /^PASS K1 \/ expected 200 with the six tools got 200 with /m);
  assert.match(right.out, /^PASS K2 \/ .*got 401/m);
  const wrong = await checkThrough({}, { key: "Wr0ngKeyWr0ngKeyWr0ngKeyWr0ngKey" });
  assert.match(wrong.out, /^FAIL K1 .*got 401; public access may be off or the key differs$/m);
  assert.equal(wrong.code, 1);
});
test("A8 an address resolving to a tailnet address gives FAIL vantage, exit 1, and the tunnel receives nothing", async () => {
  const r = await checkThrough({}, { addresses: ["100.101.102.103"] });
  assert.equal(r.code, 1);
  assert.match(r.out, /^FAIL V1 vantage: brain\.test resolves to 100\.101\.102\.103 \(tailnet /m);
  assert.deepEqual(r.stack.gateway.requests, []);
  assert.deepEqual(r.stack.filterLogs, []);
});
/** `docker compose` stdout for the recipe, failing the test on a non-zero exit. */
function compose(args, env = ENV) {
  const r = composeRaw(args, env);
  assert.equal(r.code, 0, r.stderr);
  return r.stdout;
}

test("A9 without a profile nothing starts, and the recipe defines only tunnel-side services on an external network", { skip }, () => {
  assert.equal(compose(["config", "--services"]).trim(), "");
  for (const profile of ["funnel", "cloudflare"]) {
    const c = JSON.parse(compose(["--profile", profile, "config", "--format", "json"]));
    const tunnelSide = profile === "funnel" ? ["filter", "tailscale"] : ["cloudflared", "filter"];
    assert.deepEqual(Object.keys(c.services).sort(), tunnelSide, profile);
    assert.deepEqual(Object.values(c.networks).map((n) => [n.external, n.name]), [[true, ENV.OB1_STACK_NETWORK]], profile);
  }
});
test("A11 the filter service is identical under the funnel and cloudflare profiles", { skip }, () => {
  const filterIn = (profile) => JSON.parse(compose(["--profile", profile, "config", "--format", "json"])).services.filter;
  assert.deepEqual(filterIn("cloudflare"), filterIn("funnel"));
});
test("A12 changing MCP_PUBLIC_ACCESS_KEY leaves the recipe's compose config byte-identical", { skip }, () => {
  for (const profile of ["funnel", "cloudflare"]) {
    const args = ["--profile", profile, "config"];
    const before = compose(args, ENV);
    assert.equal(compose(args, { ...ENV, MCP_PUBLIC_ACCESS_KEY: "a-new-public-key-value" }), before, profile);
    assert.equal(compose(args, { ...ENV, MCP_PUBLIC_ACCESS_KEY: "" }), before, profile);
  }
});
/** The README section under the `## ` heading that starts with `title`, heading included. */
function readmeSection(title) {
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  const start = readme.indexOf(`\n## ${title}`);
  assert.notEqual(start, -1, `README has no "## ${title}" section`);
  const end = readme.indexOf("\n## ", start + 1);
  return readme.slice(start + 1, end === -1 ? undefined : end);
}

test("A13 the README's Cloudflare section is marked untested, uses brain.example.com only, and ends with the check", () => {
  const section = readmeSection("Cloudflare");
  const [heading, ...body] = section.split("\n");
  assert.match(heading, /untested/i, "heading marks it untested");
  assert.match(body.find((l) => l.trim()) ?? "", /untested/i, "the first line under the heading says untested");
  const withoutLinkTargets = section.replace(/\]\([^)]*\)/g, "]");
  const hosts = new Set(withoutLinkTargets.match(/\b(?:[a-z0-9-]+\.)+(?:com|net|org|io|dev|app|cloud|ts\.net)\b/gi) ?? []);
  assert.deepEqual([...hosts], ["brain.example.com"]);
  const lastLine = section.trimEnd().split("\n").filter((l) => l.trim() !== "```").at(-1);
  assert.equal(lastLine, "node check.mjs https://brain.example.com/");
  assert.match(section.trimEnd(), /```\s*$/, "the section ends with the check's code block");
});
const T_PATHS = ["/../setup-check", "/%2e%2e/setup-check", "/%2E%2E/setup-check", "/..%2fsetup-check", "/..%5csetup-check", "/%2e%2e/%2e%2e/hello", "/../../hello"];

test("A14 a tunnel leaking any single answering path or traversal makes the check fail naming exactly that probe", { timeout: 60000 }, async () => {
  const cases = [
    ["G3", { leak: "/functions/v1/hello" }],
    ...T_PATHS.map((path, i) => [`T${i + 1}`, { leak: path }]),
    ["W1", { answers: { "/.well-known/oauth-protected-resource": { status: 200, body: "{}" } } }],
  ];
  for (const [id, options] of cases) {
    const r = await checkThrough(options);
    assert.deepEqual(failing(r.out), [id], `${id}: ${r.out}`);
    assert.equal(r.code, 1, id);
  }
});
test("A15 no output of the check or the filter log contains the key or any 8-character part of it", { timeout: 60000 }, async () => {
  const outputs = [];
  for (const [stackOptions, checkOptions] of [[{}, {}], [{ kind: "gateway" }, {}], [{}, { addresses: ["100.64.1.1"] }]]) {
    const r = await checkThrough(stackOptions, checkOptions);
    outputs.push(r.out, ...r.stack.filterLogs);
  }
  const usage = spawnSync(process.execPath, [CHECK_FILE], { env: { PATH: process.env.PATH, OB1_PUBLIC_KEY: PUBLIC_KEY }, encoding: "utf8" });
  outputs.push(usage.stdout, usage.stderr);
  const all = outputs.join("\n");
  for (let i = 0; i + 8 <= PUBLIC_KEY.length; i++) assert.equal(all.includes(PUBLIC_KEY.slice(i, i + 8)), false, `key part at ${i}`);
});
const ROTATED = { driver: "json-file", options: { "max-size": "10m", "max-file": "5" } };

/** Spec 006's `functions` service as its own compose renders it, through 006's stand-in clone. */
function stackFunctions() {
  const co = makeCheckout();
  try {
    const docker = join(co.recipe, "supabase", "docker");
    writeFixtureClone(join(co.recipe, "supabase"));
    copyFileSync(join(docker, ".env.example"), join(docker, ".env"));
    const r = stackCompose(co, ["config", "--format", "json"]);
    assert.equal(r.code, 0, r.stderr);
    return JSON.parse(r.stdout).services.functions;
  } finally { co.cleanup(); }
}

test("A16 every service of both profiles and 006's functions caps its logs at 10m x 5", { skip }, () => {
  for (const profile of ["funnel", "cloudflare"]) {
    const services = JSON.parse(compose(["--profile", profile, "config", "--format", "json"])).services;
    assert.deepEqual(Object.keys(services).sort(), profile === "funnel" ? ["filter", "tailscale"] : ["cloudflared", "filter"], profile);
    for (const [name, service] of Object.entries(services)) assert.deepEqual(service.logging, ROTATED, `${profile}/${name}`);
  }
  assert.deepEqual(stackFunctions().logging, ROTATED, "006 functions");
});
