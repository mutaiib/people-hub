// checkSignIn: who may sign in on the demo page (research.md section 1, contracts/routes.md "Actions").
// arrangeSignInList: who is on that list, and in what order (006 Story 8 check 7).
// signedOutName: whom the notice after Switch user names (006 Story 11 check 5).
// Pure: the caller passes the sign-in list; nothing is read here.

import type { EmployeeStatus } from "@/lib/types";

export type SignInResult = { ok: true } | { ok: false };

/**
 * The textual UUID form: 8-4-4-4-12 hex digits, either case. Sign-in accepts any well-formed
 * UUID, whatever made it, so the version and variant digits are not checked.
 * The session token uses the same pattern for the id it carries.
 */
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Lets in a listed person who is not Exited. Refuses anything that is not a UUID string,
 * an id that is not on the list (exact match), and an Exited person.
 */
export function checkSignIn(
  employeeId: unknown,
  demoUsers: readonly { id: string; status: EmployeeStatus }[],
): SignInResult {
  if (typeof employeeId !== "string" || !UUID_PATTERN.test(employeeId)) {
    return { ok: false };
  }

  const person = demoUsers.find((demoUser) => demoUser.id === employeeId);
  if (!person || person.status === "exited") {
    return { ok: false };
  }

  return { ok: true };
}

/**
 * A person the sign-in query found: on the seeded list (`demoLoginOrder`), or added in the app
 * (`addedAt`: when their `employee.create` activity-log row was written, as UTC ISO text).
 * `createdAt` is when their own record was written, in the same form.
 */
export type SignInCandidate = {
  id: string;
  fullName: string;
  status: EmployeeStatus;
  demoLoginOrder: number | null;
  addedAt: string | null;
  createdAt: string | null;
};

/**
 * Added in the app (006 Story 12 check 15): the add's log row was written with the person, in one
 * transaction, so no earlier than their record. The seed's history rows are dated before the seed
 * loaded the person, so a seeded new hire never counts.
 */
function addedInApp(row: SignInCandidate): boolean {
  return row.addedAt !== null && row.createdAt !== null && row.addedAt >= row.createdAt;
}

/**
 * The sign-in list (006 Story 8 check 7; PRD §5 sign-in, line added 5 Dec 2026): the seeded people
 * in their set order, then the people added in the app, newest first (same moment: by name).
 * Exited people never appear; a person with neither an order nor an add row stays off the list.
 * A seeded person appears once, in the seeded part. Each row says whether it was added in the app.
 */
export function arrangeSignInList<T extends SignInCandidate>(
  rows: readonly T[],
): (T & { addedInApp: boolean })[] {
  const present = rows.filter((row) => row.status !== "exited");
  const seeded = present
    .filter((row) => row.demoLoginOrder !== null)
    .sort((a, b) => (a.demoLoginOrder ?? 0) - (b.demoLoginOrder ?? 0));
  const added = present
    .filter((row) => row.demoLoginOrder === null && addedInApp(row))
    .sort((a, b) => {
      // Same-format UTC ISO text sorts the same as the moments it names.
      const [timeA, timeB] = [a.addedAt ?? "", b.addedAt ?? ""];
      if (timeA !== timeB) return timeA < timeB ? 1 : -1;
      return a.fullName.localeCompare(b.fullName);
    });
  return [
    ...seeded.map((row) => ({ ...row, addedInApp: false })),
    ...added.map((row) => ({ ...row, addedInApp: true })),
  ];
}

/**
 * The name for "Signed out of …" after Switch user (006 Story 11 check 5): the full name of the person
 * on the sign-in list whose id is exactly `who` (from the page address). Null for anything else, so
 * the notice never names someone who is not already on the page.
 */
export function signedOutName(who: unknown, signInList: readonly { id: string; fullName: string }[]): string | null {
  if (typeof who !== "string" || who === "") return null;
  return signInList.find((person) => person.id === who)?.fullName ?? null;
}
