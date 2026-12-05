import { beforeEach, describe, expect, it, vi } from "vitest";

// /people/export (006 T063): HR only, the same read and the same columns as the /people screen.

const mocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  listDepartments: vi.fn(),
  listDirectory: vi.fn(),
}));

vi.mock("@/lib/auth/guard", () => ({ authorize: mocks.authorize }));
vi.mock("@/lib/data/people", () => ({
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
    expect(mocks.listDirectory).toHaveBeenCalledWith(grant, {
      q: "sara",
      departmentId: DEPT,
      status: "exited",
      isFiltered: true,
    });
  });
});
