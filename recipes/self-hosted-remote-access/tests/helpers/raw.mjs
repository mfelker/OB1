/**
 * Send one HTTP/1.1 request with a literal request target (no client-side normalisation) over a
 * plain socket. Resolves { status, headers, body } where headers is a lower-cased map; rejects with
 * "no reply within <ms> ms" when nothing complete arrives in time.
 */
import net from "node:net";

export function rawRequest(port, target, { method = "GET", headers = {}, body = "", timeoutMs = 2000 } = {}) {
  return new Promise((resolve, reject) => {
    const sock = net.connect(port, "127.0.0.1");
    sock.setTimeout(timeoutMs, () => { sock.destroy(); reject(new Error(`no reply within ${timeoutMs} ms`)); });
    const lines = [`${method} ${target} HTTP/1.1`, "Host: tunnel.example-tailnet.ts.net", "Connection: close"];
    for (const [k, v] of Object.entries(headers)) lines.push(`${k}: ${v}`);
    if (body) lines.push(`Content-Length: ${Buffer.byteLength(body)}`);
    sock.write(lines.join("\r\n") + "\r\n\r\n" + body);
    let data = "";
    sock.on("data", (c) => (data += c));
    sock.on("error", reject);
    sock.on("end", () => {
      const [head, ...rest] = data.split("\r\n\r\n");
      const [statusLine, ...hs] = head.split("\r\n");
      const h = {};
      for (const l of hs) { const i = l.indexOf(":"); h[l.slice(0, i).toLowerCase()] = l.slice(i + 1).trim(); }
      resolve({ status: Number(statusLine.split(" ")[1]), headers: h, body: rest.join("\r\n\r\n") });
    });
  });
}
