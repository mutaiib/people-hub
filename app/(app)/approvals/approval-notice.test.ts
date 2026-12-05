import { beforeEach, describe, expect, it, vi } from "vitest";
import { approvalNotice, type SelectedNoticeText } from "@/app/(app)/approvals/approval-notice";
import { formatRequestDates } from "@/components/ui/format";

// The "Approved" notice offers Undo only where the undo rule would allow it (006 Story 10 check 1;
// LV-5 and LV-6 red lines of 5 Dec 2026). The request id comes from the address, so a hand-made
// /approvals?notice=approved&request=R must not offer Undo on leave HR recorded: the guard, the
// summary and the clock are mocked, and the notice element is called to see what it shows.

const mocks = vi.hoisted(() => ({
  leaveRequestTarget: vi.fn(),
  authorize: vi.fn(),
  getRequestSummary: vi.fn(),
  undoApprovalAction: vi.fn(),
  undoSelectedAction: vi.fn(),
}));

vi.mock("@/lib/auth/guard", () => ({ authorize: mocks.authorize, leaveRequestTarget: mocks.leaveRequestTarget }));
vi.mock("@/lib/data/leave", () => ({ getRequestSummary: mocks.getRequestSummary }));
vi.mock("@/lib/config", () => ({ getConfig: () => ({ COMPANY_TIME_ZONE: "Asia/Kolkata" }) }));
vi.mock("@/app/(app)/approvals/actions", () => ({
  undoApprovalAction: mocks.undoApprovalAction,
  undoSelectedAction: mocks.undoSelectedAction,
}));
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
async function noticeProps(
  from: Parameters<typeof approvalNotice>[1] = "approvals",
): Promise<{ undo?: { action: (formData: FormData) => unknown } }> {
  const element = (await approvalNotice({ notice: "approved", request: "req-1" }, from)) as {
    type: (props: unknown) => Promise<{ props: { undo?: { action: (formData: FormData) => unknown } } }>;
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

  // Code review, 5 Dec 2026: Undo after approving from "All waiting" went back to the default list.
  it("from All waiting, Undo goes back to All waiting", async () => {
    mocks.getRequestSummary.mockResolvedValue(summary());
    const data = new FormData();
    await (await noticeProps("approvals_all")).undo?.action(data);
    expect(mocks.undoApprovalAction).toHaveBeenCalledWith("approvals_all", data);
  });
});

