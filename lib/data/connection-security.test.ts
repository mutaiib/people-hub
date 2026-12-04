import { X509Certificate } from "node:crypto";
import { describe, expect, it } from "vitest";
import { connectionSecurity } from "@/lib/data/connection-security";

// Every database connection checks the server before it sends a password (research.md section 0).

// The SHA-256 fingerprint of Supabase's public root certificate, from task T014a.
const SUPABASE_ROOT_2021_SHA256 =
  "80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA";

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

  // Pinned, so swapping the file for any other certificate fails here (task T014a; T050).
  it("trusts only Supabase Root 2021 CA", () => {
    const { ca } = connectionSecurity().ssl;
    // Every certificate in the file is trusted, but X509Certificate reads only the first one.
    expect(ca.match(/-----BEGIN CERTIFICATE-----/g)).toHaveLength(1);
    const certificate = new X509Certificate(ca);
    expect(certificate.fingerprint256).toBe(SUPABASE_ROOT_2021_SHA256);
    expect(certificate.subject.split("\n")).toContain("CN=Supabase Root 2021 CA");
  });
});
