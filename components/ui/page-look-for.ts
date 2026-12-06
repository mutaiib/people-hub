import type { EmployeeStatus, Role } from "@/lib/types";

/**
 * Which Home and lists this person gets, for the loading outlines only (006 Story 12 check 41): the
 * outlines are the size of what replaces them, and Home's cards differ by role. It carries no data
 * and decides nothing; the pages ask the guard as always.
 */
export type PageLook = "hr" | "manager" | "employee" | "new-hire";

/** The look for a signed-in person: their role, and a new hire apart from other employees. */
export function pageLookFor(user: { role: Role; status: EmployeeStatus }): PageLook {
  if (user.role === "hr_admin") return "hr";
  if (user.role === "manager") return "manager";
  return user.status === "onboarding" ? "new-hire" : "employee";
}
