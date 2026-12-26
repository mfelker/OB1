/**
 * A fake tunnel over TLS: an HTTPS server on localhost with a throwaway self-signed certificate
 * for `brain.test`, made with openssl at test time (never committed). Records each request's raw
 * target, method, headers and body, and answers with `reply(record)` -> { status, headers, body }, or
 * drops the connection without a reply when `reply` returns { destroy: true }. A reply with `chunks`
 * (an array of strings) is sent chunked, one chunk per element (10 ms apart, so Node can't merge them).
 *
 * `connect` is the connector the check takes: it opens TLS to this server whatever host the check
 * names, trusting only the throwaway certificate.
 */
import https from "node:https";
import tls from "node:tls";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const TUNNEL_HOST = "brain.test";
export const TUNNEL_ADDRESS = `https://${TUNNEL_HOST}/`;

let pair;
/** The throwaway key and certificate, made once per process. */
export function throwawayCert() {
  if (pair) return pair;
  const dir = mkdtempSync(join(tmpdir(), "ob1-tls-"));
  try {
    execFileSync("openssl", ["req", "-x509", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1", "-nodes",
      "-keyout", join(dir, "k.pem"), "-out", join(dir, "c.pem"), "-days", "1", "-subj", `/CN=${TUNNEL_HOST}`,
      "-addext", `subjectAltName=DNS:${TUNNEL_HOST}`], { stdio: "ignore" });
    pair = { key: readFileSync(join(dir, "k.pem")), cert: readFileSync(join(dir, "c.pem")) };
  } finally { rmSync(dir, { recursive: true, force: true }); }
  return pair;
}

export async function startTunnel(reply = () => ({ status: 404 })) {
  const { key, cert } = throwawayCert();
  const requests = [];
  const server = https.createServer({ key, cert }, (req, res) => {
    const record = { method: req.method, target: req.url, headers: req.headers, body: "" };
    requests.push(record);
    req.on("data", (c) => (record.body += c));
    req.on("end", async () => {
      const answer = await reply(record);
      if (answer.destroy) return req.socket.destroy();
      if (answer.chunks) {
        res.writeHead(answer.status, answer.headers ?? {});
        for (const c of answer.chunks) {
          res.write(c);
          await new Promise((r) => setTimeout(r, 10));
        }
        return res.end();
      }
      const { status, headers = {}, body = "" } = answer;
      res.writeHead(status, { "content-length": Buffer.byteLength(body), ...headers });
      res.end(body);
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();
  return {
    port,
    requests,
    connect: ({ servername }) => tls.connect({ host: "127.0.0.1", port, servername, ca: cert }),
    close: () => new Promise((r) => { server.closeAllConnections(); server.close(r); }),
  };
}
