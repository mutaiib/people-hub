// Turns one activity log row into words (contracts/changes.md section 4; contracts/routes.md,
// "About", "Field labels" and "Values"; spec FR-038, FR-039; DA-2). Pure.

import { ABOUT_TEXT, HIDDEN_KEYS, VALUE_TEXT, fieldLabel, logKindLabel, previousText } from "@/components/activity/text";
import { formatDateTime } from "@/components/ui/format";
import { REQUEST_STATUS_LABELS } from "@/components/leave/text";
import { formatDate, formatRequestDates } from "@/components/ui/format";
import { ROLE_LABELS, STATUS_LABELS } from "@/components/people/text";
import type { LogNames, LogRow } from "@/lib/domain/activity";

export type Described = {
  id: string;
  when: string;
  /** The moment as an ISO timestamp, for a relative time with the full date on hover. */
  whenIso: string;
  who: string;
  what: string;
  about: string;
  changes: { label: string; before: string | null; after: string | null }[];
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
  if (key === "employee_status" || (key === "status" && row.entityType === "employee")) {
    return find<string>(STATUS_LABELS, text) ?? text;
  }
  if (key === "status" && row.entityType === "leave_request") return find<string>(REQUEST_STATUS_LABELS, text) ?? text;
  if (DATE_KEYS.has(key)) return formatDate(text);
  if (MOMENT_KEYS.has(key)) return Number.isNaN(Date.parse(text)) ? text : formatDateTime(text, timeZone);
  if (typeof value === "boolean" && Object.hasOwn(YES_NO, key)) return YES_NO[key][value ? 0 : 1];
  if (key === "previous" && typeof value === "object") return previousText(value as Record<string, unknown>);
  return text;
}

/** Who or what the entry is about, by name. */
function aboutText(row: LogRow, names: LogNames): string {
  switch (row.entityType) {
    case "employee":
      return find(names.employees, row.entityId) ?? VALUE_TEXT.unknownPerson;
    case "leave_request": {
      const request = find(names.requests, row.entityId);
      const fullName = request && find(names.employees, request.employeeId);
      return request && fullName
        ? ABOUT_TEXT.leaveOf(fullName, formatRequestDates(request.startDate, request.endDate, request.halfDay))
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
function changeLines(row: LogRow, names: LogNames, timeZone: string): Described["changes"] {
  const before = row.before ?? {};
  const after = row.after ?? {};
  const keys = new Set([...Object.keys(after), ...Object.keys(before)]);

  return [...keys]
    .filter((key) => !HIDDEN_KEYS.has(key))
    .map((key) => {
      const was = Object.hasOwn(before, key) ? valueText(key, before[key], row, names, timeZone) : null;
      const is = Object.hasOwn(after, key) ? valueText(key, after[key], row, names, timeZone) : null;
      const same = was !== null && is !== null && JSON.stringify(before[key]) === JSON.stringify(after[key]);
      return { label: fieldLabel(key), before: same ? null : was, after: is };
    });
}

export function describeEntry(row: LogRow, names: LogNames, timeZone: string): Described {
  return {
    id: row.id,
    when: formatDateTime(row.createdAt, timeZone),
    whenIso: row.createdAt,
    who: find(names.employees, row.actorId) ?? VALUE_TEXT.unknownPerson,
    what: logKindLabel(row.action),
    about: aboutText(row, names),
    changes: changeLines(row, names, timeZone),
  };
}
