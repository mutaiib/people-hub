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
