// Builds the sample company (data-model.md, "Sample data"). Pure: no database, no clock, no
// unseeded randomness. The same size and day always give the same data, ids included.
// Everyone here is made up.

import { createHash } from "node:crypto";
import type { ExitReason } from "@/lib/domain/exit-input";
import { weekOf } from "@/lib/domain/home";
import { daysGiven } from "@/lib/domain/leave-balance";
import { countWorkingDays } from "@/lib/domain/leave-days";
import { HOLIDAYS_2026, HOLIDAYS_2027 } from "@/lib/seed/holidays";
import type { EmployeeStatus, LeaveRequestStatus, OnboardingOwner, Role } from "@/lib/types";

export type DepartmentRow = { id: string; name: string };

export type EmployeeRow = {
  id: string;
  full_name: string;
  work_email: string;
  job_title: string;
  department_id: string;
  manager_id: string | null;
  role: Role;
  status: EmployeeStatus;
  join_date: string;
  exit_date: string | null;
  exit_reason: ExitReason | null;
  exit_note: string | null;
  phone: string | null;
  emergency_contact: string | null;
  demo_login_order: number | null;
  demo_login_note: string | null;
};

export type LeaveTypeRow = {
  id: string;
  code: string;
  name: string;
  days_per_year: number | null;
  is_paid: boolean;
  is_active: boolean;
  sort_order: number;
};

export type LeaveAllocationRow = {
  id: string;
  employee_id: string;
  leave_type_id: string;
  year: number;
  days: number;
};

export type LeaveRequestRow = {
  id: string;
  employee_id: string;
  leave_type_id: string;
  start_date: string;
  end_date: string;
  half_day: boolean;
  reason: string | null;
  status: LeaveRequestStatus;
  decided_by: string | null;
  decided_at: string | null;
  decision_comment: string | null;
  created_at: string;
};

export type HolidayRow = { id: string; holiday_date: string; name: string };

export type OnboardingTaskRow = {
  id: string;
  employee_id: string | null;
  title: string;
  owner: OnboardingOwner;
  sort_order: number;
  due_offset_days: number | null;
  due_date: string | null;
  done_by: string | null;
  done_at: string | null;
};

/** A log row as the app writes it; the id comes from the database. */
export type ActivityLogRow = {
  actor_id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  /** An ISO moment with the India offset, always before the sample's "today". */
  created_at: string;
};

export type PolicyDocumentRow = { id: string; title: string; body: string };

/** One array per table, shaped like the table columns. */
export type Company = {
  departments: DepartmentRow[];
  employees: EmployeeRow[];
  leave_types: LeaveTypeRow[];
  leave_allocations: LeaveAllocationRow[];
  leave_requests: LeaveRequestRow[];
  holidays: HolidayRow[];
  onboarding_tasks: OnboardingTaskRow[];
  activity_log: ActivityLogRow[];
  policy_documents: PolicyDocumentRow[];
};

/** The nine tables, in the order the seed loads them. */
export const TABLES = [
  "departments",
  "employees",
  "leave_types",
  "leave_allocations",
  "leave_requests",
  "holidays",
  "onboarding_tasks",
  "activity_log",
  "policy_documents",
] as const satisfies readonly (keyof Company)[];

/** How many people `npm run db:seed` makes by default, and Reset demo data always makes. */
export const SEED_SIZE = 150;

/** The time zone whose date is "today" for the sample data. */
export const SEED_TIME_ZONE = "Asia/Kolkata";

