// Turns one activity log row into words (contracts/changes.md section 4; contracts/routes.md,
// "About", "Field labels" and "Values"; spec FR-038, FR-039; DA-2). Pure.

import { ABOUT_TEXT, ACTIVITY_TEXT, HIDDEN_KEYS, VALUE_TEXT, fieldLabel, logKindLabel, previousText } from "@/components/activity/text";
import { formatDateTime } from "@/components/ui/format";
import { REQUEST_STATUS_LABELS } from "@/components/leave/text";
import { formatDate, formatRequestDates, formatShortDate, formatShortRange } from "@/components/ui/format";
import { EXIT_REASON_LABELS, ROLE_LABELS, STATUS_LABELS } from "@/components/people/text";
import type { LogNames, LogRow } from "@/lib/domain/activity";
import { todayInZone } from "@/lib/domain/dates";

export type Described = {
  id: string;
  when: string;
  /** The moment as an ISO timestamp, for a relative time with the full date on hover. */
  whenIso: string;
  who: string;
  what: string;
  /** The whole change as one plain sentence: "Priya Nair approved Sara Khan’s half day on Mon 7 Dec". */
  sentence: string;
  about: string;
  changes: { label: string; before: string | null; after: string | null }[];
  /**
   * What Show details lists: only the facts the sentence doesn't already say (owner audit, 6 Dec
   * 2026; 006 Story 12 check 20). Empty when there is nothing more, and then there is no Show details.
   */
  details: { label: string; before: string | null; after: string | null }[];
};

const PERSON_KEYS = new Set(["manager_id", "employee_id", "decided_by", "done_by"]);
const DATE_KEYS = new Set(["join_date", "exit_date", "start_date", "end_date", "holiday_date"]);
const MOMENT_KEYS = new Set(["decided_at", "done_at"]);
const YES_NO: Record<string, [string, string]> = {
  half_day: [VALUE_TEXT.yes, VALUE_TEXT.no],
  is_paid: [VALUE_TEXT.paid, VALUE_TEXT.unpaid],
  is_active: [VALUE_TEXT.active, VALUE_TEXT.off],
};

/** The name or label for `key`, or undefined when the list doesn't hold it. */
function find<T>(list: Record<string, T>, key: string): T | undefined {
  return Object.hasOwn(list, key) ? list[key] : undefined;
}

function valueText(key: string, value: unknown, row: LogRow, names: LogNames, timeZone: string): string {
  if (value === null || value === undefined || value === "") {
    if (key === "manager_id") return VALUE_TEXT.noManager;
    if (key === "days_per_year") return VALUE_TEXT.noLimit;
    return VALUE_TEXT.empty;
  }
  const text = typeof value === "object" ? JSON.stringify(value) : String(value);

  if (PERSON_KEYS.has(key)) return find(names.employees, text) ?? VALUE_TEXT.unknownPerson;
  if (key === "department_id") return find(names.departments, text) ?? VALUE_TEXT.unknownDepartment;
  if (key === "leave_type_id") return find(names.leaveTypes, text) ?? VALUE_TEXT.unknownLeaveType;
  if (key === "role") return find<string>(ROLE_LABELS, text) ?? text;
  if (key === "exit_reason") return find<string>(EXIT_REASON_LABELS, text) ?? text;
  if (key === "employee_status" || (key === "status" && row.entityType === "employee")) {
    return find<string>(STATUS_LABELS, text) ?? text;
  }
  if (key === "status" && row.entityType === "leave_request") return find<string>(REQUEST_STATUS_LABELS, text) ?? text;
  if (DATE_KEYS.has(key)) return formatDate(text, timeZone);
  if (MOMENT_KEYS.has(key)) return Number.isNaN(Date.parse(text)) ? text : formatDateTime(text, timeZone);
  if (typeof value === "boolean" && Object.hasOwn(YES_NO, key)) return YES_NO[key][value ? 0 : 1];
  if (key === "previous" && typeof value === "object") return previousText(value as Record<string, unknown>);
  return text;
}

/** Who or what the entry is about, by name. */
function aboutText(row: LogRow, names: LogNames, timeZone: string): string {
  switch (row.entityType) {
    case "employee":
      return find(names.employees, row.entityId) ?? VALUE_TEXT.unknownPerson;
    case "leave_request": {
      const request = find(names.requests, row.entityId);
      const fullName = request && find(names.employees, request.employeeId);
      return request && fullName
        ? ABOUT_TEXT.leaveOf(fullName, formatRequestDates(request.startDate, request.endDate, request.halfDay, timeZone))
        : ABOUT_TEXT.noRequest;
    }
    case "leave_type":
      return find(names.leaveTypes, row.entityId) ?? ABOUT_TEXT.noType;
    case "leave_allocation": {
      const [typeId, year] = row.entityId.split(":");
      const typeName = find(names.leaveTypes, typeId);
      return typeName && year ? ABOUT_TEXT.allocation(typeName, year) : ABOUT_TEXT.noAllocation;
    }
    case "holiday": {
      const name = row.after?.name ?? row.before?.name;
      return typeof name === "string" ? name : ABOUT_TEXT.noHoliday;
    }
    case "onboarding_task": {
      const task = find(names.tasks, row.entityId);
      const fullName = task && find(names.employees, task.employeeId);
      return task && fullName ? ABOUT_TEXT.task(task.title, fullName) : ABOUT_TEXT.noTask;
    }
    case "demo_data":
      return ABOUT_TEXT.sampleData;
    default:
      return ABOUT_TEXT.other;
  }
}

