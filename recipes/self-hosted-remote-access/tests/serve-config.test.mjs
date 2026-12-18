/**
 * serve-config.test.mjs: unit tests U73-U75 for tunnel/funnel/serve.json (research R4).
 *
 * The Tailscale container reads this file through TS_SERVE_CONFIG and substitutes
 * ${TS_CERT_DOMAIN} itself, so the placeholder stays literal here.
 *
 * Run: node --test tests/serve-config.test.mjs   (from recipes/self-hosted-remote-access/)
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const SERVE_FILE = new URL("../tunnel/funnel/serve.json", import.meta.url);
const HOST = "${TS_CERT_DOMAIN}:443";
const serve = () => JSON.parse(readFileSync(SERVE_FILE, "utf8"));

test("U73 serve.json parses and serves only TCP 443, with HTTPS on", () => {
  assert.deepEqual(serve().TCP, { 443: { HTTPS: true } });
});

test("U74 serve.json has one web host with one handler, /, proxying to http://filter:8080", () => {
  assert.deepEqual(serve().Web, { [HOST]: { Handlers: { "/": { Proxy: "http://filter:8080" } } } });
});

test("U75 AllowFunnel is exactly the one web host on 443", () => {
  assert.deepEqual(serve().AllowFunnel, { [HOST]: true });
});
