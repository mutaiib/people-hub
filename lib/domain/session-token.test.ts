import { describe, expect, it } from "vitest";
import { signSession, verifySession } from "@/lib/domain/session-token";

// Token format: v1.<employee id>.<signature> (research.md section 1).

const SECRET = "test-secret-only-for-unit-tests-0123456789";
const OTHER_SECRET = "another-test-secret-for-unit-tests-9876543210";
const EMPLOYEE_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const OTHER_EMPLOYEE_ID = "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22";

function parts(token: string) {
  const [version, id, signature] = token.split(".");
  return { version, id, signature };
}

describe("session token", () => {
  it("verifies a signed token and returns the id", () => {
    const token = signSession(EMPLOYEE_ID, SECRET);
    expect(verifySession(token, SECRET)).toBe(EMPLOYEE_ID);
  });

  it("refuses a token whose id was changed", () => {
    const { version, signature } = parts(signSession(EMPLOYEE_ID, SECRET));
    expect(verifySession(`${version}.${OTHER_EMPLOYEE_ID}.${signature}`, SECRET)).toBeNull();
  });

  it("refuses a token whose signature was changed", () => {
    const { version, id, signature } = parts(signSession(EMPLOYEE_ID, SECRET));
    // Change the first character: in base64url, the last one can carry unused bits.
    const changed = (signature[0] === "A" ? "B" : "A") + signature.slice(1);
    expect(verifySession(`${version}.${id}.${changed}`, SECRET)).toBeNull();
  });

  it("refuses a token checked with the wrong secret", () => {
    const token = signSession(EMPLOYEE_ID, SECRET);
    expect(verifySession(token, OTHER_SECRET)).toBeNull();
  });

  it("refuses an empty string", () => {
    expect(verifySession("", SECRET)).toBeNull();
  });

  it.each([
    ["the version", ({ id, signature }: ReturnType<typeof parts>) => `${id}.${signature}`],
    ["the id", ({ version, signature }: ReturnType<typeof parts>) => `${version}.${signature}`],
    ["the signature", ({ version, id }: ReturnType<typeof parts>) => `${version}.${id}`],
  ])("refuses a token missing %s", (_part, drop) => {
    const token = drop(parts(signSession(EMPLOYEE_ID, SECRET)));
    expect(verifySession(token, SECRET)).toBeNull();
  });

  it("refuses a token with the wrong version prefix", () => {
    const { id, signature } = parts(signSession(EMPLOYEE_ID, SECRET));
    expect(verifySession(`v2.${id}.${signature}`, SECRET)).toBeNull();
  });

  // Employee ids are UUIDs. A correctly signed token that holds anything else must not reach the
  // database lookup, where it would raise an error instead of counting as "not signed in" (T050).
  it.each([
    ["a word", "not-a-uuid"],
    ["a number", "1"],
    ["SQL text", "' or 1=1 --"],
    ["a UUID with an extra character", `${EMPLOYEE_ID}0`],
    ["a UUID in braces", `{${EMPLOYEE_ID}}`],
  ])("refuses a correctly signed token whose id is %s", (_kind, id) => {
    expect(verifySession(signSession(id, SECRET), SECRET)).toBeNull();
  });

  // Sign-in itself only sets ids from the list, which the database gives in lower case.
  it("accepts an upper-case UUID: the UUID pattern ignores case", () => {
    const id = EMPLOYEE_ID.toUpperCase();
    expect(verifySession(signSession(id, SECRET), SECRET)).toBe(id);
  });
});
