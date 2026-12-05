import { describe, expect, it } from "vitest";
import { checkLeaveInput, checkRejectInput, parseYear } from "@/lib/domain/leave-input";

// checkLeaveInput(raw, today), checkRejectInput(raw) and parseYear(value, today):
// contracts/changes.md §1 "leave-input.ts" and data-model.md "Field rules for apply"
// (FR-005, FR-011, FR-014, FR-019, FR-054). Every value is trimmed and every field error comes
// back at once. Whether the leave type exists and is active is checked later, by decideApply.

const TODAY = "2026-12-04";
const TYPE_ID = "3c1e5a7b-9d2f-4b6a-8c0e-1f3a5b7d9e11";

/** A form that passes every rule: one working week in March 2026. */
const GOOD: Record<string, string | undefined> = {
  leaveTypeId: TYPE_ID,
  startDate: "2026-03-02",
  endDate: "2026-03-06",
};

function errorsFor(raw: Record<string, string | undefined>) {
  const result = checkLeaveInput(raw, TODAY);
  return result.ok ? {} : result.fieldErrors;
}

/** The checked value for `raw`; fails the test if the input is refused. */
function valueFor(raw: Record<string, string | undefined>) {
  const result = checkLeaveInput(raw, TODAY);
  if (!result.ok) {
    throw new Error(`Expected ok, got ${JSON.stringify(result.fieldErrors)}`);
  }
  return result.value;
}

function dates(startDate: string, endDate: string): Record<string, string | undefined> {
  return { ...GOOD, startDate, endDate };
}

describe("checkLeaveInput: a good form", () => {
  it("returns the values, with no half day and no reason", () => {
    expect(checkLeaveInput(GOOD, TODAY)).toEqual({
      ok: true,
      value: {
        leaveTypeId: TYPE_ID,
        startDate: "2026-03-02",
        endDate: "2026-03-06",
        halfDay: false,
        reason: null,
      },
    });
  });

  it("trims every value", () => {
    expect(
      valueFor({
        leaveTypeId: `  ${TYPE_ID}  `,
        startDate: " 2026-03-03 ",
        endDate: " 2026-03-03 ",
        halfDay: " on ",
        reason: "  Family visit  ",
      }),
    ).toEqual({
      leaveTypeId: TYPE_ID,
      startDate: "2026-03-03",
      endDate: "2026-03-03",
      halfDay: true,
      reason: "Family visit",
    });
  });
});

describe("checkLeaveInput: required fields", () => {
  it("an empty form → leave type, start date and end date required, all at once", () => {
    expect(errorsFor({})).toEqual({
      leaveTypeId: "leave_type_required",
      startDate: "start_date_required",
      endDate: "end_date_required",
    });
  });

  it("values of spaces only count as empty", () => {
    expect(errorsFor({ leaveTypeId: "  ", startDate: " ", endDate: "   " })).toEqual({
      leaveTypeId: "leave_type_required",
      startDate: "start_date_required",
      endDate: "end_date_required",
    });
  });
});

describe("checkLeaveInput: real dates", () => {
  it("2026-02-30 as a start → start_date_invalid", () => {
    expect(errorsFor(dates("2026-02-30", "2026-03-06"))).toEqual({
      startDate: "start_date_invalid",
    });
  });

  it("'tomorrow' as an end → end_date_invalid", () => {
    expect(errorsFor(dates("2026-03-02", "tomorrow"))).toEqual({
      endDate: "end_date_invalid",
    });
  });

  it("required comes before invalid, and both date fields report at once", () => {
    expect(errorsFor(dates("", "2026-13-01"))).toEqual({
      startDate: "start_date_required",
      endDate: "end_date_invalid",
    });
  });
});

describe("checkLeaveInput: end before start", () => {
  it("end before start → end_before_start on the end date", () => {
    expect(errorsFor(dates("2026-03-06", "2026-03-05"))).toEqual({
      endDate: "end_before_start",
    });
  });

  it("the same day → ok", () => {
    expect(valueFor(dates("2026-03-04", "2026-03-04"))).toMatchObject({
      startDate: "2026-03-04",
      endDate: "2026-03-04",
    });
  });

  it("is not checked when one date is not a real date", () => {
    expect(errorsFor(dates("2026-03-31", "2026-02-30"))).toEqual({
      endDate: "end_date_invalid",
    });
  });
});

describe("checkLeaveInput: the calendar year", () => {
  // 006 Story 10 check 18 (LV-2 red line of 5 Dec 2026; T083): leave across New Year is allowed,
  // and saved as one request per year. Both years must be this year or next.
  it("2026-12-30 to 2027-01-04 → accepted: it is sent as two requests", () => {
    expect(checkLeaveInput(dates("2026-12-30", "2027-01-04"), TODAY).ok).toBe(true);
  });

  it("2027-12-30 to 2028-01-04 → year_not_allowed on the end date (2028 is not this year or next)", () => {
    expect(errorsFor(dates("2027-12-30", "2028-01-04"))).toEqual({
      endDate: "year_not_allowed",
    });
  });

  it("2025-12-30 to 2025-12-31 (last year) → year_not_allowed on the start date", () => {
    expect(errorsFor(dates("2025-12-30", "2025-12-31"))).toEqual({
      startDate: "year_not_allowed",
    });
  });

  it("2028-01-03 (two years ahead) → year_not_allowed", () => {
    expect(errorsFor(dates("2028-01-03", "2028-01-03"))).toEqual({
      startDate: "year_not_allowed",
    });
  });

  it("2026-01-02 (past, but this year) → ok", () => {
    expect(valueFor(dates("2026-01-02", "2026-01-02")).startDate).toBe("2026-01-02");
  });

  it("2027-12-31 (last day of next year) → ok", () => {
    expect(valueFor(dates("2027-12-31", "2027-12-31")).startDate).toBe("2027-12-31");
  });

  it("2026-01-01 (first day of this year) → ok", () => {
    expect(valueFor(dates("2026-01-01", "2026-01-01")).startDate).toBe("2026-01-01");
  });

  it("is not checked when one date is not a real date", () => {
    expect(errorsFor(dates("2025-12-30", "2025-12-32"))).toEqual({
      endDate: "end_date_invalid",
    });
  });
});

