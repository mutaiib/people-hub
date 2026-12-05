import { describe, expect, it } from "vitest";
import { startWhen } from "@/components/ui/date-text";

describe("startWhen", () => {
  it("says when the leave starts, before or after today", () => {
    expect(startWhen("2026-12-01", "2026-12-05")).toBe("started 4 days ago");
    expect(startWhen("2026-12-04", "2026-12-05")).toBe("started yesterday");
    expect(startWhen("2026-12-05", "2026-12-05")).toBe("starts today");
    expect(startWhen("2026-12-08", "2026-12-05")).toBe("starts in 3 days");
  });
});
