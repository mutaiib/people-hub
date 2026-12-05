import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ResetConfirm } from "@/components/sign-in/reset-confirm";
import { SignInList } from "@/components/sign-in/sign-in-list";
import { RESET_TEXT, SIGN_IN_TEXT, TRY_TEXT } from "@/components/sign-in/text";
import { ErrorSummary } from "@/components/ui/form";
import { Notice } from "@/components/ui/notice";
import { Page } from "@/components/ui/page";
import { listDemoUsers } from "@/lib/data/employees";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[]; notice?: string | string[]; step?: string | string[] }>;
}) {
  // Waited for first, so the page is built for each request and never reads the database at build time.
  const { error, notice, step } = await searchParams;
  const people = await listDemoUsers();

  return (
    <Page
      title={SIGN_IN_TEXT.title}
      help={SIGN_IN_TEXT.demo}
      width="form"
      notice={<Notice tone="success" text={notice === "reset_done" ? RESET_TEXT.done : undefined} />}
    >
      {error === "cant_sign_in" ? <ErrorSummary messages={[SIGN_IN_TEXT.cantSignIn]} /> : null}

      {people.length > 0 ? (
        <VStack as="section" gap={2} aria-labelledby="sign-in-try">
          <Heading level={2} id="sign-in-try">
            {TRY_TEXT.heading}
          </Heading>
          <List listStyle="decimal" density="compact">
            {TRY_TEXT.steps.map((text) => (
              <ListItem key={text} label={text} />
            ))}
          </List>
          <Text as="p" type="supporting">
            {TRY_TEXT.where}
          </Text>
        </VStack>
      ) : null}

      <SignInList people={people} />

      <VStack as="section" gap={3} id="reset-demo" aria-labelledby="reset-demo-heading">
        <Heading level={2} id="reset-demo-heading">
          {RESET_TEXT.heading}
        </Heading>
        {step === "reset" ? (
          <ResetConfirm />
        ) : (
          <VStack gap={2}>
            <Text as="p">{RESET_TEXT.what}</Text>
            <Link href="/sign-in?step=reset#reset-demo" isStandalone hasUnderline>
              {RESET_TEXT.open}
            </Link>
          </VStack>
        )}
      </VStack>
    </Page>
  );
}
