import { expect } from "vitest";

/**
 * Matches a redirect to `address` with the one-time nonce on the end (components/ui/one-time.ts,
 * withNonce): `&n=` or `?n=` and the time in base 36.
 */
export function nonced(address: string): unknown {
  const escaped = address.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return expect.stringMatching(new RegExp(`^${escaped}[?&]n=[0-9a-z]+$`));
}
