/** Request builders and body probes for spec 018 tests. */
import { FUNCTION_URL } from "./mcp.ts";

export interface RequestOptions {
  method?: string;
  /** Appended to FUNCTION_URL. */
  path?: string;
  headers?: HeadersInit;
  query?: Record<string, string>;
  /** A raw body (string, stream …). */
  body?: BodyInit | null;
  /** A JSON body; sets content-type. */
  json?: unknown;
}

/** A JSON-RPC request object. */
export function rpc(method: string, params: Record<string, unknown> = {}, id: string | number | null = 1) {
  return { jsonrpc: "2.0", id, method, params };
}

function build(base: string, opts: RequestOptions, extra: (url: URL, headers: Headers) => void): Request {
  const url = new URL(base + (opts.path ?? ""));
  for (const [k, v] of Object.entries(opts.query ?? {})) url.searchParams.set(k, v);
  const headers = new Headers(opts.headers);
  if (!headers.has("accept")) headers.set("accept", "application/json, text/event-stream");
  let body: BodyInit | null = opts.body ?? null;
  if (opts.json !== undefined) {
    body = JSON.stringify(opts.json);
    headers.set("content-type", "application/json");
  }
  extra(url, headers);
  const method = opts.method ?? "POST";
  const init: RequestInit & { duplex?: string } = { method, headers };
  if (body !== null && method !== "GET" && method !== "HEAD") {
    init.body = body;
    init.duplex = "half";
  }
  return new Request(url, init);
}

/** A request to FUNCTION_URL + (path ?? "/public"); `bearer` sets `Authorization: Bearer <bearer>`. */
export function publicRequest(opts: RequestOptions & { bearer?: string } = {}): Request {
  return build(FUNCTION_URL, { ...opts, path: opts.path ?? "/public" }, (_url, headers) => {
    if (opts.bearer !== undefined) headers.set("authorization", `Bearer ${opts.bearer}`);
  });
}

/** A request to FUNCTION_URL + (path ?? ""); `key` goes in x-brain-key, or in ?key= with via "query". */
export function originalRequest(opts: RequestOptions & { key?: string; via?: "header" | "query" } = {}): Request {
  return build(FUNCTION_URL, opts, (url, headers) => {
    if (opts.key === undefined) return;
    if (opts.via === "query") url.searchParams.set("key", opts.key);
    else headers.set("x-brain-key", opts.key);
  });
}

/** A body that records being read and then errors, so a read fails the test. */
export function tripwireBody(): { stream: ReadableStream<Uint8Array>; bodyWasRead: () => boolean } {
  let read = false;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      read = true;
      controller.error(new Error("tripwire: the request body was read"));
    },
    // A highWaterMark of 0 means pull runs only when someone reads, never on construction.
  }, { highWaterMark: 0 });
  return { stream, bodyWasRead: () => read };
}

/**
 * A body of `bytes` bytes of "a", streamed in chunks, with a content-length
 * header equal to `statedLength` (default: the true size; "none": no header).
 */
export function sizedBody(
  bytes: number,
  opts: { statedLength?: number | "none"; chunk?: number } = {},
): { stream: ReadableStream<Uint8Array>; headers: Headers; pulledBytes: () => number; cancelled: () => boolean } {
  const chunk = opts.chunk ?? 16_384;
  let sent = 0;
  let wasCancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sent >= bytes) return controller.close();
      const n = Math.min(chunk, bytes - sent);
      sent += n;
      controller.enqueue(new Uint8Array(n).fill(0x61));
    },
    cancel() {
      wasCancelled = true;
    },
  }, { highWaterMark: 0 });
  const headers = new Headers();
  const stated = opts.statedLength ?? bytes;
  if (stated !== "none") headers.set("content-length", String(stated));
  return { stream, headers, pulledBytes: () => sent, cancelled: () => wasCancelled };
}
