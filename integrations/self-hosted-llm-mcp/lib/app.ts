import { StreamableHTTPTransport } from "npm:@hono/mcp@0.1.1";
import { McpServer } from "npm:@modelcontextprotocol/sdk@1.24.3/server/mcp.js";
import { Hono } from "npm:hono@4.9.2";
import { classifyPath, publicKeyAccepted } from "./access.ts";
import { readBounded } from "./body_limit.ts";
import { refusedLine } from "./public_log.ts";
import { runSetupCheck } from "./setup_check.ts";
import { createSupabaseThoughtStore } from "./thought_store.ts";
import { buildServer, PUBLIC_TOOLS } from "./tools.ts";
import type { Deps, FetchApp, ToolName } from "./types.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-brain-key, accept, mcp-session-id, mcp-protocol-version, last-event-id",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS, DELETE",
};

const UNAUTHORIZED_MESSAGE = "Unauthorized: missing or invalid authentication.";

/** Best-effort JSON-RPC id from a raw body: a string, number or null is kept, anything else becomes null. */
function extractJsonRpcId(bodyText: string | null): string | number | null {
  if (!bodyText) return null;
  try {
    const parsed = JSON.parse(bodyText);
    if (parsed && typeof parsed === "object" && "id" in parsed) {
      const id = (parsed as { id: unknown }).id;
      if (typeof id === "string" || typeof id === "number" || id === null) return id;
    }
  } catch {
    // malformed body
  }
  return null;
}

async function readBodyText(req: Request): Promise<string | null> {
  if (req.method === "GET" || req.method === "HEAD" || req.method === "DELETE") return null;
  try {
    return await req.text();
  } catch {
    return null;
  }
}

function unauthorizedResponse(id: string | number | null): Response {
  const body = { jsonrpc: "2.0", error: { code: -32001, message: UNAUTHORIZED_MESSAGE }, id };
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

/** A refusal at the public address or a look-alike: logged once, with no CORS headers and no detail. */
function refuse(deps: Deps, request: Request, status: 400 | 401 | 404 | 405 | 413, error: string, extra: Record<string, string> = {}): Response {
  deps.log(refusedLine(status, deps.now()));
  const headers = { ...extra, "Content-Type": "application/json" };
  return new Response(request.method === "HEAD" ? null : JSON.stringify({ error }), { status, headers });
}

const refuseUnauthorized = (deps: Deps, request: Request) =>
  refuse(deps, request, 401, UNAUTHORIZED_MESSAGE, { "WWW-Authenticate": "Bearer" });

/** The public address and its look-alikes, in the order of data-model.md "Order of checks". */
async function handlePublic(deps: Deps, request: Request, kind: "public" | "lookalike", publicTools: readonly ToolName[]): Promise<Response> {
  if (!await publicKeyAccepted(request, deps.getEnv)) return refuseUnauthorized(deps, request);
  if (kind === "lookalike") return refuse(deps, request, 404, "Not found.");
  if (request.method !== "POST") return refuse(deps, request, 405, "Method not allowed.", { Allow: "POST" });
  const body = await readBounded(request);
  if (!body.ok) return refuse(deps, request, 413, "Request body too large.");
  return await serveMcp(buildServer(deps, { tools: publicTools, hideModelAddress: true }), request, body.text);
}

/** One fresh server and transport per request, as in core; the body has already been read, so it is passed as text. */
async function serveMcp(server: McpServer, request: Request, bodyText: string): Promise<Response> {
  const transport = new StreamableHTTPTransport();
  await server.connect(transport);
  const headers = new Headers(request.headers);
  // Claude Desktop connectors omit the Accept header the transport requires (issue #33).
  if (!request.headers.get("accept")?.includes("text/event-stream")) headers.set("Accept", "application/json, text/event-stream");
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const forwarded = new Request(request.url, { method: request.method, headers, body: hasBody ? bodyText : undefined });
  const hono = new Hono();
  hono.all("*", (c) => transport.handleRequest(c));
  return await hono.fetch(forwarded);
}

/** A GET whose last path segment is `setup-check`, ignoring one trailing slash. */
function isSetupCheck(request: Request): boolean {
  if (request.method !== "GET") return false;
  const path = new URL(request.url).pathname;
  const trimmed = path.endsWith("/") ? path.slice(0, -1) : path;
  return trimmed.split("/").pop() === "setup-check";
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...corsHeaders } });
}

/** Options for the app (spec 018): the public tool list, replaceable so a test can prove it is applied. */
export interface AppOptions {
  publicTools?: readonly ToolName[];
}

export function createApp(deps: Deps, options: AppOptions = { publicTools: PUBLIC_TOOLS }): FetchApp {
  return {
    async fetch(request: Request): Promise<Response> {
      const kind = classifyPath(new URL(request.url).pathname);
      if (kind !== "original") return await handlePublic(deps, request, kind, options.publicTools ?? PUBLIC_TOOLS);
      if (request.method === "OPTIONS") return new Response("ok", { status: 200, headers: corsHeaders });
      const provided = request.headers.get("x-brain-key") || new URL(request.url).searchParams.get("key");
      const accessKey = deps.getEnv("MCP_ACCESS_KEY");
      const authorized = !!provided && !!accessKey && provided === accessKey;
      if (!authorized && isSetupCheck(request)) {
        return jsonResponse(401, { error: "Unauthorized: missing or invalid authentication." });
      }
      if (!authorized) {
        return unauthorizedResponse(extractJsonRpcId(await readBodyText(request)));
      }
      if (isSetupCheck(request)) {
        try {
          const report = await runSetupCheck(deps);
          return jsonResponse(report.ok ? 200 : 503, report);
        } catch {
          // Nothing from the error (message, stack, a key) reaches the reply.
          return jsonResponse(500, { error: "Setup check failed unexpectedly." });
        }
      }
      const body = await readBounded(request);
      if (!body.ok) return jsonResponse(413, { error: "Request body too large." });
      const response = await serveMcp(buildServer(deps), request, body.text);
      for (const [k, v] of Object.entries(corsHeaders)) response.headers.set(k, v);
      return response;
    },
  };
}

export function productionDeps(): Deps {
  const getEnv = (name: string) => Deno.env.get(name);
  return {
    getEnv,
    modelFetch: globalThis.fetch,
    store: createSupabaseThoughtStore(getEnv("SUPABASE_URL") ?? "", getEnv("SUPABASE_SERVICE_ROLE_KEY") ?? "", globalThis.fetch),
    log: (line) => console.log(line),
    now: () => new Date(),
  };
}
