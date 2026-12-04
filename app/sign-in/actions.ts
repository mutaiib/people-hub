"use server";

// Sign in and Switch user (research.md sections 1 and 4, contracts/routes.md "Actions").
// Both are form posts that end in a redirect. With JavaScript on, Next.js applies that redirect
// as an in-page navigation, not a full page load.
// /sign-in is on the public list, so these actions take no grant.

import { redirect } from "next/navigation";
import { checkSignIn } from "@/lib/domain/sign-in";
import { clearSession, setSession } from "@/lib/auth/session";
import { listDemoUsers } from "@/lib/data/employees";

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
