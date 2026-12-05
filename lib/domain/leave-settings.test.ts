import { describe, expect, it } from "vitest";
import {
  checkAllocationInput,
  checkHolidayInput,
  checkLeaveTypeInput,
  decideAddHoliday,
  decideAddLeaveType,
  decideEditHoliday,
  decideEditLeaveType,
  decideRemoveHoliday,
  decideRestoreHoliday,
  decideSetAllocation,
  HOLIDAY_UNDO_MINUTES,
  makeCode,
  type HolidayRow,
  type LeaveTypeRow,
} from "@/lib/domain/leave-settings";

// The leave settings rules: the leave type, "set days for everyone" and holiday forms, the hidden
// code of a new type, and one pure decision per change (contracts/changes.md §1
// "leave-settings.ts"; data-model.md "leave_types: what each change sets", "leave_allocations",
// "holidays: what each change sets" and "activity_log"; FR-032 to FR-039, FR-052, FR-054; LV-7).
// The holiday tests are T050's.
//
// Form fields are keyed as the value they become: `name`, `daysPerYear`, `isPaid` (`paid` or
// `unpaid`) and `isActive` (`on`) for a leave type; `leaveTypeId`, `year` and `days` for "set days
// for everyone"; `holidayDate` and `name` for a holiday. Today is Friday 4 December 2026.

const TODAY = "2026-12-04";

/** The four leave types of the sample data, as the change functions load them. */
const annual: LeaveTypeRow = {
  id: "annual-id",
  code: "annual",
  name: "Annual",
  daysPerYear: 18,
  isPaid: true,
  isActive: true,
  sortOrder: 1,
};
const sick: LeaveTypeRow = {
  id: "sick-id",
  code: "sick",
  name: "Sick",
  daysPerYear: 10,
  isPaid: true,
  isActive: true,
  sortOrder: 2,
};
const unpaid: LeaveTypeRow = {
  id: "unpaid-id",
  code: "unpaid",
  name: "Unpaid",
  daysPerYear: null,
  isPaid: false,
  isActive: true,
  sortOrder: 3,
};
const study: LeaveTypeRow = {
  id: "study-id",
  code: "study",
  name: "Study",
  daysPerYear: 5,
  isPaid: true,
  isActive: false,
  sortOrder: 4,
};
const fourTypes: LeaveTypeRow[] = [annual, sick, unpaid, study];
const typeIds = fourTypes.map((t) => t.id);

/** Annual's edit form exactly as it is stored: saving it changes nothing. */
const annualAsStored = { name: "Annual", daysPerYear: "18", isPaid: "paid", isActive: "on" };

