// Allocated, used, pending and available, and one card per leave type
// (contracts/changes.md §1 "leave-balance.ts"; data-model.md "Worked-out values";
// research.md 5; FR-001 to FR-004, FR-041; LV-1).
// Pure: worked out each time from allocations, requests and holidays; never stored. Only the late
// joiner's days are rounded (down to a half day). Null means "no limit". `available` may be below zero.
// 006 Story 9 adds the days given and why, late joiners and the breakdown on each card
// (specs/006-ui-polish/contracts/balances.md; LV-1, LV-7).

import { countWorkingDays, yearOf } from "@/lib/domain/leave-days";
import type { LeaveRequestStatus } from "@/lib/types";

export type BalanceRequest = {
  id?: string;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  halfDay: boolean;
  status: LeaveRequestStatus;
};

export type Balance = {
  allocated: number | null;
  used: number;
  pending: number;
  available: number | null;
};

export type LeaveType = {
  id: string;
  name: string;
  daysPerYear: number | null;
  isActive: boolean;
  sortOrder: number;
};

/** A `leave_allocations` row: the company's number for that year ("Set days for everyone" or the sample data). */
export type Allocation = { leaveTypeId: string; year: number; days: number };

/** Why a card has its days (contracts/balances.md §1). */
export type DaysWhy = "company_default" | "joined_this_year";

/** The days given for one type and year, and why. */
export type DaysGiven = {
  /** Null means no limit. */
  days: number | null;
  why: DaysWhy;
  /** The full year's days before any cut: the company row's days or the type's. Null: no limit. */
  yearlyDays: number | null;
  /** Months left counting the join month; `joined_this_year` only, else null. */
  monthsLeft: number | null;
};

/** One approved or pending request on a card, with its working days. */
export type CardRequest = {
  id?: string;
  startDate: string;
  endDate: string;
  halfDay: boolean;
  status: "approved" | "pending";
  days: number;
};

export type Card = Balance & {
  leaveTypeId: string;
  name: string;
  given: DaysGiven;
  /** Each request that used or holds days, oldest first. */
  requests: CardRequest[];
};

const ISO_DATE = /^(\d{4})-(\d{2})-\d{2}$/;

/**
 * Months left in the year counting the join month (13 − join month), when `year` is the join year.
 * Null in any other year, with no join date, or with one that is not YYYY-MM-DD.
 */
export function monthsLeftInJoinYear(joinDate: string | null, year: number): number | null {
  const match = joinDate === null ? null : ISO_DATE.exec(joinDate);
  if (!match || Number(match[1]) !== year) return null;
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return 13 - month;
}

/** yearly days × months left ÷ 12, rounded down to a half day. Worked in tenths, so no float error. */
export function lateJoinerDays(yearlyDays: number, monthsLeft: number): number {
  const tenths = Math.round(yearlyDays * 10);
  // halves = tenths × monthsLeft × 2 / (12 × 10), rounded down; all whole numbers.
  return Math.floor((tenths * monthsLeft * 2) / 120) / 2;
}

/**
 * The days given for one leave type and year, and why (contracts/balances.md §1): the yearly days
 * (the company row, else the type's days, else no limit), cut for a late joiner in the join year
 * when it is a number.
 */
export function daysGiven(
  own: Allocation | null | undefined,
  typeDaysPerYear: number | null,
  joinDate: string | null,
  year: number,
): DaysGiven {
  const yearlyDays = allocatedDays(own ? own.days : null, typeDaysPerYear);
  const monthsLeft = monthsLeftInJoinYear(joinDate, year);
  if (yearlyDays !== null && monthsLeft !== null && monthsLeft < 12) {
    return {
      days: lateJoinerDays(yearlyDays, monthsLeft),
      why: "joined_this_year",
      yearlyDays,
      monthsLeft,
    };
  }
  return { days: yearlyDays, why: "company_default", yearlyDays, monthsLeft: null };
}

/** The row's days if there is one (0 counts), else the type's days, else no limit. No join-year cut. */
export function allocatedDays(
  ownAllocation: number | null,
  typeDaysPerYear: number | null,
): number | null {
  if (ownAllocation !== null) {
    return ownAllocation;
  }
  return typeDaysPerYear;
}