// The notice after Approve selected (006 Story 11 check 3; task T093). The ids come from the
// address, so each one is read through the guard (leave.approve on that request) before anything
// about it is shown. It says how many were approved and names each one not approved, with its
// reason in plain words. An id the asker may not see adds nothing. A batch offers no Undo. The
// words come in through the typed `text` prop (group B keeps them in components/leave/text.ts).
describe("the notice after Approve selected", () => {
  const A = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d11";
  const B = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d12";
  const C = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d13";
  const D = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d14";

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

  /** Who each request belongs to, and how it stands now. */
  const REQUESTS: Record<string, Record<string, unknown>> = {
    [A]: summary({ fullName: "Sara Khan", startDate: "2099-01-05", endDate: "2099-01-06" }),
    [B]: summary({ fullName: "Kabir Das", startDate: "2099-02-02", endDate: "2099-02-02" }),
    [C]: summary({ fullName: "Isha Pillai", status: "pending", decidedBy: null, startDate: "2099-03-02", endDate: "2099-03-04" }),
    [D]: summary({ fullName: "Dev Rao", status: "pending", decidedBy: null }),
  };

  async function selectedNotice(params: Record<string, string>) {
    const element = (await approvalNotice({ notice: "approved_selected", ...params }, "approvals", { selected: TEXT })) as {
      props: { text?: string; tone: string; undo?: unknown };
    } | null;
    return element?.props ?? null;
  }

  beforeEach(() => {
    mocks.leaveRequestTarget.mockImplementation(async (id: string) =>
      id in REQUESTS ? { kind: "leave_request", requestId: id, employeeId: "e", managerId: "arjun" } : null,
    );
    mocks.authorize.mockImplementation(async (action: string, target: { requestId: string }) => ({
      ok: true,
      grant: { standIn: action, requestId: target.requestId },
      user: { id: PRIYA },
    }));
    mocks.getRequestSummary.mockImplementation(async (grant: { requestId: string }) => REQUESTS[grant.requestId] ?? null);
  });

  it("reads each id through the guard for leave.approve, then the summary with that grant", async () => {
    await selectedNotice({ approved: `${A},${B}`, refused: `${C}.approve_over_balance` });

    expect(mocks.leaveRequestTarget.mock.calls.map(([id]) => id).sort()).toEqual([A, B, C].sort());
    for (const [action] of mocks.authorize.mock.calls) expect(action).toBe("leave.approve");
    for (const [grant] of mocks.getRequestSummary.mock.calls) expect(grant).toMatchObject({ standIn: "leave.approve" });
  });

  it("says how many were approved; with nothing left waiting it is a success message", async () => {
    const props = await selectedNotice({ approved: `${A},${B}` });

    expect(props).toMatchObject({ text: "2 approved.", tone: "success" });
  });

  // 006 Story 12 check 8 (T158): the notice offers Undo for the batch, under the same rule as a
  // single Undo. It posts each request it counted as approved; the action asks the guard and the
  // rule again for each one.
  describe("its Undo", () => {
    type Undo = { label: string; action: (formData: FormData) => unknown; fields: Record<string, string | string[]> };
    type Props = { text?: string; undo?: Undo };

    it("is offered for the requests approved now by the asker, and posts each of them", async () => {
      const props = (await selectedNotice({ approved: `${A},${B}`, refused: `${C}.approve_over_balance` })) as Props;

      expect(props.undo?.label).toBe("Undo");
      expect(props.undo?.fields).toEqual({ request: [A, B] });
    });

    it("goes back to the list it came from", async () => {
      const element = (await approvalNotice({ notice: "approved_selected", approved: A }, "approvals_all", { selected: TEXT })) as {
        props: { undo?: Undo };
      };
      const data = new FormData();
      await element.props.undo?.action(data);
      expect(mocks.undoSelectedAction).toHaveBeenCalledWith("approvals_all", data);
    });

    it("leaves out a request someone else approved", async () => {
      REQUESTS[B] = summary({ fullName: "Kabir Das", decidedBy: "someone-else" });
      try {
        const props = (await selectedNotice({ approved: `${A},${B}` })) as Props;
        expect(props.undo?.fields).toEqual({ request: [A] });
      } finally {
        REQUESTS[B] = summary({ fullName: "Kabir Das", startDate: "2099-02-02", endDate: "2099-02-02" });
      }
    });

    it("is not offered when none of them could be undone (all have started)", async () => {
      const saved = { a: REQUESTS[A], b: REQUESTS[B] };
      REQUESTS[A] = summary({ fullName: "Sara Khan", startDate: "2020-01-06", endDate: "2020-01-07" });
      REQUESTS[B] = summary({ fullName: "Kabir Das", startDate: "2020-02-03", endDate: "2020-02-03" });
      try {
        const props = (await selectedNotice({ approved: `${A},${B}` })) as Props;
        expect(props.text).toBe("2 approved.");
        expect(props.undo).toBeUndefined();
      } finally {
        REQUESTS[A] = saved.a;
        REQUESTS[B] = saved.b;
      }
    });

    it("still posts one that has started when another can be undone, so the answer can say why it stayed", async () => {
      const saved = REQUESTS[B];
      REQUESTS[B] = summary({ fullName: "Kabir Das", startDate: "2020-02-03", endDate: "2020-02-03" });
      try {
        const props = (await selectedNotice({ approved: `${A},${B}` })) as Props;
        expect(props.undo?.fields).toEqual({ request: [A, B] });
      } finally {
        REQUESTS[B] = saved;
      }
    });
  });

  it("names each one not approved with its reason in plain words, and stays on screen", async () => {
    const props = await selectedNotice({ approved: A, refused: `${C}.approve_over_balance,${D}.failed` });

    const isha = formatRequestDates("2099-03-02", "2099-03-04", false);
    const dev = formatRequestDates("2099-01-05", "2099-01-06", false);
    expect(props?.text).toBe(
      `1 approved. Isha Pillai, ${isha}: not enough days left. Dev Rao, ${dev}: something went wrong, try again.`,
    );
    expect(props?.tone).toBe("neutral");
    // 006 Story 12 check 8: Undo is offered for the one approved.
    expect(props?.undo).toMatchObject({ fields: { request: [A] } });
  });

  it("an id the guard refuses adds nothing: not counted, not named, nothing read about it", async () => {
    mocks.authorize.mockImplementation(async (action: string, target: { requestId: string }) =>
      target.requestId === B || target.requestId === C
        ? { ok: false, user: { id: PRIYA } }
        : { ok: true, grant: { standIn: action, requestId: target.requestId }, user: { id: PRIYA } },
    );

    const props = await selectedNotice({ approved: `${A},${B}`, refused: `${C}.approve_over_balance` });

    expect(props?.text).toBe("1 approved.");
    expect(mocks.getRequestSummary.mock.calls.map(([grant]) => grant.requestId)).toEqual([A]);
  });

  it("an approved id counts only if it is approved now and by the asker", async () => {
    REQUESTS[B] = summary({ fullName: "Kabir Das", decidedBy: "someone-else" });
    try {
      const props = await selectedNotice({ approved: `${A},${B},${D}` });
      expect(props?.text).toBe("1 approved.");
    } finally {
      REQUESTS[B] = summary({ fullName: "Kabir Das", startDate: "2099-02-02", endDate: "2099-02-02" });
    }
  });

  it.each(["no_access", "not_found"])("a refusal for %s names nobody", async (why) => {
    const props = await selectedNotice({ approved: A, refused: `${C}.${why}` });

    expect(props?.text).toBe("1 approved.");
  });

  it("a hand-made address with unknown ids, reasons or text shows nothing it was given", async () => {
    const props = await selectedNotice({ approved: "nope,<b>x</b>", refused: `${C}.you_are_fired,Sara.failed` });

    expect(props).toBeNull();
    expect(mocks.authorize).not.toHaveBeenCalled();
  });

  it("without its words, the page shows no Approve selected notice", async () => {
    const element = await approvalNotice({ notice: "approved_selected", approved: A }, "approvals");
    expect(element).toBeNull();
  });

  it.each([
    ["too_many", "Choose 50 or fewer."],
    ["none_chosen", "Tick the requests to approve."],
  ])("a refused batch (%s) says why, and reads nothing", async (why, text) => {
    const element = (await approvalNotice({ notice: "selected_refused", why }, "approvals", { selected: TEXT })) as {
      props: { text?: string; tone: string };
    };

    expect(element.props).toEqual({ text, tone: "neutral" });
    expect(mocks.leaveRequestTarget).not.toHaveBeenCalled();
  });

  // Review fix (006 T120): an address can name up to 50 approved and 50 refused ids. The notice reads
  // at most APPROVE_SELECTED_MAX of them in all, approved first, and only a few at a time.
  describe("how much one address can make it read", () => {
    const ids = (prefix: string, n: number) =>
      Array.from({ length: n }, (_, i) => `${prefix}${String(i).padStart(12, "0")}`);
    const APPROVED = ids("7b1d3f5a-9c2e-4d6f-8a0b-", 50);
    const REFUSED = ids("8c2e4a6b-0d3f-4e7a-9b1c-", 50);

    beforeEach(() => {
      for (const id of [...APPROVED, ...REFUSED]) REQUESTS[id] = summary({ fullName: `P ${id.slice(-3)}` });
    });

    it("reads at most 50 ids in all, approved and refused together, the approved first", async () => {
      await selectedNotice({ approved: APPROVED.join(","), refused: REFUSED.map((id) => `${id}.failed`).join(",") });

      const read = mocks.leaveRequestTarget.mock.calls.map(([id]) => id);
      expect(read).toHaveLength(50);
      expect(new Set(read)).toEqual(new Set(APPROVED));
    });

    it("fills what is left of the 50 with refused ids", async () => {
      await selectedNotice({ approved: APPROVED.slice(0, 45).join(","), refused: REFUSED.slice(0, 10).map((id) => `${id}.failed`).join(",") });

      const read = mocks.leaveRequestTarget.mock.calls.map(([id]) => id);
      expect(read).toHaveLength(50);
      expect(read.filter((id) => REFUSED.includes(id))).toEqual(REFUSED.slice(0, 5));
    });

    it("reads at most 5 at a time", async () => {
      let open = 0;
      let most = 0;
      mocks.leaveRequestTarget.mockImplementation(async (id: string) => {
        open += 1;
        most = Math.max(most, open);
        await new Promise((resolve) => setTimeout(resolve, 1));
        open -= 1;
        return { kind: "leave_request", requestId: id, employeeId: "e", managerId: "arjun" };
      });

      const props = await selectedNotice({ approved: APPROVED.slice(0, 20).join(","), refused: REFUSED.slice(0, 10).map((id) => `${id}.failed`).join(",") });

      expect(most).toBeGreaterThan(1);
      expect(most).toBeLessThanOrEqual(5);
      expect(mocks.leaveRequestTarget).toHaveBeenCalledTimes(30);
      expect(props?.text).toMatch(/^20 approved\./);
    });
  });

  it("a refused batch with an unknown reason shows nothing", async () => {
    expect(await approvalNotice({ notice: "selected_refused", why: "hacked" }, "approvals", { selected: TEXT })).toBeNull();
  });
});

