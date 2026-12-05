"use server";

// Sign in and Switch user (research.md sections 1 and 4, contracts/routes.md "Actions").
// Both are form posts that end in a redirect. With JavaScript on, Next.js applies that redirect
// as an in-page navigation, not a full page load.
// Reset demo data (006 Story 9 check 1, T061) is open to anyone on the page, as PRD §5 says.
// /sign-in is on the public list, so these actions take no grant.

import { redirect } from "next/navigation";
import { checkSignIn } from "@/lib/domain/sign-in";
import { todayInZone } from "@/lib/domain/dates";
import { clearSession, setSession } from "@/lib/auth/session";
import { listDemoUsers } from "@/lib/data/employees";
import { resetSampleData, type ResetResult } from "@/lib/data/write";
import { generateCompany, SEED_SIZE, SEED_TIME_ZONE } from "@/lib/seed/generate";
import { validateCompany } from "@/lib/seed/validate";

/** Signs in the chosen person, if checkSignIn lets them in. Otherwise back to the list with an error. */
export async function signIn(formData: FormData): Promise<void> {
  const employeeId = formData.get("employeeId");
  const demoUsers = await listDemoUsers();
  const result = checkSignIn(employeeId, demoUsers);

  // checkSignIn only lets a string through; the typeof check tells TypeScript the same.
  if (!result.ok || typeof employeeId !== "string") {
    redirect("/sign-in?error=cant_sign_in");
  }

  await setSession(employeeId);
  redirect("/");
}

/** Ends the session and goes back to the sign-in list. */
export async function switchUser(): Promise<void> {
  await clearSession();
  redirect("/sign-in");
}

/** What the reset's confirm step shows after a refusal. Empty before anything is posted. */
export type ResetState = { formError?: "too_soon" | "failed"; waitSeconds?: number };

/**
 * Puts the sample data back as `npm run db:seed` makes it today, for everyone, then goes back to the
 * sign-in page with a notice. Refused within a minute of the last reset; nothing changes then.
 */
export async function resetDemoData(): Promise<ResetState> {
  let result: ResetResult;
  try {
    const company = generateCompany({ size: SEED_SIZE, today: todayInZone(SEED_TIME_ZONE, new Date()) });
    const problems = validateCompany(company);
    if (problems.length > 0) throw new Error(`The sample data failed its checks: ${problems.join("; ")}`);
    result = await resetSampleData(company);
  } catch (error) {
    console.error("Reset demo data failed:", error instanceof Error ? error.message : error);
    return { formError: "failed" };
  }

  if (result.outcome === "too_soon") return { formError: "too_soon", waitSeconds: result.waitSeconds };
  redirect("/sign-in?notice=reset_done");
}
