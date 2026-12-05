import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PetLab } from "@/components/shell/pet-lab";
import { Page } from "@/components/ui/page";
import { requireUser } from "@/lib/auth/guard";

// Biscuit lab (006 check 39): a review page for the owner that plays each of Biscuit's states on
// the live pet at the bottom right. Development only: a production build answers "not found".

export const metadata: Metadata = { title: "Biscuit lab" };

export default async function BiscuitLabPage() {
  if (process.env.NODE_ENV === "production") notFound();
  await requireUser();
  return (
    <Page title="Biscuit lab" help="Plays each of Biscuit's states on the pet at the bottom right. Not in the live app.">
      <PetLab />
    </Page>
  );
}
