import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/guard";

// Any address that is not a known page (contracts/routes.md, "anything else").
// The signed-in check runs first, so a signed-out visitor goes to /sign-in, never "Page not found".
export const metadata = { title: "Page not found" };

export default async function UnknownPage() {
  await requireUser();
  notFound();
}
