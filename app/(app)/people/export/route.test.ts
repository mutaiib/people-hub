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
  EXPORT_LIMIT: 5000,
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
    joinDate: "2019-04-01",
    exitDate: null,
    exitReason: null,
  },
  {
    id: "2",
    fullName: "Sara Lee",
    jobTitle: "Engineer",
    status: "onboarding",
    departmentName: "Engineering",
    managerId: "1",
    managerName: "Priya Nair",
    joinDate: "2027-01-04",
    exitDate: null,
    exitReason: null,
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

  // The screen shows "Joined" since 006 Story 11 (T099), so the file has it too (ER-2), as YYYY-MM-DD.
  // An Exited person shows "Left on <date> · <why>" on the screen (006 Story 11 check 36), so the
  // file has "Left on" (YYYY-MM-DD) and "Why", empty for everyone else. Never the note.
  it("gives HR the screen's columns and rows, escaped", async () => {
    allow("employee.list", "employee.create");
    const res = await GET(new Request("http://x/people/export"));
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/csv");
    expect(res.headers.get("Content-Disposition")).toContain("attachment");
    // A browser must not guess another type for the file.
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    const text = (await res.text()).replace(/^﻿/, "");
    expect(text.split("\r\n")).toEqual([
      "Name,Job title,Department,Manager,Joined,Status,Left on,Why",
      `"'=Evil, Name","Head of ""Ops""",Ops,No manager,2019-04-01,Active,,`,
      "Sara Lee,Engineer,Engineering,Priya Nair,2027-01-04,Onboarding,,",
      "",
    ]);
  });

  it("gives an Exited person's last working day and why, in the screen's words, and no note", async () => {
    allow("employee.list", "employee.create");
    mocks.listDirectory.mockResolvedValue({
      rows: [
        { ...rows[0], id: "3", fullName: "Rahul Verma", status: "exited", exitDate: "2026-12-04", exitReason: "contract_ended", exitNote: "Private" },
        { ...rows[0], id: "4", fullName: "Old Leaver", status: "exited", exitDate: "2025-06-30", exitReason: null },
      ],
      total: 2,
    });
    const text = (await (await GET(new Request("http://x/people/export?status=exited"))).text()).replace(/^\uFEFF/, "");
    const lines = text.split("\r\n");
    expect(lines[1]).toBe(`Rahul Verma,"Head of ""Ops""",Ops,No manager,2019-04-01,Exited,2026-12-04,Contract ended`);
    expect(lines[2]).toBe(`Old Leaver,"Head of ""Ops""",Ops,No manager,2019-04-01,Exited,2025-06-30,`);
    expect(text).not.toContain("Private");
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
      { offset: 0, limit: 5000, isExport: true },
      // HR's grant, so the rows carry why an Exited person left (006 Story 11 check 36).
      grant,
    );
  });
});

// PRD ER-2 (006 task T151): the CSV holds every person who matches the filter, not only the first
// page of 50. It reads them in one read (listDirectory, the same grant, filter and fields), so the
// list can't change between pages, with a hard cap of 5000 rows (code review, 006 Story 11).
describe("GET /people/export: every match, in one read", () => {
  /** `total` people who match, as listDirectory gives them for a window. */
  function company(total: number) {
    const everyone = Array.from({ length: total }, (_, i) => ({
      ...rows[1],
      id: String(i),
      fullName: `Person ${String(i).padStart(4, "0")}`,
    }));
    mocks.listDirectory.mockImplementation(async (_grant: unknown, _filter: unknown, window = { offset: 0, limit: 50 }) => ({
      rows: everyone.slice(window.offset, window.offset + window.limit),
      total,
    }));
  }

  it("gives all 120 matches, in order, each once, from one read", async () => {
    allow("employee.list", "employee.create");
    company(120);

    // Each line ends in CRLF, so the split leaves one empty string at the end.
    const lines = (await (await GET(new Request("http://x/people/export?q=person"))).text()).split("\r\n").slice(0, -1);

    expect(lines).toHaveLength(121);
    expect(lines[1]).toContain("Person 0000");
    expect(lines[120]).toContain("Person 0119");
    expect(new Set(lines).size).toBe(121);
    expect(mocks.listDirectory).toHaveBeenCalledTimes(1);
    expect(mocks.listDirectory.mock.calls[0][0]).toBe(grant);
    expect(mocks.listDirectory.mock.calls[0][2]).toEqual({ offset: 0, limit: 5000, isExport: true });
    // HR's grant goes beside the list's, so the rows carry why (006 Story 11 check 36).
    expect(mocks.listDirectory.mock.calls[0][3]).toBe(grant);
  });

  it("stops at 5000 rows, however many match", async () => {
    allow("employee.list", "employee.create");
    company(6000);
    const text = await (await GET(new Request("http://x/people/export"))).text();
    expect(text.split("\r\n").slice(0, -1)).toHaveLength(5001);
    expect(mocks.listDirectory).toHaveBeenCalledTimes(1);
  });

  it("gives just the heading when nobody matches", async () => {
    allow("employee.list", "employee.create");
    company(0);
    const text = await (await GET(new Request("http://x/people/export"))).text();
    expect(text.split("\r\n").slice(0, -1)).toHaveLength(1);
  });
});
