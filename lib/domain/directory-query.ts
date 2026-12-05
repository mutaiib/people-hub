// Cleans the three directory search values from the address: q, department and status
// (contracts/routes.md "Directory"; research.md §6; FR-003, FR-004, FR-005).
// Pure: no database, clock or network. Unknown values become null, so a typed address never fails.

import type { EmployeeStatus } from "@/lib/types";

export type SearchParams = Record<string, string | string[] | undefined>;

export type DirectoryQuery = {
  q: string | null;
  departmentId: string | null;
  status: EmployeeStatus | null;
  isFiltered: boolean;
};

const MAX_QUERY_LENGTH = 100;
const STATUSES: readonly EmployeeStatus[] = ["onboarding", "active", "exited"];

/** The value of one parameter; an array value gives its first item. */
function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Cleans q, department and status; departmentId is kept only if it is in departmentIds. */
export function parseDirectoryQuery(
  searchParams: SearchParams,
  departmentIds: readonly string[],
): DirectoryQuery {
  const text = first(searchParams.q)?.trim().slice(0, MAX_QUERY_LENGTH);
  const q = text ? text : null;

  const department = first(searchParams.department);
  const departmentId =
    department !== undefined && departmentIds.includes(department) ? department : null;

  const statusValue = first(searchParams.status);
  const status = STATUSES.find((s) => s === statusValue) ?? null;

  const isFiltered = q !== null || departmentId !== null || status !== null;
  return { q, departmentId, status, isFiltered };
}

/** One page of the directory: which page, how many on it, and how many people come before it. */
export type DirectoryPage = { page: number; pageSize: number; offset: number };

/** The highest page an address may ask for, so no address makes the database skip millions of rows. */
const MAX_PAGE = 1000;
const WHOLE_NUMBER = /^\d+$/;

/**
 * The page and its size from the address (?page=2&size=25; 006 Story 11 check 1). The size must be
 * one of `sizes`, else the first; the page a whole number from 1 to 1000, else 1. Only digits count,
 * so "1e3" or "2.0" is page 1. A page past the last one is the page's to handle (directoryLastPage).
 */
export function parseDirectoryPage(searchParams: SearchParams, sizes: readonly number[]): DirectoryPage {
  const sizeText = first(searchParams.size) ?? "";
  const size = WHOLE_NUMBER.test(sizeText) ? Number(sizeText) : Number.NaN;
  const pageSize = sizes.includes(size) ? size : sizes[0];

  const pageText = first(searchParams.page) ?? "";
  const asked = WHOLE_NUMBER.test(pageText) ? Number(pageText) : 1;
  const page = Math.min(Math.max(asked, 1), MAX_PAGE);

  return { page, pageSize, offset: (page - 1) * pageSize };
}

/** The last page for this many people: 1 when there is nobody. */
export function directoryLastPage(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}
