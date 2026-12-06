import { describe, expect, it, vi } from "vitest";

// The short date hides the year of today, so the clock is fixed.
vi.useFakeTimers({ toFake: ["Date"] });
vi.setSystemTime(new Date("2026-12-05T10:00:00Z"));

import type { LogNames, LogRow } from "@/lib/domain/activity";
import { describeEntry } from "./describe";

const PRIYA = "00000000-0000-4000-8000-000000000001";
const SARA = "00000000-0000-4000-8000-000000000002";
const ARJUN = "00000000-0000-4000-8000-000000000003";
const SALES = "00000000-0000-4000-8000-000000000004";
const ANNUAL = "00000000-0000-4000-8000-000000000005";
const REQUEST = "00000000-0000-4000-8000-000000000006";
const TASK = "00000000-0000-4000-8000-000000000007";
const GONE = "00000000-0000-4000-8000-000000000099";

const NAMES: LogNames = {
  employees: { [PRIYA]: "Priya Nair", [SARA]: "Sara Khan", [ARJUN]: "Arjun Mehta" },
  departments: { [SALES]: "Sales" },
  leaveTypes: { [ANNUAL]: "Annual" },
  requests: { [REQUEST]: { employeeId: SARA, startDate: "2026-12-08", endDate: "2026-12-09", halfDay: false } },
  tasks: { [TASK]: { title: "Read the leave policy", employeeId: SARA } },
};

function entry(over: Partial<LogRow>): LogRow {
  return {
    id: "row-1",
    actorId: PRIYA,
    action: "employee.edit",
    entityType: "employee",
    entityId: SARA,
    before: null,
    after: null,
    createdAt: "2026-12-04T08:35:00.000Z",
    ...over,
  };
}

const describeRow = (over: Partial<LogRow>) => describeEntry(entry(over), NAMES, "UTC");

