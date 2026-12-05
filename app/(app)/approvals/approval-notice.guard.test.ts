import { beforeEach, describe, expect, it, vi } from "vitest";
import { approvalNotice, type SelectedNoticeText } from "@/app/(app)/approvals/approval-notice";
import { APPROVALS_NOTICES } from "@/components/leave/text";
import type { CurrentUser, EmployeeStatus } from "@/lib/types";

// Review fix (006 T120): the approval notices with the real guard and the real can(). The request
// ids come from the address, so a manager who types another team's request id must see nothing
// about it: no read with that id, and nobody named. The database client is the fake in
// tests/helpers/fake-tx.ts; the session and the guard's own lookups are mocked as in
// lib/data/leave-changes.test.ts, so every query the fake records is a data read.

const { fake } = await vi.hoisted(async () => {
  const { createFakeSql } = await import("@/tests/helpers/fake-tx");
  return { fake: createFakeSql() };
});

const mocks = vi.hoisted(() => ({
  readSessionEmployeeId: vi.fn<() => Promise<string | null>>(),
  getSessionUser: vi.fn<(id: string) => Promise<CurrentUser | null>>(),
  getLeaveRequestFacts:
    vi.fn<(id: string) => Promise<{ requestId: string; employeeId: string; managerId: string | null; requesterStatus: EmployeeStatus } | null>>(),
}));

vi.mock("@/lib/data/db", () => ({ sql: fake.sql }));
vi.mock("@/lib/auth/session", () => ({
  readSessionEmployeeId: mocks.readSessionEmployeeId,
  setSession: vi.fn(),
  clearSession: vi.fn(),
}));
vi.mock("@/lib/data/employees", () => ({
  getSessionUser: mocks.getSessionUser,
  getEmployeeFacts: vi.fn(),
  listDemoUsers: vi.fn(),
}));
vi.mock("@/lib/data/leave-facts", () => ({ getLeaveRequestFacts: mocks.getLeaveRequestFacts }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string): never => {
    throw new Error(`redirect(${url})`);
  }),
}));
vi.mock("@/app/(app)/approvals/actions", () => ({ undoApprovalAction: vi.fn(), undoSelectedAction: vi.fn() }));
vi.mock("@/components/ui/notice", () => ({ Notice: vi.fn() }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <T>(fn: T): T => fn,
}));

const ARJUN_ID = "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22";
const PRIYA_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const OTHER_MANAGER_ID = "9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b62";
const OTHER_PERSON_ID = "9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b61";
const OTHER_TEAM_REQUEST_ID = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d31";
const OTHER_TEAM_REQUEST_2 = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d33";

const arjun: CurrentUser = {
  id: ARJUN_ID,
  fullName: "Arjun Mehta",
  role: "manager",
  status: "active",
  managerId: PRIYA_ID,
  directReportCount: 2,
};

const TEXT: SelectedNoticeText = {
  approved: (count) => `${count} approved.`,
  notApproved: (fullName, dates, reason) => `${fullName}, ${dates}: ${reason}.`,
  reasons: {
    approve_over_balance: "not enough days left",
    not_pending: "already decided",
    requester_exited: "they have left",
    failed: "something went wrong, try again",
  },
  tooMany: (max) => `Choose ${max} or fewer.`,
  noneChosen: "Tick the requests to approve.",
  undone: (count) => `${count} waiting again.`,
  notUndone: (fullName, dates, reason) => `Still approved: ${fullName}, ${dates}. ${reason}`,
};

beforeEach(() => {
  vi.clearAllMocks();
  fake.reset();
  mocks.readSessionEmployeeId.mockResolvedValue(arjun.id);
  mocks.getSessionUser.mockResolvedValue(arjun);
  // Every id in these tests belongs to someone on another manager's team.
  mocks.getLeaveRequestFacts.mockImplementation(async (requestId: string) => ({
    requestId,
    employeeId: OTHER_PERSON_ID,
    managerId: OTHER_MANAGER_ID,
    requesterStatus: "active",
  }));
  // Were anything read, it would name this person.
  fake.queueRows("from leave_requests", [
    { employeeId: OTHER_PERSON_ID, decidedBy: OTHER_MANAGER_ID, fullName: "Omar Lee", typeName: "Annual", startDate: "2099-01-05", endDate: "2099-01-06", halfDay: false, reason: "Private", status: "approved", recorded: false },
  ]);
});

describe("the approval notices, with the real guard", () => {
  it("Approved, naming another team's request: the plain words, and nothing read with the id", async () => {
    const element = (await approvalNotice({ notice: "approved", request: OTHER_TEAM_REQUEST_ID }, "approvals")) as {
      type: (props: unknown) => Promise<{ props: { text?: string; undo?: unknown } }>;
      props: unknown;
    };
    const { props } = await element.type(element.props);

    expect(props.text).toBe(APPROVALS_NOTICES.approved);
    expect(props.undo).toBeUndefined();
    expect(JSON.stringify(props)).not.toContain("Omar");
    expect(fake.queries).toEqual([]);
  });

  it("Approve selected, naming another team's requests: no notice, and nothing read with the ids", async () => {
    const element = await approvalNotice(
      { notice: "approved_selected", approved: OTHER_TEAM_REQUEST_ID, refused: `${OTHER_TEAM_REQUEST_2}.failed` },
      "approvals",
      { selected: TEXT },
    );

    expect(element).toBeNull();
    expect(fake.queries).toEqual([]);
  });

  // 006 Story 12 check 8 (T158): the notice after the batch Undo reads its ids the same way.
  it("the batch Undo's answer, naming another team's requests: no notice, and nothing read with the ids", async () => {
    const element = await approvalNotice(
      { notice: "selected_undone", undone: OTHER_TEAM_REQUEST_ID, kept: `${OTHER_TEAM_REQUEST_2}.undo_leave_started` },
      "approvals",
      { selected: TEXT },
    );

    expect(element).toBeNull();
    expect(fake.queries).toEqual([]);
  });
});
