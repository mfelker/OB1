// Spec 018: a request body read up to a limit. Stream B fills this in test-first.
import type { BodyResult } from "./types.ts";

export const BODY_LIMIT_BYTES = 262144;

/** Reads a request body, stopping once it passes the limit. */
export function readBounded(_request: Request, _limit = BODY_LIMIT_BYTES): Promise<BodyResult> {
  throw new Error("not implemented");
}