const RANDOM_SEED = 20261203;

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An id worked out from a stable key, in UUID form. */
function idFor(key: string): string {
  const hex = createHash("sha256").update(`peoplehub:${key}`).digest("hex");
  const variant = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function addDays(date: string, days: number): string {
  const moment = new Date(`${date}T00:00:00Z`);
  moment.setUTCDate(moment.getUTCDate() + days);
  return moment.toISOString().slice(0, 10);
}

/** A moment during the working day in India. */
function momentOn(date: string, hour: number): string {
  return `${date}T${String(hour).padStart(2, "0")}:00:00+05:30`;
}

const HOLIDAY_DATES = new Set([...HOLIDAYS_2026, ...HOLIDAYS_2027].map((h) => h.holiday_date));

/**
 * A demo date moved off a weekend or company holiday (owner audit, 6 Dec 2026; 006 Story 12 check
 * 31): from `today` on, to the next working day; before it, back to the working day before, so a
 * past join, exit or due date never turns into a coming one.
 */
export function onWorkingDay(date: string, today: string): string {
  const step = date < today ? -1 : 1;
  let day = date;
  while (!isWorkingDay(day)) day = addDays(day, step);
  return day;
}

function isWorkingDay(date: string): boolean {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return weekday !== 0 && weekday !== 6 && !HOLIDAY_DATES.has(date);
}

const DEPARTMENTS = ["Engineering", "Product", "Sales", "Finance", "People", "Operations"] as const;
type Department = (typeof DEPARTMENTS)[number];

/** Departments whose teams report to a department head. People reports to Priya. */
const TEAM_DEPARTMENTS: Department[] = ["Engineering", "Product", "Sales", "Finance", "Operations"];

const JOB_TITLES: Record<Department, string[]> = {
  Engineering: ["Software Engineer", "Senior Software Engineer", "Test Engineer"],
  Product: ["Product Designer", "Product Analyst", "Product Owner"],
  Sales: ["Sales Executive", "Account Manager", "Sales Analyst"],
  Finance: ["Accountant", "Financial Analyst", "Accounts Executive"],
  People: ["HR Executive", "Recruiter"],
  Operations: ["Operations Executive", "Office Coordinator", "Support Specialist"],
};

const FIRST_NAMES = [
  "Aarav", "Aditi", "Amar", "Ananya", "Anil", "Asha", "Bhavna", "Chetan", "Deepa", "Dev",
  "Divya", "Farhan", "Gaurav", "Geeta", "Harish", "Isha", "Jatin", "Jyoti", "Karan", "Kavya",
  "Lakshmi", "Manish", "Maya", "Mohan", "Neha", "Nikhil", "Pooja", "Pranav", "Radha", "Rahul",
  "Ravi", "Rekha", "Rohan", "Sameer", "Sanjay", "Shreya", "Sneha", "Sunil", "Tara", "Tarun",
  "Uma", "Varun", "Vidya", "Vivek", "Yash", "Zoya",
];

const LAST_NAMES = [
  "Agarwal", "Bhat", "Bose", "Chopra", "Dutta", "Fernandes", "Gandhi", "Ghosh", "Gupta", "Jain",
  "Joshi", "Kapoor", "Kulkarni", "Kumar", "Malhotra", "Menon", "Mishra", "Mukherjee", "Naidu",
  "Pandey", "Patel", "Pillai", "Rai", "Reddy", "Saxena", "Sen", "Shah", "Sharma", "Singh",
  "Sinha", "Thomas", "Trivedi", "Verma", "Yadav",
];

const LEAVE_TYPES = [
  { code: "annual", name: "Annual", days_per_year: 18, is_paid: true },
  { code: "sick", name: "Sick", days_per_year: 10, is_paid: true },
  { code: "casual", name: "Casual", days_per_year: 6, is_paid: true },
  { code: "unpaid", name: "Unpaid", days_per_year: null, is_paid: false },
];

/** The new hire's own task to add their contact details. */
const CONTACT_TASK_TITLE = "Add your phone number and emergency contact";

const TEMPLATE_TASKS: { title: string; owner: OnboardingOwner; due_offset_days: number }[] = [
  { title: "Collect signed offer letter and joining forms", owner: "hr", due_offset_days: 0 },
  { title: "Create work email and accounts", owner: "it", due_offset_days: 0 },
  { title: "Hand over laptop and access card", owner: "it", due_offset_days: 1 },
  { title: "Welcome meeting and team introductions", owner: "manager", due_offset_days: 1 },
  { title: "Read the leave policy", owner: "new_hire", due_offset_days: 3 },
  { title: CONTACT_TASK_TITLE, owner: "new_hire", due_offset_days: 3 },
  { title: "Agree goals for the first 90 days", owner: "manager", due_offset_days: 14 },
  { title: "First month check-in with HR", owner: "hr", due_offset_days: 30 },
];

/** Who the sample emergency contacts are. */
const RELATIONS = ["spouse", "parent", "sibling"] as const;

/** A made-up Indian mobile number for row `i` (`which` 0: the person's own, 1: their emergency contact's). */
function samplePhone(i: number, which: 0 | 1): string {
  const digits = String((73_000_000 + i * 104_729 + which * 31_337_011) % 100_000_000).padStart(8, "0");
  return `+91 9${8 - which}${digits.slice(0, 3)} ${digits.slice(3)}`;
}

/**
 * The onboarding people, Kabir first: days from today to their join date, and which checklist tasks
 * are done (006 Story 11 check 20). Kabir is part done with one task late; then nearly done (all but
 * the last, nothing late); halfway; just joined; and one who joins next week, with nothing done.
 */
const ONBOARDING_PLANS: { joinOffset: number; done: (index: number, due: string, today: string) => boolean }[] = [
  { joinOffset: -10, done: (i, due, today) => due < today && i !== 5 },
  { joinOffset: -6, done: (i) => i !== 7 },
  { joinOffset: -2, done: (_i, due, today) => due < today },
  { joinOffset: -1, done: (_i, due, today) => due < today },
  { joinOffset: 5, done: () => false },
];

/** Days from today to the join date of the new hire who has just finished their checklist. */
const FINISHED_JOIN_OFFSET = -24;
const EXIT_OFFSETS = [-150, -90, -30];
/**
 * Why each of the three leavers left, and HR's note on some (006 Story 11 check 36): a mix, so no
 * exit reads empty. "Other" always has a note.
 */
const EXITS: { reason: ExitReason; note: string | null }[] = [
  { reason: "resigned", note: "Took a bigger role at another company. Handover done." },
  { reason: "contract_ended", note: null },
  { reason: "other", note: "Moved abroad with family." },
];

export const POLICY_BODY = [
  "Leave is granted on 1 January each year. Days you do not use do not carry over.",
  "",
  "Each year you get 18 days of annual leave, 10 days of sick leave and 6 days of casual leave. Unpaid leave has no yearly limit and needs approval.",
  "",
  "Ask for leave before you take it. If you are sick, ask as soon as you can.",
  "",
  "Your manager approves your leave. If you have no manager, HR approves it. No one approves their own leave.",
  "",
  "Weekends and public holidays are not counted as leave. You can take half a day.",
].join("\n");

type NewPerson = {
  key: string;
  name: string;
  department: Department;
  job_title: string;
  manager_id: string | null;
  role: Role;
  demo?: { order: number; note: string };
};

export function generateCompany({ size, today }: { size: number; today: string }): Company {
  const random = mulberry32(RANDOM_SEED);
  const between = (low: number, high: number) => low + Math.floor(random() * (high - low + 1));

  const departments = DEPARTMENTS.map((name) => ({ id: idFor(`department:${name}`), name }));
  const departmentId = (name: Department) => idFor(`department:${name}`);

  // Made-up names, shuffled once.
  const names = FIRST_NAMES.flatMap((first) => LAST_NAMES.map((last) => `${first} ${last}`));
  for (let i = names.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [names[i], names[j]] = [names[j], names[i]];
  }
  let nextName = 0;

  const employees: EmployeeRow[] = [];

  function add(person: NewPerson): EmployeeRow {
    const row: EmployeeRow = {
      id: idFor(`employee:${person.key}`),
      full_name: person.name,
      work_email: `${person.name.toLowerCase().replace(/ /g, ".")}@peoplehub.example`,
      job_title: person.job_title,
      department_id: departmentId(person.department),
      manager_id: person.manager_id,
      role: person.role,
      status: "active",
      join_date: onWorkingDay(addDays(today, -between(150, 2000)), today),
      exit_date: null,
      exit_reason: null,
      exit_note: null,
      phone: null,
      emergency_contact: null,
      demo_login_order: person.demo?.order ?? null,
      demo_login_note: person.demo?.note ?? null,
    };
    employees.push(row);
    return row;
  }

  function addMember(department: Department, managerId: string, role: Role = "employee", title?: string) {
    const titles = JOB_TITLES[department];
    const name = names[nextName++];
    return add({
      key: `member:${nextName}`,
      name,
      department,
      job_title: title ?? titles[between(0, titles.length - 1)],
      manager_id: managerId,
      role,
    });
  }

  // The six sign-in users and the second HR admin.
  const vikram = add({
    key: "vikram-rao", name: "Vikram Rao", department: "Operations", job_title: "Managing Director",
    manager_id: null, role: "manager", demo: { order: 4, note: "Manager with no manager" },
  });
  const priya = add({
    key: "priya-nair", name: "Priya Nair", department: "People", job_title: "Head of People",
    manager_id: vikram.id, role: "hr_admin", demo: { order: 1, note: "HR Admin" },
  });
  const arjun = add({
    key: "arjun-mehta", name: "Arjun Mehta", department: "Engineering", job_title: "Engineering Manager",
    manager_id: vikram.id, role: "manager", demo: { order: 2, note: "Manager of a team of 8" },
  });
  const meera = add({
    key: "meera-iyer", name: "Meera Iyer", department: "Sales", job_title: "Sales Manager",
    manager_id: vikram.id, role: "manager", demo: { order: 6, note: "Manager with 12 direct reports" },
  });
  const sara = add({
    key: "sara-khan", name: "Sara Khan", department: "Engineering", job_title: "Software Engineer",
    manager_id: arjun.id, role: "employee", demo: { order: 3, note: "Employee on Arjun's team" },
  });
  const kabir = add({
    key: "kabir-das", name: "Kabir Das", department: "Engineering", job_title: "Software Engineer",
    manager_id: arjun.id, role: "employee", demo: { order: 5, note: "New hire, still onboarding" },
  });
  const secondHr = addMember("People", priya.id, "hr_admin", "HR Manager");

  const arjunTeam = Array.from({ length: 6 }, () => addMember("Engineering", arjun.id));
  const meeraTeam = Array.from({ length: 12 }, () => addMember("Sales", meera.id));
  const peopleTeam = Array.from({ length: 4 }, () => addMember("People", priya.id));

  // Everyone else: department heads under Vikram, team leads under them, then the teams.
  const heads = TEAM_DEPARTMENTS.map((department) =>
    addMember(department, vikram.id, "manager", `Head of ${department}`),
  );
  const remaining = size - employees.length;
  const leadCount = Math.ceil(remaining / 10);
  const leads = Array.from({ length: leadCount }, (_, i) => {
    const d = i % TEAM_DEPARTMENTS.length;
    return {
      department: TEAM_DEPARTMENTS[d],
      row: addMember(TEAM_DEPARTMENTS[d], heads[d].id, "manager", `${TEAM_DEPARTMENTS[d]} Team Lead`),
    };
  });
  const teamMembers = Array.from({ length: remaining - leadCount }, (_, i) => {
    const lead = leads[i % leads.length];
    return addMember(lead.department, lead.row.id);
  });

  // Onboarding and Exited people. None of them has reports.
  const onboarding = [kabir, ...teamMembers.slice(-4)];
  onboarding.forEach((hire, i) => {
    hire.status = "onboarding";
    hire.join_date = onWorkingDay(addDays(today, ONBOARDING_PLANS[i].joinOffset), today);
  });
  // A new hire who finished their checklist last week, and so became Active.
  const finished = teamMembers.at(-8)!;
  finished.join_date = onWorkingDay(addDays(today, FINISHED_JOIN_OFFSET), today);
  teamMembers.slice(-7, -4).forEach((leaver, i) => {
    leaver.status = "exited";
    leaver.exit_date = onWorkingDay(addDays(today, EXIT_OFFSETS[i]), today);
    leaver.exit_reason = EXITS[i].reason;
    leaver.exit_note = EXITS[i].note;
    leaver.join_date = onWorkingDay(addDays(leaver.exit_date, -between(200, 1500)), today);
  });

  const leaveTypes: LeaveTypeRow[] = LEAVE_TYPES.map((type, i) => ({
    id: idFor(`leave_type:${type.code}`),
    ...type,
    is_active: true,
    sort_order: i + 1,
  }));

  const allocations: LeaveAllocationRow[] = [];
  for (const year of [2026, 2027]) {
    for (const employee of employees) {
      if (year === 2027 && employee.status === "exited") continue;
      for (const type of leaveTypes) {
        if (type.days_per_year === null) continue;
        allocations.push({
          id: idFor(`leave_allocation:${employee.id}:${type.id}:${year}`),
          employee_id: employee.id,
          leave_type_id: type.id,
          year,
          days: type.days_per_year,
        });
      }
    }
  }

  const leaveRequests = planLeave({
    today,
    allocations,
    leaveTypes,
    employees,
    people: { priya, arjun, meera, vikram, sara, kabir, secondHr },
    teams: { arjunTeam, meeraTeam, peopleTeam, heads, teamMembers: teamMembers.slice(0, -8) },
  });

  const holidays: HolidayRow[] = [...HOLIDAYS_2026, ...HOLIDAYS_2027].map((holiday) => ({
    id: idFor(`holiday:${holiday.holiday_date}`),
    ...holiday,
  }));

  const templateRows: OnboardingTaskRow[] = TEMPLATE_TASKS.map((task, i) => ({
    id: idFor(`onboarding_template:${i}`),
    employee_id: null,
    title: task.title,
    owner: task.owner,
    sort_order: i + 1,
    due_offset_days: task.due_offset_days,
    due_date: null,
    done_by: null,
    done_at: null,
  }));

  // Each new hire gets a copy, done as far as their stage says (ONBOARDING_PLANS). A task done
  // ahead of its due date was done yesterday. The one who finished has every task done.
  const yesterday = addDays(today, -1);
  const doerOf = (hire: EmployeeRow, owner: OnboardingOwner) =>
    ({ hr: priya.id, it: secondHr.id, manager: hire.manager_id!, new_hire: hire.id })[owner];
  const checklistFor = (hire: EmployeeRow, isDone: (index: number, due: string) => boolean) =>
    TEMPLATE_TASKS.map((task, i): OnboardingTaskRow => {
      const due = onWorkingDay(addDays(hire.join_date, task.due_offset_days), today);
      const done = isDone(i, due);
      // Done on its due date, or yesterday when that is later than yesterday; the last task of the
      // one who finished was done two days ago, so the log shows it in the last week.
      const doneOn = hire === finished && i === TEMPLATE_TASKS.length - 1 ? addDays(today, -2) : due < yesterday ? due : yesterday;
      return {
        id: idFor(`onboarding_task:${hire.id}:${i}`),
        employee_id: hire.id,
        title: task.title,
        owner: task.owner,
        sort_order: i + 1,
        due_offset_days: null,
        due_date: due,
        done_by: done ? doerOf(hire, task.owner) : null,
        done_at: done ? momentOn(doneOn, 15) : null,
      };
    });
  const checklistRows: OnboardingTaskRow[] = [
    ...onboarding.flatMap((hire, n) => checklistFor(hire, (i, due) => ONBOARDING_PLANS[n].done(i, due, today))),
    ...checklistFor(finished, () => true),
  ];

  // Phone and emergency contact on every record, so no profile reads "Not added" (006 Story 12
  // check 31). A new hire whose own task to add them is still open (Kabir) has none yet. Made from
  // the row's place, not the random stream, so the rest of the sample data stays as it was.
  const contactOpen = new Set(
    checklistRows.filter((task) => task.owner === "new_hire" && task.title === CONTACT_TASK_TITLE && task.done_by === null).map((task) => task.employee_id),
  );
  employees.forEach((employee, i) => {
    if (contactOpen.has(employee.id)) return;
    employee.phone = samplePhone(i, 0);
    const surname = employee.full_name.split(" ").at(-1);
    employee.emergency_contact = `${FIRST_NAMES[(i * 7 + 3) % FIRST_NAMES.length]} ${surname} (${RELATIONS[i % RELATIONS.length]}), ${samplePhone(i, 1)}`;
  });

  const activityLog = logHistory({
    today,
    hrId: priya.id,
    employees,
    leaveRequests,
    checklistRows,
    added: [...onboarding, finished],
    finished,
    holidays,
    edited: [arjunTeam[1], meeraTeam[6]],
  });

  return {
    departments,
    employees,
    leave_types: leaveTypes,
    leave_allocations: allocations,
    leave_requests: leaveRequests,
    holidays,
    onboarding_tasks: [...templateRows, ...checklistRows],
    activity_log: activityLog,
    policy_documents: [
      { id: idFor("policy_document:leave"), title: "Leave policy", body: POLICY_BODY },
    ],
  };
}

/** The years the sample has allowances and holidays for. Leave outside them is not made. */
const SAMPLE_YEARS = new Set([2026, 2027]);

/** How many people are off on the busy day: more than a day on a strip or in the month can show. */
const BUSY_DAY_PEOPLE = 9;

function nextWorkingDay(date: string): string {
  let day = date;
  while (!isWorkingDay(day)) day = addDays(day, 1);
  return day;
}

type LeavePlan = {
  person: EmployeeRow;
  status: LeaveRequestStatus;
  code: string;
  /** The first day asked for; moved on to the next working day. */
  from: string;
  /** Working days, stopping at a weekend, a holiday or the year's end. */
  length: number;
  reason: string;
  halfDay?: boolean;
  /** Keep this exact day: never move the request to fit around another. */
  fixed?: boolean;
};

const REASONS: Record<LeaveRequestStatus, string[]> = {
  approved: ["Family visit", "Short break", "Visit home", "Holiday", "Family function", "Wedding in the family"],
  pending: ["Personal work", "Rest", "Trip with friends", "Medical appointment", "Extended travel"],
  rejected: ["Trip with friends", "Short trip"],
  cancelled: ["Holiday plans", "Trip postponed", "Moving house"],
};

/**
 * The sample leave, relative to `today` (006 Story 11 check 20): a busy day this week and one this
 * month with many people off, Arjun's team most of all; requests waiting for every approver on the
 * sign-in list, HR's own team and the person with no manager among them; and each sample person's
 * own leave, coming, waiting and past. Every request keeps the domain rules: it starts on a working
 * day on or after the person joined, stays inside one year, overlaps none of the same person's
 * waiting or approved leave, and fits the days given (cut for a late joiner); a paid request that
 * would not fit is made Unpaid. Pure: the same inputs give the same requests.
 */
function planLeave({
  today,
  allocations,
  leaveTypes,
  employees,
  people,
  teams,
}: {
  today: string;
  allocations: LeaveAllocationRow[];
  leaveTypes: LeaveTypeRow[];
  employees: EmployeeRow[];
  people: Record<"priya" | "arjun" | "meera" | "vikram" | "sara" | "kabir" | "secondHr", EmployeeRow>;
  teams: Record<"arjunTeam" | "meeraTeam" | "peopleTeam" | "heads" | "teamMembers", EmployeeRow[]>;
}): LeaveRequestRow[] {
  const { priya, arjun, meera, vikram, sara, kabir, secondHr } = people;
  const { arjunTeam, meeraTeam, peopleTeam, heads, teamMembers } = teams;
  const typeByCode = new Map(leaveTypes.map((type) => [type.code, type]));
  const allocationOf = new Map(allocations.map((a) => [`${a.employee_id}|${a.leave_type_id}|${a.year}`, a]));
  const byId = new Map(employees.map((e) => [e.id, e]));
  const booked = new Map<string, { start: string; end: string }[]>();
  const used = new Map<string, number>();
  const requests: LeaveRequestRow[] = [];

  /** The days of a request from `from`: at most `length` working days, inside one year. */
  function span(from: string, length: number, halfDay: boolean): { start: string; end: string } {
    const start = nextWorkingDay(from);
    let end = start;
    for (let n = 1; n < (halfDay ? 1 : length); n++) {
      const next = addDays(end, 1);
      if (!isWorkingDay(next) || next.slice(0, 4) !== start.slice(0, 4)) break;
      end = next;
    }
    return { start, end };
  }

  function clashes(employeeId: string, start: string, end: string): boolean {
    return (booked.get(employeeId) ?? []).some((b) => b.start <= end && start <= b.end);
  }

  function add(plan: LeavePlan): void {
    const { person, status, halfDay = false } = plan;
    const live = status === "approved" || status === "pending";
    let { start, end } = span(plan.from < person.join_date ? person.join_date : plan.from, plan.length, halfDay);
    // Moved a week on at a time until it fits around the person's other leave.
    for (let tries = 0; live && clashes(person.id, start, end); tries++) {
      if (plan.fixed || tries === 8) return;
      ({ start, end } = span(addDays(start, 7), plan.length, halfDay));
    }
    const year = Number(start.slice(0, 4));
    if (!SAMPLE_YEARS.has(year)) return;

    // A paid type with too few days left becomes Unpaid, which has no yearly limit.
    let type = typeByCode.get(plan.code)!;
    const days = countWorkingDays(start, end, halfDay, HOLIDAY_DATES);
    if (days === 0) return;
    if (live && type.days_per_year !== null) {
      const key = `${person.id}|${type.id}|${year}`;
      const own = allocationOf.get(key);
      const allocation = own ? { leaveTypeId: own.leave_type_id, year: own.year, days: own.days } : null;
      const given = daysGiven(allocation, type.days_per_year, person.join_date, year).days ?? Infinity;
      if ((used.get(key) ?? 0) + days > given) type = typeByCode.get("unpaid")!;
      else used.set(key, (used.get(key) ?? 0) + days);
    }
    if (live) booked.set(person.id, [...(booked.get(person.id) ?? []), { start, end }]);

    // Asked two weeks ahead, but never later than three days ago, nor before joining.
    const twoWeeksAhead = addDays(start, -14);
    const latest = addDays(today, -3);
    let created = twoWeeksAhead < latest ? twoWeeksAhead : latest;
    if (created < person.join_date) created = person.join_date;
    const decided = status === "approved" || status === "rejected";
    // The manager decides; with no manager, HR does (never the person themselves).
    const decider = person.manager_id ?? priya.id;

    requests.push({
      id: idFor(`leave_request:${requests.length}`),
      employee_id: person.id,
      leave_type_id: type.id,
      start_date: start,
      end_date: end,
      half_day: halfDay,
      reason: plan.reason,
      status,
      decided_by: decided ? decider : null,
      decided_at: decided ? momentOn(addDays(created, 1), 11) : null,
      decision_comment:
        status === "rejected" ? "The team is short on those days. Please pick other dates." : null,
      created_at: momentOn(created, 10),
    });
  }

  const at = (offset: number) => addDays(today, offset);
  const plan = (person: EmployeeRow, status: LeaveRequestStatus, code: string, offset: number, length: number, halfDay = false) =>
    add({ person, status, code, from: at(offset), length, halfDay, reason: REASONS[status][requests.length % REASONS[status].length] });

  // 1. The busy day this week: a working day of this week, today or later and in this month when
  // there is one. Five of Arjun's team, three of Meera's and a department head are off.
  const week = weekOf(today);
  const workDays = Array.from({ length: 5 }, (_, i) => addDays(week.start, i)).filter((d) => isWorkingDay(d));
  const month = today.slice(0, 7);
  const busy =
    workDays.find((d) => d >= today && d.slice(0, 7) === month) ?? workDays.find((d) => d >= today) ?? workDays.at(-1);
  const busyGroup = [...arjunTeam.slice(0, 5), ...meeraTeam.slice(0, 3), heads[0]];
  const busyOn = (day: string) =>
    busyGroup.slice(0, BUSY_DAY_PEOPLE).forEach((person, i) =>
      add({
        person,
        status: "approved",
        code: i % 3 === 2 ? "casual" : "annual",
        from: day,
        length: [1, 2, 3, 1, 2][i % 5],
        halfDay: i === 3,
        reason: REASONS.approved[i % REASONS.approved.length],
        fixed: true,
      }),
    );
  if (busy) busyOn(busy);

  // 2. A busy day this month too, when this week's is in another month: a working day of this month
  // outside this week, from today on if there is one.
  if (!busy || busy.slice(0, 7) !== month) {
    const monthDays: string[] = [];
    for (let d = `${month}-01`; d.slice(0, 7) === month; d = addDays(d, 1)) {
      if (isWorkingDay(d) && (d < week.start || d > week.end)) monthDays.push(d);
    }
    const day = monthDays.find((d) => d >= today) ?? monthDays.at(-1);
    if (day) busyOn(day);
  }

  // 2b. Who's off on Home looks two weeks ahead. When this week's working days are all past (a
  // weekend, or a holiday Friday), the next working day is busy too, so a manager's Who's off is never
  // empty (owner: no empty demo states, 5 Dec 2026).
  if (busy && busy < today) {
    let next = today;
    while (!isWorkingDay(next)) next = addDays(next, 1);
    busyOn(next);
  }

  // 3. Each sample person on the sign-in list: past, coming and waiting leave of their own.
  plan(sara, "approved", "sick", -20, 2);
  plan(sara, "approved", "annual", 14, 3);
  plan(sara, "pending", "annual", 25, 2);
  plan(sara, "rejected", "casual", 12, 1);
  plan(sara, "cancelled", "annual", 35, 2);
  plan(priya, "approved", "annual", -40, 2);
  plan(priya, "approved", "annual", 28, 2);
  plan(priya, "pending", "casual", 22, 1);
  plan(arjun, "approved", "annual", -25, 2);
  plan(arjun, "approved", "casual", 10, 1);
  plan(arjun, "pending", "annual", 18, 2);
  plan(meera, "approved", "annual", -33, 3);
  plan(meera, "approved", "annual", 21, 2);
  plan(meera, "pending", "annual", 30, 2);
  plan(vikram, "approved", "annual", -50, 3);
  plan(vikram, "approved", "annual", 45, 2);
  plan(vikram, "pending", "casual", 15, 1);
  plan(vikram, "pending", "unpaid", 40, 3);
  // Kabir joined ten days ago: a half day off since then, one day coming, two days waiting.
  const kabirsJoin = byId.get(kabir.id)!.join_date;
  add({ person: kabir, status: "approved", code: "sick", from: addDays(kabirsJoin, 2), length: 1, halfDay: true, reason: "Not well" });
  plan(kabir, "approved", "casual", 20, 1);
  plan(kabir, "pending", "annual", 40, 2);

  // 4. Waiting for each approver: Arjun, Meera, Priya's own team, Vikram, and the team leads.
  plan(arjunTeam[5], "pending", "casual", 9, 2);
  plan(meeraTeam[3], "pending", "casual", 6, 1);
  plan(meeraTeam[4], "pending", "annual", 20, 3);
  plan(secondHr, "pending", "annual", 8, 2);
  plan(peopleTeam[0], "pending", "casual", 12, 1);
  plan(heads[1], "pending", "annual", 11, 2);
  teamMembers.slice(0, 4).forEach((person, i) => plan(person, "pending", "annual", 5 + i * 4, 2));

  // 5. Some history and some variety across the company.
  plan(arjunTeam[2], "approved", "sick", -8, 1);
  plan(arjunTeam[4], "rejected", "annual", 16, 3);
  plan(meeraTeam[5], "approved", "casual", -35, 1);
  plan(meeraTeam[6], "approved", "annual", -60, 3);
  plan(meeraTeam[7], "cancelled", "casual", 16, 1);
  plan(meeraTeam[8], "approved", "casual", 7, 1, true);
  plan(peopleTeam[1], "approved", "annual", -18, 2);
  plan(heads[2], "approved", "annual", -12, 2);
  teamMembers.slice(4, 12).forEach((person, i) => {
    const kinds: [LeaveRequestStatus, string, number, number][] = [
      ["approved", "annual", -45, 2],
      ["approved", "sick", -15, 1],
      ["rejected", "casual", -10, 1],
      ["approved", "annual", 3, 2],
      ["cancelled", "annual", 21, 2],
      ["approved", "casual", -5, 1],
      ["approved", "annual", 26, 3],
      ["rejected", "annual", 33, 2],
    ];
    const [status, code, offset, length] = kinds[i];
    plan(person, status, code, offset, length);
  });

  // 6. The first person in the People list (name order, everyone who hasn't left) has leave of
  // their own, past and coming, so the list's first row opens on something (owner audit, 6 Dec
  // 2026). Last, so every request above keeps its id.
  const first = employees
    .filter((e) => e.status !== "exited")
    .sort((a, b) => (a.full_name < b.full_name ? -1 : a.full_name > b.full_name ? 1 : 0))[0];
  const approvedOf = (person: EmployeeRow) => requests.filter((r) => r.employee_id === person.id && r.status === "approved");
  if (first && !approvedOf(first).some((r) => r.end_date < today)) plan(first, "approved", "annual", -26, 2);
  if (first && !approvedOf(first).some((r) => r.start_date > today)) plan(first, "approved", "casual", 17, 1);

  return requests;
}

/**
 * The Activity log history behind the sample data (006 Story 11 check 20), shaped as the app writes
 * each row: each request asked for, then approved, rejected or cancelled; each new hire added, and
 * their done checklist tasks; the people who left; two edits and an added holiday. Every row is
 * before `today`; the newest are in the last week, so "What's changed" has lines. Oldest first.
 */
function logHistory({
  today,
  hrId,
  employees,
  leaveRequests,
  checklistRows,
  added,
  finished,
  holidays,
  edited,
}: {
  today: string;
  hrId: string;
  employees: EmployeeRow[];
  leaveRequests: LeaveRequestRow[];
  checklistRows: OnboardingTaskRow[];
  added: EmployeeRow[];
  finished: EmployeeRow;
  holidays: HolidayRow[];
  edited: EmployeeRow[];
}): ActivityLogRow[] {
  const rows: ActivityLogRow[] = [];
  const latest = addDays(today, -1);
  const notAfterYesterday = (date: string) => (date < latest ? date : latest);
  const log = (row: ActivityLogRow) => rows.push(row);

  for (const r of leaveRequests) {
    log({
      actor_id: r.employee_id,
      action: "leave.apply",
      entity_type: "leave_request",
      entity_id: r.id,
      before: null,
      after: {
        employee_id: r.employee_id,
        leave_type_id: r.leave_type_id,
        start_date: r.start_date,
        end_date: r.end_date,
        half_day: r.half_day,
        reason: r.reason,
        status: "pending",
      },
      created_at: r.created_at,
    });
    if (r.status === "approved" || r.status === "rejected") {
      const before = { status: "pending", decided_by: null, decided_at: null, decision_comment: null };
      log({
        actor_id: r.decided_by!,
        action: r.status === "approved" ? "leave.approve" : "leave.reject",
        entity_type: "leave_request",
        entity_id: r.id,
        before,
        after: { status: r.status, decided_by: r.decided_by, decided_at: r.decided_at, decision_comment: r.decision_comment },
        created_at: r.decided_at!,
      });
    } else if (r.status === "cancelled") {
      log({
        actor_id: r.employee_id,
        action: "leave.cancel",
        entity_type: "leave_request",
        entity_id: r.id,
        before: { status: "pending" },
        after: { status: "cancelled" },
        created_at: momentOn(notAfterYesterday(addDays(r.created_at.slice(0, 10), 2)), 16),
      });
    }
  }

  for (const hire of added) {
    const tasks = checklistRows.filter((t) => t.employee_id === hire.id);
    const addedOn = notAfterYesterday(addDays(hire.join_date, -10) < addDays(today, -3) ? addDays(hire.join_date, -10) : addDays(today, -3));
    log({
      actor_id: hrId,
      action: "employee.create",
      entity_type: "employee",
      entity_id: hire.id,
      before: null,
      after: {
        id: hire.id,
        full_name: hire.full_name,
        work_email: hire.work_email,
        job_title: hire.job_title,
        department_id: hire.department_id,
        manager_id: hire.manager_id,
        role: hire.role,
        join_date: hire.join_date,
        status: "onboarding",
        checklist_tasks: tasks.length,
      },
      created_at: momentOn(addedOn, 9),
    });
    for (const task of tasks.filter((t) => t.done_by !== null)) {
      const last = hire === finished && task.sort_order === tasks.length;
      log({
        actor_id: task.done_by!,
        action: "onboarding.complete_task",
        entity_type: "onboarding_task",
        entity_id: task.id,
        before: { done_by: null, done_at: null, ...(last && { employee_status: "onboarding" }) },
        after: { done_by: task.done_by, done_at: task.done_at, ...(last && { employee_status: "active" }) },
        created_at: task.done_at!,
      });
    }
  }

  for (const leaver of employees.filter((e) => e.status === "exited")) {
    log({
      actor_id: hrId,
      action: "employee.exit",
      entity_type: "employee",
      entity_id: leaver.id,
      // Why they left, never the note: only HR sees that, and the log is shown more widely.
      before: { status: "active", exit_date: null, exit_reason: null },
      after: { status: "exited", exit_date: leaver.exit_date, exit_reason: leaver.exit_reason },
      created_at: momentOn(notAfterYesterday(leaver.exit_date!), 17),
    });
  }

  edited.forEach((person, i) => {
    log({
      actor_id: hrId,
      action: "employee.edit",
      entity_type: "employee",
      entity_id: person.id,
      before: { job_title: i === 0 ? "Test Engineer" : "Sales Analyst" },
      after: { job_title: person.job_title },
      created_at: momentOn(addDays(today, i === 0 ? -12 : -4), 12),
    });
  });

  // HR added next year's first holiday three weeks ago.
  const nextYear = String(Number(today.slice(0, 4)) + 1);
  const firstNextYear = holidays.filter((h) => h.holiday_date.startsWith(nextYear)).sort((a, b) => (a.holiday_date < b.holiday_date ? -1 : 1))[0];
  if (firstNextYear) {
    log({
      actor_id: hrId,
      action: "holiday.create",
      entity_type: "holiday",
      entity_id: firstNextYear.id,
      before: null,
      after: { holiday_date: firstNextYear.holiday_date, name: firstNextYear.name },
      created_at: momentOn(addDays(today, -21), 14),
    });
  }

  return rows.sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || (a.action < b.action ? -1 : a.action > b.action ? 1 : 0));
}
