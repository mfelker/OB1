/**
 * The path filter between a tunnel and spec 006's gateway (contracts/filter.md).
 */
import http from "node:http";

const PUBLIC_PATH = "/functions/v1/self-hosted-llm-mcp/public";

export function createFilter({ upstream, log = () => {} }) {
  return http.createServer((req, res) => {
    const out = http.request(new URL(PUBLIC_PATH, upstream), { method: req.method, headers: req.headers }, (up) => {
      res.writeHead(up.statusCode, up.headers);
      up.pipe(res);
    });
    req.pipe(out);
  });
}