describe("checkLeaveTypeInput", () => {
  const good = { name: "Study leave", daysPerYear: "5", isPaid: "paid" };

  it("a good form gives the trimmed name, the days as a number, paid and active", () => {
    expect(checkLeaveTypeInput({ name: "  Study leave ", daysPerYear: " 5 ", isPaid: "paid", isActive: "on" })).toEqual({
      ok: true,
      value: { name: "Study leave", daysPerYear: 5, isPaid: true, isActive: true },
    });
  });

  it.each([
    ["missing", {}],
    ["empty", { name: "" }],
    ["spaces only", { name: "   " }],
  ])("a name that is %s → type_name_required", (_name, name) => {
    expect(checkLeaveTypeInput({ daysPerYear: good.daysPerYear, isPaid: good.isPaid, ...name })).toEqual({
      ok: false,
      fieldErrors: { name: "type_name_required" },
    });
  });

  it("a name of 60 characters is ok; 61 → type_name_too_long", () => {
    expect(checkLeaveTypeInput({ ...good, name: "a".repeat(60) })).toMatchObject({
      ok: true,
      value: { name: "a".repeat(60) },
    });
    expect(checkLeaveTypeInput({ ...good, name: "a".repeat(61) })).toEqual({
      ok: false,
      fieldErrors: { name: "type_name_too_long" },
    });
  });

  it("counts characters, not UTF-16 units: 60 emoji are ok", () => {
    expect(checkLeaveTypeInput({ ...good, name: "🌴".repeat(60) })).toMatchObject({ ok: true });
  });

  it.each([
    ["empty", ""],
    ["missing", undefined],
    ["spaces only", "  "],
  ])("days per year %s → null (no limit)", (_name, daysPerYear) => {
    expect(checkLeaveTypeInput({ ...good, daysPerYear })).toMatchObject({
      ok: true,
      value: { daysPerYear: null },
    });
  });

  it.each([
    ["0", 0],
    ["18", 18],
    ["0.5", 0.5],
    ["7.5", 7.5],
    ["18.0", 18],
    ["366", 366],
  ])("days per year %s → %s", (daysPerYear, expected) => {
    expect(checkLeaveTypeInput({ ...good, daysPerYear })).toMatchObject({
      ok: true,
      value: { daysPerYear: expected },
    });
  });

  it.each(["366.5", "367", "1000", "-1", "1.25", "abc", "1,5", "1e2", "0x10", ".5", "5."])(
    "days per year %s → days_invalid",
    (daysPerYear) => {
      expect(checkLeaveTypeInput({ ...good, daysPerYear })).toEqual({
        ok: false,
        fieldErrors: { daysPerYear: "days_invalid" },
      });
    },
  );

  it("paid → true; unpaid → false", () => {
    expect(checkLeaveTypeInput({ ...good, isPaid: "paid" })).toMatchObject({ ok: true, value: { isPaid: true } });
    expect(checkLeaveTypeInput({ ...good, isPaid: "unpaid" })).toMatchObject({ ok: true, value: { isPaid: false } });
  });

  it.each([
    ["missing", undefined],
    ["empty", ""],
    ["something else", "yes"],
  ])("paid or unpaid %s → paid_required", (_name, isPaid) => {
    expect(checkLeaveTypeInput({ ...good, isPaid })).toEqual({
      ok: false,
      fieldErrors: { isPaid: "paid_required" },
    });
  });

  it("active is true only when the box sends `on`", () => {
    expect(checkLeaveTypeInput({ ...good, isActive: "on" })).toMatchObject({ value: { isActive: true } });
    expect(checkLeaveTypeInput(good)).toMatchObject({ value: { isActive: false } });
    expect(checkLeaveTypeInput({ ...good, isActive: "off" })).toMatchObject({ value: { isActive: false } });
  });

  it("returns every field error at once", () => {
    expect(checkLeaveTypeInput({ daysPerYear: "abc" })).toEqual({
      ok: false,
      fieldErrors: { name: "type_name_required", daysPerYear: "days_invalid", isPaid: "paid_required" },
    });
  });
});

describe("makeCode", () => {
  it.each([
    ["Study leave", [], "study_leave"],
    ["Maternity / Paternity", [], "maternity_paternity"],
    ["***", [], "type"],
    ["", [], "type"],
    ["  Comp-off (2026)!  ", [], "comp_off_2026"],
    ["Annual", ["annual"], "annual_2"],
    ["Annual", ["annual", "annual_2"], "annual_3"],
    ["Annual", ["annual_2"], "annual"],
    ["***", ["type"], "type_2"],
  ])("%s with %j → %s", (name, existing, expected) => {
    expect(makeCode(name, existing)).toBe(expected);
  });

  it("does not change the list of codes passed in", () => {
    const existing = ["annual"];
    makeCode("Annual", existing);
    expect(existing).toEqual(["annual"]);
  });
});

