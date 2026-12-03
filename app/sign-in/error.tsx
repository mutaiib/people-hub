"use client";

import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { VStack } from "@astryxdesign/core/VStack";

export default function SignInError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <VStack as="main" gap={4} padding={6} maxWidth={560}>
      <Heading level={1}>Sign in to PeopleHub</Heading>
      <Banner
        status="error"
        role="alert"
        title="We can't load the sample users. Try again."
        endContent={<Button label="Try again" onClick={() => retry()} />}
      />
    </VStack>
  );
}
