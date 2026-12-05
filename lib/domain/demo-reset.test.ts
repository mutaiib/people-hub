import { describe, expect, it } from "vitest";
import {
  checkResetWait,
  RESET_ACTION,
  RESET_WAIT_SECONDS,
  resetActorId,
  resetLogEntry,
} from "@/lib/domain/demo-reset";
import { LOG_KINDS } from "@/lib/domain/activity";
import { generateCompany } from "@/lib/seed/generate";

// Reset demo data (006 Story 9 check 1, T061; PRD §5 sign-in line added 5 Dec 2026).
// The rules: a reset is refused within 60 seconds of the last one; it writes one log row; the row's
// actor is the sample HR Admin. Pure: the seconds since the last reset come from the database.

const company = generateCompany({ size: 150, today: "2026-12-05" });

describe("checkResetWait", () => {
  it("waits 60 seconds", () => {
    expect(RESET_WAIT_SECONDS).toBe(60);
  });

  it("allows a reset when there has never been one", () => {
    expect(checkResetWait(null)).toEqual({ ok: true });
  });

  it.each([
    [0, 60],
    [0.4, 60],
    [1, 59],
    [30, 30],
    [59, 1],
    [59.999, 1],
  ])("refuses %s seconds after the last reset, and says to wait %s more", (seconds, wait) => {
    expect(checkResetWait(seconds)).toEqual({ ok: false, waitSeconds: wait });
  });

  it.each([60, 60.001, 61, 3600])("allows a reset %s seconds after the last one", (seconds) => {
    expect(checkResetWait(seconds)).toEqual({ ok: true });
  });

  it("refuses when the last reset looks later than now (clocks or a reset still committing)", () => {
    expect(checkResetWait(-5)).toEqual({ ok: false, waitSeconds: 60 });
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    "refuses a value that is not a real number of seconds (%s)",
    (seconds) => {
      expect(checkResetWait(seconds)).toEqual({ ok: false, waitSeconds: 60 });
    },
  );
});

describe("resetLogEntry", () => {
  it("is one demo.reset row about the sample data, with what was put back", () => {
    const tasks = company.onboarding_tasks.filter((task) => task.employee_id !== null).length;
    expect(resetLogEntry(company)).toEqual({
      action: "demo.reset",
      entityType: "demo_data",
      entityId: "sample",
      before: null,
      after: {
        people: company.employees.length,
        leave_requests: company.leave_requests.length,
        checklist_tasks: tasks,
      },
    });
  });

  it("uses the action the database check looks for, and the log knows it", () => {
    expect(resetLogEntry(company).action).toBe(RESET_ACTION);
    expect(LOG_KINDS).toContain(RESET_ACTION);
  });
});

describe("resetActorId", () => {
  it("is the sample HR Admin first on the sign-in list (Priya)", () => {
    const priya = company.employees.find((e) => e.full_name === "Priya Nair");
    expect(resetActorId(company)).toBe(priya?.id);
  });

  it("is in the data the reset puts back, so the log row's actor exists", () => {
    const ids = new Set(company.employees.map((e) => e.id));
    expect(ids.has(resetActorId(company))).toBe(true);
  });

  it("picks the HR Admin with the lowest sign-in order, whatever the row order", () => {
    const reversed = { ...company, employees: [...company.employees].reverse() };
    expect(resetActorId(reversed)).toBe(resetActorId(company));
  });

  it("throws when the sample data has no HR Admin on the sign-in list", () => {
    const none = {
      ...company,
      employees: company.employees.map((e) => (e.role === "hr_admin" ? { ...e, demo_login_order: null } : e)),
    };
    expect(() => resetActorId(none)).toThrow();
  });
});
