import { describe, expect, it } from "vitest";
import {
  CHANGE_ACTIONS,
  MAX_CHANGES,
  changesSince,
  whatChanged,
  type ChangeEvent,
} from "@/lib/domain/whats-changed";
import type { PermissionUser } from "@/lib/domain/permissions";

// "What's changed" on Home (006 Story 9 check 3; PRD DA-1, line added 5 Dec 2026): which activity
// log rows of the last 7 days each person's list holds, and where each line links. Pure.

const HR = "10000000-0000-4000-8000-0000000000a1";
const MANAGER = "10000000-0000-4000-8000-0000000000b2";
const EMPLOYEE = "10000000-0000-4000-8000-0000000000c3";
const OTHER = "10000000-0000-4000-8000-0000000000d4";
const OTHER_MANAGER = "10000000-0000-4000-8000-0000000000e5";

const hr: PermissionUser = { id: HR, role: "hr_admin", status: "active", directReportCount: 1 };
const manager: PermissionUser = { id: MANAGER, role: "manager", status: "active", directReportCount: 2 };
const employee: PermissionUser = { id: EMPLOYEE, role: "employee", status: "active", directReportCount: 0 };
const newHire: PermissionUser = { id: EMPLOYEE, role: "employee", status: "onboarding", directReportCount: 0 };

let nextId = 1;

function event(overrides: Partial<ChangeEvent>): ChangeEvent {
  return {
    logId: String(nextId++),
    action: "employee.edit",
    actorId: HR,
    at: "2026-12-04T09:00:00.000Z",
    managerBefore: null,
    managerAfter: null,
    statusAfter: null,
    requestStatusAfter: null,
    entityId: `entity-${nextId}`,
    person: { id: EMPLOYEE, fullName: "Sara Khan", managerId: MANAGER, status: "active" },
    request: null,
    tasksForViewer: 0,
    ...overrides,
  };
}

const request = { startDate: "2026-12-14", endDate: "2026-12-15", halfDay: false, status: "approved" as const };

function kinds(user: PermissionUser, events: ChangeEvent[]): string[] {
  return whatChanged(user, events).lines.map((line) => line.kind);
}

describe("changesSince", () => {
  it("gives the first of the last 7 days, today included", () => {
    expect(changesSince("2026-12-05")).toBe("2026-11-29");
  });

  it("crosses a month and a year", () => {
    expect(changesSince("2027-01-03")).toBe("2026-12-28");
  });
});

describe("CHANGE_ACTIONS", () => {
  it("holds only the log kinds a line can come from", () => {
    expect([...CHANGE_ACTIONS].sort()).toEqual(
      [
        "employee.create",
        "employee.edit",
        "employee.exit",
        "leave.apply",
        "leave.approve",
        "leave.cancel",
        "leave.reject",
        "leave.record",
        "leave.end_early",
        "leave.undo_approve",
        "onboarding.complete_task",
        "onboarding.undo_task",
      ].sort(),
    );
  });
});

describe("whatChanged: a decision on your own leave", () => {
  it.each([
    ["leave.approve", "approved"],
    ["leave.reject", "rejected"],
    ["leave.cancel", "cancelled"],
  ] as const)("%s by someone else gives a line that links to My leave", (action, decision) => {
    const { lines } = whatChanged(employee, [event({ action, actorId: MANAGER, request })]);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      kind: "leave_decided",
      decision,
      startDate: "2026-12-14",
      endDate: "2026-12-15",
      halfDay: false,
      href: "/my-leave",
    });
  });

  it("leaves out your own cancel: you did it", () => {
    expect(kinds(employee, [event({ action: "leave.cancel", actorId: EMPLOYEE, request })])).toEqual([]);
  });

  it("leaves out a decision on someone else's leave, for every role", () => {
    const other = { id: OTHER, fullName: "Dev Rao", managerId: MANAGER, status: "active" as const };
    const rows = [event({ action: "leave.approve", actorId: HR, request, person: other })];
    expect(kinds(employee, rows)).toEqual([]);
    expect(kinds(manager, rows)).toEqual([]);
    expect(kinds(hr, rows)).toEqual([]);
  });

  it("leaves out your own request: asking is not news", () => {
    expect(kinds(employee, [event({ action: "leave.apply", actorId: EMPLOYEE, request: { ...request, status: "pending" } })])).toEqual([]);
  });

  it("never carries a reason or a comment", () => {
    const { lines } = whatChanged(employee, [event({ action: "leave.reject", actorId: MANAGER, request })]);
    expect(Object.keys(lines[0]).sort()).toEqual(
      ["at", "decision", "endDate", "halfDay", "href", "kind", "logId", "startDate"].sort(),
    );
  });
});