describe("decideAddLeaveType", () => {
  const good = { name: "Study leave", daysPerYear: "5", isPaid: "paid" };

  it("a good form → an active row with its code, sort order 5 after four types, and a log with before null", () => {
    expect(decideAddLeaveType(good, fourTypes, "new-id")).toEqual({
      ok: true,
      row: {
        id: "new-id",
        code: "study_leave",
        name: "Study leave",
        daysPerYear: 5,
        isPaid: true,
        isActive: true,
        sortOrder: 5,
      },
      log: {
        action: "leave_type.create",
        entityType: "leave_type",
        entityId: "new-id",
        before: null,
        after: {
          code: "study_leave",
          name: "Study leave",
          days_per_year: 5,
          is_paid: true,
          is_active: true,
          sort_order: 5,
        },
      },
    });
  });

  it("empty days per year → no limit, logged as null", () => {
    const result = decideAddLeaveType({ name: "Comp off", daysPerYear: "", isPaid: "unpaid" }, fourTypes, "new-id");
    expect(result).toMatchObject({
      ok: true,
      row: { daysPerYear: null, isPaid: false },
      log: { after: { days_per_year: null, is_paid: false } },
    });
  });

  it.each([
    ["`annual ` against `Annual`", "annual "],
    ["the same name", "Annual"],
    ["upper case", "  SICK"],
  ])("a name another type has (%s) → type_name_taken", (_name, name) => {
    expect(decideAddLeaveType({ ...good, name }, fourTypes, "new-id")).toEqual({
      ok: false,
      fieldErrors: { name: "type_name_taken" },
    });
  });

  it("an inactive type's name is taken too", () => {
    expect(decideAddLeaveType({ ...good, name: "study" }, fourTypes, "new-id")).toEqual({
      ok: false,
      fieldErrors: { name: "type_name_taken" },
    });
  });

  it.each([
    ["missing", undefined],
    ["off", "off"],
    ["on", "on"],
  ])("`isActive` %s in the form is ignored: a new type is always active", (_name, isActive) => {
    expect(decideAddLeaveType({ ...good, isActive }, fourTypes, "new-id")).toMatchObject({
      ok: true,
      row: { isActive: true },
      log: { after: { is_active: true } },
    });
  });

  it("`code`, `sortOrder` and `id` in the form are ignored", () => {
    const raw = { ...good, code: "hacked", sortOrder: "1", sort_order: "1", id: "other-id" };
    expect(decideAddLeaveType(raw, fourTypes, "new-id")).toMatchObject({
      ok: true,
      row: { id: "new-id", code: "study_leave", sortOrder: 5 },
    });
  });

  it("the first type gets sort order 1", () => {
    expect(decideAddLeaveType(good, [], "new-id")).toMatchObject({ ok: true, row: { sortOrder: 1 } });
  });

  it("sort order is the highest + 1, not the count + 1", () => {
    const gaps = [annual, { ...sick, sortOrder: 7 }];
    expect(decideAddLeaveType(good, gaps, "new-id")).toMatchObject({ ok: true, row: { sortOrder: 8 } });
  });

  it("a code already used gets the next free number", () => {
    expect(decideAddLeaveType({ ...good, name: "Annual!" }, fourTypes, "new-id")).toMatchObject({
      ok: true,
      row: { name: "Annual!", code: "annual_2" },
    });
  });

  it("a form with errors → those errors, every one at once", () => {
    expect(decideAddLeaveType({}, fourTypes, "new-id")).toEqual({
      ok: false,
      fieldErrors: { name: "type_name_required", isPaid: "paid_required" },
    });
  });

  it("does not change the list of types passed in", () => {
    const existing = fourTypes.map((t) => ({ ...t }));
    decideAddLeaveType(good, existing, "new-id");
    expect(existing).toEqual(fourTypes);
  });
});

