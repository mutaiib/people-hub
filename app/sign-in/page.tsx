import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { Heading } from "@astryxdesign/core/Heading";
import { VStack } from "@astryxdesign/core/VStack";
import { SignInList } from "@/components/sign-in/sign-in-list";
import { listDemoUsers } from "@/lib/data/employees";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  // Waited for first, so the page is built for each request and never reads the database at build time.
  const { error } = await searchParams;
  const people = await listDemoUsers();

  return (
    <VStack as="main" gap={4} padding={6} maxWidth={560}>
      <Heading level={1}>Sign in to PeopleHub</Heading>
      <Banner status="info" title="This is a demo. Everyone here is made up, and all data is sample data." />
      {error === "cant_sign_in" ? (
        <Banner status="error" role="alert" title="That person can't sign in. Choose someone else." />
      ) : null}
      <SignInList people={people} />
    </VStack>
  );
}