describe("whatChanged: a new hire's own checklist", () => {
  it("your record added with tasks for you gives a line to your checklist", () => {
    const { lines } = whatChanged(newHire, [
      event({ action: "employee.create", tasksForViewer: 4 }),
    ]);
    expect(lines).toEqual([
      expect.objectContaining({ kind: "your_checklist", tasks: 4, href: `/onboarding/${EMPLOYEE}` }),
    ]);
  });

  it("no line when none of the open tasks are yours", () => {
    expect(kinds(newHire, [event({ action: "employee.create", tasksForViewer: 0 })])).toEqual([]);
  });

  it("your last task done, you are Active: a line to your checklist", () => {
    const { lines } = whatChanged(employee, [
      event({ action: "onboarding.complete_task", actorId: HR, statusAfter: "active" }),
    ]);
    expect(lines).toEqual([expect.objectContaining({ kind: "checklist_done", href: `/onboarding/${EMPLOYEE}` })]);
  });

  it("a task done that does not finish the checklist gives no line", () => {
    expect(kinds(employee, [event({ action: "onboarding.complete_task", actorId: HR, statusAfter: null })])).toEqual([]);
  });

  it("your report finished their checklist and is Active: their manager gets a line to their profile", () => {
    const kabir = { id: OTHER, fullName: "Kabir Das", managerId: MANAGER, status: "active" as const };
    const { lines } = whatChanged(manager, [event({ action: "onboarding.complete_task", statusAfter: "active", person: kabir })]);
    expect(lines).toEqual([expect.objectContaining({ kind: "report_active", name: "Kabir Das", href: `/people/${OTHER}` })]);
  });

  it("a report's task done that does not finish the checklist gives their manager no line", () => {
    const kabir = { id: OTHER, fullName: "Kabir Das", managerId: MANAGER, status: "onboarding" as const };
    expect(kinds(manager, [event({ action: "onboarding.complete_task", statusAfter: null, person: kabir })])).toEqual([]);
  });

  it("someone else's checklist finished gives no line to anyone but them and their manager", () => {
    const other = { id: OTHER, fullName: "Dev Rao", managerId: OTHER_MANAGER, status: "active" as const };
    const rows = [event({ action: "onboarding.complete_task", statusAfter: "active", person: other })];
    expect(kinds(manager, rows)).toEqual([]);
    expect(kinds(employee, rows)).toEqual([]);
    expect(kinds(hr, rows)).toEqual([]);
  });

  it("an Exited report is nobody's report: no line", () => {
    const gone = { id: OTHER, fullName: "Kabir Das", managerId: MANAGER, status: "exited" as const };
    expect(kinds(manager, [event({ action: "onboarding.complete_task", statusAfter: "active", person: gone })])).toEqual([]);
  });
});

describe("whatChanged: someone joining or leaving your team", () => {
  const sara = { id: EMPLOYEE, fullName: "Sara Khan", managerId: MANAGER, status: "onboarding" as const };

  it("a new hire with you as manager: joined, with your tasks, linking to their profile", () => {
    const { lines } = whatChanged(manager, [
      event({ action: "employee.create", managerAfter: MANAGER, person: sara, tasksForViewer: 2 }),
    ]);
    expect(lines).toEqual([
      expect.objectContaining({ kind: "joined_team", name: "Sara Khan", tasks: 2, href: `/people/${EMPLOYEE}` }),
    ]);
  });

  it("an edit that makes you their manager: joined", () => {
    expect(
      kinds(manager, [event({ managerBefore: OTHER_MANAGER, managerAfter: MANAGER })]),
    ).toEqual(["joined_team"]);
  });

  it("an edit that moves them away from you: left", () => {
    const moved = { ...sara, managerId: OTHER_MANAGER, status: "active" as const };
    const { lines } = whatChanged(manager, [
      event({ managerBefore: MANAGER, managerAfter: OTHER_MANAGER, person: moved }),
    ]);
    expect(lines).toEqual([expect.objectContaining({ kind: "left_team", name: "Sara Khan", href: `/people/${EMPLOYEE}` })]);
  });

  it("an edit that does not touch the manager gives no line", () => {
    expect(kinds(manager, [event({})])).toEqual([]);
  });

  it("an exit of your report: left", () => {
    const exited = { ...sara, status: "exited" as const };
    expect(kinds(manager, [event({ action: "employee.exit", person: exited })])).toEqual(["left_team"]);
  });

  it("another manager's team: no line", () => {
    const theirs = { ...sara, managerId: OTHER_MANAGER };
    expect(
      kinds(manager, [
        event({ action: "employee.create", managerAfter: OTHER_MANAGER, person: theirs }),
        event({ managerBefore: null, managerAfter: OTHER_MANAGER, person: theirs }),
        event({ action: "employee.exit", person: { ...theirs, status: "exited" } }),
      ]),
    ).toEqual([]);
  });

  it("an employee sees no team lines and no company lines", () => {
    const other = { id: OTHER, fullName: "Dev Rao", managerId: null, status: "onboarding" as const };
    expect(
      kinds(employee, [
        event({ action: "employee.create", managerAfter: null, person: other }),
        event({ action: "employee.exit", person: { ...other, status: "exited" } }),
        event({ action: "leave.apply", actorId: OTHER, person: { ...other, status: "active" }, request: { ...request, status: "pending" } }),
      ]),
    ).toEqual([]);
  });
});

