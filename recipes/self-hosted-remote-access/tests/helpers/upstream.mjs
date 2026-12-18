/**
 * A fake upstream (spec 006's gateway stand-in). Records each request's raw target, method,
 * headers and body chunks with timestamps, and answers with `reply(req, res, record)` (default 200 "ok").
 */
import http from "node:http";

export async function startUpstream(reply = (_req, res) => res.end("ok")) {
  const requests = [];
  const server = http.createServer((req, res) => {
    const record = { method: req.method, target: req.url, headers: req.headers, chunks: [] };
    requests.push(record);
    req.on("data", (c) => record.chunks.push({ at: process.hrtime.bigint(), data: c.toString() }));
    req.on("end", () => { record.ended = process.hrtime.bigint(); });
    reply(req, res, record);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();
  return {
    url: `http://127.0.0.1:${port}`,
    port,
    requests,
    close: () => new Promise((r) => { server.closeAllConnections(); server.close(r); }),
  };
}