describe("decideEditLeaveType", () => {
  it("no type → type_not_found", () => {
    expect(decideEditLeaveType(null, annualAsStored, fourTypes)).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "type_not_found",
    });
  });

  it("nothing changed → changed: false", () => {
    expect(decideEditLeaveType(annual, annualAsStored, fourTypes)).toEqual({ ok: true, changed: false });
  });

  it("the same values typed another way (18.0, outer spaces) → changed: false", () => {
    const raw = { ...annualAsStored, name: " Annual ", daysPerYear: "18.0" };
    expect(decideEditLeaveType(annual, raw, fourTypes)).toEqual({ ok: true, changed: false });
  });

  it("days 18 → 21: `set` and the log hold only days per year", () => {
    expect(decideEditLeaveType(annual, { ...annualAsStored, daysPerYear: "21" }, fourTypes)).toEqual({
      ok: true,
      changed: true,
      set: { daysPerYear: 21 },
      log: {
        action: "leave_type.edit",
        entityType: "leave_type",
        entityId: "annual-id",
        before: { days_per_year: 18 },
        after: { days_per_year: 21 },
      },
    });
  });

  it("days to empty → null (no limit)", () => {
    expect(decideEditLeaveType(annual, { ...annualAsStored, daysPerYear: "" }, fourTypes)).toEqual({
      ok: true,
      changed: true,
      set: { daysPerYear: null },
      log: {
        action: "leave_type.edit",
        entityType: "leave_type",
        entityId: "annual-id",
        before: { days_per_year: 18 },
        after: { days_per_year: null },
      },
    });
  });

  it("no limit to a number", () => {
    const raw = { name: "Unpaid", daysPerYear: "30", isPaid: "unpaid", isActive: "on" };
    expect(decideEditLeaveType(unpaid, raw, fourTypes)).toMatchObject({
      ok: true,
      changed: true,
      set: { daysPerYear: 30 },
      log: { before: { days_per_year: null }, after: { days_per_year: 30 } },
    });
  });

  it("its own name kept, with another change → ok", () => {
    expect(decideEditLeaveType(annual, { ...annualAsStored, isPaid: "unpaid" }, fourTypes)).toMatchObject({
      ok: true,
      changed: true,
      set: { isPaid: false },
      log: { before: { is_paid: true }, after: { is_paid: false } },
    });
  });

  it("its own name in another letter case → ok, and the name is changed", () => {
    expect(decideEditLeaveType(annual, { ...annualAsStored, name: "ANNUAL" }, fourTypes)).toEqual({
      ok: true,
      changed: true,
      set: { name: "ANNUAL" },
      log: {
        action: "leave_type.edit",
        entityType: "leave_type",
        entityId: "annual-id",
        before: { name: "Annual" },
        after: { name: "ANNUAL" },
      },
    });
  });

  it.each([
    ["another type's name", "Sick"],
    ["another type's name in another case, with spaces", " sick "],
    ["an inactive type's name", "Study"],
  ])("%s → type_name_taken", (_name, name) => {
    expect(decideEditLeaveType(annual, { ...annualAsStored, name }, fourTypes)).toEqual({
      ok: false,
      fieldErrors: { name: "type_name_taken" },
    });
  });

  it("active off → `set` holds only is_active", () => {
    const raw = { name: "Annual", daysPerYear: "18", isPaid: "paid" };
    expect(decideEditLeaveType(annual, raw, fourTypes)).toEqual({
      ok: true,
      changed: true,
      set: { isActive: false },
      log: {
        action: "leave_type.edit",
        entityType: "leave_type",
        entityId: "annual-id",
        before: { is_active: true },
        after: { is_active: false },
      },
    });
  });

  it("an inactive type switched back on", () => {
    const raw = { name: "Study", daysPerYear: "5", isPaid: "paid", isActive: "on" };
    expect(decideEditLeaveType(study, raw, fourTypes)).toMatchObject({
      ok: true,
      changed: true,
      set: { isActive: true },
    });
  });

  it("`code`, `sortOrder`, `sort_order` and `id` in the form are ignored", () => {
    const raw = { ...annualAsStored, code: "hacked", sortOrder: "9", sort_order: "9", id: "sick-id" };
    expect(decideEditLeaveType(annual, raw, fourTypes)).toEqual({ ok: true, changed: false });
  });

  it("several changes → `set` and the log hold each of them, and nothing else", () => {
    const raw = { name: "Annual leave", daysPerYear: "20", isPaid: "paid", isActive: "on" };
    expect(decideEditLeaveType(annual, raw, fourTypes)).toEqual({
      ok: true,
      changed: true,
      set: { name: "Annual leave", daysPerYear: 20 },
      log: {
        action: "leave_type.edit",
        entityType: "leave_type",
        entityId: "annual-id",
        before: { name: "Annual", days_per_year: 18 },
        after: { name: "Annual leave", days_per_year: 20 },
      },
    });
  });

  it("a form with errors → those errors", () => {
    expect(decideEditLeaveType(annual, { name: "", daysPerYear: "1.25", isPaid: "paid" }, fourTypes)).toEqual({
      ok: false,
      fieldErrors: { name: "type_name_required", daysPerYear: "days_invalid" },
    });
  });
});

describe("checkAllocationInput", () => {
  const good = { leaveTypeId: "annual-id", year: "2026", days: "20" };

  it("a good form gives the type, the year and the days as numbers", () => {
    expect(checkAllocationInput({ leaveTypeId: " annual-id ", year: " 2027 ", days: " 20 " }, TODAY)).toEqual({
      ok: true,
      value: { leaveTypeId: "annual-id", year: 2027, days: 20 },
    });
  });

  it.each([
    ["missing", undefined],
    ["empty", ""],
  ])("a leave type %s → alloc_type_required", (_name, leaveTypeId) => {
    expect(checkAllocationInput({ ...good, leaveTypeId }, TODAY)).toEqual({
      ok: false,
      fieldErrors: { leaveTypeId: "alloc_type_required" },
    });
  });

  it.each([
    ["2026", 2026],
    ["2027", 2027],
  ])("year %s → ok", (year, expected) => {
    expect(checkAllocationInput({ ...good, year }, TODAY)).toMatchObject({ ok: true, value: { year: expected } });
  });

  it.each(["2025", "2028", "abc", "", "2026.0", "02026", undefined])("year %s → alloc_year_invalid", (year) => {
    expect(checkAllocationInput({ ...good, year }, TODAY)).toEqual({
      ok: false,
      fieldErrors: { year: "alloc_year_invalid" },
    });
  });

  it.each([
    ["empty", ""],
    ["missing", undefined],
    ["spaces only", "  "],
  ])("days %s → alloc_days_required", (_name, days) => {
    expect(checkAllocationInput({ ...good, days }, TODAY)).toEqual({
      ok: false,
      fieldErrors: { days: "alloc_days_required" },
    });
  });

  it.each([
    ["20", 20],
    ["0", 0],
    ["20.5", 20.5],
    ["366", 366],
  ])("days %s → %s", (days, expected) => {
    expect(checkAllocationInput({ ...good, days }, TODAY)).toMatchObject({ ok: true, value: { days: expected } });
  });

  it.each(["20.25", "367", "366.5", "-1", "abc", "1,5"])("days %s → alloc_days_invalid", (days) => {
    expect(checkAllocationInput({ ...good, days }, TODAY)).toEqual({
      ok: false,
      fieldErrors: { days: "alloc_days_invalid" },
    });
  });

  it("returns every field error at once", () => {
    expect(checkAllocationInput({ year: "2030" }, TODAY)).toEqual({
      ok: false,
      fieldErrors: {
        leaveTypeId: "alloc_type_required",
        year: "alloc_year_invalid",
        days: "alloc_days_required",
      },
    });
  });

  it("this year and next year come from `today`", () => {
    expect(checkAllocationInput({ ...good, year: "2028" }, "2027-01-04")).toMatchObject({
      ok: true,
      value: { year: 2028 },
    });
    expect(checkAllocationInput({ ...good, year: "2026" }, "2027-01-04")).toEqual({
      ok: false,
      fieldErrors: { year: "alloc_year_invalid" },
    });
  });
});

