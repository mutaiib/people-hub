import { describe, expect, it } from "vitest";
import { checkContactInput, checkEmployeeInput } from "@/lib/domain/employee-input";

// checkEmployeeInput(raw) and checkContactInput(raw): contracts/changes.md §3 "employee-input.ts"
// and data-model.md "Field rules" (FR-012, FR-013, FR-038). Every value is trimmed, empty optional
// text becomes null, nothing is lower-cased, and every field error comes back at once. Uniqueness
// and existence are not checked here; the change functions do that.

const MANAGER_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const DEPARTMENT_ID = "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22";

/** A form that passes every rule. */
const GOOD: Record<string, string | undefined> = {
  fullName: "Sara Khan",
  workEmail: "sara.khan@company.com",
  jobTitle: "Analyst",
  departmentId: DEPARTMENT_ID,
  managerId: MANAGER_ID,
  role: "employee",
  joinDate: "2026-12-07",
};

function withField(field: string, value: string | undefined): Record<string, string | undefined> {
  return { ...GOOD, [field]: value };
}

/** The field errors for GOOD with one field changed, or {} when the input passes. */
function errorsWith(field: string, value: string | undefined) {
  const result = checkEmployeeInput(withField(field, value));
  return result.ok ? {} : result.fieldErrors;
}

/** The checked value for GOOD with one field changed; fails the test if the input is refused. */
function valueWith(field: string, value: string | undefined) {
  const result = checkEmployeeInput(withField(field, value));
  if (!result.ok) {
    throw new Error(`Expected ok, got ${JSON.stringify(result.fieldErrors)}`);
  }
  return result.value;
}

