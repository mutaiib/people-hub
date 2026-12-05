// Builds the sample company (data-model.md, "Sample data"). Pure: no database, no clock, no
// unseeded randomness. The same size and day always give the same data, ids included.
// Everyone here is made up.

import { createHash } from "node:crypto";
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

export type ActivityLogRow = {
  actor_id: string;
  action: string;
  entity_type: string;
  entity_id: string;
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

const TEMPLATE_TASKS: { title: string; owner: OnboardingOwner; due_offset_days: number }[] = [
  { title: "Collect signed offer letter and joining forms", owner: "hr", due_offset_days: 0 },
  { title: "Create work email and accounts", owner: "it", due_offset_days: 0 },
  { title: "Hand over laptop and access card", owner: "it", due_offset_days: 1 },
  { title: "Welcome meeting and team introductions", owner: "manager", due_offset_days: 1 },
  { title: "Read the leave policy", owner: "new_hire", due_offset_days: 3 },
  { title: "Add your phone number and emergency contact", owner: "new_hire", due_offset_days: 3 },
  { title: "Agree goals for the first 90 days", owner: "manager", due_offset_days: 14 },
  { title: "First month check-in with HR", owner: "hr", due_offset_days: 30 },
];

/** Days from today to the join date of each onboarding person. Kabir is first. */
const ONBOARDING_JOIN_OFFSETS = [-10, -7, -4, -2, 5];
const EXIT_OFFSETS = [-150, -90, -30];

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
      join_date: addDays(today, -between(150, 2000)),
      exit_date: null,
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
  for (let i = 0; i < 4; i++) addMember("People", priya.id);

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
    hire.join_date = addDays(today, ONBOARDING_JOIN_OFFSETS[i]);
  });
  teamMembers.slice(-7, -4).forEach((leaver, i) => {
    leaver.status = "exited";
    leaver.exit_date = addDays(today, EXIT_OFFSETS[i]);
    leaver.join_date = addDays(leaver.exit_date, -between(200, 1500));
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

  // Twenty requests, one per person, so none can overlap. All are a few days long, far inside
  // every allowance.
  const requesters = [
    sara, arjun, ...arjunTeam.slice(0, 3), ...meeraTeam.slice(0, 5), ...teamMembers.slice(0, 10),
  ];
  type Plan = [LeaveRequestStatus, string, number, number, string, boolean?];
  // status, leave type, days from today, length in working days, reason, half day
  const plans: Plan[] = [
    ["pending", "annual", 18, 3, "Family visit"],
    ["approved", "annual", 25, 2, "Short break"],
    ["pending", "casual", 9, 1, "Personal work"],
    ["approved", "sick", -20, 2, "Fever"],
    ["rejected", "annual", 12, 3, "Trip with friends"],
    ["pending", "annual", 30, 2, "Wedding in the family"],
    ["approved", "casual", -35, 1, "Bank work"],
    ["cancelled", "annual", 21, 2, "Holiday plans"],
    ["approved", "annual", 14, 3, "Visit home"],
    ["pending", "sick", 2, 1, "Medical appointment", true],
    ["approved", "annual", -60, 3, "Holiday"],
    ["rejected", "casual", 6, 1, "Personal work"],
    ["pending", "unpaid", 40, 3, "Extended travel"],
    ["approved", "sick", -8, 1, "Not well"],
    ["cancelled", "casual", 16, 1, "Moving house"],
    ["approved", "casual", 7, 1, "School event", true],
    ["pending", "annual", 45, 2, "Rest"],
    ["rejected", "annual", -15, 2, "Short trip"],
    ["approved", "annual", -45, 2, "Family function"],
    ["cancelled", "annual", 35, 3, "Trip postponed"],
  ];

  const leaveRequests: LeaveRequestRow[] = plans.map(
    ([status, code, offset, length, reason, halfDay = false], i) => {
      const person = requesters[i];
      let start = addDays(today, offset);
      while (!isWorkingDay(start)) start = addDays(start, 1);
      let end = start;
      for (let days = 1; days < (halfDay ? 1 : length); days++) {
        const next = addDays(end, 1);
        // Stop at a weekend, a holiday or the new year, so a request stays inside one year.
        if (!isWorkingDay(next) || next.slice(0, 4) !== start.slice(0, 4)) break;
        end = next;
      }

      const beforeStart = addDays(start, -14);
      const latest = addDays(today, -3);
      const created = beforeStart < latest ? beforeStart : latest;
      const decided = status === "approved" || status === "rejected";

      return {
        id: idFor(`leave_request:${i}`),
        employee_id: person.id,
        leave_type_id: idFor(`leave_type:${code}`),
        start_date: start,
        end_date: end,
        half_day: halfDay,
        reason,
        status,
        // Every requester has a manager, who decided the request.
        decided_by: decided ? person.manager_id : null,
        decided_at: decided ? momentOn(addDays(created, 1), 11) : null,
        decision_comment:
          status === "rejected" ? "The team is short on those days. Please pick other dates." : null,
        created_at: momentOn(created, 10),
      };
    },
  );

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

  // Each new hire gets a copy. Tasks already due have mostly been done.
  const checklistRows: OnboardingTaskRow[] = onboarding.flatMap((hire) =>
    TEMPLATE_TASKS.map((task, i) => {
      const due = addDays(hire.join_date, task.due_offset_days);
      const done = due < today && i !== 5;
      const doer = {
        hr: priya.id,
        it: secondHr.id,
        manager: hire.manager_id!,
        new_hire: hire.id,
      }[task.owner];
      return {
        id: idFor(`onboarding_task:${hire.id}:${i}`),
        employee_id: hire.id,
        title: task.title,
        owner: task.owner,
        sort_order: i + 1,
        due_offset_days: null,
        due_date: due,
        done_by: done ? doer : null,
        done_at: done ? momentOn(due, 15) : null,
      };
    }),
  );

  return {
    departments,
    employees,
    leave_types: leaveTypes,
    leave_allocations: allocations,
    leave_requests: leaveRequests,
    holidays,
    onboarding_tasks: [...templateRows, ...checklistRows],
    activity_log: [],
    policy_documents: [
      { id: idFor("policy_document:leave"), title: "Leave policy", body: POLICY_BODY },
    ],
  };
}