describe("decideSetAllocation", () => {
  const raw = { leaveTypeId: "annual-id", year: "2027", days: "20" };
  const person = (employeeId: string, days: number | null) => ({ employeeId, days });

  it("an unknown leave type → alloc_type_required", () => {
    expect(
      decideSetAllocation({ ...raw, leaveTypeId: "no-such-type" }, typeIds, [person("a", 18)], TODAY),
    ).toEqual({ ok: false, fieldErrors: { leaveTypeId: "alloc_type_required" } });
  });

  it("a form with errors → those errors", () => {
    expect(decideSetAllocation({ leaveTypeId: "annual-id", year: "2025", days: "x" }, typeIds, [], TODAY)).toEqual({
      ok: false,
      fieldErrors: { year: "alloc_year_invalid", days: "alloc_days_invalid" },
    });
  });

  it("three people at 18 and one with no row, new value 20 → changed, previous { 18: 3, none: 1 }, people_changed 4", () => {
    const current = [person("a", 18), person("b", 18), person("c", null), person("d", 18)];
    expect(decideSetAllocation(raw, typeIds, current, TODAY)).toEqual({
      ok: true,
      changed: true,
      value: { leaveTypeId: "annual-id", year: 2027, days: 20 },
      log: {
        action: "leave_allocation.set",
        entityType: "leave_allocation",
        entityId: "annual-id:2027",
        before: { leave_type_id: "annual-id", year: 2027, previous: { "18": 3, none: 1 } },
        after: { leave_type_id: "annual-id", year: 2027, days: 20, people_changed: 4 },
      },
    });
  });

  it("everyone already at 20 → changed: false", () => {
    const current = [person("a", 20), person("b", 20), person("c", 20)];
    expect(decideSetAllocation(raw, typeIds, current, TODAY)).toEqual({ ok: true, changed: false });
  });

  it("two at 20 and one at 18 → people_changed 1, and previous counts all three", () => {
    const current = [person("a", 20), person("b", 18), person("c", 20)];
    expect(decideSetAllocation(raw, typeIds, current, TODAY)).toMatchObject({
      ok: true,
      changed: true,
      log: {
        before: { previous: { "20": 2, "18": 1 } },
        after: { days: 20, people_changed: 1 },
      },
    });
  });

  it("an empty company → changed: false", () => {
    expect(decideSetAllocation(raw, typeIds, [], TODAY)).toEqual({ ok: true, changed: false });
  });

  it("0 days is a value: people with no row change to 0", () => {
    const current = [person("a", null), person("b", 0)];
    expect(decideSetAllocation({ ...raw, days: "0" }, typeIds, current, TODAY)).toMatchObject({
      ok: true,
      changed: true,
      value: { days: 0 },
      log: { before: { previous: { none: 1, "0": 1 } }, after: { days: 0, people_changed: 1 } },
    });
  });

  it("half days are counted by their own value", () => {
    const current = [person("a", 7.5), person("b", 7.5)];
    expect(decideSetAllocation(raw, typeIds, current, TODAY)).toMatchObject({
      ok: true,
      changed: true,
      log: { before: { previous: { "7.5": 2 } }, after: { people_changed: 2 } },
    });
  });

  it("an inactive leave type can be set too", () => {
    expect(
      decideSetAllocation({ ...raw, leaveTypeId: "study-id" }, typeIds, [person("a", 5)], TODAY),
    ).toMatchObject({ ok: true, changed: true, value: { leaveTypeId: "study-id" } });
  });

  it("lowering the number is saved like any other", () => {
    expect(decideSetAllocation({ ...raw, days: "2" }, typeIds, [person("a", 18)], TODAY)).toMatchObject({
      ok: true,
      changed: true,
      value: { days: 2 },
      log: { before: { previous: { "18": 1 } }, after: { days: 2, people_changed: 1 } },
    });
  });

  it("the log names no person: one row for everyone, not one per person", () => {
    const current = [person("a", 18), person("b", null)];
    const result = decideSetAllocation(raw, typeIds, current, TODAY);
    const text = JSON.stringify(result);
    expect(text).not.toContain('"a"');
    expect(text).not.toContain('"b"');
  });
});

