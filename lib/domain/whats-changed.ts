// "What's changed" on Home (006 Story 9 check 3; PRD DA-1, line added 5 Dec 2026): which activity
// log rows of the last 7 days a person's list holds, and where each line links.
// - Everyone: a decision on their own leave made by someone else (approved, rejected, cancelled,
//   recorded by HR, ended early); their own checklist ready with
//   tasks for them; their own checklist finished (now Active).
// - Anyone with a team: a person joining it (added with them as manager, or moved to them) or
//   leaving it (moved away, or exited), and a report finishing onboarding (now Active).
// - HR (home.view_company): people added and exited, and waiting requests from people with no
//   manager.
// An approval or a task mark taken back later (leave.undo_approve, onboarding.undo_task on the same
// request or task, with a higher log id) gives no line; the undo rows give none of their own.
// A line carries a name, dates and counts only: never a reason, a comment or contact details. Each
// link goes to a page the person may open: their own leave and checklist, a profile (open to every
// role, ER-2), HR's checklist view and Approvals.
// Pure: no database, clock or network.

import { addDays } from "@/lib/domain/dates";
import { can, type PermissionUser } from "@/lib/domain/permissions";
import type { EmployeeStatus, LeaveRequestStatus } from "@/lib/types";

/** How many days the list looks back, today included. */
export const CHANGE_DAYS = 7;

/** How many lines the list shows, newest first. */
export const MAX_CHANGES = 10;

/** The log kinds a line can come from. The read asks for these only. */
export const CHANGE_ACTIONS = [
  "leave.apply",
  "leave.approve",
  "leave.reject",
  "leave.cancel",
  "leave.record",
  "leave.end_early",
  "leave.undo_approve",
  "employee.create",
  "employee.edit",
  "employee.exit",
  "onboarding.complete_task",
  "onboarding.undo_task",
] as const;

/** One activity log row, with the facts the rule reads. Nothing else of the row is read. */
export type ChangeEvent = {
  logId: string;
  action: string;
  actorId: string;
  /** When it happened, as ISO text. */
  at: string;
  /** `manager_id` in the row's before and after; null when the row does not hold it. */
  managerBefore: string | null;
  managerAfter: string | null;
  /** `employee_status` in the row's after: "active" when a last task made the person Active. */
  statusAfter: string | null;
  /** `status` in the row's after, for a leave row: "cancelled" when ending early cancelled it. */
  requestStatusAfter: string | null;
  /** The row's entity_id: the request, task or person it is about. */
  entityId: string;
  /** Whose record, request or checklist the row is about, as stored now. */
  person: { id: string; fullName: string; managerId: string | null; status: EmployeeStatus };
  /** The leave request, for a leave row. */
  request: { startDate: string; endDate: string; halfDay: boolean; status: LeaveRequestStatus } | null;
  /** For an add: the person's open checklist tasks the viewer may mark done. */
  tasksForViewer: number;
};

/** What happened to your leave. "ended_early": leave in progress shortened by someone else. */
export type LeaveDecision = "approved" | "rejected" | "cancelled" | "ended_early";

type Dates = { startDate: string; endDate: string; halfDay: boolean };

export type ChangeLine = { logId: string; at: string; href: string } & (
  | ({ kind: "leave_decided"; decision: LeaveDecision } & Dates)
  | { kind: "your_checklist"; tasks: number }
  | { kind: "checklist_done" }
  | { kind: "joined_team"; name: string; tasks: number }
  | { kind: "left_team"; name: string }
  | { kind: "report_active"; name: string }
  | { kind: "person_added"; name: string; tasks: number }
  | { kind: "person_exited"; name: string }
  | ({ kind: "request_no_manager"; name: string } & Dates)
);

/** The first of the last CHANGE_DAYS days, today included. Throws if `today` is not a real date. */
export function changesSince(today: string): string {
  return addDays(today, -(CHANGE_DAYS - 1));
}

const DECISIONS: Record<string, LeaveDecision> = {
  "leave.approve": "approved",
  "leave.record": "approved",
  "leave.reject": "rejected",
  "leave.cancel": "cancelled",
};

/** Distributes Omit over the kinds of ChangeLine. */
type LineBody = ChangeLine extends infer L ? (L extends ChangeLine ? Omit<L, "logId" | "at"> : never) : never;

