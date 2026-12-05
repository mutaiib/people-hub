import { describe, expect, it } from "vitest";
import {
  alsoOffFor,
  APPROVE_SELECTED_MAX,
  narrowApprovalList,
  pendingCounts,
  readApprovalView,
  readSelectedResult,
  readUndoneResult,
  soonestFirst,
} from "@/lib/domain/approval-list";
import { can } from "@/lib/domain/permissions";
import type { CurrentUser } from "@/lib/types";

// Which approval list a person is shown (006 Story 8 check 6; PRD LV-5, line added 5 Dec 2026;
// task T051). The rows handed in are already the ones the person may decide (filterDecidable).
// By default each person sees the requests that are theirs to decide as the approver: from people
// with no manager, and from their own direct reports. "all" keeps every row. can() is not changed.

const PRIYA_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const ARJUN_ID = "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22";
const SARA_ID = "c3e5a7b9-2d4f-4b6c-8d8e-3f5a7b9c1d33";
const OTHER_MANAGER_ID = "d3e4f5a6-7b8c-4d9e-8f1a-2b3c4d5e6f99";
const NO_MANAGER_ID = "e5f6a7b8-9c0d-4e1f-8a2b-3c4d5e6f7a10";
const STRANGER_ID = "c2d3e4f5-6a7b-4c8d-9e0f-1a2b3c4d5e88";

type Row = { requestId: string; employeeId: string; managerId: string | null; label: string };

const sarasRow: Row = { requestId: "r-sara", employeeId: SARA_ID, managerId: ARJUN_ID, label: "Sara, Arjun's report" };
const arjunsRow: Row = { requestId: "r-arjun", employeeId: ARJUN_ID, managerId: PRIYA_ID, label: "Arjun, Priya's report" };
const noManagerRow: Row = { requestId: "r-none", employeeId: NO_MANAGER_ID, managerId: null, label: "no manager" };
const strangersRow: Row = {
  requestId: "r-stranger",
  employeeId: STRANGER_ID,
  managerId: OTHER_MANAGER_ID,
  label: "another manager's report",
};

/** What filterDecidable gives Priya (HR Admin): every row but her own. */
const priyasDecidable = [strangersRow, sarasRow, noManagerRow, arjunsRow];
/** What filterDecidable gives Arjun (Manager): his direct reports only. */
const arjunsDecidable = [sarasRow];

const priya: CurrentUser = {
  id: PRIYA_ID,
  fullName: "Priya Nair",
  role: "hr_admin",
  status: "active",
  managerId: null,
  directReportCount: 1,
};

describe("readApprovalView", () => {
  it('reads "all" as the full list', () => {
    expect(readApprovalView("all")).toBe("all");
  });

  it.each([
    ["nothing", undefined],
    ["an empty value", ""],
    ["another word", "everything"],
    ["a different case", "ALL"],
    ["a repeated value", ["all", "all"]],
  ])("reads %s as the default list", (_case, value) => {
    expect(readApprovalView(value)).toBe("mine");
  });
});

describe("narrowApprovalList", () => {
  it("as HR, by default keeps only requests from people with no manager, and from her own reports", () => {
    expect(narrowApprovalList(PRIYA_ID, priyasDecidable, "mine").map((row) => row.label)).toEqual([
      "no manager",
      "Arjun, Priya's report",
    ]);
  });

  it("as HR, leaves out a request whose requester has another manager", () => {
    const kept = narrowApprovalList(PRIYA_ID, priyasDecidable, "mine");
    expect(kept).not.toContain(sarasRow);
    expect(kept).not.toContain(strangersRow);
  });

  it('as HR, with "all", keeps every request she may decide, in the order given', () => {
    expect(narrowApprovalList(PRIYA_ID, priyasDecidable, "all")).toEqual(priyasDecidable);
  });

  it("as a manager, the default list is unchanged: every direct report's request", () => {
    expect(narrowApprovalList(ARJUN_ID, arjunsDecidable, "mine")).toEqual(arjunsDecidable);
  });

  it('as a manager, "all" gives the same list as the default', () => {
    expect(narrowApprovalList(ARJUN_ID, arjunsDecidable, "all")).toEqual(
      narrowApprovalList(ARJUN_ID, arjunsDecidable, "mine"),
    );
  });

  it("keeps the rows themselves and does not change the list it is given", () => {
    const rows = [...priyasDecidable];
    const kept = narrowApprovalList(PRIYA_ID, rows, "mine");
    expect(kept[0]).toBe(noManagerRow);
    expect(rows).toEqual(priyasDecidable);
  });

  it("gives an empty list for an empty list", () => {
    expect(narrowApprovalList(PRIYA_ID, [], "mine")).toEqual([]);
  });
});

