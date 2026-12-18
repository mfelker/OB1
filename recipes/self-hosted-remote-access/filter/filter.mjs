/**
 * The path filter between a tunnel and spec 006's gateway (contracts/filter.md).
 */
import http from "node:http";

const PUBLIC_PATH = "/functions/v1/self-hosted-llm-mcp/public";
const HOP_BY_HOP = ["connection", "keep-alive", "proxy-connection", "te", "trailer", "transfer-encoding", "upgrade", "proxy-authenticate", "proxy-authorization"];

/** The request's end-to-end headers: hop-by-hop ones and any named in Connection removed. */
function endToEnd(headers) {
  const drop = new Set([...HOP_BY_HOP, ...String(headers.connection ?? "").split(",").map((h) => h.trim().toLowerCase())]);
  return Object.fromEntries(Object.entries(headers).filter(([k]) => !drop.has(k)));
}

export function createFilter({ upstream, log = () => {} }) {
  return http.createServer((req, res) => {
    const q = req.url.indexOf("?");
    const path = q === -1 ? req.url : req.url.slice(0, q);
    const query = q === -1 ? "" : req.url.slice(q);
    const forwarded = path === "/";
    res.on("finish", () => log(`${new Date().toISOString()} ${req.method} ${forwarded ? "forwarded" : "refused"} ${res.statusCode}`));
    if (!forwarded) {
      res.writeHead(404, { "content-length": "0" });
      res.end();
      return;
    }
    const out = http.request(upstream + PUBLIC_PATH + query, { method: req.method, headers: { ...endToEnd(req.headers), host: new URL(upstream).host } }, (up) => {
      res.writeHead(up.statusCode, endToEnd(up.headers));
      up.pipe(res);
    });
    out.on("error", () => {
      if (res.headersSent) return res.destroy();
      res.writeHead(502, { "content-length": "0" });
      res.end();
    });
    req.pipe(out);
  });
}