/** Two holidays, as the change functions load them: one this year and one next year. */
const christmas: HolidayRow = { id: "christmas-id", holidayDate: "2026-12-25", name: "Christmas Day" };
const republicDay: HolidayRow = { id: "republic-id", holidayDate: "2027-01-26", name: "Republic Day" };
const twoHolidays: HolidayRow[] = [christmas, republicDay];

/** Christmas's edit form exactly as it is stored: saving it changes nothing. */
const christmasAsStored = { holidayDate: "2026-12-25", name: "Christmas Day" };

describe("checkHolidayInput", () => {
  const good = { holidayDate: "2027-01-01", name: "New Year's Day" };

  it("a good form gives the trimmed date and name", () => {
    expect(checkHolidayInput({ holidayDate: " 2027-01-01 ", name: "  New Year's Day " }, TODAY)).toEqual({
      ok: true,
      value: { holidayDate: "2027-01-01", name: "New Year's Day" },
    });
  });

  it.each([
    ["missing", undefined],
    ["empty", ""],
    ["spaces only", "  "],
  ])("no date (%s) → holiday_date_required", (_name, holidayDate) => {
    expect(checkHolidayInput({ ...good, holidayDate }, TODAY)).toEqual({
      ok: false,
      fieldErrors: { holidayDate: "holiday_date_required" },
    });
  });

  it.each(["2026-02-30", "2026-13-01", "tomorrow", "25/12/2026", "2026-1-5", "20261225"])(
    "%s → holiday_date_invalid",
    (holidayDate) => {
      expect(checkHolidayInput({ ...good, holidayDate }, TODAY)).toEqual({
        ok: false,
        fieldErrors: { holidayDate: "holiday_date_invalid" },
      });
    },
  );

  it.each(["2025-12-25", "2028-01-01"])("a date in %s's year → holiday_year_not_allowed", (holidayDate) => {
    expect(checkHolidayInput({ ...good, holidayDate }, TODAY)).toEqual({
      ok: false,
      fieldErrors: { holidayDate: "holiday_year_not_allowed" },
    });
  });

  it.each(["2026-01-01", "2026-12-31", "2027-01-01", "2027-12-31"])("%s (this year or next year) → ok", (holidayDate) => {
    expect(checkHolidayInput({ ...good, holidayDate }, TODAY)).toMatchObject({ ok: true, value: { holidayDate } });
  });

  it("this year and next year come from `today`", () => {
    expect(checkHolidayInput({ ...good, holidayDate: "2028-01-01" }, "2027-01-04")).toMatchObject({ ok: true });
    expect(checkHolidayInput({ ...good, holidayDate: "2026-12-25" }, "2027-01-04")).toEqual({
      ok: false,
      fieldErrors: { holidayDate: "holiday_year_not_allowed" },
    });
  });

  it.each([
    ["missing", undefined],
    ["empty", ""],
    ["spaces only", "   "],
  ])("a name that is %s → holiday_name_required", (_name, name) => {
    expect(checkHolidayInput({ ...good, name }, TODAY)).toEqual({
      ok: false,
      fieldErrors: { name: "holiday_name_required" },
    });
  });

  it("a name of 80 characters is ok; 81 → holiday_name_too_long", () => {
    expect(checkHolidayInput({ ...good, name: "a".repeat(80) }, TODAY)).toMatchObject({
      ok: true,
      value: { name: "a".repeat(80) },
    });
    expect(checkHolidayInput({ ...good, name: "a".repeat(81) }, TODAY)).toEqual({
      ok: false,
      fieldErrors: { name: "holiday_name_too_long" },
    });
  });

  it("counts characters, not UTF-16 units: 80 emoji are ok", () => {
    expect(checkHolidayInput({ ...good, name: "🎉".repeat(80) }, TODAY)).toMatchObject({ ok: true });
  });

  it("returns every field error at once", () => {
    expect(checkHolidayInput({ holidayDate: "2026-02-30" }, TODAY)).toEqual({
      ok: false,
      fieldErrors: { holidayDate: "holiday_date_invalid", name: "holiday_name_required" },
    });
    expect(checkHolidayInput({ holidayDate: "2025-01-01", name: "a".repeat(81) }, TODAY)).toEqual({
      ok: false,
      fieldErrors: { holidayDate: "holiday_year_not_allowed", name: "holiday_name_too_long" },
    });
  });
});

