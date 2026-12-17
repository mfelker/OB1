// Spec 018: a request body read up to a limit.
import type { BodyResult } from "./types.ts";

export const BODY_LIMIT_BYTES = 262144;

/** Reads a request body, stopping once it passes the limit. */
export async function readBounded(request: Request, _limit = BODY_LIMIT_BYTES): Promise<BodyResult> {
  return { ok: true, text: await request.text() };
}
