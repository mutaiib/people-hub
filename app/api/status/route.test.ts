import { describe, expect, it, vi } from "vitest";
import { pingDatabase } from "@/lib/data/status";
import { GET } from "./route";

vi.mock("@/lib/data/status", () => ({ pingDatabase: vi.fn() }));
vi.mock("@/lib/config", () => ({ getVersion: () => "9084084" }));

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
