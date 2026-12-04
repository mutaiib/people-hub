// Allocated, used, pending and available, and one card per leave type
// (contracts/changes.md §1 "leave-balance.ts"; data-model.md "Worked-out values";
// research.md 5; FR-001 to FR-004, FR-041; LV-1).
// Pure: worked out each time from allocations, requests and holidays; never stored, never rounded.
// Null means "no limit". `available` may be below zero.

import { countWorkingDays, yearOf } from "@/lib/domain/leave-days";
import type { LeaveRequestStatus } from "@/lib/types";

export type BalanceRequest = {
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

export type Allocation = { leaveTypeId: string; year: number; days: number };

export type Card = Balance & { leaveTypeId: string; name: string };

/** The person's own allocation if they have one (0 counts), else the type's days, else no limit. */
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
 * One card per leave type, in `sortOrder`. An inactive type gets a card only when its used or
 * pending for `year` is above 0. Allocations of other years are ignored.
 */
export function buildCards(
  leaveTypes: LeaveType[],
  allocations: Allocation[],
  requests: BalanceRequest[],
  year: number,
  holidays: ReadonlySet<string>,
): Card[] {
  const cards: Card[] = [];
  const inOrder = [...leaveTypes].sort((a, b) => a.sortOrder - b.sortOrder);
  for (const type of inOrder) {
    const own = allocations.find(
      (allocation) => allocation.leaveTypeId === type.id && allocation.year === year,
    );
    const allocated = allocatedDays(own ? own.days : null, type.daysPerYear);
    const numbers = balance(allocated, requests, type.id, year, holidays);
    if (!type.isActive && numbers.used <= 0 && numbers.pending <= 0) {
      continue;
    }
    cards.push({ leaveTypeId: type.id, name: type.name, ...numbers });
  }
  return cards;
}
