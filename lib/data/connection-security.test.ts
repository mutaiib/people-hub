import { describe, expect, it } from "vitest";
import { connectionSecurity } from "@/lib/data/connection-security";

// Every database connection checks the server before it sends a password (research.md section 0).

describe("connectionSecurity", () => {
  it("refuses a server whose certificate does not check out", () => {
    expect(connectionSecurity().ssl.rejectUnauthorized).toBe(true);
  });

  it("only signs in with SCRAM, so the password is never sent in clear or as MD5", () => {
    expect(connectionSecurity().require_auth).toBe("scram-sha-256");
  });

  it("checks against the certificate file", () => {
    expect(connectionSecurity().ssl.ca).toContain("BEGIN CERTIFICATE");
  });
});
