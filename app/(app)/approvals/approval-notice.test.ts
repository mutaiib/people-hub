import { beforeEach, describe, expect, it, vi } from "vitest";
import { approvalNotice } from "@/app/(app)/approvals/approval-notice";

// The "Approved" notice offers Undo only where the undo rule would allow it (006 Story 10 check 1;
// LV-5 and LV-6 red lines of 5 Dec 2026). The request id comes from the address, so a hand-made
// /approvals?notice=approved&request=R must not offer Undo on leave HR recorded: the guard, the
// summary and the clock are mocked, and the notice element is called to see what it shows.

const mocks = vi.hoisted(() => ({
  leaveRequestTarget: vi.fn(),
  authorize: vi.fn(),
  getRequestSummary: vi.fn(),
}));

vi.mock("@/lib/auth/guard", () => ({ authorize: mocks.authorize, leaveRequestTarget: mocks.leaveRequestTarget }));
vi.mock("@/lib/data/leave", () => ({ getRequestSummary: mocks.getRequestSummary }));
vi.mock("@/lib/config", () => ({ getConfig: () => ({ COMPANY_TIME_ZONE: "Asia/Kolkata" }) }));
vi.mock("@/app/(app)/approvals/actions", () => ({ undoApprovalAction: vi.fn() }));
vi.mock("@/components/ui/notice", () => ({ Notice: vi.fn() }));

const PRIYA = "priya";
const TARGET = { kind: "leave_request", requestId: "req-1", employeeId: "sara", managerId: "arjun" };

/** A request that starts long after today, approved by Priya. */
function summary(overrides: Record<string, unknown> = {}) {
  return {
    employeeId: "sara",
    decidedBy: PRIYA,
    fullName: "Sara Khan",
    typeName: "Annual",
    startDate: "2099-01-05",
    endDate: "2099-01-06",
    halfDay: false,
    reason: "Called in sick",
    status: "approved",
    recorded: false,
    workingDays: 2,
    ...overrides,
  };
}

/** The props the Notice gets for /approvals?notice=approved&request=req-1. */
async function noticeProps(): Promise<{ undo?: unknown }> {
  const element = (await approvalNotice({ notice: "approved", request: "req-1" }, "approvals")) as {
    type: (props: unknown) => Promise<{ props: { undo?: unknown } }>;
    props: unknown;
  };
  const rendered = await element.type(element.props);
  return rendered.props;
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.leaveRequestTarget.mockResolvedValue(TARGET);
  mocks.authorize.mockResolvedValue({ ok: true, grant: { standIn: "leave.undo_approve" }, user: { id: PRIYA } });
});

describe("the Approved notice's Undo", () => {
  it("is offered to the approver before the leave starts", async () => {
    mocks.getRequestSummary.mockResolvedValue(summary());
    expect((await noticeProps()).undo).toBeDefined();
  });

  it("is not offered on leave HR recorded, even to the HR user who recorded it", async () => {
    mocks.getRequestSummary.mockResolvedValue(summary({ recorded: true }));
    expect((await noticeProps()).undo).toBeUndefined();
  });
});