describe("checkEmployeeInput: a good form", () => {
  it("returns the values, with no phone or emergency contact given → null", () => {
    expect(checkEmployeeInput(GOOD)).toEqual({
      ok: true,
      value: {
        fullName: "Sara Khan",
        workEmail: "sara.khan@company.com",
        jobTitle: "Analyst",
        departmentId: DEPARTMENT_ID,
        managerId: MANAGER_ID,
        role: "employee",
        joinDate: "2026-12-07",
        phone: null,
        emergencyContact: null,
      },
    });
  });

  it("trims every value and lower-cases nothing", () => {
    expect(
      checkEmployeeInput({
        fullName: "  Sara Khan ",
        workEmail: " Sara.Khan@Company.com  ",
        jobTitle: "\tAnalyst\n",
        departmentId: ` ${DEPARTMENT_ID} `,
        managerId: ` ${MANAGER_ID} `,
        role: " manager ",
        joinDate: " 2026-12-07 ",
        phone: "  +91 98765 43210 ",
        emergencyContact: " Ali Khan, +91 98765 00000 ",
      }),
    ).toEqual({
      ok: true,
      value: {
        fullName: "Sara Khan",
        workEmail: "Sara.Khan@Company.com",
        jobTitle: "Analyst",
        departmentId: DEPARTMENT_ID,
        managerId: MANAGER_ID,
        role: "manager",
        joinDate: "2026-12-07",
        phone: "+91 98765 43210",
        emergencyContact: "Ali Khan, +91 98765 00000",
      },
    });
  });

  it("ignores keys that are not its fields (status, id, exit date)", () => {
    const result = checkEmployeeInput({
      ...GOOD,
      status: "exited",
      id: MANAGER_ID,
      employeeId: MANAGER_ID,
      exitDate: "2026-12-01",
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(Object.keys(result.value).sort()).toEqual(
        [
          "departmentId",
          "emergencyContact",
          "fullName",
          "joinDate",
          "jobTitle",
          "managerId",
          "phone",
          "role",
          "workEmail",
        ].sort(),
      );
    }
  });
});

describe("checkEmployeeInput: required fields", () => {
  it("an empty form gives every required key at once, and nothing for the optional fields", () => {
    expect(checkEmployeeInput({})).toEqual({
      ok: false,
      fieldErrors: {
        fullName: "name_required",
        workEmail: "email_required",
        jobTitle: "job_title_required",
        departmentId: "department_required",
        managerId: "manager_required",
        role: "role_required",
        joinDate: "join_date_required",
      },
    });
  });

  it("a form of empty strings and spaces gives every required key at once", () => {
    expect(
      checkEmployeeInput({
        fullName: "",
        workEmail: "   ",
        jobTitle: "",
        departmentId: "",
        managerId: " ",
        role: "",
        joinDate: "",
        phone: "",
        emergencyContact: "",
      }),
    ).toEqual({
      ok: false,
      fieldErrors: {
        fullName: "name_required",
        workEmail: "email_required",
        jobTitle: "job_title_required",
        departmentId: "department_required",
        managerId: "manager_required",
        role: "role_required",
        joinDate: "join_date_required",
      },
    });
  });

  it.each([
    ["fullName", "name_required"],
    ["workEmail", "email_required"],
    ["jobTitle", "job_title_required"],
    ["departmentId", "department_required"],
    ["managerId", "manager_required"],
    ["role", "role_required"],
    ["joinDate", "join_date_required"],
  ])("%s empty → only %s", (field, key) => {
    expect(errorsWith(field, "")).toEqual({ [field]: key });
    expect(errorsWith(field, "   ")).toEqual({ [field]: key });
    expect(errorsWith(field, undefined)).toEqual({ [field]: key });
  });
});

describe("checkEmployeeInput: full name (1 to 120 characters)", () => {
  it("120 characters → ok", () => {
    expect(valueWith("fullName", "a".repeat(120)).fullName).toBe("a".repeat(120));
  });

  it("121 characters → name_too_long", () => {
    expect(errorsWith("fullName", "a".repeat(121))).toEqual({ fullName: "name_too_long" });
  });

  it("120 characters with spaces around → ok, because the length is counted after trimming", () => {
    expect(valueWith("fullName", `  ${"a".repeat(120)}  `).fullName).toBe("a".repeat(120));
  });

  it("1 character → ok", () => {
    expect(valueWith("fullName", "A").fullName).toBe("A");
  });

  it("counts characters, not code units: 120 characters outside the basic plane → ok", () => {
    // The database counts with char_length, so "𝒜" is one character there too.
    expect(valueWith("fullName", "𝒜".repeat(120)).fullName).toBe("𝒜".repeat(120));
    expect(errorsWith("fullName", "𝒜".repeat(121))).toEqual({ fullName: "name_too_long" });
  });
});

describe("checkEmployeeInput: job title (1 to 120 characters)", () => {
  it("120 characters → ok", () => {
    expect(valueWith("jobTitle", "b".repeat(120)).jobTitle).toBe("b".repeat(120));
  });

  it("121 characters → job_title_too_long", () => {
    expect(errorsWith("jobTitle", "b".repeat(121))).toEqual({ jobTitle: "job_title_too_long" });
  });
});

describe("checkEmployeeInput: work email", () => {
  /** An email of exactly n characters: local part of "a"s, then "@company.com". */
  const emailOfLength = (n: number) => `${"a".repeat(n - "@company.com".length)}@company.com`;

  it.each([
    ["no @", "sara.company.com"],
    ["two @", "sara@khan@company.com"],
    ["a space inside", "sara khan@company.com"],
    ["a space after the @", "sara@company .com"],
    ["a tab inside", "sara\tkhan@company.com"],
    ["no dot after the @", "sara@company"],
    ["a dot only before the @", "sara.khan@company"],
  ])("%s → email_invalid", (_case, email) => {
    expect(errorsWith("workEmail", email)).toEqual({ workEmail: "email_invalid" });
  });

  it("254 characters → ok", () => {
    const email = emailOfLength(254);
    expect(email).toHaveLength(254);
    expect(valueWith("workEmail", email).workEmail).toBe(email);
  });

  it("255 characters → email_invalid", () => {
    const email = emailOfLength(255);
    expect(email).toHaveLength(255);
    expect(errorsWith("workEmail", email)).toEqual({ workEmail: "email_invalid" });
  });

  it("a good email with spaces around it → ok, trimmed", () => {
    expect(valueWith("workEmail", "  sara.khan@company.com  ").workEmail).toBe(
      "sara.khan@company.com",
    );
  });

  it("keeps the letter case as typed", () => {
    expect(valueWith("workEmail", "Sara.Khan@Company.COM").workEmail).toBe("Sara.Khan@Company.COM");
  });
});

describe("checkEmployeeInput: department", () => {
  it("any id given → ok; whether it exists is checked by the change function", () => {
    expect(valueWith("departmentId", "not-a-real-department").departmentId).toBe(
      "not-a-real-department",
    );
  });
});

describe("checkEmployeeInput: manager", () => {
  it("empty → manager_required", () => {
    expect(errorsWith("managerId", "")).toEqual({ managerId: "manager_required" });
  });

  it("none → null (No manager)", () => {
    expect(valueWith("managerId", "none").managerId).toBeNull();
  });

  it("none with spaces around → null", () => {
    expect(valueWith("managerId", "  none ").managerId).toBeNull();
  });

  it("an id → that id; whether the person may be a manager is checked by checkManager", () => {
    expect(valueWith("managerId", MANAGER_ID).managerId).toBe(MANAGER_ID);
  });
});

describe("checkEmployeeInput: role", () => {
  it.each(["hr_admin", "manager", "employee"])("%s → ok", (role) => {
    expect(valueWith("role", role).role).toBe(role);
  });

  it.each(["admin", "HR Admin", "Employee", "MANAGER", "owner"])(
    "%s (not one of the three) → role_required",
    (role) => {
      expect(errorsWith("role", role)).toEqual({ role: "role_required" });
    },
  );
});

describe("checkEmployeeInput: join date (a real date, YYYY-MM-DD, past or future)", () => {
  it.each(["2028-02-29", "1999-01-01", "2030-12-31", "2026-12-07"])("%s → ok", (date) => {
    expect(valueWith("joinDate", date).joinDate).toBe(date);
  });

  it.each(["2026-02-29", "2026-13-01", "2026-1-5", "tomorrow", "07/12/2026", "2026-12-07T00:00"])(
    "%s → join_date_invalid",
    (date) => {
      expect(errorsWith("joinDate", date)).toEqual({ joinDate: "join_date_invalid" });
    },
  );

  // Amendment B4: the year must be from 1900 to 2100 (data-model.md "Field rules", join_date).
  it.each(["1900-01-01", "2100-12-31"])("%s (edge of the year limit) → ok", (date) => {
    expect(valueWith("joinDate", date).joinDate).toBe(date);
  });

  it.each(["1899-12-31", "2101-01-01"])(
    "%s (outside 1900 to 2100) → join_date_invalid",
    (date) => {
      expect(errorsWith("joinDate", date)).toEqual({ joinDate: "join_date_invalid" });
    },
  );
});

describe("checkEmployeeInput: phone and emergency contact (optional)", () => {
  it("phone of 30 characters → ok", () => {
    expect(valueWith("phone", "1".repeat(30)).phone).toBe("1".repeat(30));
  });

  it("phone of 31 characters → phone_too_long", () => {
    expect(errorsWith("phone", "1".repeat(31))).toEqual({ phone: "phone_too_long" });
  });

  it("empty phone → null", () => {
    expect(valueWith("phone", "").phone).toBeNull();
    expect(valueWith("phone", "   ").phone).toBeNull();
  });

  it("emergency contact of 200 characters → ok", () => {
    expect(valueWith("emergencyContact", "c".repeat(200)).emergencyContact).toBe("c".repeat(200));
  });

  it("emergency contact of 201 characters → emergency_contact_too_long", () => {
    expect(errorsWith("emergencyContact", "c".repeat(201))).toEqual({
      emergencyContact: "emergency_contact_too_long",
    });
  });

  it("empty emergency contact → null", () => {
    expect(valueWith("emergencyContact", "").emergencyContact).toBeNull();
  });
});

describe("checkEmployeeInput: every error at once", () => {
  it("returns an error for each bad field, required and optional together", () => {
    expect(
      checkEmployeeInput({
        fullName: "a".repeat(121),
        workEmail: "sara@company",
        jobTitle: "",
        departmentId: DEPARTMENT_ID,
        managerId: "",
        role: "boss",
        joinDate: "2026-02-30",
        phone: "1".repeat(31),
        emergencyContact: "c".repeat(201),
      }),
    ).toEqual({
      ok: false,
      fieldErrors: {
        fullName: "name_too_long",
        workEmail: "email_invalid",
        jobTitle: "job_title_required",
        managerId: "manager_required",
        role: "role_required",
        joinDate: "join_date_invalid",
        phone: "phone_too_long",
        emergencyContact: "emergency_contact_too_long",
      },
    });
  });
});

describe("checkContactInput", () => {
  it("returns the two values, trimmed", () => {
    expect(
      checkContactInput({ phone: " +91 98765 43210 ", emergencyContact: " Ali Khan, +91 98765 00000 " }),
    ).toEqual({
      ok: true,
      value: { phone: "+91 98765 43210", emergencyContact: "Ali Khan, +91 98765 00000" },
    });
  });

  it("empty values → null", () => {
    expect(checkContactInput({ phone: "", emergencyContact: "  " })).toEqual({
      ok: true,
      value: { phone: null, emergencyContact: null },
    });
  });

  it("missing values → null", () => {
    expect(checkContactInput({})).toEqual({
      ok: true,
      value: { phone: null, emergencyContact: null },
    });
  });

  it("phone of 30 characters → ok; 31 → phone_too_long", () => {
    expect(checkContactInput({ phone: "1".repeat(30) })).toEqual({
      ok: true,
      value: { phone: "1".repeat(30), emergencyContact: null },
    });
    expect(checkContactInput({ phone: "1".repeat(31) })).toEqual({
      ok: false,
      fieldErrors: { phone: "phone_too_long" },
    });
  });

  it("emergency contact of 200 characters → ok; 201 → emergency_contact_too_long", () => {
    expect(checkContactInput({ emergencyContact: "c".repeat(200) })).toEqual({
      ok: true,
      value: { phone: null, emergencyContact: "c".repeat(200) },
    });
    expect(checkContactInput({ emergencyContact: "c".repeat(201) })).toEqual({
      ok: false,
      fieldErrors: { emergencyContact: "emergency_contact_too_long" },
    });
  });

  it("both too long → both errors at once", () => {
    expect(
      checkContactInput({ phone: "1".repeat(31), emergencyContact: "c".repeat(201) }),
    ).toEqual({
      ok: false,
      fieldErrors: { phone: "phone_too_long", emergencyContact: "emergency_contact_too_long" },
    });
  });

  it("ignores every other key: no errors for empty job fields, and only the two values back", () => {
    expect(
      checkContactInput({
        phone: "12345",
        fullName: "",
        workEmail: "not an email",
        jobTitle: "a".repeat(500),
        role: "hr_admin",
        managerId: MANAGER_ID,
        id: MANAGER_ID,
        employeeId: MANAGER_ID,
      }),
    ).toEqual({
      ok: true,
      value: { phone: "12345", emergencyContact: null },
    });
  });
});