describe("describeEntry", () => {
  it.each([
    ["leave.approve", "Priya Nair approved Sara Khan\u2019s leave on Tue 8 \u2013 Wed 9 Dec"],
    ["leave.reject", "Priya Nair rejected Sara Khan\u2019s leave on Tue 8 \u2013 Wed 9 Dec"],
    ["leave.cancel", "Priya Nair cancelled Sara Khan\u2019s leave on Tue 8 \u2013 Wed 9 Dec"],
    ["leave.undo_approve", "Priya Nair reopened Sara Khan\u2019s leave on Tue 8 \u2013 Wed 9 Dec for a decision"],
    ["leave.end_early", "Priya Nair ended Sara Khan\u2019s leave early (Tue 8 \u2013 Wed 9 Dec)"],
    ["leave.apply", "Priya Nair applied for Sara Khan\u2019s leave on Tue 8 \u2013 Wed 9 Dec"],
    ["leave.record", "Priya Nair recorded leave for Sara Khan on Tue 8 \u2013 Wed 9 Dec"],
  ])("writes %s as one sentence", (action, sentence) => {
    const result = describeRow({ action, entityType: "leave_request", entityId: REQUEST });
    expect(result.sentence).toBe(sentence);
  });

  it("says someone's own leave without a possessive", () => {
    const names: LogNames = { ...NAMES, requests: { [REQUEST]: { employeeId: PRIYA, startDate: "2026-12-21", endDate: "2026-12-23", halfDay: false } } };
    const result = describeEntry(entry({ action: "leave.apply", entityType: "leave_request", entityId: REQUEST }), names, "UTC");
    expect(result.sentence).toBe("Priya Nair applied for leave on Mon 21 \u2013 Wed 23 Dec");
    // Cancelling their own reads "their leave", not their name twice (006 Story 12 check 32).
    const cancelled = describeEntry(entry({ action: "leave.cancel", entityType: "leave_request", entityId: REQUEST }), names, "UTC");
    expect(cancelled.sentence).toBe("Priya Nair cancelled their leave on Mon 21 \u2013 Wed 23 Dec");
  });

  it("tells two people with the same name apart: someone else's leave is never 'their' (code review, 5 Dec)", () => {
    const TWIN = "00000000-0000-4000-8000-0000000000ff";
    const names: LogNames = {
      ...NAMES,
      employees: { ...NAMES.employees, [TWIN]: "Priya Nair" },
      requests: { [REQUEST]: { employeeId: TWIN, startDate: "2026-12-21", endDate: "2026-12-23", halfDay: false } },
    };
    const cancelled = describeEntry(entry({ action: "leave.cancel", entityType: "leave_request", entityId: REQUEST }), names, "UTC");
    expect(cancelled.sentence).toBe("Priya Nair cancelled Priya Nair\u2019s leave on Mon 21 \u2013 Wed 23 Dec");
  });

  it("says half day for a half day", () => {
    const names: LogNames = { ...NAMES, requests: { [REQUEST]: { employeeId: SARA, startDate: "2026-12-07", endDate: "2026-12-07", halfDay: true } } };
    const result = describeEntry(entry({ action: "leave.approve", entityType: "leave_request", entityId: REQUEST }), names, "UTC");
    expect(result.sentence).toBe("Priya Nair approved Sara Khan\u2019s half day on Mon 7 Dec");
  });

  it.each([
    ["employee.create", "employee", SARA, "Priya Nair added Sara Khan"],
    ["employee.edit", "employee", SARA, "Priya Nair edited Sara Khan\u2019s details"],
    ["employee.exit", "employee", SARA, "Priya Nair recorded Sara Khan\u2019s exit"],
    ["employee.edit_own_contact", "employee", PRIYA, "Priya Nair changed their contact details"],
    ["leave_type.create", "leave_type", ANNUAL, "Priya Nair added the leave type Annual"],
    ["leave_type.edit", "leave_type", ANNUAL, "Priya Nair edited the leave type Annual"],
    ["onboarding.complete_task", "onboarding_task", TASK, "Priya Nair completed \u201cRead the leave policy\u201d for Sara Khan"],
    // An Undo of a tick reopens the task (owner audit, 6 Dec 2026: "undid" read oddly).
    ["onboarding.undo_task", "onboarding_task", TASK, "Priya Nair reopened \u201cRead the leave policy\u201d for Sara Khan"],
    // 006 Story 12 check 17 (owner, 5 Dec 2026).
    ["onboarding.reopen_task", "onboarding_task", TASK, "Priya Nair reopened \u201cRead the leave policy\u201d for Sara Khan"],
    ["onboarding.undo_reopen", "onboarding_task", TASK, "Priya Nair marked \u201cRead the leave policy\u201d as done for Sara Khan"],
  ])("writes %s as one sentence about a record", (action, entityType, entityId, sentence) => {
    expect(describeRow({ action, entityType, entityId }).sentence).toBe(sentence);
  });

  // 006 Story 11 check 36: the exit names why and the last working day.
  it("an exit says why and the last working day", () => {
    const result = describeRow({
      action: "employee.exit",
      before: { status: "active", exit_date: null, exit_reason: null },
      after: { status: "exited", exit_date: "2026-12-04", exit_reason: "resigned" },
    });
    expect(result.sentence).toBe("Priya Nair exited Sara Khan (Resigned), last day Fri 4 Dec");
    expect(result.changes).toEqual([
      { label: "Status", before: "Active", after: "Exited" },
      { label: "Exit date", before: "Empty", after: "Fri 4 Dec" },
      { label: "Why they left", before: "Empty", after: "Resigned" },
    ]);
  });

  it.each([
    ["let_go", "Let go"],
    ["retired", "Retired"],
    ["contract_ended", "Contract ended"],
    ["other", "Other"],
  ])("writes the reason %s in words", (reason, words) => {
    const result = describeRow({ action: "employee.exit", after: { status: "exited", exit_date: "2026-11-20", exit_reason: reason } });
    expect(result.sentence).toBe(`Priya Nair exited Sara Khan (${words}), last day Fri 20 Nov`);
  });

  it("an exit saved before the reason was asked says the last day only", () => {
    const result = describeRow({ action: "employee.exit", after: { status: "exited", exit_date: "2026-11-20" } });
    expect(result.sentence).toBe("Priya Nair exited Sara Khan, last day Fri 20 Nov");
  });

  it("an exit never shows a note, even if one were logged", () => {
    const result = describeRow({
      action: "employee.exit",
      after: { status: "exited", exit_date: "2026-11-20", exit_reason: "other", exit_note: "Private words" },
    });
    expect(JSON.stringify(result)).not.toContain("Private words");
  });

  it("names a holiday from its old values", () => {
    const result = describeRow({ action: "holiday.delete", entityType: "holiday", entityId: GONE, before: { name: "Founders Day", holiday_date: "2027-01-26" } });
    expect(result.sentence).toBe("Priya Nair removed the holiday Founders Day");
  });

  it("falls back to who and what for an unknown action", () => {
    expect(describeRow({ action: "x.y" }).sentence).toBe("Priya Nair: Other change");
  });

  it("leaves out the fields the system fills in, and an empty value becoming a first value", () => {
    const result = describeRow({
      action: "leave.approve",
      entityType: "leave_request",
      entityId: REQUEST,
      before: { status: "pending", decided_by: null, decided_at: null },
      after: { status: "approved", decided_by: ARJUN, decided_at: "2026-12-04T08:35:00.000Z" },
    });
    expect(result.changes).toEqual([{ label: "Status", before: "Waiting for approval", after: "Approved" }]);
  });

  it("shows an edit with both values", () => {
    const result = describeRow({ before: { job_title: "Engineer" }, after: { job_title: "Senior Engineer" } });
    expect(result).toEqual({
      id: "row-1",
      when: "Fri 4 Dec, 08:35",
      whenIso: "2026-12-04T08:35:00.000Z",
      who: "Priya Nair",
      what: "Edited an employee",
      sentence: "Priya Nair edited Sara Khan\u2019s details",
      about: "Sara Khan",
      changes: [{ label: "Job title", before: "Engineer", after: "Senior Engineer" }],
      details: [{ label: "Job title", before: "Engineer", after: "Senior Engineer" }],
    });
  });

  it("shows an add with only the new values, in words", () => {
    const result = describeRow({
      action: "employee.create",
      after: {
        id: SARA,
        full_name: "Sara Khan",
        department_id: SALES,
        manager_id: ARJUN,
        role: "employee",
        status: "onboarding",
        join_date: "2026-12-09",
        checklist_tasks: 8,
      },
    });
    expect(result.changes.every((change) => change.before === null)).toBe(true);
    expect(result.changes.map(({ label, after }) => [label, after])).toEqual([
      ["Full name", "Sara Khan"],
      ["Department", "Sales"],
      ["Manager", "Arjun Mehta"],
      ["Access", "Employee"],
      ["Status", "Onboarding"],
      ["Join date", "Wed 9 Dec"],
      ["Checklist tasks", "8"],
    ]);
  });

  it('shows a manager changed to nobody as "No manager"', () => {
    const result = describeRow({ before: { manager_id: ARJUN }, after: { manager_id: null } });
    expect(result.changes).toEqual([{ label: "Manager", before: "Arjun Mehta", after: "No manager" }]);
  });

  it("shows an approval", () => {
    const result = describeRow({
      actorId: ARJUN,
      action: "leave.approve",
      entityType: "leave_request",
      entityId: REQUEST,
      before: { status: "pending", decided_by: null, decided_at: null },
      after: { status: "approved", decided_by: ARJUN, decided_at: "2026-12-04T08:35:00.000Z" },
    });
    expect(result.what).toBe("Approved leave");
    expect(result.about).toBe("Sara Khan's leave, Tue 8 – Wed 9 Dec");
    expect(result.changes).toEqual([{ label: "Status", before: "Waiting for approval", after: "Approved" }]);
  });

  it('shows "Set days for everyone" as 003 writes it', () => {
    const result = describeRow({
      action: "leave_allocation.set",
      entityType: "leave_allocation",
      entityId: `${ANNUAL}:2027`,
      before: { leave_type_id: ANNUAL, year: 2027, previous: { "18": 140, none: 7 } },
      after: { leave_type_id: ANNUAL, year: 2027, days: 20, people_changed: 147 },
    });
    expect(result.about).toBe("Annual, 2027");
    expect(result.changes).toEqual([
      { label: "Leave type", before: null, after: "Annual" },
      { label: "Year", before: null, after: "2027" },
      { label: "Days", before: null, after: "20" },
      { label: "People changed", before: null, after: "147" },
      { label: "Before", before: "140 people had 18 days; 7 people had no days set", after: null },
    ]);
  });

  it("names a removed holiday from its old values", () => {
    const result = describeRow({
      action: "holiday.delete",
      entityType: "holiday",
      entityId: GONE,
      before: { name: "Founders Day", holiday_date: "2027-01-26" },
    });
    expect(result.about).toBe("Founders Day");
    expect(result.changes).toEqual([
      { label: "Name", before: "Founders Day", after: null },
      { label: "Date", before: "Tue 26 Jan 2027", after: null },
    ]);
  });

  it("shows a completed task that was not the last", () => {
    const result = describeRow({
      action: "onboarding.complete_task",
      entityType: "onboarding_task",
      entityId: TASK,
      before: { done_by: null, done_at: null },
      after: { done_by: SARA, done_at: "2026-12-04T08:35:00.000Z" },
    });
    expect(result.about).toBe("Read the leave policy, for Sara Khan");
        expect(result.changes).toEqual([]);
  });

  it("shows the new status with the last task", () => {
    const result = describeRow({
      action: "onboarding.complete_task",
      entityType: "onboarding_task",
      entityId: TASK,
      before: { done_by: null, done_at: null, employee_status: "onboarding" },
      after: { done_by: SARA, done_at: "2026-12-04T08:35:00.000Z", employee_status: "active" },
    });
    expect(result.changes).toEqual([{ label: "Status", before: "Onboarding", after: "Active" }]);
  });

  it("shows a leave type switched off with no limit", () => {
    const result = describeRow({
      action: "leave_type.edit",
      entityType: "leave_type",
      entityId: ANNUAL,
      before: { is_active: true, days_per_year: 18, is_paid: true },
      after: { is_active: false, days_per_year: null, is_paid: false },
    });
    expect(result.about).toBe("Annual");
    expect(result.changes).toEqual([
      { label: "Active or off", before: "Active", after: "Off" },
      { label: "Days per year", before: "18", after: "No limit" },
      { label: "Paid or unpaid", before: "Paid", after: "Unpaid" },
    ]);
  });

  it("falls back for records it can't find, and shows no id", () => {
    const result = describeRow({
      actorId: GONE,
      action: "leave.apply",
      entityType: "leave_request",
      entityId: GONE,
      after: { employee_id: GONE, manager_id: GONE, department_id: GONE, leave_type_id: GONE, half_day: false },
    });
    expect(result.who).toBe("Unknown person");
    expect(result.about).toBe("A leave request");
    expect(result.changes.map((change) => change.after)).toEqual([
      "Unknown person",
      "Unknown person",
      "Unknown department",
      "Unknown leave type",
      "No",
    ]);
    expect(JSON.stringify({ ...result, id: "" })).not.toContain(GONE);
  });

  it.each([
    ["employee", "Unknown person"],
    ["leave_type", "A leave type"],
    ["leave_allocation", "Days for everyone"],
    ["holiday", "A holiday"],
    ["onboarding_task", "An onboarding task"],
    ["something_new", "Another record"],
  ])("names a missing %s record", (entityType, about) => {
    expect(describeRow({ entityType, entityId: GONE }).about).toBe(about);
  });

  it("copes with an unknown action and key", () => {
    const result = describeRow({ action: "x.y", after: { some_new_key: "blue" } });
    expect(result.what).toBe("Other change");
    expect(result.changes).toEqual([{ label: "Some new key", before: null, after: "blue" }]);
  });

  it("writes the time in the zone passed in", () => {
    const result = describeEntry(entry({ createdAt: "2026-12-04T20:00:00.000Z" }), NAMES, "Asia/Kolkata");
    expect(result.when).toBe("Sat 5 Dec, 01:30");
  });
  // Code review, 5 Dec 2026: whether a date shows its year was decided by the UTC date. At 03:00 on
  // 1 Jan 2027 in India it is still 31 Dec 2026 in UTC, so this year's dates showed "2027" and last
  // year's did not. It is decided by the date in the zone passed in.
  describe("at 03:00 on 1 Jan 2027 in India (still 31 Dec 2026 in UTC)", () => {
    const at = (fn: () => void) => {
      vi.setSystemTime(new Date("2026-12-31T21:30:00Z"));
      try {
        fn();
      } finally {
        vi.setSystemTime(new Date("2026-12-05T10:00:00Z"));
      }
    };
    const names = (startDate: string, endDate: string, halfDay = false): LogNames => ({
      ...NAMES,
      requests: { [REQUEST]: { employeeId: SARA, startDate, endDate, halfDay } },
    });
    const approve = entry({ action: "leave.approve", entityType: "leave_request", entityId: REQUEST });

    it("a leave in January 2027 is this year: no year", () => {
      at(() => {
        expect(describeEntry(approve, names("2027-01-05", "2027-01-06"), "Asia/Kolkata").sentence).toBe(
          "Priya Nair approved Sara Khan\u2019s leave on Tue 5 \u2013 Wed 6 Jan",
        );
      });
    });

    it("a half day in December 2026 is last year: with its year", () => {
      at(() => {
        expect(describeEntry(approve, names("2026-12-21", "2026-12-21", true), "Asia/Kolkata").sentence).toBe(
          "Priya Nair approved Sara Khan\u2019s half day on Mon 21 Dec 2026",
        );
      });
    });

    // A change of manager alone (Move all, its Undo, or an edit of only the manager) says where the
    // person went, not just "edited the details" (006 T200, the tour's dry run).
    it("a change of manager alone says who the person moved to", () => {
      const row = entry({ action: "employee.edit", before: { manager_id: PRIYA }, after: { manager_id: ARJUN } });
      expect(describeEntry(row, NAMES, "Asia/Kolkata").sentence).toBe("Priya Nair moved Sara Khan to Arjun Mehta\u2019s team");
    });

    it("a change of manager to no one says so", () => {
      const row = entry({ action: "employee.edit", before: { manager_id: ARJUN }, after: { manager_id: null } });
      expect(describeEntry(row, NAMES, "Asia/Kolkata").sentence).toBe("Priya Nair left Sara Khan with no manager");
    });

    it("an edit of the manager and something else stays an edit", () => {
      const row = entry({ action: "employee.edit", before: { manager_id: PRIYA, job_title: "A" }, after: { manager_id: ARJUN, job_title: "B" } });
      expect(describeEntry(row, NAMES, "Asia/Kolkata").sentence).toBe("Priya Nair edited Sara Khan\u2019s details");
    });

    it("a manager no longer in the names list still reads as an edit", () => {
      const row = entry({ action: "employee.edit", before: { manager_id: PRIYA }, after: { manager_id: "00000000-0000-4000-8000-0000000000ff" } });
      expect(describeEntry(row, NAMES, "Asia/Kolkata").sentence).toBe("Priya Nair edited Sara Khan\u2019s details");
    });

    it("a date in the changes is shown against India's date too", () => {
      at(() => {
        const row = entry({ action: "employee.edit", before: { join_date: "2026-12-01" }, after: { join_date: "2027-01-04" } });
        const [change] = describeEntry(row, NAMES, "Asia/Kolkata").changes;
        expect(change).toMatchObject({ before: "Tue 1 Dec 2026", after: "Mon 4 Jan" });
      });
    });
  });
});

