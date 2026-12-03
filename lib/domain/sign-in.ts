// checkSignIn: who may sign in on the demo page (research.md section 1, contracts/routes.md "Actions").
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