/** The four numbers for one leave type and one year. A request belongs to its start date's year. */
export function balance(
  allocated: number | null,
  requests: BalanceRequest[],
  leaveTypeId: string,
  year: number,
  holidays: ReadonlySet<string>,
): Balance {
  let used = 0;
  let pending = 0;
  for (const request of requests) {
    if (request.leaveTypeId !== leaveTypeId || yearOf(request.startDate) !== year) {
      continue;
    }
    if (request.status === "approved") {
      used += countWorkingDays(request.startDate, request.endDate, request.halfDay, holidays);
    } else if (request.status === "pending") {
      pending += countWorkingDays(request.startDate, request.endDate, request.halfDay, holidays);
    }
  }
  const available = allocated === null ? null : allocated - used - pending;
  return { allocated, used, pending, available };
}

/**
 * Days left after (006 Story 11 check 2; LV-5): the person's days of this request's type, in the
 * year it starts, once it is approved. The days given (`allocated`), less the approved days of that
 * type and year, less this request's working days. Waiting requests are not taken off: each is
 * decided on its own. It is the approval's own balance check (decideApprove, step 5) as a number:
 * below 0 exactly when that check refuses the approval. Null when the type has no limit. A request
 * in `requests` with this request's id is not counted twice.
 */
export function daysLeftAfter(
  allocated: number | null,
  requests: BalanceRequest[],
  request: { id?: string; leaveTypeId: string; startDate: string; endDate: string; halfDay: boolean },
  holidays: ReadonlySet<string>,
): number | null {
  if (allocated === null) return null;
  const others = request.id === undefined ? requests : requests.filter((other) => other.id !== request.id);
  const { used } = balance(allocated, others, request.leaveTypeId, yearOf(request.startDate), holidays);
  return allocated - used - countWorkingDays(request.startDate, request.endDate, request.halfDay, holidays);
}

/**
 * The days left the Approve and Reject dialogs show (v1.2.1, 006 Story 12 check 28): the number on
 * the person's own balance card, `available`, which already has every waiting request of that type
 * and year taken off, this one too. So approving leaves it as it is (`after` is null), and
 * rejecting gives this request's `requestDays` back. Null for a type with no limit, and below zero
 * (waiting requests that add up to more than is left), so a dialog never shows a negative number.
 * The approval's own check is daysLeftAfter, unchanged.
 */
export function decisionDaysLeft(
  available: number | null,
  requestDays: number,
  decision: "approve" | "reject",
): { left: number; after: number | null } | null {
  if (available === null || available < 0) return null;
  return { left: available, after: decision === "approve" ? null : available + requestDays };
}

/** The approved and pending requests of one type that start in `year`, oldest first, with their days. */
export function cardRequests(
  requests: BalanceRequest[],
  leaveTypeId: string,
  year: number,
  holidays: ReadonlySet<string>,
): CardRequest[] {
  return requests
    .filter(
      (request) =>
        request.leaveTypeId === leaveTypeId &&
        yearOf(request.startDate) === year &&
        (request.status === "approved" || request.status === "pending"),
    )
    .sort((a, b) => (a.startDate < b.startDate ? -1 : a.startDate > b.startDate ? 1 : 0))
    .map((request) => ({
      ...(request.id !== undefined && { id: request.id }),
      startDate: request.startDate,
      endDate: request.endDate,
      halfDay: request.halfDay,
      status: request.status as CardRequest["status"],
      days: countWorkingDays(request.startDate, request.endDate, request.halfDay, holidays),
    }));
}

/**
 * One card per leave type, in `sortOrder`. An inactive type gets a card only when its used or
 * pending for `year` is above 0. Allocations of other years are ignored. `joinDate` (YYYY-MM-DD)
 * cuts a late joiner's days in the join year; null cuts nothing.
 */
export function buildCards(
  leaveTypes: LeaveType[],
  allocations: Allocation[],
  requests: BalanceRequest[],
  year: number,
  holidays: ReadonlySet<string>,
  joinDate: string | null = null,
): Card[] {
  const cards: Card[] = [];
  const inOrder = [...leaveTypes].sort((a, b) => a.sortOrder - b.sortOrder);
  for (const type of inOrder) {
    const own = allocations.find(
      (allocation) => allocation.leaveTypeId === type.id && allocation.year === year,
    );
    const given = daysGiven(own, type.daysPerYear, joinDate, year);
    const numbers = balance(given.days, requests, type.id, year, holidays);
    if (!type.isActive && numbers.used <= 0 && numbers.pending <= 0) {
      continue;
    }
    cards.push({
      leaveTypeId: type.id,
      name: type.name,
      ...numbers,
      given,
      requests: cardRequests(requests, type.id, year, holidays),
    });
  }
  return cards;
}