describe("whatChanged: HR's company lines", () => {
  const dev = { id: OTHER, fullName: "Dev Rao", managerId: OTHER_MANAGER, status: "onboarding" as const };

  it("a person added: a line to their checklist, with HR's own tasks", () => {
    const { lines } = whatChanged(hr, [
      event({ action: "employee.create", managerAfter: OTHER_MANAGER, person: dev, tasksForViewer: 3 }),
    ]);
    expect(lines).toEqual([
      expect.objectContaining({ kind: "person_added", name: "Dev Rao", tasks: 3, href: `/onboarding/${OTHER}` }),
    ]);
  });

  it("a person exited: a line to their profile", () => {
    const { lines } = whatChanged(hr, [event({ action: "employee.exit", person: { ...dev, status: "exited" } })]);
    expect(lines).toEqual([expect.objectContaining({ kind: "person_exited", name: "Dev Rao", href: `/people/${OTHER}` })]);
  });

  it("a waiting request from someone with no manager: a line to Approvals", () => {
    const lena = { id: OTHER, fullName: "Lena Fox", managerId: null, status: "active" as const };
    const { lines } = whatChanged(hr, [
      event({ action: "leave.apply", actorId: OTHER, person: lena, request: { ...request, status: "pending" } }),
    ]);
    expect(lines).toEqual([
      expect.objectContaining({
        kind: "request_no_manager",
        name: "Lena Fox",
        startDate: "2026-12-14",
        endDate: "2026-12-15",
        halfDay: false,
        href: "/approvals",
      }),
    ]);
  });

  it("a request from someone with a manager: no line (their manager decides)", () => {
    expect(
      kinds(hr, [event({ action: "leave.apply", actorId: OTHER, person: { ...dev, status: "active" }, request: { ...request, status: "pending" } })]),
    ).toEqual([]);
  });

  it("a no-manager request already decided: no line, nothing is left to do", () => {
    const lena = { id: OTHER, fullName: "Lena Fox", managerId: null, status: "active" as const };
    expect(kinds(hr, [event({ action: "leave.apply", actorId: OTHER, person: lena, request })])).toEqual([]);
  });

  it("HR's own request with no manager: no line", () => {
    const priya = { id: HR, fullName: "Priya Nair", managerId: null, status: "active" as const };
    expect(
      kinds(hr, [event({ action: "leave.apply", actorId: HR, person: priya, request: { ...request, status: "pending" } })]),
    ).toEqual([]);
  });

  it("a manager does not get the company lines", () => {
    const lena = { id: OTHER, fullName: "Lena Fox", managerId: null, status: "active" as const };
    expect(
      kinds(manager, [
        event({ action: "employee.create", managerAfter: OTHER_MANAGER, person: dev }),
        event({ action: "employee.exit", person: { ...dev, status: "exited" } }),
        event({ action: "leave.apply", actorId: OTHER, person: lena, request: { ...request, status: "pending" } }),
      ]),
    ).toEqual([]);
  });

  it("HR who is also the manager gets the team line, not two lines", () => {
    const mine = { ...dev, managerId: HR };
    expect(kinds(hr, [event({ action: "employee.create", managerAfter: HR, person: mine })])).toEqual(["joined_team"]);
  });
});

describe("whatChanged: the list", () => {
  it("is newest first", () => {
    const rows = [
      event({ logId: "5", action: "leave.approve", actorId: MANAGER, request, at: "2026-12-01T09:00:00.000Z" }),
      event({ logId: "9", action: "leave.reject", actorId: MANAGER, request, at: "2026-12-04T09:00:00.000Z" }),
      event({ logId: "7", action: "leave.cancel", actorId: HR, request, at: "2026-12-04T09:00:00.000Z" }),
    ];
    expect(whatChanged(employee, rows).lines.map((line) => line.logId)).toEqual(["9", "7", "5"]);
  });

  it(`keeps the ${MAX_CHANGES} newest and counts them all`, () => {
    const rows = Array.from({ length: MAX_CHANGES + 3 }, (_, i) =>
      event({ logId: String(100 + i), action: "leave.approve", actorId: MANAGER, request }),
    );
    const { lines, total } = whatChanged(employee, rows);
    expect(lines).toHaveLength(MAX_CHANGES);
    expect(total).toBe(MAX_CHANGES + 3);
    expect(lines[0].logId).toBe(String(100 + MAX_CHANGES + 2));
  });

  it("an Exited person gets nothing", () => {
    const gone: PermissionUser = { ...employee, status: "exited" };
    expect(whatChanged(gone, [event({ action: "leave.approve", actorId: MANAGER, request })])).toEqual({ lines: [], total: 0 });
  });

  it("an action that is not a change kind gives no line", () => {
    expect(kinds(hr, [event({ action: "holiday.create" })])).toEqual([]);
  });

  it("does not change the list it was given", () => {
    const rows = [event({ logId: "1", at: "2026-12-01T00:00:00.000Z" }), event({ logId: "2", at: "2026-12-02T00:00:00.000Z" })];
    const copy = structuredClone(rows);
    whatChanged(hr, rows);
    expect(rows).toEqual(copy);
  });
});