describe("checkLeaveInput: half day", () => {
  it("'on' with two different dates → half_day_two_dates on the half day", () => {
    expect(errorsFor({ ...dates("2026-03-02", "2026-03-03"), halfDay: "on" })).toEqual({
      halfDay: "half_day_two_dates",
    });
  });

  it("'on' with one date → ok and halfDay true", () => {
    expect(valueFor({ ...dates("2026-03-03", "2026-03-03"), halfDay: "on" }).halfDay).toBe(true);
  });

  it("missing → false", () => {
    expect(valueFor(dates("2026-03-03", "2026-03-03")).halfDay).toBe(false);
  });

  it("any value other than 'on' → false", () => {
    expect(valueFor({ ...dates("2026-03-02", "2026-03-03"), halfDay: "true" }).halfDay).toBe(false);
  });

  it("is not checked when one date is not a real date", () => {
    expect(errorsFor({ ...dates("2026-03-02", "soon"), halfDay: "on" })).toEqual({
      endDate: "end_date_invalid",
    });
  });
});

describe("checkLeaveInput: reason", () => {
  it("500 characters → ok", () => {
    const reason = "a".repeat(500);
    expect(valueFor({ ...GOOD, reason }).reason).toBe(reason);
  });

  it("501 characters → reason_too_long", () => {
    expect(errorsFor({ ...GOOD, reason: "a".repeat(501) })).toEqual({
      reason: "reason_too_long",
    });
  });

  it("spaces only → null", () => {
    expect(valueFor({ ...GOOD, reason: "    " }).reason).toBeNull();
  });

  it("text with spaces around it → trimmed", () => {
    expect(valueFor({ ...GOOD, reason: "  Dentist  " }).reason).toBe("Dentist");
  });

  it("500 characters inside spaces → ok, trimmed", () => {
    const reason = "b".repeat(500);
    expect(valueFor({ ...GOOD, reason: `  ${reason}  ` }).reason).toBe(reason);
  });
});

describe("checkLeaveInput: every field error at once", () => {
  it("one error on each of the five fields", () => {
    expect(
      errorsFor({
        leaveTypeId: "",
        startDate: "2025-12-30",
        endDate: "2026-01-02",
        halfDay: "on",
        reason: "x".repeat(501),
      }),
    ).toEqual({
      leaveTypeId: "leave_type_required",
      startDate: "year_not_allowed",
      halfDay: "half_day_two_dates",
      reason: "reason_too_long",
    });
  });
});

describe("checkRejectInput", () => {
  it("empty → comment_required", () => {
    expect(checkRejectInput({})).toEqual({ ok: false, fieldErrors: { comment: "comment_required" } });
    expect(checkRejectInput({ comment: "" })).toEqual({
      ok: false,
      fieldErrors: { comment: "comment_required" },
    });
  });

  it("spaces only → comment_required", () => {
    expect(checkRejectInput({ comment: "   " })).toEqual({
      ok: false,
      fieldErrors: { comment: "comment_required" },
    });
  });

  it("500 characters → ok", () => {
    const comment = "c".repeat(500);
    expect(checkRejectInput({ comment })).toEqual({ ok: true, comment });
  });

  it("501 characters → comment_too_long", () => {
    expect(checkRejectInput({ comment: "c".repeat(501) })).toEqual({
      ok: false,
      fieldErrors: { comment: "comment_too_long" },
    });
  });

  it("trims the comment", () => {
    expect(checkRejectInput({ comment: "  Team is short that week  " })).toEqual({
      ok: true,
      comment: "Team is short that week",
    });
  });
});

describe("parseYear", () => {
  const thisAndNext = { thisYear: 2026, nextYear: 2027 };

  it("undefined → this year", () => {
    expect(parseYear(undefined, TODAY)).toEqual({ year: 2026, ...thisAndNext });
  });

  it("'2027' (next year) → next year", () => {
    expect(parseYear("2027", TODAY)).toEqual({ year: 2027, ...thisAndNext });
  });

  it.each(["2028", "2025", "abc", "", "2026"])("%j → this year", (value) => {
    expect(parseYear(value, TODAY)).toEqual({ year: 2026, ...thisAndNext });
  });

  // Only the exact text of next year's number counts: a value that only reads as that number,
  // once spaces are dropped or as a decimal, still gives this year.
  it.each([" 2027", "2027.0"])("%j (not exactly next year's number) → this year", (value) => {
    expect(parseYear(value, TODAY)).toEqual({ year: 2026, ...thisAndNext });
  });

  it("an array → its first item", () => {
    expect(parseYear(["2027", "2028"], TODAY)).toEqual({ year: 2027, ...thisAndNext });
    expect(parseYear(["2025", "2027"], TODAY)).toEqual({ year: 2026, ...thisAndNext });
  });

  it("an empty array → this year", () => {
    expect(parseYear([], TODAY)).toEqual({ year: 2026, ...thisAndNext });
  });

  it("this year and next year come from today", () => {
    expect(parseYear(undefined, "2027-01-01")).toEqual({
      year: 2027,
      thisYear: 2027,
      nextYear: 2028,
    });
  });
});
