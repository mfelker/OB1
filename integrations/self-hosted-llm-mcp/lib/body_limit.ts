// Spec 018: a request body read up to a limit.
import type { BodyResult } from "./types.ts";

export const BODY_LIMIT_BYTES = 262144;

/** Reads a request body, stopping once it passes the limit. */
export async function readBounded(request: Request, limit = BODY_LIMIT_BYTES): Promise<BodyResult> {
  const stated = Number(request.headers.get("content-length"));
  if (stated > limit) {
    await request.body?.cancel();
    return { ok: false, status: 413 };
  }
  const reader = request.body?.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  if (reader) {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) {
        await reader.cancel();
        return { ok: false, status: 413 };
      }
      chunks.push(value);
    }
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, text: new TextDecoder().decode(bytes) };
}
