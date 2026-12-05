import { describe, expect, it } from "vitest";
import { requestStatusLabel } from "./status-badge";

describe("requestStatusLabel", () => {
  it("says a pending request is waiting, never Pending", () => {
    expect(requestStatusLabel("pending")).toBe("Waiting for approval");
    expect(requestStatusLabel("pending", true)).toBe("Waiting");
  });
  it("keeps the other words", () => {
    expect(requestStatusLabel("approved")).toBe("Approved");
    expect(requestStatusLabel("rejected", true)).toBe("Rejected");
  });
});