describe("who may approve does not change", () => {
  it("HR may still approve a request whose requester has a manager", () => {
    expect(
      can(priya, "leave.approve", {
        kind: "leave_request",
        requestId: sarasRow.requestId,
        employeeId: SARA_ID,
        managerId: ARJUN_ID,
      }),
    ).toBe(true);
  });
});

// "Also off then" under an approval row (006 Story 10 check 4; LV-5; task T073): the other people
// with the same manager whose waiting or approved leave shares a date with the request. The leave
// handed in is already only leave the approver may see (filterLeaveViewable in the guard).
describe("alsoOffFor", () => {
  const row = { employeeId: SARA_ID, managerId: ARJUN_ID, startDate: "2026-12-23", endDate: "2026-12-24" };
  const leave = (employeeId: string, managerId: string | null, startDate: string, endDate: string, status: "pending" | "approved" = "approved") => ({
    employeeId,
    fullName: employeeId,
    managerId,
    startDate,
    endDate,
    halfDay: false,
    status,
  });

  it("keeps a teammate's leave that shares a date, both ends included, oldest first", () => {
    const isha = leave("isha", ARJUN_ID, "2026-12-24", "2026-12-28");
    const ravi = leave("ravi", ARJUN_ID, "2026-12-21", "2026-12-23", "pending");
    expect(alsoOffFor(row, [isha, ravi])).toEqual([ravi, isha]);
  });

  it("drops leave that does not share a date", () => {
    expect(alsoOffFor(row, [leave("isha", ARJUN_ID, "2026-12-25", "2026-12-26"), leave("ravi", ARJUN_ID, "2026-12-21", "2026-12-22")])).toEqual([]);
  });

  it("drops the requester's own leave and other teams' leave", () => {
    expect(alsoOffFor(row, [leave(SARA_ID, ARJUN_ID, "2026-12-23", "2026-12-23"), leave("dev", OTHER_MANAGER_ID, "2026-12-23", "2026-12-23")])).toEqual([]);
  });

  it("a request with no manager has no team: nothing", () => {
    const loner = { ...row, managerId: null };
    expect(alsoOffFor(loner, [leave("lena", null, "2026-12-23", "2026-12-23")])).toEqual([]);
  });

  it("one line per person: their earliest leave in the dates", () => {
    const first = leave("isha", ARJUN_ID, "2026-12-23", "2026-12-23");
    const second = leave("isha", ARJUN_ID, "2026-12-24", "2026-12-24");
    expect(alsoOffFor(row, [second, first])).toEqual([first]);
  });
});

// The address Approve selected lands on (006 Story 11 check 3; task T092 and T093):
// ?notice=approved_selected&approved=<id>,<id>&refused=<id>.<reason>,… Anyone can type an address,
// so only well-formed ids and known reasons are kept, each id once, at most APPROVE_SELECTED_MAX of
// each. The notice then reads each id through the guard.
describe("readSelectedResult", () => {
  const A = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d11";
  const B = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d12";
  const C = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d13";

  it("is 50", () => {
    expect(APPROVE_SELECTED_MAX).toBe(50);
  });

  it("reads the approved ids and each refused id with its reason, in order", () => {
    expect(readSelectedResult({ approved: `${A},${B}`, refused: `${C}.approve_over_balance` })).toEqual({
      approved: [A, B],
      refused: [{ requestId: C, why: "approve_over_balance" }],
    });
  });

  it.each(["no_access", "not_found", "not_pending", "requester_exited", "approve_over_balance", "failed"])(
    "keeps the reason %s",
    (why) => {
      expect(readSelectedResult({ refused: `${A}.${why}` }).refused).toEqual([{ requestId: A, why }]);
    },
  );

  it("drops an unknown reason, a value that is not an id, and anything empty", () => {
    expect(
      readSelectedResult({ approved: `${A},,nope,<b>hi</b>`, refused: `${B}.you_are_fired,${C},${C}.`, other: A }),
    ).toEqual({ approved: [A], refused: [] });
  });

  it("keeps each id once, in either list", () => {
    expect(readSelectedResult({ approved: `${A},${A}`, refused: `${B}.not_pending,${B}.failed` })).toEqual({
      approved: [A],
      refused: [{ requestId: B, why: "not_pending" }],
    });
  });

  it("an id named as both approved and refused counts as approved only", () => {
    expect(readSelectedResult({ approved: A, refused: `${A}.not_pending` })).toEqual({ approved: [A], refused: [] });
  });

  it(`keeps at most ${APPROVE_SELECTED_MAX} of each`, () => {
    const ids = Array.from({ length: 60 }, (_, i) => `7b1d3f5a-9c2e-4d6f-8a0b-${String(i).padStart(12, "0")}`);
    const result = readSelectedResult({ approved: ids.join(","), refused: ids.map((id) => `${id}.failed`).join(",") });
    expect(result.approved).toHaveLength(50);
    expect(result.refused).toHaveLength(10);
  });

  it("reads the first value of a repeated parameter, and nothing from a missing one", () => {
    expect(readSelectedResult({ approved: [A, B] })).toEqual({ approved: [A], refused: [] });
    expect(readSelectedResult({})).toEqual({ approved: [], refused: [] });
  });
});

