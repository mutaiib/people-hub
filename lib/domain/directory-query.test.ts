import { describe, expect, it } from "vitest";
import { parseDirectoryQuery } from "@/lib/domain/directory-query";

// parseDirectoryQuery(searchParams, departmentIds) cleans the three directory search values from
// the address: q, department and status (contracts/routes.md "Directory"; research.md §6;
// FR-003, FR-004, FR-005). Unknown values become null, so the page never fails on a typed address.

const DEPARTMENTS = ["dep-engineering", "dep-finance", "dep-people"];

describe("parseDirectoryQuery: no values", () => {
  it("gives all nulls and isFiltered false for an empty address", () => {
    expect(parseDirectoryQuery({}, DEPARTMENTS)).toEqual({
      q: null,
      departmentId: null,
      status: null,
      isFiltered: false,
    });
  });

  it("gives all nulls and isFiltered false when every value is empty", () => {
    expect(parseDirectoryQuery({ q: "", department: "", status: "" }, DEPARTMENTS)).toEqual({
      q: null,
      departmentId: null,
      status: null,
      isFiltered: false,
    });
  });

  it("ignores parameters it does not know", () => {
    expect(parseDirectoryQuery({ page: "2", notice: "added" }, DEPARTMENTS)).toEqual({
      q: null,
      departmentId: null,
      status: null,
      isFiltered: false,
    });
  });
});

describe("parseDirectoryQuery: q", () => {
  it("keeps the search text", () => {
    expect(parseDirectoryQuery({ q: "arj" }, DEPARTMENTS).q).toBe("arj");
  });

  it("trims spaces from both ends", () => {
    expect(parseDirectoryQuery({ q: "  arjun mehta \t" }, DEPARTMENTS).q).toBe("arjun mehta");
  });

  it("turns text that is only spaces into null", () => {
    expect(parseDirectoryQuery({ q: "   " }, DEPARTMENTS).q).toBeNull();
  });

  it("keeps text of exactly 100 characters whole", () => {
    const text = "a".repeat(100);
    expect(parseDirectoryQuery({ q: text }, DEPARTMENTS).q).toBe(text);
  });

  it("cuts text of 101 characters to the first 100", () => {
    const text = "a".repeat(100) + "b";
    expect(parseDirectoryQuery({ q: text }, DEPARTMENTS).q).toBe("a".repeat(100));
  });

  it("trims before it cuts, so leading spaces do not count toward the 100", () => {
    const text = "   " + "a".repeat(100) + "   ";
    expect(parseDirectoryQuery({ q: text }, DEPARTMENTS).q).toBe("a".repeat(100));
  });

  it("keeps %, _ and \\ as typed (the data layer escapes them)", () => {
    expect(parseDirectoryQuery({ q: "50%_a\\b" }, DEPARTMENTS).q).toBe("50%_a\\b");
  });
});

describe("parseDirectoryQuery: status", () => {
  it.each(["onboarding", "active", "exited"] as const)("keeps %s", (status) => {
    expect(parseDirectoryQuery({ status }, DEPARTMENTS).status).toBe(status);
  });

  it.each(["Active", "EXITED", "inactive", "all", "on_leave", "0"])(
    "turns %s into null",
    (status) => {
      expect(parseDirectoryQuery({ status }, DEPARTMENTS).status).toBeNull();
    },
  );
});

describe("parseDirectoryQuery: department", () => {
  it("keeps a department id that is in the list", () => {
    expect(parseDirectoryQuery({ department: "dep-finance" }, DEPARTMENTS).departmentId).toBe(
      "dep-finance",
    );
  });

  it("turns a department id that is not in the list into null", () => {
    expect(
      parseDirectoryQuery({ department: "dep-unknown" }, DEPARTMENTS).departmentId,
    ).toBeNull();
  });

  it("turns any department id into null when the list is empty", () => {
    expect(parseDirectoryQuery({ department: "dep-finance" }, []).departmentId).toBeNull();
  });
});

describe("parseDirectoryQuery: array values", () => {
  it("uses the first item of each array", () => {
    expect(
      parseDirectoryQuery(
        {
          q: ["arj", "zed"],
          department: ["dep-people", "dep-finance"],
          status: ["exited", "active"],
        },
        DEPARTMENTS,
      ),
    ).toEqual({ q: "arj", departmentId: "dep-people", status: "exited", isFiltered: true });
  });

  it("does not fall back to a later item when the first is not valid", () => {
    expect(
      parseDirectoryQuery(
        {
          q: ["  ", "arj"],
          department: ["dep-unknown", "dep-people"],
          status: ["bogus", "active"],
        },
        DEPARTMENTS,
      ),
    ).toEqual({ q: null, departmentId: null, status: null, isFiltered: false });
  });

  it("treats an empty array as no value", () => {
    expect(parseDirectoryQuery({ q: [], department: [], status: [] }, DEPARTMENTS)).toEqual({
      q: null,
      departmentId: null,
      status: null,
      isFiltered: false,
    });
  });
});

describe("parseDirectoryQuery: isFiltered", () => {
  it("is true when only q is set", () => {
    expect(parseDirectoryQuery({ q: "arj" }, DEPARTMENTS).isFiltered).toBe(true);
  });

  it("is true when only the department is set", () => {
    expect(parseDirectoryQuery({ department: "dep-people" }, DEPARTMENTS).isFiltered).toBe(true);
  });

  it("is true when only the status is set", () => {
    expect(parseDirectoryQuery({ status: "exited" }, DEPARTMENTS).isFiltered).toBe(true);
  });

  it("is false when every value given is thrown away", () => {
    expect(
      parseDirectoryQuery({ q: "  ", department: "dep-unknown", status: "bogus" }, DEPARTMENTS)
        .isFiltered,
    ).toBe(false);
  });
});

describe("parseDirectoryQuery: pure", () => {
  it("does not change its inputs", () => {
    const params = { q: [" arj "], department: "dep-people", status: "active" };
    const ids = [...DEPARTMENTS];
    parseDirectoryQuery(params, ids);
    expect(params).toEqual({ q: [" arj "], department: "dep-people", status: "active" });
    expect(ids).toEqual(DEPARTMENTS);
  });
});