describe("decideAddHoliday", () => {
  const good = { holidayDate: "2027-01-01", name: "New Year's Day" };

  it("a good form → the row and a log with before null", () => {
    expect(decideAddHoliday(good, twoHolidays, "new-id", TODAY)).toEqual({
      ok: true,
      row: { id: "new-id", holidayDate: "2027-01-01", name: "New Year's Day" },
      log: {
        action: "holiday.create",
        entityType: "holiday",
        entityId: "new-id",
        before: null,
        after: { holiday_date: "2027-01-01", name: "New Year's Day" },
      },
    });
  });

  it("the first holiday, with none before it → ok", () => {
    expect(decideAddHoliday(good, [], "new-id", TODAY)).toMatchObject({ ok: true, row: { id: "new-id" } });
  });

  it.each([
    ["this year", "2026-12-25"],
    ["next year", "2027-01-26"],
  ])("a date another holiday has (%s) → holiday_date_taken", (_name, holidayDate) => {
    expect(decideAddHoliday({ holidayDate, name: "Another" }, twoHolidays, "new-id", TODAY)).toEqual({
      ok: false,
      fieldErrors: { holidayDate: "holiday_date_taken" },
    });
  });

  it("a taken date typed with spaces around it → holiday_date_taken", () => {
    expect(decideAddHoliday({ holidayDate: " 2026-12-25 ", name: "Another" }, twoHolidays, "new-id", TODAY)).toEqual({
      ok: false,
      fieldErrors: { holidayDate: "holiday_date_taken" },
    });
  });

  it("the same name on another date is fine", () => {
    expect(
      decideAddHoliday({ holidayDate: "2027-12-25", name: "Christmas Day" }, twoHolidays, "new-id", TODAY),
    ).toMatchObject({ ok: true, row: { holidayDate: "2027-12-25", name: "Christmas Day" } });
  });

  it("a form with errors → those errors, every one at once", () => {
    expect(decideAddHoliday({}, twoHolidays, "new-id", TODAY)).toEqual({
      ok: false,
      fieldErrors: { holidayDate: "holiday_date_required", name: "holiday_name_required" },
    });
  });

  it("`id` in the form is ignored", () => {
    expect(decideAddHoliday({ ...good, id: "other-id" }, twoHolidays, "new-id", TODAY)).toMatchObject({
      ok: true,
      row: { id: "new-id" },
    });
  });

  it("does not change the list of holidays passed in", () => {
    const existing = twoHolidays.map((h) => ({ ...h }));
    decideAddHoliday(good, existing, "new-id", TODAY);
    expect(existing).toEqual(twoHolidays);
  });
});

