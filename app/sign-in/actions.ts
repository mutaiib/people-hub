"use server";

// Sign in and Switch user (research.md sections 1 and 4, contracts/routes.md "Actions").
// Both are form posts that end in a redirect. With JavaScript on, Next.js applies that redirect
// as an in-page navigation, not a full page load.
// Reset demo data (006 Story 9 check 1, T061) is open to anyone on the page, as PRD §5 says.
// They are public actions, open to anyone, and each still asks can() first through
// authorizePublic(), like every other request (006 Story 12 check 14; constitution Principle II).

import { redirect } from "next/navigation";
import { checkSignIn, UUID_PATTERN } from "@/lib/domain/sign-in";
import { todayInZone } from "@/lib/domain/dates";
import { authorizePublic } from "@/lib/auth/guard";
import { clearSession, readSessionEmployeeId, setSession } from "@/lib/auth/session";
import { listDemoUsers } from "@/lib/data/employees";
import { resetSampleData, type ResetResult } from "@/lib/data/write";
import { generateCompany, SEED_SIZE, SEED_TIME_ZONE, type Company } from "@/lib/seed/generate";
import { validateCompany } from "@/lib/seed/validate";

/** Signs in the chosen person, if checkSignIn lets them in. Otherwise back to the list with an error. */
export async function signIn(formData: FormData): Promise<void> {
  const gate = await authorizePublic("session.start");
  if (!gate.ok) redirect("/sign-in?error=cant_sign_in");
  const employeeId = formData.get("employeeId");
  const demoUsers = await listDemoUsers(gate.grant);
  const result = checkSignIn(employeeId, demoUsers);

  // checkSignIn only lets a string through; the typeof check tells TypeScript the same.
  if (!result.ok || typeof employeeId !== "string") {
    redirect("/sign-in?error=cant_sign_in");
  }

  await setSession(employeeId);
  redirect("/");
}

/**
 * Ends the session and goes back to the sign-in list. It reads who was signed in first and puts
 * only their id in the address, so the page can say "Signed out of Priya Nair." (006 Story 11
 * check 5). The page names someone only when that id is on its own list (signedOutName).
 */
export async function switchUser(): Promise<void> {
  const gate = await authorizePublic("session.end");
  if (!gate.ok) redirect("/sign-in");
  const who = await readSessionEmployeeId();
  await clearSession();
  redirect(who !== null && UUID_PATTERN.test(who) ? `/sign-in?notice=signed_out&who=${who}` : "/sign-in");
}

/** What the reset's confirm step shows after a refusal. Empty before anything is posted. */
export type ResetState = { formError?: "too_soon" | "failed"; waitSeconds?: number };

/** The sample company as `npm run db:seed` makes it today, checked. Throws if it fails its checks. */
function makeSampleCompany(): Company {
  const company = generateCompany({ size: SEED_SIZE, today: todayInZone(SEED_TIME_ZONE, new Date()) });
  const problems = validateCompany(company);
  if (problems.length > 0) throw new Error(`The sample data failed its checks: ${problems.join("; ")}`);
  return company;
}

/**
 * Puts the sample data back as `npm run db:seed` makes it today, for everyone, then goes back to the
 * sign-in page with a notice. Refused within a minute of the last reset; nothing changes then, and
 * the company is not even made: resetSampleData asks for it only once a reset may go ahead.
 */
export async function resetDemoData(): Promise<ResetState> {
  const gate = await authorizePublic("demo.reset");
  if (!gate.ok) return { formError: "failed" };
  let result: ResetResult;
  try {
    result = await resetSampleData(gate.grant, makeSampleCompany);
  } catch (error) {
    console.error("Reset demo data failed:", error instanceof Error ? error.message : error);
    return { formError: "failed" };
  }

  if (result.outcome === "too_soon") return { formError: "too_soon", waitSeconds: result.waitSeconds };
  redirect("/sign-in?notice=reset_done");
}