/** The one line this row gives this viewer, or null. First match wins. */
function lineFor(viewerId: string, seesCompany: boolean, e: ChangeEvent): LineBody | null {
  const { person, request } = e;
  const isSelf = person.id === viewerId;
  const profile = `/people/${person.id}`;
  const dates = request && { startDate: request.startDate, endDate: request.endDate, halfDay: request.halfDay };

  switch (e.action) {
    case "leave.approve":
    case "leave.record":
    case "leave.reject":
    case "leave.cancel":
    case "leave.end_early": {
      // Your own leave, decided by someone else. What you did yourself is not news.
      if (!isSelf || !dates || e.actorId === viewerId) return null;
      const decision =
        e.action === "leave.end_early"
          ? e.requestStatusAfter === "cancelled"
            ? "cancelled"
            : "ended_early"
          : DECISIONS[e.action];
      return { kind: "leave_decided", decision, ...dates, href: "/my-leave" };
    }

    case "leave.apply": {
      // An Exited person is nobody's report (002 B3, 003 C3), so their request has no manager.
      const managerId = person.status === "exited" ? null : person.managerId;
      if (seesCompany && !isSelf && dates && managerId === null && request.status === "pending") {
        return { kind: "request_no_manager", name: person.fullName, ...dates, href: "/approvals" };
      }
      return null;
    }

    case "employee.create":
      if (isSelf) {
        return e.tasksForViewer > 0
          ? { kind: "your_checklist", tasks: e.tasksForViewer, href: `/onboarding/${person.id}` }
          : null;
      }
      if (e.managerAfter === viewerId) {
        return { kind: "joined_team", name: person.fullName, tasks: e.tasksForViewer, href: profile };
      }
      if (seesCompany) {
        return { kind: "person_added", name: person.fullName, tasks: e.tasksForViewer, href: `/onboarding/${person.id}` };
      }
      return null;

    case "employee.edit":
      // An edit's row holds manager_id only when the manager changed.
      if (isSelf) return null;
      if (e.managerAfter === viewerId) return { kind: "joined_team", name: person.fullName, tasks: 0, href: profile };
      if (e.managerBefore === viewerId) return { kind: "left_team", name: person.fullName, href: profile };
      return null;

    case "employee.exit":
      // An exit keeps manager_id, so the stored manager is who they left.
      if (isSelf) return null;
      if (person.managerId === viewerId) return { kind: "left_team", name: person.fullName, href: profile };
      if (seesCompany) return { kind: "person_exited", name: person.fullName, href: profile };
      return null;

    case "onboarding.complete_task":
      if (e.statusAfter !== "active") return null;
      if (isSelf) return { kind: "checklist_done", href: `/onboarding/${person.id}` };
      // Your report finished onboarding. An Exited person is nobody's report (002 B3).
      if (person.status !== "exited" && person.managerId === viewerId) {
        return { kind: "report_active", name: person.fullName, href: profile };
      }
      return null;

    default:
      return null;
  }
}

/** Each undo kind and the kind it takes back. The undo rows give no line of their own. */
const UNDOES: Record<string, string> = {
  "leave.undo_approve": "leave.approve",
  "onboarding.undo_task": "onboarding.complete_task",
};

/** Newest first: by time, then by log id. ISO text of one format sorts in time order. */
function newestFirst(a: { at: string; logId: string }, b: { at: string; logId: string }): number {
  if (a.at !== b.at) return a.at < b.at ? 1 : -1;
  return Number(b.logId) - Number(a.logId);
}

/**
 * The lines of this person's "What's changed", newest first, at most MAX_CHANGES, and how many
 * there are in all. Nothing for someone can() refuses home.view_changes. The input is not changed.
 */
export function whatChanged(user: PermissionUser, events: readonly ChangeEvent[]): { lines: ChangeLine[]; total: number } {
  if (!can(user, "home.view_changes", { kind: "none" })) return { lines: [], total: 0 };
  const seesCompany = can(user, "home.view_company", { kind: "none" });

  // The rows an undo took back: an approval or a task mark with a later undo on the same entity.
  const undoneBefore = new Map<string, number>();
  for (const e of events) {
    const key = UNDOES[e.action];
    if (key === undefined) continue;
    const id = `${key}:${e.entityId}`;
    undoneBefore.set(id, Math.max(undoneBefore.get(id) ?? 0, Number(e.logId)));
  }
  const takenBack = (e: ChangeEvent): boolean => {
    const undoId = undoneBefore.get(`${e.action}:${e.entityId}`);
    return undoId !== undefined && Number(e.logId) < undoId;
  };

  const all = events
    .filter((e) => !takenBack(e))
    .flatMap((e) => {
      const body = lineFor(user.id, seesCompany, e);
      return body ? [{ logId: e.logId, at: e.at, ...body } as ChangeLine] : [];
    })
    .sort(newestFirst);

  return { lines: all.slice(0, MAX_CHANGES), total: all.length };
}
