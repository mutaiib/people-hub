import { describe, expect, it } from "vitest";
import { diffFields } from "@/lib/domain/change-log";

// diffFields(before, after): only the keys of `after` whose values differ, with old and new
// values; null when none differ. null and undefined count as the same
// (contracts/changes.md §3 "change-log.ts"; DA-2, FR-035, FR-036).

describe("diffFields", () => {
  it("returns the one field that changed", () => {
    expect(
      diffFields(
        { jobTitle: "Analyst", role: "employee" },
        { jobTitle: "Senior Analyst", role: "employee" },
      ),
    ).toEqual({
      before: { jobTitle: "Analyst" },
      after: { jobTitle: "Senior Analyst" },
    });
  });

  it("returns all three fields that changed, and only those", () => {
    expect(
      diffFields(
        { fullName: "Sara Khan", jobTitle: "Analyst", role: "employee", departmentId: "d1" },
        { fullName: "Sara Ali", jobTitle: "Lead", role: "manager", departmentId: "d1" },
      ),
    ).toEqual({
      before: { fullName: "Sara Khan", jobTitle: "Analyst", role: "employee" },
      after: { fullName: "Sara Ali", jobTitle: "Lead", role: "manager" },
    });
  });

  it("returns null when nothing changed", () => {
    expect(
      diffFields(
        { jobTitle: "Analyst", phone: null },
        { jobTitle: "Analyst", phone: null },
      ),
    ).toBeNull();
  });

  it("records a value changed to null", () => {
    expect(diffFields({ phone: "+91 98765 43210" }, { phone: null })).toEqual({
      before: { phone: "+91 98765 43210" },
      after: { phone: null },
    });
  });

  it("records null changed to a value", () => {
    expect(diffFields({ managerId: null }, { managerId: "m1" })).toEqual({
      before: { managerId: null },
      after: { managerId: "m1" },
    });
  });

  it("treats null against undefined as no change", () => {
    expect(diffFields({ phone: null }, { phone: undefined })).toBeNull();
    expect(diffFields({ phone: undefined }, { phone: null })).toBeNull();
    expect(diffFields({}, { phone: null })).toBeNull();
  });

  it("ignores keys in before that are not in after", () => {
    expect(
      diffFields(
        { jobTitle: "Analyst", status: "active", updatedAt: "2026-12-01" },
        { jobTitle: "Analyst" },
      ),
    ).toBeNull();
    expect(
      diffFields(
        { jobTitle: "Analyst", status: "active" },
        { jobTitle: "Lead" },
      ),
    ).toEqual({
      before: { jobTitle: "Analyst" },
      after: { jobTitle: "Lead" },
    });
  });
});
