import { describe, expect, it, vi } from "vitest";
import { pingDatabase } from "@/lib/data/status";
import { GET } from "./route";
import { can } from "@/lib/domain/permissions";
import { assertPublicGrant, type PublicGrant } from "@/lib/auth/guard";

vi.mock("@/lib/data/status", () => ({ pingDatabase: vi.fn() }));
vi.mock("@/lib/config", () => ({ getVersion: () => "9084084" }));
vi.mock("@/lib/domain/permissions", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/domain/permissions")>();
  return { ...real, can: vi.fn(real.can) };
});

// contracts/status.md
describe("GET /api/status", () => {
  it.each([
    [true, 200, "healthy"],
    [false, 503, "cant_reach_data"],
  ])("when the data check says %s, answers %i with %s", async (reachable, code, status) => {
    vi.mocked(pingDatabase).mockResolvedValue(reachable);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(code);
    expect(Object.keys(body).sort()).toEqual(["status", "version"]);
    expect(body).toEqual({ version: "9084084", status });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });
});

// 006 Story 12 check 14: the status page asks can() for status.read too, as a visitor, and hands its
// grant to the data check. The answer and its two fields are unchanged.
describe("GET /api/status asks can() first", () => {
  it("asks for status.read before the data check, which gets that grant", async () => {
    vi.mocked(pingDatabase).mockResolvedValue(true);
    await GET();
    expect(vi.mocked(can)).toHaveBeenCalledWith(null, "status.read", { kind: "none" });
    const [grant] = vi.mocked(pingDatabase).mock.calls.at(-1) as unknown as [PublicGrant];
    expect(() => assertPublicGrant(grant, "status.read")).not.toThrow();
  });
});