// 006 Story 12 check 20: anyone on the sign-in page may reset, signed in or not, so the row names no
// person. The database keeps the sample HR Admin as its actor (the column can't be empty without a
// migration); the log shows no one.
describe("describeEntry: Reset demo data names no person", () => {
  it("reads \u201cThe demo data was reset\u201d, with no one as who", () => {
    const result = describeRow({ action: "demo.reset", entityType: "demo_data", entityId: GONE });
    expect(result.sentence).toBe("The demo data was reset");
    expect(result.who).toBe("");
  });
});

// Owner audit, 6 Dec 2026 (006 Story 12 check 20): Show details lists only what the sentence doesn't say.
describe("describeEntry: the details add only what the sentence doesn't say", () => {
  const leaveRow = (action: string, before: Record<string, unknown> | null, after: Record<string, unknown> | null) =>
    describeRow({ action, entityType: "leave_request", entityId: REQUEST, before, after });

  it("an application keeps the reason and the type, not the person, dates or status", () => {
    const result = leaveRow("leave.apply", null, {
      employee_id: SARA, leave_type_id: ANNUAL, start_date: "2026-12-08", end_date: "2026-12-09", half_day: false, reason: "Family visit", status: "pending",
    });
    expect(result.details).toEqual([
      { label: "Leave type", before: null, after: "Annual" },
      { label: "Reason", before: null, after: "Family visit" },
    ]);
  });

  it("an approval with no note has nothing more to say", () => {
    const result = leaveRow("leave.approve", { status: "pending", decision_comment: null }, { status: "approved", decision_comment: null, decided_by: ARJUN });
    expect(result.details).toEqual([]);
  });

  it("a rejection shows its comment as the one new value", () => {
    const result = leaveRow("leave.reject", { status: "pending", decision_comment: null }, { status: "rejected", decision_comment: "Release week." });
    expect(result.details).toEqual([{ label: "Comment", before: null, after: "Release week." }]);
  });

  it("an early end keeps the end date it changed", () => {
    const result = leaveRow("leave.end_early", { end_date: "2026-12-11" }, { end_date: "2026-12-09" });
    expect(result.details).toEqual([{ label: "End date", before: "Fri 11 Dec", after: "Wed 9 Dec" }]);
  });

  it("an add leaves out the name the sentence already gives", () => {
    const result = describeRow({ action: "employee.create", after: { full_name: "Sara Khan", job_title: "Engineer", status: "onboarding" } });
    expect(result.details.map(({ label }) => label)).toEqual(["Job title", "Status"]);
  });

  it("a ticked task has nothing more to say; the last one says the new status", () => {
    const tick = (after: Record<string, unknown>, before: Record<string, unknown>) =>
      describeRow({ action: "onboarding.complete_task", entityType: "onboarding_task", entityId: TASK, before, after });
    expect(tick({ done_by: SARA, done_at: "2026-12-04T08:35:00.000Z" }, { done_by: null, done_at: null }).details).toEqual([]);
    expect(tick({ done_by: SARA, employee_status: "active" }, { done_by: null, employee_status: "onboarding" }).details).toEqual([
      { label: "Status", before: "Onboarding", after: "Active" },
    ]);
  });

  it("a removed holiday keeps its date, not the name the sentence gives", () => {
    const result = describeRow({ action: "holiday.delete", entityType: "holiday", entityId: GONE, before: { name: "Founders Day", holiday_date: "2027-01-26" } });
    expect(result.details).toEqual([{ label: "Date", before: "Tue 26 Jan 2027", after: null }]);
  });

  it("an action it can't name keeps what it is about", () => {
    const result = describeRow({ action: "something.new", entityType: "employee", entityId: SARA, after: { some_key: "x" } });
    expect(result.details[0]).toEqual({ label: "About", before: null, after: "Sara Khan" });
  });
});
