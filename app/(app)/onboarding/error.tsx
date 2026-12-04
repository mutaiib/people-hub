"use client";

import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { VStack } from "@astryxdesign/core/VStack";
import { ONBOARDING_TEXT } from "@/components/onboarding/text";
import { COMMON_TEXT } from "@/components/people/text";

export default function OnboardingError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <VStack padding={6}>
      <EmptyState
        title={ONBOARDING_TEXT.loadError}
        headingLevel={1}
        actions={<Button label={COMMON_TEXT.tryAgain} variant="primary" onClick={() => retry()} />}
      />
    </VStack>
  );
}