/**
 * One line per field: the keys of `after`, then those only `before` has. A value that is the same
 * on both sides is shown once, as `after`: it names what the entry is about and is not a change.
 */
function changeLines(row: LogRow, names: LogNames, timeZone: string): { key: string; line: Described["changes"][number] }[] {
  const before = row.before ?? {};
  const after = row.after ?? {};
  const keys = new Set([...Object.keys(after), ...Object.keys(before)]);

  return [...keys]
    .filter((key) => !HIDDEN_KEYS.has(key))
    .map((key) => {
      const was = Object.hasOwn(before, key) ? valueText(key, before[key], row, names, timeZone) : null;
      const is = Object.hasOwn(after, key) ? valueText(key, after[key], row, names, timeZone) : null;
      const same = was !== null && is !== null && JSON.stringify(before[key]) === JSON.stringify(after[key]);
      return { key, line: { label: fieldLabel(key), before: same ? null : was, after: is } };
    });
}

/** The leave a log row is about: whose it is, and "half day on Mon 7 Dec" or "leave on Tue 8 – Wed 9 Dec". */
function leaveOf(row: LogRow, names: LogNames, timeZone: string): { owner: string; ownerId: string; what: string } | null {
  const request = find(names.requests, row.entityId);
  const owner = request && find(names.employees, request.employeeId);
  if (!request || !owner) return null;
  // Today in the zone shown, not UTC, so the year shows only when it is not this year there.
  const today = todayInZone(timeZone, new Date());
  const ownerId = request.employeeId;
  if (request.halfDay) return { owner, ownerId, what: `half day on ${formatShortDate(request.startDate, today)}` };
  return { owner, ownerId, what: `leave on ${formatShortRange(request.startDate, request.endDate, false, today)}` };
}

/** One sentence for the whole change. An action or record it can't name reads "Who: What". */
function sentenceText(row: LogRow, names: LogNames, timeZone: string, who: string, what: string, about: string): string {
  const leave = row.entityType === "leave_request" ? leaveOf(row, names, timeZone) : null;
  const ownerLeave = leave ? `${leave.owner}\u2019s ${leave.what}` : "a leave request";
  switch (row.action) {
    case "employee.create":
      return `${who} added ${about}`;
    case "employee.edit": {
      // A change of manager alone (Move all, its Undo) says where the person went (006 T200).
      const keys = Object.keys(row.after ?? {});
      if (keys.length === 1 && keys[0] === "manager_id") {
        const to = row.after?.manager_id;
        if (to === null) return `${who} left ${about} with no manager`;
        const manager = typeof to === "string" ? find(names.employees, to) : undefined;
        if (manager) return `${who} moved ${about} to ${manager}\u2019s team`;
      }
      return `${who} edited ${about}\u2019s details`;
    }
    case "employee.exit": {
      // "Priya Nair exited Rahul Verma (Resigned), last day Fri 4 Dec" (006 Story 11 check 36). An
      // exit saved before the reason was asked has no reason; one with no date keeps the old words.
      const lastDay = row.after?.exit_date;
      if (typeof lastDay !== "string") return `${who} recorded ${about}\u2019s exit`;
      const reason = row.after?.exit_reason;
      const why = typeof reason === "string" ? ` (${find<string>(EXIT_REASON_LABELS, reason) ?? reason})` : "";
      const today = todayInZone(timeZone, new Date());
      return `${who} exited ${about}${why}, last day ${formatShortDate(lastDay, today)}`;
    }
    case "employee.edit_own_contact":
      return `${who} changed their contact details`;
    case "leave.apply":
      // Their own leave reads "Aditi Kumar applied for leave on Mon 21 \u2013 Wed 23 Dec", not "\u2026for Aditi Kumar's leave".
      return leave && leave.ownerId === row.actorId ? `${who} applied for ${leave.what}` : `${who} applied for ${ownerLeave}`;
    case "leave.approve":
      return `${who} approved ${ownerLeave}`;
    case "leave.reject":
      return `${who} rejected ${ownerLeave}`;
    case "leave.cancel":
      // Their own reads "Rohan Shah cancelled their leave on …" (006 Story 12 check 32).
      return leave && leave.ownerId === row.actorId ? `${who} cancelled their ${leave.what}` : `${who} cancelled ${ownerLeave}`;
    case "leave.undo_approve":
      return `${who} reopened ${ownerLeave} for a decision`;
    case "leave.end_early": {
      const range = leave ? leave.what.replace(/^(leave|half day) on /, "") : "";
      return leave ? `${who} ended ${leave.owner}\u2019s leave early (${range})` : `${who} ended a leave early`;
    }
    case "leave.record":
      return leave ? `${who} recorded ${leave.what.startsWith("half day") ? "a half day" : "leave"} for ${leave.owner} ${leave.what.replace(/^(leave|half day) /, "")}` : `${who} recorded leave for someone`;
    case "leave_type.create":
      return `${who} added the leave type ${about}`;
    case "leave_type.edit":
      return `${who} edited the leave type ${about}`;
    case "leave_allocation.set":
      return `${who} set days for everyone: ${about}`;
    case "holiday.create":
      return `${who} added the holiday ${about}`;
    case "holiday.edit":
      return `${who} changed the holiday ${about}`;
    case "holiday.delete":
      return `${who} removed the holiday ${about}`;
    case "onboarding.complete_task":
    case "onboarding.undo_task":
    case "onboarding.reopen_task":
    case "onboarding.undo_reopen": {
      const task = find(names.tasks, row.entityId);
      const owner = task && find(names.employees, task.employeeId);
      if (!task || !owner) return `${who}: ${what}`;
      // Their own task, by id: two people may share a name (code review, 5 Dec 2026).
      const isOwn = task.employeeId === row.actorId;
      const quoted = `\u201c${task.title}\u201d`;
      // An Undo of a tick opens the task again, so it reads as a reopen; an Undo of a reopen marks it
      // done (owner audit, 6 Dec 2026: "undid" and "done again" read oddly).
      if (row.action === "onboarding.undo_reopen") return `${who} marked ${quoted} as done${isOwn ? "" : ` for ${owner}`}`;
      const verb = row.action === "onboarding.complete_task" ? "completed" : "reopened";
      // A new hire's own task reads without "for" their own name (006 Story 12 check 32).
      if (isOwn) return `${who} ${verb} ${quoted}`;
      return `${who} ${verb} ${quoted} for ${owner}`;
    }
    // Anyone on the sign-in page may reset, so the row names no one (006 Story 12 check 20).
    case "demo.reset":
      return "The demo data was reset";
    default:
      return `${who}: ${what}`;
  }
}

