/**
 * A fake stack for the acceptance tests: a gateway that resolves paths the way spec 006's pinned
 * gateway does (encoded dots decoded, `..` resolved, VP-004), and a TLS tunnel in front of it.
 *
 * Tunnel kinds:
 *   correct     the real filter between the tunnel and the gateway (the recipe's design)
 *   gateway     forwards every raw target to the gateway root (a tunnel exposing the whole gateway)
 *   traversal   forwards the raw target joined, uncleaned, to the public address (Funnel without the
 *               filter, VP-008)
 * `leak` (a probe path) makes the `correct` tunnel also forward exactly that raw target to the gateway
 * (as a path below the public address unless it is a /functions/ path); `answers` maps raw targets to
 * fixed replies the tunnel gives itself (for example a sign-in page on a /.well-known/ path).
 */
import http from "node:http";
import { createFilter } from "../../filter/filter.mjs";
import { startTunnel } from "./tls.mjs";
import { rawRequest } from "./raw.mjs";

export const PUBLIC_PATH = "/functions/v1/self-hosted-llm-mcp/public";
export const SIX_TOOLS = ["search", "fetch", "search_thoughts", "list_thoughts", "thought_stats", "capture_thought"];

/** The path the pinned gateway routes `target` to. */
export function gatewayPath(target) {
  const raw = target.split("?")[0].replace(/%2e/gi, ".");
  return new URL(raw, "http://gateway").pathname;
}

/** Start the fake gateway; `key` is the public key, `studio` makes /project/default answer. */
export async function startGateway({ key, studio = false } = {}) {
  const requests = [];
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const path = gatewayPath(req.url);
      requests.push({ target: req.url, path, method: req.method });
      const send = (status, headers = {}, text = "") => { res.writeHead(status, { "content-length": Buffer.byteLength(text), ...headers }); res.end(text); };
      if (path === PUBLIC_PATH) {
        if (!req.headers.authorization) return send(401, { "www-authenticate": 'Bearer realm="public"' });
        if (req.headers.authorization !== `Bearer ${key}` || req.method !== "POST") return send(401, { "www-authenticate": 'Bearer error="invalid_token"' });
        const data = JSON.stringify({ jsonrpc: "2.0", id: JSON.parse(body).id, result: { tools: SIX_TOOLS.map((name) => ({ name })) } });
        return send(200, { "content-type": "text/event-stream" }, `event: message\ndata: ${data}\n\n`);
      }
      if (path === "/functions/v1/hello") return send(200, { "content-type": "application/json" }, '"Hello"');
      if (path.startsWith("/functions/v1/self-hosted-llm-mcp")) return send(401, {}, '{"error":"unauthorized"}');
      if (path.startsWith("/rest/v1/") || path.startsWith("/storage/v1/")) return send(401, {}, '{"message":"No API key found in request"}');
      if (studio && path.startsWith("/project/")) return send(200, { "content-type": "text/html" }, "<html>studio</html>");
      return send(404);
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return { port: server.address().port, requests, close: () => new Promise((r) => { server.closeAllConnections(); server.close(r); }) };
}

/** Forward one tunnel record to `port` as `target`, keeping method, key and body. */
async function forward(port, target, q) {
  const headers = {};
  for (const h of ["authorization", "content-type", "accept"]) if (q.headers[h]) headers[h] = q.headers[h];
  try {
    const r = await rawRequest(port, target, { method: q.method, headers, body: q.body });
    const keep = {};
    for (const h of ["www-authenticate", "content-type", "location"]) if (r.headers[h]) keep[h] = r.headers[h];
    return { status: r.status, headers: keep, body: r.body };
  } catch { return { destroy: true }; }
}

/** Start gateway, optional filter and tunnel. Returns { connect, gateway, filterLogs, close }. */
export async function startStack({ kind = "correct", key, studio = false, leak, answers = {} } = {}) {
  const gateway = await startGateway({ key, studio });
  const filterLogs = [];
  const filter = createFilter({ upstream: `http://127.0.0.1:${gateway.port}`, log: (l) => filterLogs.push(l) });
  await new Promise((r) => filter.listen(0, "127.0.0.1", r));
  const filterPort = filter.address().port;
  const tunnel = await startTunnel((q) => {
    if (answers[q.target]) return answers[q.target];
    if (kind === "gateway") return forward(gateway.port, q.target, q);
    if (kind === "traversal") return forward(gateway.port, PUBLIC_PATH + q.target, q);
    if (leak && q.target === leak) return forward(gateway.port, q.target.startsWith("/functions/") ? q.target : PUBLIC_PATH + q.target, q);
    return forward(filterPort, q.target, q);
  });
  return {
    connect: tunnel.connect,
    gateway,
    filterLogs,
    close: async () => { await tunnel.close(); filter.closeAllConnections(); await new Promise((r) => filter.close(r)); await gateway.close(); },
  };
}