// QA (T081): undone marks, recorded leave and leave ended early (follow-ups in delivery/log.md).
describe("whatChanged: undone, recorded and ended-early leave", () => {
  it("an approval taken back later gives no 'approved' line", () => {
    const rows = [
      event({ logId: "100", action: "leave.approve", actorId: MANAGER, request, entityId: "req-1" }),
      event({ logId: "101", action: "leave.undo_approve", actorId: MANAGER, request, entityId: "req-1" }),
    ];
    expect(kinds(employee, rows)).toEqual([]);
  });

  it("approved again after the undo: one line, from the new approval", () => {
    const rows = [
      event({ logId: "110", action: "leave.approve", actorId: MANAGER, request, entityId: "req-2" }),
      event({ logId: "111", action: "leave.undo_approve", actorId: MANAGER, request, entityId: "req-2" }),
      event({ logId: "112", action: "leave.approve", actorId: MANAGER, request, entityId: "req-2" }),
    ];
    expect(whatChanged(employee, rows).lines.map((l) => l.logId)).toEqual(["112"]);
  });

  it("an undo on another request does not hide this approval", () => {
    const rows = [
      event({ logId: "120", action: "leave.approve", actorId: MANAGER, request, entityId: "req-3" }),
      event({ logId: "121", action: "leave.undo_approve", actorId: MANAGER, request, entityId: "req-4" }),
    ];
    expect(kinds(employee, rows)).toEqual(["leave_decided"]);
  });

  it("a last task undone later gives no 'checklist finished' or 'report Active' line", () => {
    const rows = [
      event({ logId: "130", action: "onboarding.complete_task", actorId: HR, statusAfter: "active", entityId: "task-1" }),
      event({ logId: "131", action: "onboarding.undo_task", actorId: HR, entityId: "task-1" }),
    ];
    expect(kinds(employee, rows)).toEqual([]);
    expect(kinds(manager, rows)).toEqual([]);
  });

  it("the undo rows give no line of their own", () => {
    const rows = [
      event({ action: "leave.undo_approve", actorId: MANAGER, request, entityId: "req-5" }),
      event({ action: "onboarding.undo_task", actorId: HR, entityId: "task-2" }),
    ];
    expect(kinds(employee, rows)).toEqual([]);
    expect(kinds(manager, rows)).toEqual([]);
    expect(kinds(hr, rows)).toEqual([]);
  });

  it("leave HR recorded for you shows as approved, linking to My leave", () => {
    const { lines } = whatChanged(employee, [event({ action: "leave.record", actorId: HR, request })]);
    expect(lines).toEqual([
      expect.objectContaining({ kind: "leave_decided", decision: "approved", startDate: "2026-12-14", href: "/my-leave" }),
    ]);
  });

  it("leave ended early by someone else: 'ended_early', or 'cancelled' when nothing was taken", () => {
    expect(
      whatChanged(employee, [event({ action: "leave.end_early", actorId: HR, request, requestStatusAfter: "approved" })]).lines[0],
    ).toMatchObject({ kind: "leave_decided", decision: "ended_early", href: "/my-leave" });
    expect(
      whatChanged(employee, [event({ action: "leave.end_early", actorId: HR, request, requestStatusAfter: "cancelled" })]).lines[0],
    ).toMatchObject({ kind: "leave_decided", decision: "cancelled" });
  });

  it("ending your own leave early is not news, and others never see it", () => {
    expect(kinds(employee, [event({ action: "leave.end_early", actorId: EMPLOYEE, request, requestStatusAfter: "approved" })])).toEqual([]);
    const other = { id: OTHER, fullName: "Dev Rao", managerId: MANAGER, status: "active" as const };
    const rows = [
      event({ action: "leave.end_early", actorId: HR, request, person: other, requestStatusAfter: "approved" }),
      event({ action: "leave.record", actorId: HR, request, person: other }),
    ];
    expect(kinds(employee, rows)).toEqual([]);
    expect(kinds(manager, rows)).toEqual([]);
    expect(kinds(hr, rows)).toEqual([]);
  });
});
