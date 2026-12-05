import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { signedOutName } from "@/lib/domain/sign-in";
import { ResetConfirm } from "@/components/sign-in/reset-confirm";
import { SignInForm } from "@/components/sign-in/sign-in-form";
import { RESET_TEXT, SIGN_IN_TEXT } from "@/components/sign-in/text";
import { ErrorSummary } from "@/components/ui/form";
import { Notice } from "@/components/ui/notice";
import { SignInLayout } from "@/components/sign-in/sign-in-layout";
import { EmptyList } from "@/components/ui/states";
import { listDemoUsers } from "@/lib/data/employees";
import { authorizePublic } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[]; notice?: string | string[]; who?: string | string[] }>;
}) {
  // Waited for first, so the page is built for each request and never reads the database at build time.
  const { error, notice, who } = await searchParams;
  // A public page, still asked of can() first (006 Story 12 check 14).
  const gate = await authorizePublic("sign_in.view");
  const people = gate.ok ? await listDemoUsers(gate.grant) : [];
  const signedOut = notice === "signed_out" && typeof who === "string" ? signedOutName(who, people) : null;

  return (
    <SignInLayout name="PeopleHub" tagline={SIGN_IN_TEXT.tagline}>
      <VStack gap={6}>
        <Notice tone="success" text={notice === "reset_done" ? RESET_TEXT.done : undefined} />
        <Notice tone="success" text={signedOut ? SIGN_IN_TEXT.signedOut(signedOut) : undefined} />
        <VStack gap={1}>
          <Heading level={1}>{SIGN_IN_TEXT.title}</Heading>
          <Text as="p" type="supporting">
            {SIGN_IN_TEXT.demo}
          </Text>
        </VStack>

        <ErrorSummary message={error === "cant_sign_in" ? SIGN_IN_TEXT.cantSignIn : undefined} />

        {people.length === 0 ? <EmptyList title={SIGN_IN_TEXT.empty} /> : <SignInForm people={people} />}

        <section aria-label={RESET_TEXT.heading}>
          <ResetConfirm />
        </section>
      </VStack>
    </SignInLayout>
  );
}
