import { describe, expect, it } from "vitest";
import { findOverlap, type OverlapRow } from "@/lib/domain/leave-overlap";

// findOverlap(start, end, existing): the first Pending or Approved row (earliest startDate) that
// shares at least one date with start..end, else null. Half days get no special case
// (contracts/changes.md section 1, "leave-overlap.ts"; spec FR-043, LV-4).

function row(
  id: string,
  startDate: string,
  endDate: string,
  status: OverlapRow["status"] = "pending",
): OverlapRow {
  return { id, startDate, endDate, status };
}

describe("findOverlap", () => {
  it("finds nothing when there are no rows", () => {
    expect(findOverlap("2026-03-06", "2026-03-10", [])).toBeNull();
  });

  it("finds nothing when a row ends the day before the new start (ends 5th, new starts 6th)", () => {
    const existing = [row("a", "2026-03-02", "2026-03-05")];
    expect(findOverlap("2026-03-06", "2026-03-10", existing)).toBeNull();
  });

  it("finds nothing when a row starts the day after the new end", () => {
    const existing = [row("a", "2026-03-11", "2026-03-13")];
    expect(findOverlap("2026-03-06", "2026-03-10", existing)).toBeNull();
  });

  it("finds a row that shares the new start day", () => {
    const existing = [row("a", "2026-03-02", "2026-03-06")];
    expect(findOverlap("2026-03-06", "2026-03-10", existing)).toEqual(existing[0]);
  });

  it("finds a row that shares the new end day", () => {
    const existing = [row("a", "2026-03-10", "2026-03-13")];
    expect(findOverlap("2026-03-06", "2026-03-10", existing)).toEqual(existing[0]);
  });

  it("finds a row when the new range is inside it", () => {
    const existing = [row("a", "2026-03-02", "2026-03-13")];
    expect(findOverlap("2026-03-06", "2026-03-10", existing)).toEqual(existing[0]);
  });

  it("finds a row that is inside the new range", () => {
    const existing = [row("a", "2026-03-09", "2026-03-09")];
    expect(findOverlap("2026-03-06", "2026-03-13", existing)).toEqual(existing[0]);
  });

  it("finds a row on the same single day (two half days)", () => {
    const existing = [row("a", "2026-03-04", "2026-03-04")];
    expect(findOverlap("2026-03-04", "2026-03-04", existing)).toEqual(existing[0]);
  });

  it("finds nothing for a rejected row on the same dates", () => {
    const existing = [row("a", "2026-03-06", "2026-03-10", "rejected")];
    expect(findOverlap("2026-03-06", "2026-03-10", existing)).toBeNull();
  });

  it("finds nothing for a cancelled row on the same dates", () => {
    const existing = [row("a", "2026-03-06", "2026-03-10", "cancelled")];
    expect(findOverlap("2026-03-06", "2026-03-10", existing)).toBeNull();
  });

  it("finds a pending row on the same dates", () => {
    const existing = [row("a", "2026-03-06", "2026-03-10", "pending")];
    expect(findOverlap("2026-03-06", "2026-03-10", existing)).toEqual(existing[0]);
  });

  it("finds an approved row on the same dates", () => {
    const existing = [row("a", "2026-03-06", "2026-03-10", "approved")];
    expect(findOverlap("2026-03-06", "2026-03-10", existing)).toEqual(existing[0]);
  });

  it("gives the row that starts first when two rows overlap, whatever their order", () => {
    const later = row("later", "2026-03-09", "2026-03-11");
    const earlier = row("earlier", "2026-03-04", "2026-03-06");
    expect(findOverlap("2026-03-05", "2026-03-10", [later, earlier])).toEqual(earlier);
    expect(findOverlap("2026-03-05", "2026-03-10", [earlier, later])).toEqual(earlier);
  });
});
