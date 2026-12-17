// Spec 018: the public address, its key and the original key.
// Stream K fills these in test-first; the signatures are frozen seams.
import type { AddressKind, GetEnv, PublicAccessState } from "./types.ts";

/** Whether a path is the public address, a look-alike of it, or the original address. */
export function classifyPath(pathname: string): AddressKind {
  const parts = pathname.split("/");
  if (parts[2] === "public" && (parts.length === 3 || (parts.length === 4 && parts[3] === ""))) {
    return "public";
  }
  if (parts.slice(2).some((segment) => segment.toLowerCase().startsWith("public"))) return "lookalike";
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
