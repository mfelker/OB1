// Spec 018: the public address, its key and the original key.
// Stream K fills these in test-first; the signatures are frozen seams.
import type { AddressKind, GetEnv, PublicAccessState } from "./types.ts";

const MAX_DECODE_ROUNDS = 5;

/** Decodes a segment until it stops changing, at most MAX_DECODE_ROUNDS times. */
function decode(segment: string): string {
  let current = segment;
  for (let round = 0; round < MAX_DECODE_ROUNDS; round++) {
    let next: string;
    try {
      next = decodeURIComponent(current);
    } catch {
      return current;
    }
    if (next === current) return current;
    current = next;
  }
  return current;
}

/** Whether a path is the public address, a look-alike of it, or the original address. */
export function classifyPath(pathname: string): AddressKind {
  const parts = pathname.split("/");
  if (decode(parts[1] ?? "").toLowerCase() === "public") return "lookalike";
  if (parts[2] === "public" && (parts.length === 3 || (parts.length === 4 && parts[3] === ""))) {
    return "public";
  }
  if (parts.slice(2).some((segment) => decode(segment).toLowerCase().startsWith("public"))) return "lookalike";
  return "original";
}

/** Public access state from the settings, read on every call. */
export function publicAccessState(_getEnv: GetEnv): PublicAccessState {
  throw new Error("not implemented");
}

/** Compares a given key with the expected one. */
export function keysMatch(_given: string | null, _expected: string | undefined): Promise<boolean> {
  throw new Error("not implemented");
}

/** Whether a request carries the public key the way the public address accepts it. */
export function publicKeyAccepted(_request: Request, _getEnv: GetEnv): Promise<boolean> {
  throw new Error("not implemented");
}

/** Whether a request carries the original key the way the original address accepts it. */
export function originalKeyAccepted(_request: Request, _getEnv: GetEnv): Promise<boolean> {
  throw new Error("not implemented");
}
