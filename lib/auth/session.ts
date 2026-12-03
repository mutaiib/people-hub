import "server-only";
import { cookies } from "next/headers";
import { getConfig } from "@/lib/config";
import { signSession, verifySession } from "@/lib/domain/session-token";

// The demo sign-in cookie (research.md section 1). It holds only a signed employee id.
// It has no expiry date, so it ends when the browser closes.
const COOKIE_NAME = "ph_session";

/** The employee id from a cookie whose signature checks out; otherwise null. */
export async function readSessionEmployeeId(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySession(token, getConfig().SESSION_SECRET);
}

/** Signs this employee in. Only a server action or route handler may call it. */
export async function setSession(employeeId: string): Promise<void> {
  (await cookies()).set(COOKIE_NAME, signSession(employeeId, getConfig().SESSION_SECRET), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}

/** Signs out. Only a server action or route handler may call it. */
export async function clearSession(): Promise<void> {
  (await cookies()).delete(COOKIE_NAME);
}
