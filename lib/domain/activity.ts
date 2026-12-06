// The activity log's kinds, its filters and its row types (contracts/changes.md sections 1 and 3;
// data-model.md, "Filters on the log"; spec FR-037, FR-040, FR-047; DA-2).
// Pure: no database, clock or network. parseLogFilters never throws.

import { isCalendarDate } from "@/lib/domain/dates";
import { UUID_PATTERN } from "@/lib/domain/sign-in";

/** Every action that is ever written to the log, in the contract's order. */
export const LOG_KINDS: readonly string[] = [
  "employee.create",
  "employee.edit",
  "employee.exit",
  "employee.edit_own_contact",
  "leave.apply",
  "leave.approve",
  "leave.reject",
  "leave.cancel",
  "leave.undo_approve",
  "leave.end_early",
  "leave.record",
  "leave_type.create",
  "leave_type.edit",
  "leave_allocation.set",
  "holiday.create",
  "holiday.edit",
  "holiday.delete",
  "onboarding.complete_task",
  "onboarding.undo_task",
  "onboarding.reopen_task",
  "onboarding.undo_reopen",
  "demo.reset",
];

export type LogFilters = {
  actorId: string | null;
  /** The person a change is about: their record, their leave requests, their checklist (006 Story 10). */
  aboutId: string | null;
  kind: string | null;
  from: string | null;
  to: string | null;
  page: number;
};

/** One activity_log row as the log screen reads it. createdAt is ISO text. */
export type LogRow = {
  id: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  createdAt: string;
};

/** The names for the ids a page of log rows mentions. */
export type LogNames = {
  employees: Record<string, string>; // id → full name
  departments: Record<string, string>; // id → name
  leaveTypes: Record<string, string>; // id → name
  requests: Record<string, { employeeId: string; startDate: string; endDate: string; halfDay: boolean }>;
  tasks: Record<string, { title: string; employeeId: string }>;
};

const LAST_PAGE = 10000;
const DIGITS = /^\d+$/;

/** The trimmed text of one address value: an array gives its first item; anything else is null. */
function firstText(value: unknown): string | null {
  const first: unknown = Array.isArray(value) ? value[0] : value;
  return typeof first === "string" ? first.trim() : null;
}

function parsePage(text: string | null): number {
  if (text === null || !DIGITS.test(text)) return 1;
  const page = Number(text);
  return page >= 1 && page <= LAST_PAGE ? page : 1;
}

/**
 * The log filters from the address: actor and about (UUIDs), kind (one of LOG_KINDS), from and to (real
 * calendar dates) and page (digits, 1 to 10000). Anything else is dropped: null, or page 1.
 * from after to is kept as it is; the list is then empty.
 */
export function parseLogFilters(raw: Record<string, string | string[] | undefined>): LogFilters {
  const actor = firstText(raw.actor);
  const about = firstText(raw.about);
  const kind = firstText(raw.kind);
  const from = firstText(raw.from);
  const to = firstText(raw.to);

  return {
    actorId: actor !== null && UUID_PATTERN.test(actor) ? actor : null,
    aboutId: about !== null && UUID_PATTERN.test(about) ? about : null,
    kind: kind !== null && LOG_KINDS.includes(kind) ? kind : null,
    from: from !== null && isCalendarDate(from) ? from : null,
    to: to !== null && isCalendarDate(to) ? to : null,
    page: parsePage(firstText(raw.page)),
  };
}

/**
 * A person's History tab (006 Story 12 check 41, T205): the log's rows about that person, as the
 * log's "About" filter lists them. `aboutId` is the page's target from employeeTarget(), never the
 * address; only the page number is read from the address.
 */
export function historyFilters(aboutId: string, raw: Record<string, string | string[] | undefined>): LogFilters {
  return { actorId: null, aboutId, kind: null, from: null, to: null, page: parsePage(firstText(raw.page)) };
}
