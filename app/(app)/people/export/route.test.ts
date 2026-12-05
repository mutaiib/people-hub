import { beforeEach, describe, expect, it, vi } from "vitest";

// /people/export (006 T063): HR only, the same read and the same columns as the /people screen.

const mocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  listDepartments: vi.fn(),
  listDirectory: vi.fn(),
}));

vi.mock("@/lib/auth/guard", () => ({ authorize: mocks.authorize }));
vi.mock("@/lib/data/people", () => ({
  DIRECTORY_LIMIT: 50,
  listDepartments: mocks.listDepartments,
  listDirectory: mocks.listDirectory,
}));

import { GET } from "@/app/(app)/people/export/route";

const DEPT = "0b6f6f0e-1c52-4d8e-9f0a-2a6f6b1d7c01";
const grant = { stand: "in" };

function allow(...actions: string[]) {
  mocks.authorize.mockImplementation(async (action: string) =>
    actions.includes(action) ? { ok: true, grant } : { ok: false },
  );
}

const rows = [
  {
    id: "1",
    fullName: "=Evil, Name",
    jobTitle: 'Head of "Ops"',
    status: "active",
    departmentName: "Ops",
    managerId: null,
    managerName: null,
  },
  {
    id: "2",
    fullName: "Sara Lee",
    jobTitle: "Engineer",
    status: "onboarding",
    departmentName: "Engineering",
    managerId: "1",
    managerName: "Priya Nair",
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  mocks.listDepartments.mockResolvedValue([{ id: DEPT, name: "Ops" }]);
  mocks.listDirectory.mockResolvedValue({ rows, total: 2 });
});

describe("GET /people/export", () => {
  it("refuses someone who may not list people, reading nothing", async () => {
    allow();
    const res = await GET(new Request("http://x/people/export"));
    expect(res.status).toBe(403);
    expect(mocks.listDirectory).not.toHaveBeenCalled();
  });

  it("refuses a non-HR person who may list people", async () => {
    allow("employee.list");
    const res = await GET(new Request("http://x/people/export"));
    expect(res.status).toBe(403);
    expect(mocks.listDirectory).not.toHaveBeenCalled();
  });

  it("gives HR the screen's five columns and rows, escaped", async () => {
    allow("employee.list", "employee.create");
    const res = await GET(new Request("http://x/people/export"));
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/csv");
    expect(res.headers.get("Content-Disposition")).toContain("attachment");
    const text = (await res.text()).replace(/^﻿/, "");
    expect(text.split("\r\n")).toEqual([
      "Name,Job title,Department,Manager,Status",
      `"'=Evil, Name","Head of ""Ops""",Ops,No manager,Active`,
      "Sara Lee,Engineer,Engineering,Priya Nair,Onboarding",
      "",
    ]);
  });

  it("applies the same search and filters as the screen", async () => {
    allow("employee.list", "employee.create");
    await GET(new Request(`http://x/people/export?q=sara&department=${DEPT}&status=exited&other=1`));
    expect(mocks.listDirectory).toHaveBeenCalledWith(
      grant,
      {
        q: "sara",
        departmentId: DEPT,
        status: "exited",
        isFiltered: true,
      },
      { offset: 0, limit: 50 },
    );
  });
});

// PRD ER-2 (006 task T151): the CSV holds every person who matches the filter, not only the first
// page of 50. It reads the screen's own pages (listDirectory, the same grant, filter and fields)
// one after another until it has them all.
describe("GET /people/export: every match, not one page", () => {
  /** `total` people who match, as listDirectory gives them a window at a time. */
  function company(total: number) {
    const everyone = Array.from({ length: total }, (_, i) => ({
      ...rows[1],
      id: String(i),
      fullName: `Person ${String(i).padStart(3, "0")}`,
    }));
    mocks.listDirectory.mockImplementation(async (_grant: unknown, _filter: unknown, window = { offset: 0, limit: 50 }) => ({
      rows: everyone.slice(window.offset, window.offset + window.limit),
      total,
    }));
  }

  it("gives all 120 matches, in order, each once", async () => {
    allow("employee.list", "employee.create");
    company(120);

    // Each line ends in CRLF, so the split leaves one empty string at the end.
    const lines = (await (await GET(new Request("http://x/people/export"))).text()).split("\r\n").slice(0, -1);

    expect(lines).toHaveLength(121);
    expect(lines[1]).toContain("Person 000");
    expect(lines[120]).toContain("Person 119");
    expect(new Set(lines).size).toBe(121);
  });

  it("reads the pages with the same grant and filter, a window of 50 at a time", async () => {
    allow("employee.list", "employee.create");
    company(120);

    await GET(new Request("http://x/people/export?q=person"));

    expect(mocks.listDirectory.mock.calls.map((call) => call[2])).toEqual([
      { offset: 0, limit: 50 },
      { offset: 50, limit: 50 },
      { offset: 100, limit: 50 },
    ]);
    for (const call of mocks.listDirectory.mock.calls) {
      expect(call[0]).toBe(grant);
      expect(call[1]).toEqual(mocks.listDirectory.mock.calls[0][1]);
    }
  });

  it("reads one page when everyone fits on it, and exactly 50 makes no empty read after it", async () => {
    allow("employee.list", "employee.create");
    company(50);
    const text = await (await GET(new Request("http://x/people/export"))).text();
    expect(text.split("\r\n").slice(0, -1)).toHaveLength(51);
    expect(mocks.listDirectory).toHaveBeenCalledTimes(1);
  });

  it("gives just the heading when nobody matches", async () => {
    allow("employee.list", "employee.create");
    company(0);
    const text = await (await GET(new Request("http://x/people/export"))).text();
    expect(text.split("\r\n").slice(0, -1)).toHaveLength(1);
  });

  it("stops when a page comes back short, even if the count said more", async () => {
    allow("employee.list", "employee.create");
    mocks.listDirectory.mockResolvedValue({ rows, total: 500 });
    await GET(new Request("http://x/people/export"));
    expect(mocks.listDirectory).toHaveBeenCalledTimes(1);
  });
});