// The notice after the batch Undo (006 Story 12 check 8; T158). The ids come from the address, so
// each is read through the guard first. It counts the undone ids that are waiting now, and names
// each one that stayed approved with the reason in the same words a single Undo uses.
describe("the notice after undoing Approve selected", () => {
  const A = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d21";
  const B = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d22";
  const C = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d23";

  const TEXT: SelectedNoticeText = {
    approved: (count) => `${count} approved.`,
    notApproved: (fullName, dates, reason) => `${fullName}, ${dates}: ${reason}.`,
    reasons: { approve_over_balance: "short", not_pending: "decided", requester_exited: "left", failed: "Something went wrong." },
    tooMany: (max) => `Choose ${max} or fewer.`,
    noneChosen: "Tick.",
    undone: (count) => `${count} waiting again.`,
    notUndone: (fullName, dates, reason) => `Still approved: ${fullName}, ${dates}. ${reason}`,
  };

  const REQUESTS: Record<string, Record<string, unknown>> = {
    [A]: summary({ fullName: "Sara Khan", status: "pending", decidedBy: null }),
    [B]: summary({ fullName: "Kabir Das", status: "pending", decidedBy: null }),
    [C]: summary({ fullName: "Isha Pillai", startDate: "2026-12-01", endDate: "2026-12-09" }),
  };

  async function undoneNotice(params: Record<string, string>) {
    const element = (await approvalNotice({ notice: "selected_undone", ...params }, "approvals", { selected: TEXT })) as {
      props: { text?: string; tone: string; undo?: unknown };
    } | null;
    return element?.props ?? null;
  }

  beforeEach(() => {
    mocks.leaveRequestTarget.mockImplementation(async (id: string) =>
      id in REQUESTS ? { kind: "leave_request", requestId: id, employeeId: "e", managerId: "arjun" } : null,
    );
    mocks.authorize.mockImplementation(async (action: string, target: { requestId: string }) => ({
      ok: true,
      grant: { standIn: action, requestId: target.requestId },
      user: { id: PRIYA },
    }));
    mocks.getRequestSummary.mockImplementation(async (grant: { requestId: string }) => REQUESTS[grant.requestId] ?? null);
  });

  it("all undone: a success message with the count, and no second Undo", async () => {
    expect(await undoneNotice({ undone: `${A},${B}` })).toEqual({ text: "2 waiting again.", tone: "success" });
    for (const [action] of mocks.authorize.mock.calls) expect(action).toBe("leave.approve");
  });

  it("names each one that stayed approved, with the reason a single Undo gives", async () => {
    const props = await undoneNotice({ undone: A, kept: `${C}.undo_leave_started` });

    const dates = formatRequestDates("2026-12-01", "2026-12-09", false);
    expect(props?.text).toBe(`1 waiting again. Still approved: Isha Pillai, ${dates}. This leave has started, so the approval can't be undone.`);
    expect(props?.tone).toBe("neutral");
  });

  it("counts only ids that are waiting now", async () => {
    REQUESTS[B] = summary({ fullName: "Kabir Das" });
    try {
      expect((await undoneNotice({ undone: `${A},${B}` }))?.text).toBe("1 waiting again.");
    } finally {
      REQUESTS[B] = summary({ fullName: "Kabir Das", status: "pending", decidedBy: null });
    }
  });

  it("an id the guard refuses, or a no_access or not_found reason, adds nothing", async () => {
    mocks.authorize.mockImplementation(async (action: string, target: { requestId: string }) =>
      target.requestId === B
        ? { ok: false, user: { id: PRIYA } }
        : { ok: true, grant: { standIn: action, requestId: target.requestId }, user: { id: PRIYA } },
    );

    const props = await undoneNotice({ undone: `${A},${B}`, kept: `${C}.no_access` });

    expect(props?.text).toBe("1 waiting again.");
  });

  it("a hand-made address with unknown ids or reasons shows nothing it was given", async () => {
    expect(await undoneNotice({ undone: "nope,<b>x</b>", kept: `${C}.you_are_fired` })).toBeNull();
    expect(mocks.authorize).not.toHaveBeenCalled();
  });
});