/** A leave request's own facts, which its sentence already gives ("Sara Khan's leave on Tue 8 – Wed 9 Dec"). */
const LEAVE_SENTENCE_KEYS = new Set(["employee_id", "start_date", "end_date", "half_day"]);
/** Actions whose verb already says the request's new status ("approved", "applied for"). */
const STATUS_IN_VERB = new Set(["leave.apply", "leave.record", "leave.approve", "leave.reject", "leave.cancel", "leave.undo_approve"]);

/**
 * The lines of Show details: the facts the sentence doesn't already say. "About" goes when the
 * sentence names the record; a leave request's person and dates go unless they changed; a status the
 * verb says goes; an empty value goes, and an empty value before a first one shows only the new one;
 * a single value the sentence quotes (a name) goes.
 */
function detailLines(row: LogRow, sentence: string, fallback: boolean, about: string, changes: ReturnType<typeof changeLines>): Described["details"] {
  const lines: Described["details"] = fallback ? [{ label: ACTIVITY_TEXT.aboutDetail, before: null, after: about }] : [];
  changes.forEach(({ key, line }) => {
    const changed = line.before !== null && line.after !== null;
    if (row.entityType === "leave_request" && !changed && LEAVE_SENTENCE_KEYS.has(key)) return;
    if (key === "status" && STATUS_IN_VERB.has(row.action)) return;
    const was = line.before === VALUE_TEXT.empty ? null : line.before;
    const is = line.after === VALUE_TEXT.empty ? null : line.after;
    if (was === null && is === null) return;
    const single = was === null || is === null ? (is ?? was) : null;
    if (!fallback && single !== null && sentence.includes(single)) return;
    lines.push({ label: line.label, before: was, after: is });
  });
  return lines;
}

export function describeEntry(row: LogRow, names: LogNames, timeZone: string): Described {
  // A reset names no person: its stored actor is only a placeholder (006 Story 12 check 20).
  const who = row.action === "demo.reset" ? "" : (find(names.employees, row.actorId) ?? VALUE_TEXT.unknownPerson);
  const what = logKindLabel(row.action);
  const about = aboutText(row, names, timeZone);
  const sentence = sentenceText(row, names, timeZone, who, what, about);
  const changes = changeLines(row, names, timeZone);
  return {
    id: row.id,
    when: formatDateTime(row.createdAt, timeZone),
    whenIso: row.createdAt,
    who,
    what,
    sentence,
    about,
    changes: changes.map(({ line }) => line),
    details: detailLines(row, sentence, sentence === `${who}: ${what}`, about, changes),
  };
}
