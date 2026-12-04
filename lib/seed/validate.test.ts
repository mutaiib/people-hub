import { describe, expect, it } from "vitest";
import { generateCompany, type Company, type EmployeeRow } from "@/lib/seed/generate";
import { validateCompany } from "@/lib/seed/validate";

// validateCompany returns a list of problems, empty when all is well (contracts/seed.md, step 5).
// Each test starts from a valid generated company and breaks one thing.

const TODAY = "2026-12-03";

/** The problems found after breaking a valid company in one way. */
function problemsAfter(breakIt: (company: Company) => void) {
  const company = generateCompany({ size: 150, today: TODAY });
  // The starting company is valid, so any problem afterwards comes from the break.
  expect(validateCompany(company)).toEqual([]);
  breakIt(company);
  return validateCompany(company);
}

function person(company: Company, fullName: string): EmployeeRow {
  return company.employees.find((e) => e.full_name === fullName)!;
}

/** An active person who is not on the sign-in list and whose manager is not on it either. */
function ordinaryReport(company: Company) {
  const byId = new Map(company.employees.map((e) => [e.id, e]));
  const report = company.employees.find((e) => {
    const manager = e.manager_id === null ? undefined : byId.get(e.manager_id);
    return (
      e.status === "active" &&
      e.demo_login_order === null &&
      manager !== undefined &&
      manager.demo_login_order === null
    );
  })!;
  return { report, manager: byId.get(report.manager_id!)! };
}

function approvedPaidRequest(company: Company) {
  return company.leave_requests.find(
    (r) =>
      r.status === "approved" &&
      !r.half_day &&
      company.leave_types.some((t) => t.id === r.leave_type_id && t.days_per_year !== null),
  )!;
}

describe("validateCompany", () => {
  it("finds a duplicate email in different letter case", () => {
    const problems = problemsAfter((company) => {
      const { report, manager } = ordinaryReport(company);
      report.work_email = manager.work_email.toUpperCase();
    });
    expect(problems.length).toBeGreaterThan(0);
  });

  it("finds a reporting loop", () => {
    const problems = problemsAfter((company) => {
      const { report, manager } = ordinaryReport(company);
      manager.manager_id = report.id;
    });
    expect(problems.length).toBeGreaterThan(0);
  });

  it("finds a missing sign-in user", () => {
    const problems = problemsAfter((company) => {
      person(company, "Sara Khan").demo_login_order = null;
    });
    expect(problems.length).toBeGreaterThan(0);
  });

  it("finds a demo_login_order on an Exited person", () => {
    const problems = problemsAfter((company) => {
      company.employees.find((e) => e.status === "exited")!.demo_login_order = 7;
    });
    expect(problems.length).toBeGreaterThan(0);
  });

  it("finds fewer than 12 reports for Meera", () => {
    const problems = problemsAfter((company) => {
      const meera = person(company, "Meera Iyer");
      const reports = company.employees.filter((e) => e.manager_id === meera.id);
      reports[reports.length - 1].manager_id = person(company, "Arjun Mehta").manager_id;
    });
    expect(problems.length).toBeGreaterThan(0);
  });

  it("finds two overlapping leave requests for one person", () => {
    const problems = problemsAfter((company) => {
      // Moves a second pending request onto the first one's person and days, so the count stays 20.
      const [first, second] = company.leave_requests.filter((r) => r.status === "pending");
      second.employee_id = first.employee_id;
      second.start_date = first.start_date;
      second.end_date = first.end_date;
      second.half_day = first.half_day;
    });
    expect(problems.length).toBeGreaterThan(0);
  });

  it("finds a request decided by the person who asked", () => {
    const problems = problemsAfter((company) => {
      const request = approvedPaidRequest(company);
      request.decided_by = request.employee_id;
    });
    expect(problems.length).toBeGreaterThan(0);
  });

  it("finds approved days above the allowance", () => {
    const problems = problemsAfter((company) => {
      const request = approvedPaidRequest(company);
      const allocation = company.leave_allocations.find(
        (a) =>
          a.employee_id === request.employee_id &&
          a.leave_type_id === request.leave_type_id &&
          a.year === Number(request.start_date.slice(0, 4)),
      )!;
      allocation.days = 0;
    });
    expect(problems.length).toBeGreaterThan(0);
  });

  it.each(["salary", "aadhaar_number", "pan_number", "passport_number"])(
    "finds a field named %s",
    (field) => {
      const problems = problemsAfter((company) => {
        const { report } = ordinaryReport(company);
        (report as unknown as Record<string, unknown>)[field] = "1";
      });
      expect(problems.length).toBeGreaterThan(0);
    },
  );
});
