import type { Metadata } from "next";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Heading } from "@astryxdesign/core/Heading";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ResetConfirm } from "@/components/sign-in/reset-confirm";
import { SignInForm } from "@/components/sign-in/sign-in-form";
import { RESET_TEXT, SIGN_IN_TEXT, TRY_TEXT } from "@/components/sign-in/text";
import { ErrorSummary } from "@/components/ui/form";
import { Notice } from "@/components/ui/notice";
import { WelcomePage } from "@/components/ui/page";
import { EmptyList } from "@/components/ui/states";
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
    <WelcomePage name="PeopleHub" tagline={SIGN_IN_TEXT.tagline}>
      <VStack gap={6}>
        <Notice tone="success" text={notice === "reset_done" ? RESET_TEXT.done : undefined} />
        <VStack gap={1}>
          <Heading level={1}>{SIGN_IN_TEXT.title}</Heading>
          <Text as="p" type="supporting">
            {SIGN_IN_TEXT.demo}
          </Text>
        </VStack>

        {error === "cant_sign_in" ? <ErrorSummary messages={[SIGN_IN_TEXT.cantSignIn]} /> : null}

        {people.length === 0 ? <EmptyList title={SIGN_IN_TEXT.empty} /> : <SignInForm people={people} />}

        {people.length > 0 ? (
          <Collapsible defaultIsOpen={false} trigger={<Text weight="semibold">{TRY_TEXT.heading}</Text>}>
            <List listStyle="decimal" density="compact">
              {TRY_TEXT.steps.map((text) => (
                <ListItem key={text} label={text} />
              ))}
            </List>
          </Collapsible>
        ) : null}

        <section id="reset-demo" aria-label={RESET_TEXT.heading}>
          <ResetConfirm startOpen={step === "reset"} />
        </section>
      </VStack>
    </WelcomePage>
  );
}
