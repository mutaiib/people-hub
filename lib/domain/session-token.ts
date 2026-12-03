// The session cookie value: v1.<employee id>.<signature> (research.md section 1).
// The signature is HMAC-SHA256 over "v1.<employee id>", written as base64url.
// Pure: the secret is a parameter; no cookies and no settings are read here.

import { createHmac, timingSafeEqual } from "node:crypto";

const VERSION = "v1";

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

/** Makes the cookie value for one employee. */
export function signSession(employeeId: string, secret: string): string {
  const payload = `${VERSION}.${employeeId}`;
  return `${payload}.${sign(payload, secret)}`;
}

/** Returns the employee id if the token is well formed and its signature matches; otherwise null. */
export function verifySession(token: string, secret: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [version, employeeId, signature] = parts;
  if (version !== VERSION || !employeeId || !signature) return null;

  // Compare the signature text itself, so only the one exact base64url string is accepted.
  const expected = Buffer.from(sign(`${VERSION}.${employeeId}`, secret));
  const given = Buffer.from(signature);
  if (given.length !== expected.length) return null;

  return timingSafeEqual(given, expected) ? employeeId : null;
}