// The address the batch Undo lands on (006 Story 12 check 8; task T158):
// ?notice=selected_undone&undone=<id>,<id>&kept=<id>.<reason>,… cleaned the same way.
describe("readUndoneResult", () => {
  const A = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d21";
  const B = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d22";

  it("reads the undone ids and each kept id with its reason", () => {
    expect(readUndoneResult({ undone: A, kept: `${B}.undo_leave_started` })).toEqual({
      undone: [A],
      kept: [{ requestId: B, why: "undo_leave_started" }],
    });
  });

  it.each(["no_access", "not_found", "not_approved", "not_your_approval", "undo_leave_started", "undo_recorded_leave", "failed"])(
    "keeps the reason %s",
    (why) => {
      expect(readUndoneResult({ kept: `${A}.${why}` }).kept).toEqual([{ requestId: A, why }]);
    },
  );

  it("drops an approve reason, an unknown one, ids that are not ids, and repeats", () => {
    expect(readUndoneResult({ undone: `${A},${A},nope`, kept: `${B}.approve_over_balance,${A}.failed` })).toEqual({ undone: [A], kept: [] });
  });
});

// How many wait (006 Story 11 check 6; task T095): from the rows the person may decide (the "all"
// list), how many are theirs to decide ("mine") and how many in all. For a manager both are the
// same. One read gives both, so Home and Approvals show "For you · 0" and "All waiting · 4".
describe("pendingCounts", () => {
  it("as HR: hers are the no-manager request and her own report's; all is every one she may decide", () => {
    expect(pendingCounts(priyasDecidable, priya)).toEqual({ mine: 2, all: 4 });
  });

  it("as HR with none of her own waiting: mine is 0, all still counts the managers' requests", () => {
    expect(pendingCounts([strangersRow, sarasRow], priya)).toEqual({ mine: 0, all: 2 });
  });

  it("as a manager: both are the same", () => {
    expect(pendingCounts(arjunsDecidable, { id: ARJUN_ID })).toEqual({ mine: 1, all: 1 });
  });

  it("nothing waiting: both 0", () => {
    expect(pendingCounts([], priya)).toEqual({ mine: 0, all: 0 });
  });

  it("mine is the length of the default list, so the count and the list agree", () => {
    expect(pendingCounts(priyasDecidable, priya).mine).toBe(narrowApprovalList(PRIYA_ID, priyasDecidable, "mine").length);
  });
});

// Home's "Waiting for your approval" (006 Story 12 check 12; coordinator, 5 Dec 2026): the leave that
// starts soonest comes first, so the most urgent decision is in view; ties keep the order given,
// which is the order they were sent. Approvals keeps oldest sent first (003 FR-016).
describe("soonestFirst", () => {
  const row = (id: string, startDate: string) => ({ requestId: id, startDate });

  it("orders by start date, soonest first, and keeps sent order for the same start", () => {
    // In sent order, as listPendingForApprover gives them: Sara's new request was sent last.
    const sent = [row("zoya", "2026-12-14"), row("sara-old", "2026-12-30"), row("kabir", "2027-01-14"), row("sara-new", "2026-12-10"), row("dev", "2026-12-14")];
    expect(soonestFirst(sent).map((r) => r.requestId)).toEqual(["sara-new", "zoya", "dev", "sara-old", "kabir"]);
  });

  it("does not change the list it was given", () => {
    const sent = [row("b", "2026-12-14"), row("a", "2026-12-10")];
    soonestFirst(sent);
    expect(sent.map((r) => r.requestId)).toEqual(["b", "a"]);
  });
});
