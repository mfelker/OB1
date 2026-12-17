// Spec 018: the public address's log lines (contracts/log-lines.md).
// Stream B fills these in test-first; the signatures are frozen seams.
import type { ToolCallEvent } from "./types.ts";

/** The line for a refused request at the public address or a look-alike. */
export function refusedLine(status: 400 | 401 | 404 | 405 | 413, now: Date): string {
  return JSON.stringify({ event: "public_refused", time: now.toISOString(), status });
}

/** The line for a thought stored through the public address. */
export function savedLine(thoughtId: string, now: Date): string {
  return JSON.stringify({ event: "public_thought_saved", time: now.toISOString(), thought_id: thoughtId });
}

/** The line for one tool call answered at the public address. */
export function toolCallLine(event: ToolCallEvent, now: Date): string {
  return JSON.stringify({ event: "public_tool_call", time: now.toISOString(), tool: event.tool, ok: event.ok });
}

const TOOL_NAMES: readonly string[] = ["search", "fetch", "search_thoughts", "list_thoughts", "thought_stats", "capture_thought"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** The JSON-RPC messages in a reply, from a JSON body or the `data:` lines of an event stream. */
function replyMessages(replyText: string | null, contentType: string | null): unknown[] {
  if (!replyText) return [];
  if (contentType?.toLowerCase().includes("text/event-stream")) {
    return replyText.split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => parseJson(line.slice(5)));
  }
  return [parseJson(replyText)];
}

/** The tool calls in a request and whether each succeeded, from the request and its reply. */
export function toolCallEvents(requestText: string, replyText: string | null, replyContentType: string | null): ToolCallEvent[] {
  const request = parseJson(requestText);
  if (!isRecord(request) || request.method !== "tools/call" || request.id === undefined) return [];
  const name = isRecord(request.params) ? request.params.name : undefined;
  const tool = TOOL_NAMES.includes(name as string) ? name as ToolCallEvent["tool"] : "unknown";
  const reply = replyMessages(replyText, replyContentType)[0];
  const ok = isRecord(reply) && reply.error === undefined && isRecord(reply.result) && reply.result.isError !== true;
  return [{ tool, ok }];
}