describe("decideEditHoliday", () => {
  it("no holiday → holiday_not_found", () => {
    expect(decideEditHoliday(null, christmasAsStored, twoHolidays, TODAY)).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "holiday_not_found",
    });
  });

  it("nothing changed → changed: false", () => {
    expect(decideEditHoliday(christmas, christmasAsStored, twoHolidays, TODAY)).toEqual({ ok: true, changed: false });
  });

  it("the same values with outer spaces → changed: false", () => {
    const raw = { holidayDate: " 2026-12-25 ", name: " Christmas Day  " };
    expect(decideEditHoliday(christmas, raw, twoHolidays, TODAY)).toEqual({ ok: true, changed: false });
  });

  it("a new name only, its own date kept → `set` and the log hold only the name", () => {
    expect(decideEditHoliday(christmas, { ...christmasAsStored, name: "Christmas" }, twoHolidays, TODAY)).toEqual({
      ok: true,
      changed: true,
      set: { name: "Christmas" },
      log: {
        action: "holiday.edit",
        entityType: "holiday",
        entityId: "christmas-id",
        before: { name: "Christmas Day" },
        after: { name: "Christmas" },
      },
    });
  });

  it("a new date only → `set` and the log hold only the date", () => {
    expect(
      decideEditHoliday(christmas, { ...christmasAsStored, holidayDate: "2026-12-24" }, twoHolidays, TODAY),
    ).toEqual({
      ok: true,
      changed: true,
      set: { holidayDate: "2026-12-24" },
      log: {
        action: "holiday.edit",
        entityType: "holiday",
        entityId: "christmas-id",
        before: { holiday_date: "2026-12-25" },
        after: { holiday_date: "2026-12-24" },
      },
    });
  });

  it("both changed → `set` and the log hold both", () => {
    const raw = { holidayDate: "2027-12-25", name: "Christmas" };
    expect(decideEditHoliday(christmas, raw, twoHolidays, TODAY)).toEqual({
      ok: true,
      changed: true,
      set: { holidayDate: "2027-12-25", name: "Christmas" },
      log: {
        action: "holiday.edit",
        entityType: "holiday",
        entityId: "christmas-id",
        before: { holiday_date: "2026-12-25", name: "Christmas Day" },
        after: { holiday_date: "2027-12-25", name: "Christmas" },
      },
    });
  });

  it("another holiday's date → holiday_date_taken", () => {
    expect(
      decideEditHoliday(christmas, { ...christmasAsStored, holidayDate: "2027-01-26" }, twoHolidays, TODAY),
    ).toEqual({ ok: false, fieldErrors: { holidayDate: "holiday_date_taken" } });
  });

  it("a form with errors → those errors", () => {
    expect(decideEditHoliday(christmas, { holidayDate: "2028-01-01", name: "" }, twoHolidays, TODAY)).toEqual({
      ok: false,
      fieldErrors: { holidayDate: "holiday_year_not_allowed", name: "holiday_name_required" },
    });
  });

  it("`id` in the form is ignored", () => {
    const raw = { ...christmasAsStored, id: "republic-id" };
    expect(decideEditHoliday(christmas, raw, twoHolidays, TODAY)).toEqual({ ok: true, changed: false });
  });
});

describe("decideRemoveHoliday", () => {
  it("no holiday → holiday_not_found", () => {
    expect(decideRemoveHoliday(null)).toEqual({ ok: false, fieldErrors: {}, formError: "holiday_not_found" });
  });

  it("a row → a log with before the date and name, and after null", () => {
    expect(decideRemoveHoliday(christmas)).toEqual({
      ok: true,
      log: {
        action: "holiday.delete",
        entityType: "holiday",
        entityId: "christmas-id",
        before: { holiday_date: "2026-12-25", name: "Christmas Day" },
        after: null,
      },
    });
  });
});

// Undo after removing a holiday (006 spec R-2). What comes back is read from the person's own
// `holiday.delete` log row, never from the address: a hand-made address restores nothing.
describe("decideRestoreHoliday", () => {
  const NOW = "2026-12-04T10:00:00.000Z";
  const ctx = { actorId: "priya", holidayDate: "2026-12-25", now: NOW };
  const removal = {
    actorId: "priya",
    at: "2026-12-04T09:55:00.000Z",
    before: { holiday_date: "2026-12-25", name: "Christmas Day" },
  };

  it("gives back the date and name from the log row", () => {
    expect(decideRestoreHoliday(removal, ctx)).toEqual({ holidayDate: "2026-12-25", name: "Christmas Day" });
  });

  it("no log row → nothing to restore", () => {
    expect(decideRestoreHoliday(null, ctx)).toBeNull();
  });

  it("someone else's removal → nothing to restore", () => {
    expect(decideRestoreHoliday({ ...removal, actorId: "arjun" }, ctx)).toBeNull();
  });

  it("a removal of another date → nothing to restore", () => {
    expect(decideRestoreHoliday(removal, { ...ctx, holidayDate: "2027-01-26" })).toBeNull();
  });

  it(`works up to ${HOLIDAY_UNDO_MINUTES} minutes after the removal, not after`, () => {
    const minutesAgo = (m: number) => new Date(Date.parse(NOW) - m * 60_000).toISOString();
    expect(decideRestoreHoliday({ ...removal, at: minutesAgo(HOLIDAY_UNDO_MINUTES) }, ctx)).not.toBeNull();
    expect(decideRestoreHoliday({ ...removal, at: minutesAgo(HOLIDAY_UNDO_MINUTES + 1) }, ctx)).toBeNull();
  });

  it.each([
    ["no before", null],
    ["no name", { holiday_date: "2026-12-25" }],
    ["a blank name", { holiday_date: "2026-12-25", name: " " }],
    ["a name that is not text", { holiday_date: "2026-12-25", name: 7 }],
  ])("a log row with %s → nothing to restore", (_name, before) => {
    expect(decideRestoreHoliday({ ...removal, before }, ctx)).toBeNull();
  });

  it("a time that cannot be read → nothing to restore", () => {
    expect(decideRestoreHoliday({ ...removal, at: "soon" }, ctx)).toBeNull();
  });
});
