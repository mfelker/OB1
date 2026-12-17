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

/** The tool calls in a request and whether each succeeded, from the request and its reply. */
export function toolCallEvents(_requestText: string, _replyText: string | null, _replyContentType: string | null): ToolCallEvent[] {
  throw new Error("not implemented");
}
